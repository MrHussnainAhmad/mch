function errorHandler(err, req, res, next) {
  console.error('[api-error]', err);
  const status = err.status || err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const message = status >= 500 && isProd ? 'Internal server error' : err.message || 'Internal server error';
  res.status(status).json({ message });
}

module.exports = { errorHandler };
