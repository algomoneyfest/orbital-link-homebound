import { readFile, readdir, unlink, realpath, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceInventory } from '../src/voice-inventory.js';
import { developmentPagesToOmit } from '../src/release-content.js';

// Remove superseded takes only from a known generated release directory.
// The source recordings in public/assets/voices are never removed.
const name = process.argv[2];
if (!['dist', 'dist-crazygames', 'dist-qa', 'dist-candidate'].includes(name)) throw new Error('Expected a known release directory');
const project = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const root = await realpath(path.join(project, name));
const voices = await realpath(path.join(root, 'assets', 'voices'));
if (path.relative(path.join(project, name), root) || path.relative(path.join(root, 'assets', 'voices'), voices)) throw new Error('Build or voice folder is redirected outside its expected generated path');
try {
  await access(path.join(project, 'public', 'assets', 'voices', '.production.lock'));
  throw new Error('Voice production is still writing the release selection. Wait for it to exit before packaging.');
} catch (error) { if (error.code !== 'ENOENT') throw error; }
const manifest = JSON.parse(await readFile(path.join(voices, 'manifest.json'), 'utf8'));
const inventory = voiceInventory(manifest);
if (inventory.issues.length) throw new Error('Voice release gate failed before any deletion:\n' + inventory.issues.join('\n'));
const selected = new Set(inventory.selected);
let removed = 0;
for (const entry of await readdir(voices, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.mp3') || selected.has(entry.name)) continue;
  const file = path.resolve(voices, entry.name);
  if (path.dirname(file) !== voices || !file.startsWith(root + path.sep)) throw new Error('Unsafe output path');
  await unlink(file);
  removed++;
}
let pages = 0;
for (const name of developmentPagesToOmit(path.basename(root))) {
  const file = path.resolve(root, name);
  if (path.dirname(file) !== root) throw new Error('Unsafe development page path');
  try { await unlink(file); pages++; } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
console.log(`Release keeps ${selected.size} selected voice files; omitted ${removed} superseded build copies and ${pages} development pages. Source files retained.`);
