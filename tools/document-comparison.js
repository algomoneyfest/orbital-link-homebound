import { createHash } from 'node:crypto';

function insertedMatches(local, hosted, pattern) {
  const originals = new Map();
  for (const match of local.matchAll(pattern)) originals.set(match[0], (originals.get(match[0]) || 0) + 1);
  return [...hosted.matchAll(pattern)].filter(match => {
    const count = originals.get(match[0]) || 0;
    if (!count) return true;
    originals.set(match[0], count - 1); return false;
  });
}

// Hosting can insert its authentication/runtime script into an otherwise exact
// document. Report that separately from byte-identical assets, without storing
// the injected body or query parameters, which can contain temporary values.
export function compareHostedDocument(local, hosted, origin) {
  let prefix = 0, suffix = 0;
  while (prefix < Math.min(local.length, hosted.length) && local[prefix] === hosted[prefix]) prefix++;
  while (suffix < Math.min(local.length, hosted.length) - prefix && local.at(-suffix - 1) === hosted.at(-suffix - 1)) suffix++;
  const removed = local.slice(prefix, local.length - suffix), added = hosted.slice(prefix, hosted.length - suffix);
  // The character-level insertion can begin after a shared '<'. Parse complete
  // hosted tags, subtracting original tags, rather than a potentially cut tag.
  const scripts = insertedMatches(local, hosted, /<script\b([^>]*)>([\s\S]*?)<\/script>/gi).map(match => {
    const src = match[1].match(/\bsrc=["']([^"']+)["']/i)?.[1];
    let externalScript = null;
    if (src) { try { const url = new URL(src, origin); externalScript = `${url.origin}${url.pathname}`; } catch { externalScript = 'invalid-src'; } }
    return { externalScript, inlineCharacters: match[2].length, inlineSha256: createHash('sha256').update(match[2]).digest('hex') };
  });
  const scriptRefs = [...local.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map(match => match[0]);
  return { exact: local === hosted, sourcePreservedBySingleInsertion: removed.length === 0, removedSourceCharacters: removed.length, insertedCharacters: added.length, insertedTagNames: insertedMatches(local, hosted, /<([a-z][\w:-]*)\b[^>]*>/gi).map(match => match[1]), scripts, originalScriptReferencesPreserved: scriptRefs.every(reference => hosted.includes(reference)) };
}
