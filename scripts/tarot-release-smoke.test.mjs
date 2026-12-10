import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {checks, smoke, validateOrigin} from './tarot-release-smoke.mjs';

test('rejects credentials, paths, query, fragment and insecure production origins', () => {
  for (const origin of ['http://example.com', 'https://a:b@example.com', 'https://example.com/admin', 'https://example.com/?token=x', 'https://example.com/#secret', 'http://127.0.0.1']) {
    assert.throws(() => validateOrigin(origin));
  }
  assert.equal(validateOrigin('https://example.com/'), 'https://example.com');
});

test('HTTP smoke checks every route, never posts credentials or follows redirects', async () => {
  const seen = [];
  const server = createServer((req, res) => {
    seen.push([req.method, req.url, req.headers.cookie, req.headers.authorization]);
    if (req.url === '/ar/tarot-egypt/shop') {res.writeHead(302, {Location: '/unexpected'}).end(); return;}
    if (req.url === '/en/tarot-egypt/contact') {res.writeHead(200, {'Content-Type':'application/json'}).end('{}'); return;}
    if (req.url === '/en/tarot-egypt/terms') {res.writeHead(503).end(); return;}
    res.writeHead(200, {'Content-Type':req.url === '/sitemap.xml' ? 'application/xml' : 'text/html; charset=utf-8'}).end('fixture');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const results = await smoke('http://127.0.0.1:' + server.address().port, {allowLoopback:true});
    assert.deepEqual(results.filter(r => !r.ok).map(r => r.path), ['/ar/tarot-egypt/shop','/en/tarot-egypt/contact','/en/tarot-egypt/terms']);
    assert.equal(results.length, checks.length);
    assert.equal(seen.length, checks.length);
    assert.ok(seen.every(([method,path,cookie,authorization]) => method === 'GET' && path !== '/unexpected' && !cookie && !authorization));
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
