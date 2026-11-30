import express from 'express';
import type { ErrorRequestHandler } from 'express';
import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isRecord, parseDemoRecord, parseDraft, parseSelection, shortage } from '../shared/domain.ts';
import type { DemoRecord, Selection } from '../shared/domain.ts';
import { ComplaintStore } from './store.ts';

const demoFile = new URL('../data/entitlements.json', import.meta.url);
const display = fileURLToPath(new URL('../dist/', import.meta.url));
const defaultFile = fileURLToPath(new URL('../data/runtime/complaints.json', import.meta.url));
const requestKey = (value: unknown) =>
  typeof value === 'string' && /^[0-9a-f]{32}$/i.test(value) ? value.toLowerCase() : null;

async function readDemoRecords(): Promise<DemoRecord[]> {
  const catalog: unknown = JSON.parse(await readFile(demoFile, 'utf8'));
  if (!isRecord(catalog) || !Array.isArray(catalog.records)) throw new Error('Invalid demo catalog');
  return catalog.records.map((record: unknown) => {
    const parsed = parseDemoRecord(record);
    if (!parsed) throw new Error('Invalid demo entitlement record');
    return parsed;
  });
}

export async function createApp(storageFile = defaultFile) {
  const records = await readDemoRecords();
  const store = new ComplaintStore(storageFile);
  await store.initialize();
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (_request, response, next) => {
    response.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    next();
  });
  app.use('/api', express.json({ limit: '8kb' }));

  const find = (selection: Selection) => records.find(record =>
    record.state === selection.state && record.district === selection.district
    && record.card === selection.card && record.commodity === selection.commodity);

  app.get(['/health', '/api/health'], (_request, response) => {
    response.json({ status: 'ok', demonstration: true });
  });

  app.get('/api/entitlements', (request, response) => {
    const selection = parseSelection(request.query);
    if (!selection) return response.status(400).json({ error: 'INVALID_SELECTION' });
    const record = find(selection);
    if (!record) return response.status(404).json({ error: 'NO_DEMO_RECORD' });
    return response.json(record);
  });

  app.post('/api/complaints', async (request, response) => {
    if (request.get('Content-Type') && !request.is('application/json')) {
      return response.status(415).json({ error: 'UNSUPPORTED_MEDIA_TYPE' });
    }
    const body: unknown = request.body;
    if (!isRecord(body) || body.confirmed !== true) {
      return response.status(400).json({ error: 'CONFIRMATION_REQUIRED' });
    }
    const draft = parseDraft(body.draft);
    const requestId = requestKey(body.requestId);
    if (!draft || !requestId) {
      return response.status(400).json({ error: 'INVALID_COMPLAINT' });
    }
    const record = find(draft);
    if (!record || shortage(record.demoKg, draft.receivedKg) === 0) {
      return response.status(422).json({ error: 'NO_DEMO_SHORTAGE' });
    }

    const result = await store.save({ draft, requestId, confirmed: true }, record);
    if ('conflict' in result) return response.status(409).json({ error: 'REQUEST_CONFLICT' });
    return response.status(result.created ? 201 : 200).json(result.complaint);
  });

  app.get('/api/complaints/receipt', async (request, response) => {
    const requestId = requestKey(request.get('X-Demo-Receipt'));
    if (!requestId) return response.status(400).json({ error: 'INVALID_RECEIPT_ID' });
    const receipt = await store.receipt(requestId);
    if (!receipt) return response.status(404).json({ error: 'RECEIPT_NOT_FOUND' });
    return response.json(receipt);
  });

  app.use('/api', (_request, response) => response.status(404).json({ error: 'NOT_FOUND' }));
  app.use(express.static(display, { index: 'index.html', dotfiles: 'deny' }));

  const handleError: ErrorRequestHandler = (error, _request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.status === 400) return response.status(400).json({ error: 'INVALID_JSON' });
    if (error.status === 413) return response.status(413).json({ error: 'PAYLOAD_TOO_LARGE' });
    if (error.status === 415) return response.status(415).json({ error: 'UNSUPPORTED_MEDIA_TYPE' });
    console.error('RationSaathi API error:', error);
    response.status(500).json({ error: 'SERVER_ERROR' });
  };
  app.use(handleError);
  return app;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dev = process.argv.includes('--dev');
  if (!dev) {
    await access(resolve(display, 'index.html')).catch(() => {
      throw new Error('RationSaathi frontend build is missing. Run npm run build before npm start.');
    });
  }
  const port = dev ? 3001 : Number(process.env.PORT || 3000);
  const storage = process.env.DATA_DIR ? resolve(process.env.DATA_DIR, 'complaints.json') : defaultFile;
  const app = await createApp(storage);
  const server = app.listen(port, '0.0.0.0', () => console.log('RationSaathi is listening on port ' + port));
  const stop = () => server.close();
  process.once('SIGTERM', stop);
  process.once('SIGINT', stop);
}
