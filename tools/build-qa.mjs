import { spawnSync } from 'node:child_process';
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
for (const args of [['node_modules/vite/bin/vite.js', 'build', '--outDir', 'dist-qa'], ['tools/prune-release-voices.mjs', 'dist-qa']]) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
await copyFile(new URL('../qa/embedded-host.html', import.meta.url), new URL('../dist-qa/qa-frame.html', import.meta.url));
console.log('QA-only embedded viewport host added; it is not part of either release build.');
