// Wraps an async route handler so any rejected promise is forwarded to
// the global error handler via next(err) instead of crashing the server.
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
