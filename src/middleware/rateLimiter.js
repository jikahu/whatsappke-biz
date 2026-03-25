'use strict';

const Redis = require('ioredis');
const logger = require('../utils/logger');

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');

const WINDOW_SECONDS = 60;
const MAX_REQUESTS = 30;

/**
 * Sliding-window rate limiter backed by Redis.
 * Allows MAX_REQUESTS per WINDOW_SECONDS per IP address.
 * Returns 429 if the limit is exceeded.
 */
async function rateLimiter(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const key = `rl:${ip}`;

  try {
    const count = await redis.incr(key);

    if (count === 1) {
      // First request in this window — set expiry
      await redis.expire(key, WINDOW_SECONDS);
    }

    if (count > MAX_REQUESTS) {
      logger.warn({ ip, count }, 'Rate limit exceeded');
      return res.status(429).json({ error: 'Too many requests' });
    }

    next();
  } catch (err) {
    // If Redis is unavailable, fail open so legitimate traffic isn't blocked
    logger.error({ err }, 'Rate limiter Redis error — failing open');
    next();
  }
}

module.exports = rateLimiter;
