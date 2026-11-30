import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { shortage } from '../shared/domain.ts';
import type { Complaint, DemoRecord, SaveRequest } from '../shared/domain.ts';

type Stored = { requestId: string; complaint: Complaint };
type SaveResult = { complaint: Complaint; created: boolean } | { conflict: true };

export class ComplaintStore {
  private pending: Promise<unknown> = Promise.resolve();
  private file: string;

  constructor(file: string) {
    this.file = file;
  }

  async initialize() {
    await mkdir(dirname(this.file), { recursive: true });
    try {
      await writeFile(this.file, '[]\n', { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
    await this.read();
  }

  private async read(): Promise<Stored[]> {
    const stored: unknown = JSON.parse(await readFile(this.file, 'utf8'));
    if (!Array.isArray(stored)) throw new Error('Complaint store is not a JSON array');
    return stored;
  }

  async receipt(requestId: string) {
    const saved = (await this.read()).find(row => row.requestId.toLowerCase() === requestId);
    if (!saved) return null;
    const { reference, demonstration, submittedToGovernment } = saved.complaint;
    return { reference, demonstration, submittedToGovernment };
  }

  save(request: SaveRequest, record: DemoRecord): Promise<SaveResult> {
    // Keep the read, reference allocation and write in one serialized operation.
    const operation = this.pending.then(() => this.append(request, record));
    this.pending = operation.catch(() => undefined);
    return operation;
  }

  private async append(request: SaveRequest, record: DemoRecord): Promise<SaveResult> {
    const rows = await this.read();
    const previous = rows.find(row => row.requestId.toLowerCase() === request.requestId);
    if (previous) {
      const { state, district, card, commodity, category, receivedKg, claimedKg } = previous.complaint;
      const original = { state, district, card, commodity, category, receivedKg, claimedKg };
      if (JSON.stringify(original) !== JSON.stringify(request.draft)) return { conflict: true };
      return { complaint: previous.complaint, created: false };
    }

    const last = rows.reduce((maximum, { complaint }) => {
      const suffix = Number(complaint.reference.slice(5));
      return Number.isSafeInteger(suffix) ? Math.max(maximum, suffix) : maximum;
    }, 1041);
    const complaint: Complaint = {
      ...request.draft, confirmed: true, demonstration: true, submittedToGovernment: false,
      demoKg: record.demoKg, shortageKg: shortage(record.demoKg, request.draft.receivedKg),
      reference: 'DEMO-' + (last + 1), createdAt: new Date().toISOString(),
    };
    rows.push({ requestId: request.requestId, complaint });

    const temporaryFile = this.file + '.' + randomUUID() + '.tmp';
    try {
      await writeFile(temporaryFile, JSON.stringify(rows, null, 2) + '\n', { mode: 0o600 });
      await rename(temporaryFile, this.file);
    } finally {
      await rm(temporaryFile, { force: true });
    }
    return { complaint, created: true };
  }
}
