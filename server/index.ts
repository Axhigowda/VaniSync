import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { D365Store } from './d365Store.js';
import { processVoiceCommand } from './agentEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

const store = new D365Store(Boolean(process.env.GEMINI_API_KEY?.trim()));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'VaniSync Backend' });
});

app.get('/api/state', (_req, res) => {
  res.json(store.getState());
});

app.post('/api/voice', async (req, res) => {
  const { transcript, geminiApiKey, inputLanguage } = req.body as {
    transcript?: string;
    geminiApiKey?: string;
    inputLanguage?: string;
  };

  if (!transcript || !transcript.trim()) {
    res.status(400).json({ ok: false, error: 'Transcript is required.' });
    return;
  }

  if (geminiApiKey?.trim()) {
    store.setGeminiConfigured(true);
  }

  const result = await processVoiceCommand(store, transcript.trim(), geminiApiKey, inputLanguage);
  res.json(result);
});

app.post('/api/production-order', (req, res) => {
  const { totalMeals } = (req.body || {}) as { totalMeals?: number };
  const result = store.checkD365InventoryAndCreateProdOrder(
    totalMeals ? { totalMeals } : undefined
  );
  res.json({
    ok: true,
    ...result,
    state: store.getState(),
  });
});

app.post('/api/alerts/simulate', (req, res) => {
  const { scenario } = (req.body || {}) as {
    scenario?: 'indent_cutoff' | 'low_stock' | 'kitchen_requisition';
  };
  const alert = store.simulateCutoffOrRequisitionEvent(scenario || 'indent_cutoff');
  res.json({
    ok: true,
    alert,
    state: store.getState(),
  });
});

app.post('/api/alerts/:id/ack', (req, res) => {
  const state = store.acknowledgeAlert(req.params.id);
  res.json({ ok: true, state });
});

app.get('/api/alerts/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const unsubscribe = store.subscribeAlerts((alert) => {
    res.write(`data: ${JSON.stringify(alert)}\n\n`);
  });

  const keepAlive = setInterval(() => {
    res.write(': ping\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    unsubscribe();
  });
});

app.post('/api/reset', (_req, res) => {
  const state = store.reset(Boolean(process.env.GEMINI_API_KEY?.trim()));
  res.json({ ok: true, state });
});

const distPath = path.resolve(__dirname, '../dist');
const distIndexPath = path.join(distPath, 'index.html');

if (process.env.NODE_ENV === 'production' || fs.existsSync(distIndexPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(distIndexPath);
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VaniSync server running on http://0.0.0.0:${PORT}`);
});
