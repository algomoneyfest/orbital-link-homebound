import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { CHAPTERS } from '../src/campaign.js';
import { voiceInventory } from '../src/voice-inventory.js';
import { forbiddenReleaseFiles, requiredLegalNotices } from '../src/release-content.js';

const root = path.resolve(process.argv[2] || 'dist');
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(file));
    else if (entry.isFile()) files.push({ path: path.relative(root, file).replaceAll('\\', '/'), bytes: (await stat(file)).size });
  }
  return files;
}
const files = await walk(root), manifest = JSON.parse(await readFile(path.join(root, 'assets/voices/manifest.json'), 'utf8'));
const locales = ['en', 'es', 'pt', 'fr', 'de', 'it'], issues = [...voiceInventory(manifest).issues], voices = {};
for (const notice of requiredLegalNotices) if (!files.some(file => file.path === notice && file.bytes > 100)) issues.push(`Missing runtime copyright notice: ${notice}`);
for (const locale of locales) {
  const clips = CHAPTERS.flatMap(chapter => [...chapter.intro, ...chapter.outro]).map(line => {
    const key = `${locale}/${line.id}`, clip = manifest.clips[key];
    if (!clip || clip.text !== line.text[locale]) issues.push(`Missing or out-of-date dialogue: ${key}`);
    if (clip && !files.some(file => file.path === `assets/voices/${clip.file}` && file.bytes === clip.bytes)) issues.push(`Missing or wrong-size audio: ${key}`);
    return clip;
  }).filter(Boolean);
  voices[locale] = { clips: clips.length, bytes: clips.reduce((a, c) => a + c.bytes, 0), narrationSeconds: +clips.reduce((a, c) => a + c.seconds, 0).toFixed(3) };
}
const totalBytes = files.reduce((a, f) => a + f.bytes, 0);
const nonVoiceBytes = files.filter(f => !f.path.endsWith('.mp3')).reduce((a, f) => a + f.bytes, 0);
const selected = new Set(Object.values(manifest.clips).map(c => `assets/voices/${c.file}`));
const clipsByPath = new Map(Object.values(manifest.clips).map(c => [`assets/voices/${c.file}`, c]));
const unselectedAudio = files.filter(f => f.path.endsWith('.mp3') && !selected.has(f.path));
if (unselectedAudio.length) issues.push('Superseded voice takes are still packaged');
for (const file of forbiddenReleaseFiles(files.map(file => file.path), path.basename(root))) issues.push(`Development-only or sensitive file was packaged: ${file}`);
const checksum = bytes => createHash('sha256').update(bytes).digest('hex');
let verifiedVoiceCopies = 0;
for (const file of selected) {
  if (!/^assets\/voices\/[\w.-]+\.mp3$/.test(file)) { issues.push(`Unsafe voice path: ${file}`); continue; }
  try {
    const [built, source] = await Promise.all([readFile(path.join(root, file)), readFile(path.resolve('public', file))]);
    if (checksum(built) !== checksum(source)) issues.push(`Voice differs from selected source: ${file}`);
    else if (checksum(built) !== clipsByPath.get(file)?.audioSha256) issues.push(`Audio fingerprint differs from manifest: ${file}`);
    else verifiedVoiceCopies++;
  } catch { issues.push(`Cannot compare voice with selected source: ${file}`); }
}
const release = JSON.parse(await readFile(path.join(root, 'release.json'), 'utf8'));
const packageInfo = JSON.parse(await readFile('package.json', 'utf8'));
if (release.version !== packageInfo.version) issues.push('Release marker has a stale version');
if (release.chapters !== CHAPTERS.length) issues.push('Release marker has a stale chapter count');
const inventory = [];
for (const file of files.sort((a, b) => a.path.localeCompare(b.path))) inventory.push({ ...file, sha256: checksum(await readFile(path.join(root, file.path))) });
await writeFile(`artifacts/release-inventory-${path.basename(root)}.json`, JSON.stringify({ checkedAt: new Date().toISOString(), version: release.version, files: inventory }, null, 2) + '\n');
const report = { checkedAt: new Date().toISOString(), directory: path.basename(root), version: release.version, chapters: CHAPTERS.length, fileCount: files.length, totalBytes, totalDecimalMB: +(totalBytes / 1e6).toFixed(3), nonVoiceBytes, nonVoiceDecimalMB: +(nonVoiceBytes / 1e6).toFixed(3), initialLoadNote: 'Non-voice total is a conservative upper bound for locally bundled non-voice assets, not a measured network waterfall. Dialogue is loaded on demand. External SDK bytes are not included.', crazyGamesLimits: { totalBytes: 250000000, files: 1500, initialBytes: 50000000, mobileHomepageInitialBytes: 20000000 }, voices, verifiedVoiceCopies, unusedRetakeFiles: unselectedAudio.length, unusedRetakeBytes: unselectedAudio.reduce((a, f) => a + f.bytes, 0), issues };
if (totalBytes > 250000000 || files.length > 1500) issues.push('Package exceeds a CrazyGames upload limit');
await writeFile(`artifacts/release-audit-${path.basename(root)}.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (issues.length) process.exitCode = 1;
