import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LINE_AUTH_TTL_MS,
  buildLineAuthorizeUrl,
  decodeAuthRecord,
  decodePendingScore,
  encodeAuthRecord,
  encodePendingScore,
  isSignedState,
  parseLineCallback,
  randomToken,
  sanitizeReturnTo
} from '../line-auth-utils.js';

test('認可URLに必須パラメータとbot_promptが入る', () => {
  const url = new URL(buildLineAuthorizeUrl({
    channelId: '1234567890',
    redirectUri: 'https://junpeimay-games.web.app/line-callback.html',
    state: 'state-abc',
    nonce: 'nonce-xyz',
    botPrompt: 'aggressive'
  }));
  assert.equal(url.origin + url.pathname, 'https://access.line.me/oauth2/v2.1/authorize');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('client_id'), '1234567890');
  assert.equal(url.searchParams.get('scope'), 'profile openid');
  assert.equal(url.searchParams.get('state'), 'state-abc');
  assert.equal(url.searchParams.get('nonce'), 'nonce-xyz');
  assert.equal(url.searchParams.get('bot_prompt'), 'aggressive');
});

test('チャネルID未設定では認可URLを作らない', () => {
  assert.throws(() => buildLineAuthorizeUrl({
    channelId: '', redirectUri: 'https://example.com/', state: 's', nonce: 'n'
  }));
});

test('コールバック: 正常系はcodeを返す', () => {
  assert.deepEqual(parseLineCallback('?code=abc&state=s1', 's1'),
    { ok: true, code: 'abc', state: 's1', stateVerifiedLocally: true });
});

test('コールバック: state不一致は失敗', () => {
  assert.equal(parseLineCallback('?code=abc&state=evil', 's1').ok, false);
  assert.equal(parseLineCallback('?code=abc', 's1').ok, false);
});

test('コールバック: errorパラメータは失敗', () => {
  const result = parseLineCallback('?error=access_denied&error_description=nope', 's1');
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'nope');
});

test('pendingスコアの往復と不正値の棄却', () => {
  const raw = encodePendingScore({ game: 'snake', score: 120, returnTo: '/snake/' });
  assert.deepEqual(decodePendingScore(raw), { game: 'snake', score: 120, returnTo: '/snake/' });
  assert.equal(decodePendingScore('not json'), null);
  assert.equal(decodePendingScore('{"game":"snake","score":-1}'), null);
  assert.equal(decodePendingScore(null), null);
});

test('戻り先は同一オリジンのパスのみ許可（オープンリダイレクト防止）', () => {
  assert.equal(sanitizeReturnTo('/snake/'), '/snake/');
  assert.equal(sanitizeReturnTo('https://evil.example/'), '/');
  assert.equal(sanitizeReturnTo('//evil.example/'), '/');
  assert.equal(sanitizeReturnTo(undefined), '/');
});

test('randomTokenは指定バイト数の16進文字列', () => {
  const token = randomToken((n) => new Uint8Array(n).fill(0xab));
  assert.equal(token.length, 64);
  assert.match(token, /^[0-9a-f]+$/);
});

test('コールバック: 保存が失われてもstateを返しWorker検証に委ねる', () => {
  const result = parseLineCallback('?code=abc&state=signed.state', null);
  assert.deepEqual(result, {
    ok: true, code: 'abc', state: 'signed.state', stateVerifiedLocally: false
  });
  assert.equal(parseLineCallback('?code=abc', null).ok, false);
});

test('auth記録の往復・期限切れ・不正値の棄却', () => {
  const now = 1700000000000;
  const raw = encodeAuthRecord({
    state: 'signed.state', nonce: 'nonce-1',
    pending: { game: 'snake', score: 120, returnTo: '/snake/' }
  }, now);
  assert.deepEqual(decodeAuthRecord(raw, now + 1000), {
    state: 'signed.state', nonce: 'nonce-1',
    pending: { game: 'snake', score: 120, returnTo: '/snake/' }
  });
  assert.equal(decodeAuthRecord(raw, now + LINE_AUTH_TTL_MS + 1), null);
  assert.equal(decodeAuthRecord('not json', now), null);
  assert.equal(decodeAuthRecord('{"state":"s"}', now), null);
  assert.equal(decodeAuthRecord(null, now), null);
});

test('コールバック: 古い保存記録と食い違う署名付きstateはWorker検証に委ねる', () => {
  const result = parseLineCallback('?code=abc&state=payload123.signature456', 'stale-state');
  assert.deepEqual(result, {
    ok: true, code: 'abc', state: 'payload123.signature456', stateVerifiedLocally: false
  });
});

test('コールバック: 署名なしstateの不一致は失敗のまま', () => {
  assert.equal(parseLineCallback('?code=abc&state=evil', 's1').ok, false);
  assert.equal(isSignedState('a'.repeat(64)), false);
  assert.equal(isSignedState('payload.signature'), true);
  assert.equal(isSignedState(''), false);
  assert.equal(isSignedState(null), false);
});
