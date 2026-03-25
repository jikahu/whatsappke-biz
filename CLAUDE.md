# WhatsApp Voice Automation — Project Guide for Claude

## What this project does
Node.js/Express backend that:
1. Receives WhatsApp voice notes via Twilio Sandbox webhook
2. Validates Twilio signature, replies 200 immediately
3. Pushes job to BullMQ queue (backed by Redis)
4. Worker downloads audio, transcribes with OpenAI Whisper
5. Extracts order details with Anthropic Claude API
6. Saves to Supabase PostgreSQL
7. Sends WhatsApp confirmation reply via Twilio

## Tech stack (exact versions)
- Node.js 20, Express 4
- BullMQ + ioredis (Redis via Docker locally, Render Redis in prod)
- Supabase hosted PostgreSQL, queried via node-postgres (pg)
- Twilio SDK for WhatsApp send/receive
- OpenAI SDK for Whisper transcription
- Anthropic SDK for order extraction
- pino + pino-pretty for logging
- nodemon for dev, Railway/Render for prod

## Folder structure (do not change this)
```
src/
  routes/         → HTTP route definitions only
  controllers/    → Request handlers, thin, delegate everything
  services/       → All external API calls (Twilio, Whisper, Claude)
  workers/        → BullMQ job processors
  db/             → All SQL queries, nothing else
  middleware/     → twilioSignature.js, errorHandler.js, rateLimiter.js
  utils/          → logger.js, idempotency.js, prompts.js
  app.js          → Express setup, register routes
  server.js       → Entry point, starts server + workers
```

## Strict rules — always follow these
- async/await only, never .then() chains or callbacks
- All DB queries live in src/db/*.db.js — never write SQL in controllers
- All external API calls live in src/services/*.service.js
- Controllers only: validate input → call service/db → return response
- ALWAYS validate Twilio webhook signature before any processing
- ALWAYS check MessageSid in Redis before processing (idempotency)
- NEVER use console.log — use logger from src/utils/logger.js
- NEVER hardcode credentials — use process.env.VARIABLE_NAME
- Return 200 to Twilio webhook immediately, process async via queue

## Files you must never modify without asking me first
- src/migrations/*.sql
- .env (file exists — never edit or overwrite it — I manage the values)
- package.json scripts section
- docker-compose.yml

## Environment variables (never generate fake values for these)
```
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
DATABASE_URL=
REDIS_URL=redis://localhost:6379
PORT=3000
NODE_ENV=development
```

## When building any new feature, always do this in order
1. State your plan in plain English before writing any code
2. Wait for my approval before proceeding
3. Create service/db file first, then controller, then route
4. Add a comment `// NEEDS_TEST: <what to test>` on anything that requires live API keys to verify
5. After creating files, show me the exact command to test it

## Local dev commands (use these exactly)
- Start Redis:     `docker-compose up -d`
- Start server:    `npm run dev`
- Start tunnel:    `ngrok http 3000`
- Run migrations:  `npm run migrate`

## Deployment target
- Backend + Redis: Railway (railway.app), deployed from GitHub
- Admin dashboard (future): Vercel, Next.js only
- Database: Supabase (external, not Railway)
- Never suggest Render or Vercel for the backend

## What to do when you hit an error
- Always show me the full error message and file/line number
- Suggest one fix at a time, not multiple simultaneously
- If unsure, say so — don't guess and change 3 files
