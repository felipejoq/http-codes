import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, get } from 'node:http';
import { after, test } from 'node:test';

process.env.ASTRO_NODE_AUTOSTART = 'disabled';
const { handler } = await import('../dist/server/entry.mjs');
const server = createServer(handler);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
after(() => server.close());
const origin = `http://127.0.0.1:${server.address().port}`;
const request = (path, options) => fetch(origin + path, { redirect: 'manual', ...options });

test('the sitemap links to the home page, docs, catalog and every code page', async () => {
  const sitemap = await (await request('/sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
  for (const path of ['/', '/docs', '/codes', '/codes/200', '/codes/404', '/codes/599']) {
    assert.ok(paths.includes(path), path);
  }
  for (const path of paths) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), /<h1\b/, path);
  }
  assert.equal((await request('/missing')).status, 404);
});

test('each documented status is served, including informational and empty responses', async () => {
  const catalog = await (await request('/codes')).text();
  const codes = new Set([...catalog.matchAll(/href="\/codes\/(\d+)"/g)].map(match => Number(match[1])));
  assert.ok(codes.size >= 69);
  for (const code of codes) {
    // Use HTTP directly so the client does not follow redirects or intercept 407.
    const [response] = await once(get(origin + '/http/' + code, { headers: { 'X-Real-IP': '192.0.2.2' } }), 'response');
    let body = '';
    response.setEncoding('utf8');
    for await (const chunk of response) body += chunk;
    assert.equal(response.statusCode, code < 200 ? 200 : code, String(code));
    if (code < 200) assert.equal(response.headers['x-original-status'], String(code));
    if ([204, 205, 304, 444, 499].includes(code)) assert.equal(body, '');
    else if (code < 300 || code >= 400) assert.equal(JSON.parse(body).code, code);
  }
});

test('the API echoes the method and headers without allowing shared caching', async () => {
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    const response = await request('/http/404', { method, headers: { 'X-Example': 'hello' } });
    assert.equal(response.status, 404);
    const { request: echo } = await response.json();
    assert.equal(echo.method, method);
    assert.equal(echo.headers['x-example'], 'hello');
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('HEAD has no body and OPTIONS advertises cross-origin methods', async () => {
  const head = await request('/http/200', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const options = await request('/http/200', { method: 'OPTIONS' });
  assert.equal(options.headers.get('access-control-allow-origin'), '*');
  assert.match(options.headers.get('access-control-allow-methods'), /PATCH/);
});

test('redirects support both Location and the interactive JSON preview', async () => {
  const path = '/http/302?redirect_to=https%3A%2F%2Fexample.org%2F';
  const redirect = await request(path);
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('location'), 'https://example.org/');
  const preview = await request(path + '&no_redirect');
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get('x-original-status'), '302');
  assert.equal((await preview.json()).redirect.location, 'https://example.org/');
});

test('custom responses preserve body and headers and isolate browser content', async () => {
  const params = new URLSearchParams({
    body: 'Hello world', content_type: 'text/html',
    headers: JSON.stringify({
      'X-Example': 'ok',
      'Cache-Control': 'public',
      'Content-Security-Policy': "default-src 'self'",
      'Set-Cookie': 'example=1'
    })
  });
  const response = await request('/http/201?' + params);
  assert.equal(response.status, 201);
  assert.equal(await response.text(), 'Hello world');
  assert.equal(response.headers.get('content-type'), 'text/html');
  assert.equal(response.headers.get('x-example'), 'ok');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.match(response.headers.get('content-security-policy') ?? '', /\bsandbox\b/);
});

test('invalid codes, delay, retry and method hints are handled', async () => {
  assert.equal((await request('/http/999')).status, 400);
  const delayed = await request('/http/200?delay=10');
  assert.equal((await delayed.json()).delayMs, 10);
  const busy = await request('/http/503?retry_after=30');
  assert.equal(busy.headers.get('retry-after'), '30');
  const empty = await request('/http/304?body=ignored');
  assert.equal(empty.status, 304);
  assert.equal(await empty.text(), '');
  const methods = await request('/http/405?allow=GET');
  assert.equal(methods.headers.get('allow'), 'GET');
});

test('the 101st request from a single client gets a retry interval', async () => {
  const options = { headers: { 'X-Real-IP': '192.0.2.1' } };
  for (let i = 1; i <= 100; i++) {
    const response = await request('/http/204', options);
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('x-ratelimit-remaining'), String(100 - i));
  }
  const limited = await request('/http/204', options);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
});
