const appointmentEvents = require('../events/appointmentEvents');

const REMINDER_DELAY_MS = 2000;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS reminder. It takes 2 seconds, but runs in the
// background: the POST /appointments response has already been sent.
appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    console.log(
      `[REMINDER] start ${new Date().toISOString()} | ${payload.appointmentNo} | ` +
        `${payload.doctorName} on ${payload.date} at ${payload.timeSlot}`
    );

    await delay(REMINDER_DELAY_MS); // simulated SMS gateway call

    console.log(
      `[REMINDER] done  ${new Date().toISOString()} | SMS reminder sent for ${payload.appointmentNo}`
    );
  } catch (err) {
    // Errors in background work are caught and logged — they never crash the server.
    console.error(`[REMINDER] failed ${new Date().toISOString()} | ${err.message}`);
  }
});

// An unhandled 'error' event would crash Node, so always listen for it.
appointmentEvents.on('error', (err) => {
  console.error(`[EVENT ERROR] ${new Date().toISOString()} | ${err.message}`);
});

console.log('Reminder listener registered for "appointment-booked" events');
