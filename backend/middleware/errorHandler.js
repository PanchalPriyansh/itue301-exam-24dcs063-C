// Global error handler — registered LAST. Express recognises it as an error
// handler because it takes four arguments (err, req, res, next).
// Maps database errors to meaningful JSON and never exposes a stack trace.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed → 400 with a list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: errors.join('; '), errors });
  }

  // Duplicate key (unique index), e.g. email already registered → 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const message =
      field === 'email' ? 'Email is already registered' : `Duplicate value for ${field}`;
    return res.status(409).json({ success: false, message });
  }

  // Invalid ObjectId such as /appointments/abc/cancel → 400
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body must be valid JSON' });
  }

  // Anything else: log the details on the server, send a generic message.
  console.error('[ERROR]', err);
  return res.status(err.statusCode || 500).json({
    success: false,
    message: err.statusCode ? err.message : 'Internal server error',
  });
}

module.exports = errorHandler;
