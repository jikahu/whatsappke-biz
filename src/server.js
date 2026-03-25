'use strict';

require('dotenv').config();

const app = require('./app');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  logger.info({ port: PORT, env: process.env.NODE_ENV }, 'Server listening');
});

// Start workers
const { startWorker } = require('./workers/voiceOrder.worker');
startWorker();
