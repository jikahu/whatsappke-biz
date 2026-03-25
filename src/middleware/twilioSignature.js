'use strict';

const twilio = require('twilio');
const logger = require('../utils/logger');

/**
 * Validates the Twilio webhook signature on every inbound request.
 * Returns 403 if the signature is missing or invalid.
 * Skipped in NODE_ENV=test to allow unit testing without live credentials.
 */
function twilioSignature(req, res, next) {
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const signature = req.headers['x-twilio-signature'];

  if (!signature) {
    logger.warn('Missing X-Twilio-Signature header');
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Reconstruct the full URL Twilio signed — protocol + host + path
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const url = `${protocol}://${req.headers.host}${req.originalUrl}`;

  // req.body is the raw URL-encoded params Twilio sends
  const isValid = twilio.validateRequest(authToken, signature, url, req.body);

  if (!isValid) {
    logger.warn({ url }, 'Invalid Twilio signature');
    return res.status(403).json({ error: 'Forbidden' });
  }

  next();
}

module.exports = twilioSignature;
