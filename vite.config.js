import { defineConfig } from 'vite';
import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
export default defineConfig({
  base: './',
  // Keep Vite's public-file index current when a new take is produced, without
  // reloading an active playtest. Ignoring the directory makes new MP3 URLs
  // incorrectly fall through to index.html until the server restarts.
  plugins: [{
    name: 'voice-production-without-page-reload',
    configureServer(server) {
      const voiceRoot = path.resolve(server.config.publicDir, 'assets', 'voices');
      // On busy Windows hosts a file can enter a second initial watcher scan
      // without an add event. Serve this one public media directory on demand
      // instead of relying on Vite's event-maintained public-file index.
      server.middlewares.use(async (request, response, next) => {
        if (!['GET', 'HEAD'].includes(request.method)) return next();
        let pathname;
        try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
        catch { return next(); }
        const match = /^\/assets\/voices\/([a-z0-9][a-z0-9._-]*\.mp3)$/i.exec(pathname);
        if (!match) return next();
        try {
          const [root, file] = await Promise.all([realpath(voiceRoot), realpath(path.join(voiceRoot, match[1]))]);
          if (path.dirname(file) !== root) { response.writeHead(403); response.end(); return; }
          const info = await stat(file);
          if (!info.isFile()) { response.writeHead(404); response.end(); return; }
          response.writeHead(200, { 'Content-Type':'audio/mpeg', 'Content-Length':String(info.size), 'Cache-Control':'no-cache', 'X-Content-Type-Options':'nosniff' });
          if (request.method === 'HEAD') { response.end(); return; }
          createReadStream(file).on('error', () => response.destroy()).pipe(response);
        } catch (error) {
          if (error.code === 'ENOENT') { response.writeHead(404); response.end(); }
          else next(error);
        }
      });
    },
    hotUpdate({file}) { if (file.replaceAll('\\', '/').includes('/public/assets/voices/')) return []; },
  }],
  build: { target: 'es2022', sourcemap: false },
});
