'use strict';

const logger = require('../utils/logger');

/**
 * Global Express error handler. Must be registered last in app.js.
 * Logs the full error server-side; returns a safe generic message to the client.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  logger.error({ err, method: req.method, url: req.originalUrl }, 'Unhandled error');

  const status = err.status || err.statusCode || 500;
  res.status(status).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
