'use strict';

const { Router } = require('express');

const rateLimiter = require('../middleware/rateLimiter');
const twilioSignature = require('../middleware/twilioSignature');
const { handleIncomingMessage } = require('../controllers/webhook.controller');

const router = Router();

router.post('/whatsapp', rateLimiter, twilioSignature, handleIncomingMessage);

module.exports = router;
