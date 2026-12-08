const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const appointmentEvents = require('../events/appointmentEvents');
const {
  STATUS_TRANSITIONS,
  calculateFee,
  generateAppointmentNo,
} = require('../utils/appointmentUtils');

const findAppointmentByIdOrNumber = async (identifier) => {
  if (mongoose.Types.ObjectId.isValid(identifier)) {
    return Appointment.findById(identifier);
  }
  if (/^MS\d+$/.test(identifier)) {
    return Appointment.findOne({ appointmentNo: identifier });
  }
  const castError = new Error('Invalid appointment ID format.');
  castError.name = 'CastError';
  castError.path = 'id';
  throw castError;
};

const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const normalizedDate = req.normalizedAppointmentDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable for appointments.',
      });
    }

    const existingAppointment = await Appointment.findOne({
      doctorId: doctor._id,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor and date.',
      });
    }

    const serverCalculatedFee = calculateFee(doctor.consultationFee, visitType);

    let appointmentNo = generateAppointmentNo();
    let collision = await Appointment.exists({ appointmentNo });
    while (collision) {
      appointmentNo = generateAppointmentNo();
      collision = await Appointment.exists({ appointmentNo });
    }

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId: doctor._id,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee: serverCalculatedFee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization consultationFee');

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const query = { patientId: req.user.id };

    if (req.query.status && req.query.status !== 'all') {
      query.status = req.query.status;
    }
    if (req.query.visitType && req.query.visitType !== 'all') {
      query.visitType = req.query.visitType;
    }

    const appointments = await Appointment.find(query)
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

const getAllAppointments = async (req, res, next) => {
  try {
    const query = {};

    if (req.user.role === 'doctor') {
      const doctorUser = await User.findById(req.user.id).select('doctorId');
      if (doctorUser && doctorUser.doctorId) {
        query.doctorId = doctorUser.doctorId;
      }
    }

    const appointments = await Appointment.find(query)
      .populate('doctorId', 'name specialization consultationFee isAvailable')
      .populate('patientId', 'name email phone')
      .sort({ date: -1, createdAt: -1 });

    const stats = {
      total: appointments.length,
      booked: 0,
      'checked-in': 0,
      'in-consultation': 0,
      completed: 0,
      cancelled: 0,
      inPerson: 0,
      video: 0,
      totalFeeRevenue: 0,
    };

    for (const appt of appointments) {
      if (Object.prototype.hasOwnProperty.call(stats, appt.status)) {
        stats[appt.status] += 1;
      }
      if (appt.visitType === 'video') {
        stats.video += 1;
      } else {
        stats.inPerson += 1;
      }
      if (appt.status !== 'cancelled') {
        stats.totalFeeRevenue += Number(appt.fee || 0);
      }
    }

    return res.status(200).json({
      success: true,
      count: appointments.length,
      stats,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await findAppointmentByIdOrNumber(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel another patient\'s appointment.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'. Only booked appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status: nextStatus } = req.body || {};
    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: 'Target status is required.',
      });
    }

    const appointment = await findAppointmentByIdOrNumber(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNextStatus = STATUS_TRANSITIONS[appointment.status];
    if (!expectedNextStatus || nextStatus !== expectedNextStatus) {
      const hint = expectedNextStatus
        ? `Expected next status: '${expectedNextStatus}'.`
        : `No further status transitions allowed from '${appointment.status}'.`;
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${nextStatus}'. ${hint}`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment status updated to '${nextStatus}'.`,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
