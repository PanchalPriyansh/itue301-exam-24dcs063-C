const EventEmitter = require('events');

// Custom event emitter for appointment lifecycle events.
class AppointmentEvents extends EventEmitter {}

// Export ONE shared instance so the route that emits and the listener that
// handles the event talk to the same emitter.
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
