export function forbiddenReleaseFiles(files, buildName) {
  return files.filter(file => {
    const name = file.replaceAll('\\', '/');
    if (/(^|\/)\.env(?:\.|$)|\.map$|(^|\/)\.production\.lock$|\.pending\.json$/i.test(name)) return true;
    if (name === 'qa-frame.html') return buildName !== 'dist-qa';
    return buildName === 'dist-crazygames' && /^(?:voice-samples(?:\.html|\.js)|voice-sample-data\.js|voice-review\.json|qa-guide\.html)$/.test(name);
  });
}

export const developmentPagesToOmit = buildName => buildName === 'dist-crazygames' ? ['voice-samples.html', 'voice-samples.js', 'voice-sample-data.js', 'voice-review.json', 'qa-guide.html'] : [];

export const requiredLegalNotices = ['third-party-notices.txt', 'assets/models/space/License.txt', 'assets/models/modular/License.txt', 'assets/models/quaternius/License.txt'];
