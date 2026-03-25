'use strict';

const twilio = require('twilio');
const logger = require('../utils/logger');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Sends a WhatsApp message via the Twilio Sandbox.
 * @param {string} to   - Recipient in E.164 format, e.g. "whatsapp:+254700000000"
 * @param {string} body - Message text
 * @returns {Promise<string>} The Twilio message SID
 *
 * NEEDS_TEST: Send a test message to the sandbox number and confirm delivery.
 */
async function sendWhatsAppMessage(to, body) {
  const message = await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM,
    to,
    body,
  });

  logger.info({ messageSid: message.sid, to }, 'WhatsApp message sent');
  return message.sid;
}

module.exports = { sendWhatsAppMessage };
