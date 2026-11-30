import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../server/index.ts';

test('validates and serializes demo complaints, with idempotent retries', async context => {
  const directory = await mkdtemp(join(tmpdir(), 'rationsaathi-test-'));
  const path = join(directory, 'complaints.json');
  const app = await createApp(path);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(async () => {
    await new Promise<void>((done, reject) => server.close(error => error ? reject(error) : done()));
    await rm(path, { force: true });
    await rmdir(directory);
  });
  const address = server.address();
  assert(address && typeof address === 'object');
  const base = 'http://127.0.0.1:' + address.port;
  const lookup = (inputs: Record<string, string>) => fetch(base + '/api/entitlements?' + new URLSearchParams(inputs));
  const receipt = (key: string) => fetch(base + '/api/complaints/receipt', { headers: { 'X-Demo-Receipt': key } });
  const submit = (payload: unknown) => fetch(base + '/api/complaints', {
    method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' },
  });
  const selection = { state: 'Karnataka', district: 'Bengaluru Urban', card: 'PHH', commodity: 'rice' };
  const draft = { ...selection, category: 'shortage', receivedKg: 2, claimedKg: 5 };
  const requestId = 'ab12'.repeat(8);
  const request = { requestId, confirmed: true, draft };

  const health = await fetch(base + '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await health.json(), { status: 'ok', demonstration: true });
  const healthAlias = await fetch(base + '/health');
  assert.equal(healthAlias.status, 200);
  assert.deepEqual(await healthAlias.json(), { status: 'ok', demonstration: true });
  const missing = await fetch(base + '/api/unknown');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'NOT_FOUND' });
  assert.equal((await lookup({ ...selection, district: 'Unknown' })).status, 400);
  assert.equal((await lookup({ state: 'Tamil Nadu', district: 'Chennai', card: 'AAY', commodity: 'rice' })).status, 404);
  const response = await lookup(selection);
  assert.deepEqual(await response.json(), { ...selection, demonstration: true, demoKg: 5 });
  for (const [state, district] of [['Karnataka', 'Mysuru'], ['Tamil Nadu', 'Chennai'], ['Telangana', 'Hyderabad'], ['Uttar Pradesh', 'Lucknow']]) {
    const demo = await lookup({ ...selection, state, district });
    assert.equal(demo.status, 200);
    assert.equal((await demo.json()).demonstration, true);
  }
  assert.equal((await submit({ ...request, confirmed: false })).status, 400);
  assert.equal((await submit({ ...request, draft: { ...draft, state: undefined } })).status, 400);
  assert.equal((await submit({ ...request, draft: { ...draft, receivedKg: -2 } })).status, 400);
  assert.equal((await submit({ ...request, draft: { ...draft, receivedKg: 2.555 } })).status, 400);
  assert.equal((await submit({ ...request, draft: { ...draft, claimedKg: 101 } })).status, 400);
  assert.equal((await submit({ ...request, draft: { ...draft, receivedKg: '2' } })).status, 400);
  assert.equal((await submit({ ...request, draft: { ...draft, receivedKg: 5, claimedKg: 6 } })).status, 422);
  const badBodies = [
    ['application/json', '{', 400, 'INVALID_JSON'],
    ['application/json', JSON.stringify({ padding: 'x'.repeat(8192) }), 413, 'PAYLOAD_TOO_LARGE'],
    ['application/json; charset=latin1', '{}', 415, 'UNSUPPORTED_MEDIA_TYPE'],
    ['text/plain', '{}', 415, 'UNSUPPORTED_MEDIA_TYPE'],
  ] as const;
  for (const [type, body, status, error] of badBodies) {
    const bad = await fetch(base + '/api/complaints', { method: 'POST', body, headers: { 'Content-Type': type } });
    assert.equal(bad.status, status, type);
    assert.deepEqual(await bad.json(), { error });
  }
  assert.equal((await fetch(base + '/api/complaints/receipt')).status, 400);
  assert.equal((await receipt('DEMO-1042')).status, 400);
  assert.equal((await receipt(requestId)).status, 404);
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), []);

  const [first, second] = await Promise.all([submit(request), submit({ ...request, requestId: '2'.repeat(32) })]);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const [a, b] = await Promise.all([first.json(), second.json()]);
  assert.deepEqual(new Set([a.reference, b.reference]), new Set(['DEMO-1042', 'DEMO-1043']));
  assert.equal(a.shortageKg, 3);
  assert.equal(a.submittedToGovernment, false);

  const savedReceipt = await receipt(requestId.toUpperCase());
  assert.equal(savedReceipt.status, 200);
  assert.equal(savedReceipt.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await savedReceipt.json(), {
    reference: a.reference, demonstration: true, submittedToGovernment: false,
  });
  const retried = await submit({ ...request, requestId: requestId.toUpperCase() });
  assert.equal(retried.status, 200);
  assert.equal((await retried.json()).reference, a.reference);
  assert.equal((await submit({ ...request, draft: { ...draft, receivedKg: 1 } })).status, 409);
  const rows = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(rows.length, 2);
  const oldRow = rows.find((row: { requestId: string }) => row.requestId === requestId);
  oldRow.requestId = requestId.toUpperCase();
  await writeFile(path, JSON.stringify(rows));
  assert.equal((await receipt(requestId)).status, 200);
  assert.equal((await submit(request)).status, 200);
  assert.equal(JSON.parse(await readFile(path, 'utf8')).length, 2);
});
