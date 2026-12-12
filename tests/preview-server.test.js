import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createQaServer } from '../tools/serve-qa.mjs';

test('QA preview measures response bodies, avoids cached responses and rejects traversal or writes', async () => {
  const logs = [], server = createQaServer(fileURLToPath(new URL('./fixtures/preview', import.meta.url)), item => logs.push(item));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const response = await fetch(base + '/?unlogged=1'), body = await response.text();
    assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.match(response.headers.get('content-type'), /^text\/html/);
    assert.ok(body.includes('Read-only preview test.'));
    const head = await fetch(base + '/', { method: 'HEAD' });
    assert.equal(await head.text(), '');
    assert.equal((await fetch(base + '/missing')).status, 404);
    assert.equal((await fetch(base + '/%2e%2e%2foutside')).status, 403);
    assert.equal((await fetch(base + '/', { method: 'POST', body: 'not stored' })).status, 405);
    assert.equal(logs[0].path, '/'); assert.equal(logs[0].bodyBytes, Buffer.byteLength(body));
    assert.ok(logs[0].completed); assert.equal(logs.find(item => item.method === 'HEAD').bodyBytes, 0);
    assert.ok(logs.every(item => !JSON.stringify(item).includes('unlogged')));
  } finally {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});

test('explicit QA network faults are bounded and a normal retry succeeds', async () => {
  const logs = [], server = createQaServer(fileURLToPath(new URL('./fixtures/preview', import.meta.url)), item => logs.push(item), { failFirst: { path: '/index.html', attempts: 2 } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await fetch(base + '/index.html')).status, 503);
    assert.equal((await fetch(base + '/index.html')).status, 503);
    const recovered = await fetch(base + '/index.html');
    assert.equal(recovered.status, 200);
    assert.match(await recovered.text(), /Read-only preview test/);
    assert.deepEqual(logs.map(item => item.status), [503, 503, 200]);
  } finally {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});

test('an explicit delayed QA response can be cancelled and the following request succeeds', async () => {
  const logs = [], server = createQaServer(fileURLToPath(new URL('./fixtures/preview', import.meta.url)), item => logs.push(item), { delayFirst: { path: '/index.html', attempts: 1, milliseconds: 60 } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const abort = new AbortController();
    const pending = fetch(base + '/index.html', { signal: abort.signal });
    const aborted = assert.rejects(pending, /abort/i);
    await new Promise(resolve => setTimeout(resolve, 25)); abort.abort(); await aborted;
    assert.equal((await fetch(base + '/index.html')).status, 200);
  } finally {
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  }
});
