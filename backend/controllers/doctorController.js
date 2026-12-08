const Doctor = require('../models/Doctor');
const User = require('../models/User');

const getDoctors = async (req, res, next) => {
  try {
    const doctors = await Doctor.find()
      .select('name specialization consultationFee isAvailable createdAt updatedAt')
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
};

const createDoctor = async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable } = req.body || {};

    if (!name || !specialization || consultationFee === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Doctor name, specialization, and consultation fee are required.',
      });
    }

    const doctor = await Doctor.create({
      name: String(name).trim(),
      specialization: String(specialization).trim(),
      consultationFee: Number(consultationFee),
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
    });

    return res.status(201).json({
      success: true,
      message: 'Doctor created successfully.',
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

const updateDoctor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doctor = await Doctor.findById(id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (req.user.role === 'doctor') {
      const user = await User.findById(req.user.id);
      if (user && user.doctorId && user.doctorId.toString() !== doctor._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own availability status.',
        });
      }

      if (typeof req.body.isAvailable !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'A boolean isAvailable value is required.',
        });
      }

      doctor.isAvailable = req.body.isAvailable;
      await doctor.save();

      return res.status(200).json({
        success: true,
        message: `Availability updated to ${doctor.isAvailable ? 'Available' : 'Unavailable'}.`,
        doctor,
      });
    }

    const updates = {};
    if (req.body.name !== undefined) {
      updates.name = String(req.body.name).trim();
    }
    if (req.body.specialization !== undefined) {
      updates.specialization = String(req.body.specialization).trim();
    }
    if (req.body.consultationFee !== undefined) {
      updates.consultationFee = Number(req.body.consultationFee);
    }
    if (req.body.isAvailable !== undefined) {
      if (typeof req.body.isAvailable !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'isAvailable must be a boolean.',
        });
      }
      updates.isAvailable = req.body.isAvailable;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update.',
      });
    }

    const updatedDoctor = await Doctor.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Doctor record updated successfully.',
      doctor: updatedDoctor,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDoctors,
  createDoctor,
  updateDoctor,
};
