'use strict';

const express = require('express');

const app = express();

// Parse JSON bodies
app.use(express.json());

// Parse URL-encoded bodies (Twilio sends form-encoded webhook payloads)
app.use(express.urlencoded({ extended: false }));

// Routes
const webhookRoute = require('./routes/webhook.route');
app.use('/webhook', webhookRoute);

// Global error handler — must be last
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;
