import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

// A read-only loopback preview. No browser state, cookies, headers or query data
// are logged. The byte count is the uncompressed response body, not a production
// CDN transfer estimate. no-store makes cold-load tests reproducible.
export function createQaServer(directory, record = () => {}, { failFirst, delayFirst } = {}) {
  const root = path.resolve(directory), prefix = root + path.sep;
  let faultsLeft = Math.max(0, Math.min(3, Number(failFirst?.attempts) || 0));
  let delaysLeft = Math.max(0, Math.min(3, Number(delayFirst?.attempts) || 0));
  const delayMs = Math.max(0, Math.min(5000, Number(delayFirst?.milliseconds) || 0));
  return http.createServer(async (request, response) => {
    const start = performance.now(); let resource = '/', sizeBytes = 0;
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    const fail = status => { response.writeHead(status, { ...headers, 'Content-Length': '0' }); response.end(); };
    response.on('close', () => record({ at: new Date().toISOString(), method: request.method, path: resource, status: response.statusCode, completed: response.writableFinished, bodyBytes: response.writableFinished ? sizeBytes : null, milliseconds: Math.round(performance.now() - start) }));
    if (!['GET', 'HEAD'].includes(request.method)) { request.resume(); fail(405); return; }
    try { resource = decodeURIComponent(new URL(request.url, 'http://loopback.invalid').pathname); }
    catch { fail(400); return; }
    if (resource.includes('\0')) { fail(400); return; }
    const file = path.resolve(root, '.' + (resource.endsWith('/') ? resource + 'index.html' : resource));
    if (file !== root && !file.startsWith(prefix)) { fail(403); return; }
    // Explicit fault injection belongs only to this local QA server, never the
    // shipped game. It exercises recovery using a genuine failed HTTP request.
    if (faultsLeft > 0 && resource === failFirst?.path && request.method === 'GET') { faultsLeft--; fail(503); return; }
    if (delaysLeft > 0 && resource === delayFirst?.path && request.method === 'GET') {
      delaysLeft--; await new Promise(resolve => setTimeout(resolve, delayMs));
      if (response.destroyed) return;
    }
    let stat;
    try { stat = await fs.promises.stat(file); } catch { fail(404); return; }
    if (!stat.isFile()) { fail(404); return; }
    sizeBytes = request.method === 'HEAD' ? 0 : stat.size;
    response.writeHead(200, { ...headers, 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': String(stat.size) });
    if (request.method === 'HEAD') { response.end(); return; }
    const stream = fs.createReadStream(file);
    stream.on('error', () => response.destroy()); stream.pipe(response);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
  const folder = option('--directory', 'dist-qa'), port = Number(option('--port', '8800')), logName = option('--log-name', 'qa-load');
  const faultAttempts = Number(option('--fault-rifle-loads', '0'));
  const voiceFaults = Number(option('--fault-voice-loads', '0')), voiceDelays = Number(option('--delay-voice-loads', '0'));
  const voiceDelayMs = Number(option('--delay-voice-ms', '0'));
  if (!['dist-qa', 'dist', 'dist-crazygames'].includes(folder) || !Number.isInteger(port) || port < 1024 || port > 65535 || !/^[a-z0-9-]{1,70}$/.test(logName)) throw new Error('Invalid scoped QA server arguments');
  if (!Number.isInteger(faultAttempts) || faultAttempts < 0 || faultAttempts > 3) throw new Error('Invalid bounded fault count');
  if (![voiceFaults, voiceDelays].every(n => Number.isInteger(n) && n >= 0 && n <= 3) || !Number.isInteger(voiceDelayMs) || voiceDelayMs < 0 || voiceDelayMs > 5000) throw new Error('Invalid bounded voice fault');
  if (faultAttempts && (voiceFaults || voiceDelays)) throw new Error('Run model and voice faults separately');
  const project = fileURLToPath(new URL('../', import.meta.url));
  const directory = path.join(project, folder), log = path.join(project, 'artifacts', logName + '.jsonl');
  if (!fs.existsSync(path.join(directory, 'index.html'))) throw new Error('Build the selected release first');
  let voicePath;
  if (voiceFaults || voiceDelays) {
    const key = option('--voice-key', 'en/garden.intro.0');
    const clip = JSON.parse(fs.readFileSync(path.join(directory, 'assets/voices/manifest.json'), 'utf8')).clips[key];
    if (!clip || !/^[a-z0-9.-]+\.mp3$/.test(clip.file)) throw new Error('Choose a selected voice clip');
    voicePath = '/assets/voices/' + clip.file;
  }
  fs.mkdirSync(path.dirname(log), { recursive: true });
  const server = createQaServer(directory, item => fs.appendFileSync(log, JSON.stringify(item) + '\n'), {
    failFirst: { path: voicePath || '/assets/models/space/weapon_rifle.glb', attempts: voiceFaults || faultAttempts },
    delayFirst: { path: voicePath, attempts: voiceDelays, milliseconds: voiceDelayMs },
  });
  server.listen(port, '127.0.0.1', () => console.log(`QA preview on http://127.0.0.1:${port}/; body-size log: ${log}`));
}
