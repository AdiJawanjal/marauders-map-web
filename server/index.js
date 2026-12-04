import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { CircleRelay } from './circleRelay.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const app = express();
app.use(express.json());

const relay = new CircleRelay();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'marauders-map-relay',
    activeCircles: relay.circles.size,
  });
});

app.get('/api/circles/:code', (req, res) => {
  const info = relay.getCircleInfo(req.params.code);
  if (!info) {
    return res.status(400).json({ error: 'Invalid circle code' });
  }
  return res.json(info);
});

// Serve built production bundle when dist/ exists
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    try {
      const parsed = JSON.parse(raw.toString());
      relay.handleMessage(ws, parsed);
    } catch {
      CircleRelay.send(ws, { type: 'ERROR', message: 'Unreadable scroll.' });
    }
  });

  ws.on('close', () => {
    relay.removeSocket(ws, 'disconnected');
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Marauder's Map Wax-Seal relay listening on http://${HOST}:${PORT}`);
});
