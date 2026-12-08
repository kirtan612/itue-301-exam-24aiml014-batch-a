const appointmentEvents = require('../events/appointmentEvents');

let isRegistered = false;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const handleAppointmentBooked = async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const startTimestamp = new Date().toISOString();
    console.log(
      `[REMINDER] start ${startTimestamp} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${date} | slot=${timeSlot}`
    );

    await wait(2000);

    const doneTimestamp = new Date().toISOString();
    console.log(
      `[REMINDER] done ${doneTimestamp} | appointmentNo=${appointmentNo}`
    );
  } catch (err) {
    console.error('[REMINDER] error processing reminder:', err.message);
  }
};

const registerReminderListener = () => {
  if (isRegistered) {
    return;
  }
  appointmentEvents.on('appointment-booked', handleAppointmentBooked);
  isRegistered = true;
};

module.exports = {
  registerReminderListener,
};
