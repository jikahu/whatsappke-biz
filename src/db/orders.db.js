'use strict';

const pool = require('./pool');

/**
 * Inserts a new order with status 'pending'.
 * @param {{ messageSid: string, fromNumber: string, mediaUrl: string }} data
 * @returns {Promise<object>} The inserted row
 */
async function createOrder({ messageSid, fromNumber, mediaUrl }) {
  const { rows } = await pool.query(
    `INSERT INTO orders (message_sid, from_number, media_url)
     VALUES ($1, $2, $3)
     ON CONFLICT (message_sid) DO NOTHING
     RETURNING *`,
    [messageSid, fromNumber, mediaUrl]
  );
  return rows[0] ?? null;
}

/**
 * Fetches an order by its Twilio MessageSid.
 * Returns null if not found — used for idempotency checks.
 * @param {string} messageSid
 * @returns {Promise<object|null>}
 */
async function getOrderByMessageSid(messageSid) {
  const { rows } = await pool.query(
    'SELECT * FROM orders WHERE message_sid = $1',
    [messageSid]
  );
  return rows[0] ?? null;
}

/**
 * Updates transcript, order_data, and status on an existing order.
 * updated_at is managed automatically by the database trigger.
 * @param {string} messageSid
 * @param {{ transcript?: string, orderData?: object, status: string }} updates
 * @returns {Promise<object>} The updated row
 */
async function updateOrder(messageSid, { transcript, orderData, status }) {
  const { rows } = await pool.query(
    `UPDATE orders
     SET transcript  = COALESCE($2, transcript),
         order_data  = COALESCE($3, order_data),
         status      = $4
     WHERE message_sid = $1
     RETURNING *`,
    [messageSid, transcript ?? null, orderData ? JSON.stringify(orderData) : null, status]
  );
  return rows[0];
}

module.exports = { createOrder, getOrderByMessageSid, updateOrder };
