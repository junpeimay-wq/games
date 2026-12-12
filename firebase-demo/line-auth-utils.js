// LINEログインの純粋ロジック（ブラウザAPIに依存しない部分）。
// firebase-demo/test/line-auth.test.js で単体テストする。

export const LINE_STATE_KEY = 'game-arcade-line-state';
export const LINE_NONCE_KEY = 'game-arcade-line-nonce';
export const LINE_PENDING_KEY = 'game-arcade-line-pending';
// state/nonce/pending をまとめた記録。LINEアプリ経由で戻るとタブが変わり
// sessionStorage が失われるため localStorage に保存する（有効期限付き）。
export const LINE_AUTH_KEY = 'game-arcade-line-auth';
export const LINE_AUTH_TTL_MS = 10 * 60 * 1000;

// Workerが発行する署名付きstateは base64url(payload).base64url(signature) 形式。
// フォールバックのランダムstateは16進64文字でドットを含まない。
export function isSignedState(state) {
  return typeof state === 'string' && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(state);
}

export function buildLineAuthorizeUrl({ channelId, redirectUri, state, nonce, botPrompt }) {
  if (!channelId) throw new Error('LINE channel id is not configured.');
  if (!state || !nonce) throw new Error('state and nonce are required.');
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: channelId,
    redirect_uri: redirectUri,
    state,
    scope: 'profile openid',
    nonce
  });
  if (botPrompt) params.set('bot_prompt', botPrompt);
  return `https://access.line.me/oauth2/v2.1/authorize?${params.toString()}`;
}

// コールバックのクエリを検証する。error があれば失敗。
// 保存済み state がある場合は一致必須。保存が失われている場合（ブラウザ
// コンテキストが変わった等）は state をそのまま返し、Worker の署名検証に委ねる。
export function parseLineCallback(search, expectedState) {
  const params = new URLSearchParams(search);
  const error = params.get('error');
  if (error) {
    return { ok: false, reason: params.get('error_description') || error };
  }
  const code = params.get('code');
  const state = params.get('state');
  if (!code) return { ok: false, reason: 'missing_code' };
  if (!state) return { ok: false, reason: 'state_mismatch' };
  if (expectedState && state === expectedState) {
    return { ok: true, code, state, stateVerifiedLocally: true };
  }
  // Worker署名付きstate（payload.signature形式）は、保存記録が古い・別ブラウザの
  // ものと食い違ってもここでは弾かず、Workerの署名検証に委ねる。
  // 署名が不正ならWorkerが401を返す。署名なし（ランダム）stateの不一致は失敗。
  if (isSignedState(state)) {
    return { ok: true, code, state, stateVerifiedLocally: false };
  }
  return { ok: false, reason: 'state_mismatch' };
}

// ログイン開始時に保存する記録（localStorage 用、有効期限付き）。
export function encodeAuthRecord({ state, nonce, pending }, now = Date.now()) {
  if (!state || !nonce) throw new Error('state and nonce are required.');
  return JSON.stringify({
    state,
    nonce,
    pending: pending ? JSON.parse(encodePendingScore(pending)) : null,
    expiresAt: now + LINE_AUTH_TTL_MS
  });
}

export function decodeAuthRecord(raw, now = Date.now()) {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data.state !== 'string' || !data.state
        || typeof data.nonce !== 'string' || !data.nonce
        || !Number.isFinite(data.expiresAt) || data.expiresAt <= now) return null;
    return {
      state: data.state,
      nonce: data.nonce,
      pending: data.pending ? decodePendingScore(JSON.stringify(data.pending)) : null
    };
  } catch {
    return null;
  }
}

// ログイン前に記録予定のスコアを退避する形式。戻り先は同一オリジンのパスのみ許可。
export function encodePendingScore({ game, score, returnTo }) {
  if (!game || !Number.isInteger(score) || score < 0) {
    throw new Error('Invalid pending score.');
  }
  return JSON.stringify({ game, score, returnTo: sanitizeReturnTo(returnTo) });
}

export function decodePendingScore(raw) {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data.game !== 'string'
        || !Number.isInteger(data.score) || data.score < 0) return null;
    return { game: data.game, score: data.score, returnTo: sanitizeReturnTo(data.returnTo) };
  } catch {
    return null;
  }
}

export function sanitizeReturnTo(returnTo) {
  if (typeof returnTo !== 'string') return '/';
  // オープンリダイレクト防止：同一オリジンの絶対パスのみ
  if (!returnTo.startsWith('/') || returnTo.startsWith('//')) return '/';
  return returnTo;
}

export function randomToken(randomBytes) {
  const bytes = randomBytes(32);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
