// LINEログインのブラウザ側フロー。
// 認可画面へ遷移 → /line-callback.html でコードを受け取り →
// Worker（game-arcade-line-auth）で検証して Firebase カスタムトークンを受け取る。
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
  LINE_NONCE_KEY,
  LINE_PENDING_KEY,
  LINE_STATE_KEY,
  buildLineAuthorizeUrl,
  decodePendingScore,
  encodePendingScore,
  parseLineCallback,
  randomToken
} from './line-auth-utils.js';

function secureRandomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

// pending: { game, score } を渡すと、ログイン完了後にコールバック側で記録する。
export function startLineLogin(pending = null) {
  const state = randomToken(secureRandomBytes);
  const nonce = randomToken(secureRandomBytes);
  sessionStorage.setItem(LINE_STATE_KEY, state);
  sessionStorage.setItem(LINE_NONCE_KEY, nonce);
  if (pending) {
    sessionStorage.setItem(LINE_PENDING_KEY, encodePendingScore({
      ...pending,
      returnTo: window.location.pathname
    }));
  } else {
    sessionStorage.removeItem(LINE_PENDING_KEY);
  }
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
  const expectedState = sessionStorage.getItem(LINE_STATE_KEY);
  const nonce = sessionStorage.getItem(LINE_NONCE_KEY);
  const pending = decodePendingScore(sessionStorage.getItem(LINE_PENDING_KEY));
  sessionStorage.removeItem(LINE_STATE_KEY);
  sessionStorage.removeItem(LINE_NONCE_KEY);
  sessionStorage.removeItem(LINE_PENDING_KEY);

  const parsed = parseLineCallback(search, expectedState);
  if (!parsed.ok) {
    throw new Error(`LINEログインに失敗しました（${parsed.reason}）`);
  }
  if (!nonce) {
    throw new Error('LINEログインに失敗しました（nonce_missing）');
  }

  const response = await fetch(`${LINE_AUTH_WORKER_URL}/line-auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: parsed.code, nonce })
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.customToken) {
    throw new Error(`LINEログインに失敗しました（${data?.error || response.status}）`);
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
