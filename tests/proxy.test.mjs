import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import handler, { isAllowedCorsBypassUrl } from '../api/proxy.js';

test('only required HTTPS destinations on standard ports', () => {
  for (const url of ['https://i.ytimg.com/a', 'https://rr1---sn-test.googlevideo.com/videoplayback']) assert.equal(isAllowedCorsBypassUrl(new URL(url)), true);
  for (const url of ['https://example.com', 'http://i.ytimg.com/a', 'https://i.ytimg.com:444/a', 'https://u:p@i.ytimg.com/a', 'https://i.ytimg.com.evil.example/a', 'https://127.0.0.1/a']) assert.equal(isAllowedCorsBypassUrl(new URL(url)), false);
});

test('rejects redirect before requesting forbidden destination', async () => {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push(url);
    assert.equal(options.redirect, 'manual');
    return new Response(null, { status: 302, headers: { location: 'https://127.0.0.1/private' } });
  };
  try {
    const req = { url: '/cors-bypass/' + encodeURIComponent('https://i.ytimg.com/a'), method: 'GET', headers: {} };
    const res = new EventEmitter();
    res.setHeader = () => {};
    res.end = () => {};
    await handler(req, res);
    assert.equal(res.statusCode, 403);
    assert.equal(calls.length, 1);
  } finally { globalThis.fetch = original; }
});
