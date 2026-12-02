import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import authRouter from './routes/auth.js';
import charactersRouter from './routes/characters.js';

export function createApp() {
  const app = express();

  // Render puts a proxy in front of the app. Without this every visitor looks like one address.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      // Requests with no Origin header (health checks, curl) are not from a browser page
      if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true);
      const error = new Error('This site is not allowed to use the API.');
      error.status = 403;
      callback(error);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: 'draft-7', legacyHeaders: false }));

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRouter);
  app.use('/api/characters', charactersRouter);

  app.use((req, res) => res.status(404).json({ message: 'Not found.' }));

  // Express recognises an error handler by its four parameters
  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'The request body is not valid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'That request is too large.' });

    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res.status(status).json({ message: status >= 500 ? 'Something went wrong on the server.' : error.message });
  });

  return app;
}