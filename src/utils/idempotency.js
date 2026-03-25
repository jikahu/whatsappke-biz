'use strict';

const Redis = require('ioredis');

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

const TTL_SECONDS = 60 * 60 * 24; // 24 hours
const KEY_PREFIX = 'processed:';

/**
 * Returns true if this MessageSid has already been processed.
 * @param {string} messageSid
 * @returns {Promise<boolean>}
 */
async function isProcessed(messageSid) {
  const result = await redis.exists(`${KEY_PREFIX}${messageSid}`);
  return result === 1;
}

/**
 * Marks a MessageSid as processed. Expires after 24 hours.
 * @param {string} messageSid
 * @returns {Promise<void>}
 */
async function markProcessed(messageSid) {
  await redis.set(`${KEY_PREFIX}${messageSid}`, '1', 'EX', TTL_SECONDS);
}

module.exports = { isProcessed, markProcessed };
