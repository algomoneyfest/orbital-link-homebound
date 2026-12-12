import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import config from '../vite.config.js';

test('new voice files are served immediately even if a Windows watcher misses their add event', async () => {
  const parent = await realpath(tmpdir());
  const root = await mkdtemp(path.join(parent, 'homebound-voice-test-'));
  let server;
  try {
    await mkdir(path.join(root, 'public', 'assets', 'voices'), {recursive:true});
    await writeFile(path.join(root, 'index.html'), '<h1>Not an audio file</h1>');
    server = await createServer({...config, root, configFile:false, logLevel:'silent', server:{...config.server,host:'127.0.0.1',port:0,strictPort:false}});
    await server.listen();
    // Deliberately reproduce a missing event, rather than waiting longer and
    // hoping that a loaded machine will finish attaching every watcher.
    await server.watcher.close();
    const url = `http://127.0.0.1:${server.httpServer.address().port}/assets/voices/new-take.mp3`;
    await writeFile(path.join(root, 'public', 'assets', 'voices', 'new-take.mp3'), Buffer.from('ID3-local-test'));
    const response=await fetch(url);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),/^audio\/mpeg/,'new takes must not return index.html');
    assert.equal(await response.text(),'ID3-local-test');
    const head=await fetch(url,{method:'HEAD'});
    assert.equal(head.status,200);
    assert.equal(head.headers.get('content-length'),'14');
    assert.equal(await head.text(),'');
    const missing=await fetch(url.replace('new-take.mp3','missing.mp3'));
    assert.equal(missing.status,404,'missing voice is not a successful HTML response');
    assert.deepEqual(config.plugins[0].hotUpdate({file:path.join(root,'public','assets','voices','new-take.mp3')}),[],'audio production must not invalidate a playtest');
  } finally {
    await server?.close();
    const resolved=await realpath(root);
    if(path.dirname(resolved)!==parent || !path.basename(resolved).startsWith('homebound-voice-test-'))throw new Error('Refusing unsafe test cleanup');
    await rm(resolved,{recursive:true,force:true});
  }
});
