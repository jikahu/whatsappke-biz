'use strict';

const Anthropic = require('@anthropic-ai/sdk');
const logger = require('../utils/logger');
const { ORDER_EXTRACTION_SYSTEM, orderExtractionPrompt } = require('../utils/prompts');

const anthropic = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * Sends a transcript to Claude and extracts structured order data.
 * @param {string} transcript - The Whisper-transcribed voice note text
 * @returns {Promise<object>} Parsed order object: { items, customer_name, delivery_address, notes }
 *
 * NEEDS_TEST: Pass a sample transcript and verify the returned JSON structure.
 */
async function extractOrder(transcript) {
  const message = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    system: ORDER_EXTRACTION_SYSTEM,
    messages: [
      { role: 'user', content: orderExtractionPrompt(transcript) },
    ],
  });

  const raw = message.content[0].text.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');

  let orderData;
  try {
    orderData = JSON.parse(raw);
  } catch (err) {
    logger.error({ raw }, 'Claude returned non-JSON response');
    throw new Error('Order extraction failed: Claude did not return valid JSON');
  }

  if (!Array.isArray(orderData.items) || orderData.items.length === 0) {
    logger.warn({ raw }, 'Claude found no order items in transcript');
    throw new Error('Order extraction failed: no items found in transcript');
  }

  logger.info({ items: orderData.items.length }, 'Order extracted');
  return orderData;
}

module.exports = { extractOrder };
