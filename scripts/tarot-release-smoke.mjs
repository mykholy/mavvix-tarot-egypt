import {pathToFileURL} from 'node:url';

export const checks = [
  ...['ar', 'en'].flatMap(locale => [
    '', '/shop', '/sessions', '/track', '/account', '/contact', '/privacy', '/terms', '/admin',
  ].map(path => ({path: '/' + locale + '/tarot-egypt' + path, type: 'text/html'}))),
  {path: '/sitemap.xml', type: 'xml'},
];

export function validateOrigin(value, {allowLoopback = false} = {}) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash ||
      (url.protocol !== 'https:' && !(allowLoopback && loopback && url.protocol === 'http:'))) {
    throw new Error('Supply only the HTTPS origin (no credentials, path, query or fragment).');
  }
  return url.origin;
}

export async function smoke(value, options = {}) {
  const origin = validateOrigin(value, options);
  const results = [];
  for (const check of checks) {
    try {
      const response = await fetch(origin + check.path, {
        method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(10000),
        headers: {Accept: check.type === 'xml' ? 'application/xml,text/xml' : 'text/html'},
      });
      const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      const typeOK = check.type === 'xml' ? ['application/xml', 'text/xml'].includes(type) : type === check.type;
      await response.body?.cancel();
      results.push({path: check.path, status: response.status, type, ok: response.status === 200 && typeOK});
    } catch {
      results.push({path: check.path, status: null, type: '', ok: false});
    }
  }
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const results = await smoke(process.argv[2] ?? '');
    for (const result of results) console.log((result.ok ? 'PASS' : 'FAIL') + ' ' + result.path + ' ' + (result.status ?? 'network error') + ' ' + result.type);
    const failures = results.filter(result => !result.ok).length;
    console.log((results.length - failures) + '/' + results.length + ' HTTP checks passed. No authenticated or write operations performed.');
    process.exitCode = failures ? 1 : 0;
  } catch {
    console.error('Usage: node scripts/tarot-release-smoke.mjs https://your-store.example.com');
    process.exitCode = 1;
  }
}
