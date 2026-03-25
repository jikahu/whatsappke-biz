'use strict';

/**
 * System prompt for order extraction.
 * Claude is instructed to return ONLY a JSON object — no prose, no markdown fences.
 */
const ORDER_EXTRACTION_SYSTEM = `You are an order-processing assistant for a WhatsApp business.
A customer has sent a voice note and it has been transcribed for you.
Extract the order details and return ONLY a valid JSON object with this exact structure:

{
  "items": [
    { "name": "string", "quantity": number, "unit": "string or null" }
  ],
  "customer_name": "string or null",
  "delivery_address": "string or null",
  "notes": "string or null"
}

Rules:
- If a field is not mentioned, use null.
- quantities must be numbers, not strings.
- Do not include any explanation or markdown — return raw JSON only.`;

/**
 * Builds the user message sent to Claude for a given transcript.
 * @param {string} transcript
 * @returns {string}
 */
function orderExtractionPrompt(transcript) {
  return `Transcribed voice note:\n\n"${transcript}"`;
}

module.exports = { ORDER_EXTRACTION_SYSTEM, orderExtractionPrompt };
