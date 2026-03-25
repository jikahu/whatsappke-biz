'use strict';

const https = require('https');
const { OpenAI } = require('openai');
const { toFile } = require('openai');
const logger = require('../utils/logger');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Downloads an audio file from a Twilio media URL (requires Basic Auth),
 * then transcribes it using OpenAI Whisper.
 * @param {string} mediaUrl - Twilio MediaUrl0 from the webhook payload
 * @returns {Promise<string>} The transcribed text
 *
 * NEEDS_TEST: Send a real voice note via WhatsApp sandbox and verify transcript.
 */
async function transcribeAudio(mediaUrl) {
  const audioBuffer = await downloadTwilioMedia(mediaUrl);

  // Wrap the buffer in a File object that the OpenAI SDK accepts
  const file = await toFile(audioBuffer, 'audio.ogg', { type: 'audio/ogg' });

  const response = await openai.audio.transcriptions.create({
    model: 'whisper-1',
    file,
  });

  logger.info({ mediaUrl, chars: response.text.length }, 'Audio transcribed');
  return response.text;
}

/**
 * Downloads a Twilio media URL using Basic Auth.
 * @param {string} url
 * @returns {Promise<Buffer>}
 */
function downloadTwilioMedia(url, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 5) {
      return reject(new Error('Too many redirects downloading Twilio media'));
    }

    const credentials = Buffer.from(
      `${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`
    ).toString('base64');

    const options = {
      headers: { Authorization: `Basic ${credentials}` },
    };

    https.get(url, options, (res) => {
      // Follow redirects (Twilio media URLs issue 307s before serving the file)
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume(); // discard redirect body
        return resolve(downloadTwilioMedia(res.headers.location, redirectCount + 1));
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to download media: HTTP ${res.statusCode}`));
      }

      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

module.exports = { transcribeAudio };
