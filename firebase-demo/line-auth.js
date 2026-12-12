// LINEログインのブラウザ側フロー。
// 認可画面へ遷移 → /line-callback.html でコードを受け取り →
// Worker（game-arcade-line-auth）で検証して Firebase カスタムトークンを受け取る。
//
// state/nonce/pending は localStorage に有効期限付きで保存する。
// LINEアプリ経由で戻るとタブ・ブラウザコンテキストが変わり sessionStorage が
// 失われるため。さらに Worker 署名付き state（nonce/pending/期限を内包）を使い、
// 保存自体が失われても Worker 側の署名検証でログインを完了できるようにする。
import { auth } from './firebase-config.js';
import {
  signInWithCustomToken,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  LINE_BOT_PROMPT,
  LINE_AUTH_WORKER_URL,
  LINE_CHANNEL_ID,
  LINE_REDIRECT_URI
} from './line-auth-config.js';
import {
  LINE_AUTH_KEY,
  LINE_NONCE_KEY,
  LINE_PENDING_KEY,
  LINE_STATE_KEY,
  buildLineAuthorizeUrl,
  decodeAuthRecord,
  decodePendingScore,
  encodeAuthRecord,
  parseLineCallback,
  randomToken
} from './line-auth-utils.js';

function secureRandomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

function storageGet(storage, key) {
  try { return storage.getItem(key); } catch { return null; }
}

function storageSet(storage, key, value) {
  try { storage.setItem(key, value); } catch { /* 保存できなくても署名付きstateで続行 */ }
}

function storageRemove(storage, key) {
  try { storage.removeItem(key); } catch { /* noop */ }
}

// Worker に署名付き state を発行してもらう。失敗したらランダム state に
// フォールバックする（その場合は localStorage の記録が必須になる）。
async function requestSignedState(nonce, pending) {
  try {
    const response = await fetch(`${LINE_AUTH_WORKER_URL}/line-state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nonce, pending })
    });
    const data = await response.json().catch(() => null);
    if (response.ok && typeof data?.state === 'string' && data.state) return data.state;
  } catch (error) {
    console.warn('LINE signed state request failed:', error);
  }
  return null;
}

// pending: { game, score } を渡すと、ログイン完了後にコールバック側で記録する。
export async function startLineLogin(pending = null) {
  const nonce = randomToken(secureRandomBytes);
  const pendingScore = pending
    ? { ...pending, returnTo: window.location.pathname }
    : null;
  const state = await requestSignedState(nonce, pendingScore)
    || randomToken(secureRandomBytes);
  storageSet(localStorage, LINE_AUTH_KEY, encodeAuthRecord({
    state, nonce, pending: pendingScore
  }));
  // 旧形式の残骸を消しておく
  storageRemove(sessionStorage, LINE_STATE_KEY);
  storageRemove(sessionStorage, LINE_NONCE_KEY);
  storageRemove(sessionStorage, LINE_PENDING_KEY);
  window.location.assign(buildLineAuthorizeUrl({
    channelId: LINE_CHANNEL_ID,
    redirectUri: LINE_REDIRECT_URI,
    state,
    nonce,
    botPrompt: LINE_BOT_PROMPT
  }));
}

// コールバックページから呼ぶ。成功時は { user, pending } を返す。
export async function completeLineLogin(search = window.location.search) {
  const record = decodeAuthRecord(storageGet(localStorage, LINE_AUTH_KEY));
  storageRemove(localStorage, LINE_AUTH_KEY);
  // 旧形式（sessionStorage）で開始したログインの互換読み取り
  const legacyState = storageGet(sessionStorage, LINE_STATE_KEY);
  const legacyNonce = storageGet(sessionStorage, LINE_NONCE_KEY);
  const legacyPending = decodePendingScore(storageGet(sessionStorage, LINE_PENDING_KEY));
  storageRemove(sessionStorage, LINE_STATE_KEY);
  storageRemove(sessionStorage, LINE_NONCE_KEY);
  storageRemove(sessionStorage, LINE_PENDING_KEY);

  const expectedState = record?.state || legacyState || null;
  let nonce = record?.nonce || legacyNonce || null;
  let pending = record?.pending || legacyPending || null;

  const parsed = parseLineCallback(search, expectedState);
  if (parsed.ok && !parsed.stateVerifiedLocally) {
    // 保存記録が今回のログインのものではない（古い・別ブラウザ）。
    // nonce/pendingは署名付きstateからWorkerが復元するので、ローカル値は捨てる。
    nonce = null;
    pending = null;
  }
  if (!parsed.ok) {
    throw new Error(`LINEログインに失敗しました（${parsed.reason}）`);
  }
  if (!nonce && !parsed.state) {
    throw new Error('LINEログインに失敗しました（nonce_missing）');
  }

  const response = await fetch(`${LINE_AUTH_WORKER_URL}/line-auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: parsed.code, state: parsed.state, nonce })
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.customToken) {
    throw new Error(`LINEログインに失敗しました（${data?.error || response.status}）`);
  }
  // 保存が失われていた場合は、署名付き state から復元された pending を使う
  if (!pending && data.pending) {
    pending = decodePendingScore(JSON.stringify(data.pending));
  }

  const credential = await signInWithCustomToken(auth, data.customToken);
  const profile = data.profile || {};
  if (profile.name || profile.picture) {
    await updateProfile(credential.user, {
      displayName: profile.name || credential.user.displayName || 'プレイヤー',
      photoURL: profile.picture || credential.user.photoURL || ''
    }).catch((error) => console.error('LINE profile update error:', error));
  }
  return { user: credential.user, pending };
}
