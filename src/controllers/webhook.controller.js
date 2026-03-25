'use strict';

const { Queue } = require('bullmq');
const IORedis = require('ioredis');
const twilio = require('twilio');

const logger = require('../utils/logger');
const { QUEUE_NAME } = require('../workers/voiceOrder.worker');

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

const voiceOrderQueue = new Queue(QUEUE_NAME, { connection });

/**
 * Handles inbound WhatsApp messages from the Twilio webhook.
 * Responds with TwiML immediately; hands off processing to the BullMQ worker.
 */
async function handleIncomingMessage(req, res) {
  const { MessageSid, From, NumMedia, MediaUrl0 } = req.body;

  const twiml = new twilio.twiml.MessagingResponse();

  // Only process voice notes (media messages)
  if (!NumMedia || parseInt(NumMedia, 10) === 0 || !MediaUrl0) {
    logger.info({ MessageSid, From }, 'Non-media message received — prompting for voice note');
    twiml.message('Please send a voice note with your order and we will process it right away.');
    res.type('text/xml').send(twiml.toString());
    return;
  }

  // Enqueue for async processing — this is a fast Redis write
  await voiceOrderQueue.add(
    'process-voice-order',
    { messageSid: MessageSid, fromNumber: From, mediaUrl: MediaUrl0 },
    {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: true,
      removeOnFail: false,
    }
  );

  logger.info({ MessageSid, From }, 'Voice order job enqueued');

  // Respond with empty TwiML — Twilio requires a 200 with valid TwiML
  res.type('text/xml').send(twiml.toString());
}

module.exports = { handleIncomingMessage };
