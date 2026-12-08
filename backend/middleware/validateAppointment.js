const mongoose = require('mongoose');
const {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
  normalizeToUtcMidnight,
  getTodayUtcMidnight,
} = require('../utils/appointmentUtils');

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    errors.push({
      field: 'doctorId',
      message: 'A valid doctor ID is required.',
    });
  }

  const normalizedDate = normalizeToUtcMidnight(date);
  if (!date || !normalizedDate) {
    errors.push({
      field: 'date',
      message: 'A valid appointment date is required.',
    });
  } else {
    const todayUtc = getTodayUtcMidnight();
    if (normalizedDate.getTime() < todayUtc.getTime()) {
      errors.push({
        field: 'date',
        message: 'Appointment date cannot be in the past.',
      });
    }
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    errors.push({
      field: 'timeSlot',
      message: `Time slot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}.`,
    });
  }

  if (!visitType || !ALLOWED_VISIT_TYPES.includes(visitType)) {
    errors.push({
      field: 'visitType',
      message: `Visit type must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}.`,
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors[0].message,
      errors,
    });
  }

  req.normalizedAppointmentDate = normalizedDate;
  return next();
};

module.exports = validateAppointment;
