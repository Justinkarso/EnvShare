import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { collectionsRouter } from './routes/collections.js';
import { peersRouter } from './routes/peers.js';
import { settingsRouter } from './routes/settings.js';
import { infoRouter } from './routes/info.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const app: ReturnType<typeof express> = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/collections', collectionsRouter);
app.use('/api/peers', peersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/info', infoRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const webDistPath = path.join(__dirname, '../../web/dist');
app.use(express.static(webDistPath));

app.get('*', (_req, res) => {
  res.sendFile(path.join(webDistPath, 'index.html'));
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});
