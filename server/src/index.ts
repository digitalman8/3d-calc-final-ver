import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkpointDatabase, DB_PATH, UPLOADS_DIR } from './db.ts';
import { quotesRouter } from './routes/quotes.ts';
import { filamentsRouter } from './routes/filaments.ts';
import { printersRouter } from './routes/printers.ts';
import { extractLinkRouter } from './routes/extractLink.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..', '..');
const DIST_DIR = path.join(PROJECT_ROOT, 'dist');

const PORT = Number(process.env.PORT) || 3001;
const app = express();

app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'calc3d-api', timestamp: new Date().toISOString() });
});

app.get('/api/backup', (_req, res) => {
  if (!fs.existsSync(DB_PATH)) {
    res.status(404).json({ error: 'Banco de dados ainda não encontrado.' });
    return;
  }
  checkpointDatabase();
  const dateStamp = new Date().toISOString().slice(0, 10);
  res.download(DB_PATH, `calc3d-backup-${dateStamp}.db`);
});

app.use('/api/quotes', quotesRouter);
app.use('/api/filaments', filamentsRouter);
app.use('/api/printers', printersRouter);
app.use('/api/extract-link', extractLinkRouter);

// Production mode: serve compiled Vite frontend from dist/ when available
if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[Calc3D] Servidor rodando em http://localhost:${PORT}`);
});
