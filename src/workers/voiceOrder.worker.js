'use strict';

const { Worker } = require('bullmq');
const IORedis = require('ioredis');

const logger = require('../utils/logger');
const { isProcessed, markProcessed } = require('../utils/idempotency');
const { transcribeAudio } = require('../services/whisper.service');
const { extractOrder } = require('../services/claude.service');
const { sendWhatsAppMessage } = require('../services/twilio.service');
const { createOrder, updateOrder } = require('../db/orders.db');

const QUEUE_NAME = 'voice-orders';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null, // required by BullMQ
});

/**
 * Processes a single voice-order job end-to-end:
 * idempotency check → DB insert → transcribe → extract → save → reply
 *
 * NEEDS_TEST: Send a real WhatsApp voice note through the sandbox and confirm
 * the order row is written to Supabase and a reply is received.
 */
async function processVoiceOrder(job) {
  const { messageSid, fromNumber, mediaUrl } = job.data;

  logger.info({ jobId: job.id, messageSid }, 'Processing voice order job');

  // 1. Idempotency — skip if already handled
  if (await isProcessed(messageSid)) {
    logger.info({ messageSid }, 'Duplicate job — already processed, skipping');
    return;
  }

  // 2. Persist pending row so we have a record even if subsequent steps fail
  await createOrder({ messageSid, fromNumber, mediaUrl });

  let transcript;
  let orderData;

  try {
    // 3. Download audio + transcribe via Whisper
    transcript = await transcribeAudio(mediaUrl);

    // 4. Extract structured order via Claude
    orderData = await extractOrder(transcript);

    // 5. Persist result
    await updateOrder(messageSid, { transcript, orderData, status: 'confirmed' });

    // 6. Send confirmation to customer
    const itemList = orderData.items
      .map((i) => `• ${i.quantity}${i.unit ? ' ' + i.unit : ''} ${i.name}`)
      .join('\n');

    await sendWhatsAppMessage(
      fromNumber,
      `Order received! Here's what we got:\n${itemList}\n\nWe'll be in touch shortly.`
    );

    // 7. Stamp idempotency key
    await markProcessed(messageSid);

    logger.info({ messageSid }, 'Voice order processed successfully');
  } catch (err) {
    logger.error({ err, messageSid }, 'Voice order processing failed');

    // Best-effort: update DB and notify customer
    try {
      await updateOrder(messageSid, { status: 'failed' });
    } catch (dbErr) {
      logger.error({ dbErr, messageSid }, 'Failed to mark order as failed in DB');
    }

    try {
      const customerMsg = err.message.includes('no items found in transcript')
        ? "We couldn't find any order items in your voice note. Please try again and clearly mention what you'd like to order."
        : "Sorry, we couldn't process your order. Please try again or contact us directly.";
      await sendWhatsAppMessage(fromNumber, customerMsg);
    } catch (twilioErr) {
      logger.error({ twilioErr, messageSid }, 'Failed to send error reply to customer');
    }

    // Re-throw so BullMQ records the failure and honours retry config
    throw err;
  }
}

function startWorker() {
  const worker = new Worker(QUEUE_NAME, processVoiceOrder, {
    connection,
    concurrency: 5,
  });

  worker.on('completed', (job) =>
    logger.info({ jobId: job.id }, 'Job completed')
  );

  worker.on('failed', (job, err) =>
    logger.error({ jobId: job?.id, err }, 'Job failed')
  );

  logger.info({ queue: QUEUE_NAME }, 'Voice order worker started');
  return worker;
}

module.exports = { startWorker, QUEUE_NAME };
