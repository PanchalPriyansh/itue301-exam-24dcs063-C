// Global request logger, applied to every request.
// Format: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
// res.on('finish') fires after the response has been sent, so we capture the
// FINAL status code and the true response time.
function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${elapsedMs.toFixed(2)} ms]`
    );
  });

  next();
}

module.exports = requestLogger;
