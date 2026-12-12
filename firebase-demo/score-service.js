import { analytics, auth, db } from './firebase-config.js';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { logEvent } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-analytics.js';
import { isLineLoginConfigured } from './line-auth-config.js';
import { startLineLogin } from './line-auth.js';
import {
  GAME_LABELS,
  claimRankingPrompt,
  isNewHighScore,
  isValidCourseRaceCourses,
  updateMapSymbolProgress
} from './score-utils.js';

// ランキング記録の確認ダイアログはセッションに1回だけ表示する（ADR-0016）。
// sessionStorage が使えない環境では、ページ読み込み中だけ有効なメモリで代替する。
const memoryStorage = {
  value: null,
  getItem() { return this.value; },
  setItem(key, value) { this.value = String(value); }
};
function rankingPromptStorage() {
  try {
    return window.sessionStorage || memoryStorage;
  } catch {
    return memoryStorage;
  }
}

let currentUser = null;
let resolveAuthReady;
const authReady = new Promise((resolve) => {
  resolveAuthReady = resolve;
});

export function getProfilePhotoURL(user) {
  return user?.providerData?.find((provider) => provider.providerId === 'google.com')?.photoURL
    || user?.photoURL
    || '';
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  resolveAuthReady();
  if (user) {
    syncProfileAcrossScores(user).catch((error) => {
      console.error('Profile sync error:', error);
    });
  }
});

export async function syncProfileAcrossScores(user) {
  const name = user.displayName || user.email || 'プレイヤー';
  const photoURL = getProfilePhotoURL(user);
  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    name,
    photoURL,
    updatedAt: serverTimestamp()
  }, { merge: true });
  await Promise.all(Object.keys(GAME_LABELS).map(async (game) => {
    const scoreRef = doc(db, 'scores', `${game}_${user.uid}`);
    const snapshot = await getDoc(scoreRef);
    if (!snapshot.exists()) return;
    const data = snapshot.data();
    if (data.name === name && data.photoURL === photoURL) return;
    await setDoc(scoreRef, {
      uid: user.uid,
      name,
      photoURL,
      game,
      score: data.score,
      updatedAt: serverTimestamp()
    });
  }));
}

function setStatus(message, isError = false, statusElementId = 'ranking-status') {
  const status = document.getElementById(statusElementId);
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('error', isError);
}

function confirmAndSignIn(game, score) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'score-consent-dialog';
    dialog.innerHTML = `
      <h2>ランキングに記録しますか？</h2>
      <p>${GAME_LABELS[game]}の新しいハイスコアは <strong>${score.toLocaleString()}</strong> 点です。</p>
      <p>記録にはログインが必要です。ログイン後、このスコアを自動で送信します。</p>
      <p>スコアとプロフィールの表示名・画像は公開ランキングに表示されます。</p>
      <div class="score-consent-actions">
        <button type="button" class="score-consent-accept">Googleで記録</button>
        ${isLineLoginConfigured() ? '<button type="button" class="score-consent-line"><svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#fff" d="M12 2C6.48 2 2 5.64 2 10.13c0 4.03 3.55 7.4 8.35 8.05.33.07.77.22.88.5.1.26.07.66.03.92l-.14.86c-.04.26-.2 1.01.88.55 1.09-.46 5.86-3.45 8-5.9C21.38 13.5 22 11.9 22 10.13 22 5.64 17.52 2 12 2z"/><text x="12" y="12.9" text-anchor="middle" font-family="Arial, sans-serif" font-size="6" font-weight="bold" fill="#06c755">LINE</text></svg>LINEで記録</button>' : ''}
        <button type="button" class="score-consent-cancel">今回は記録しない</button>
      </div>
      <p class="score-consent-error" role="alert"></p>
    `;
    document.body.appendChild(dialog);

    const close = (result) => {
      dialog.close();
      dialog.remove();
      resolve(result);
    };

    dialog.querySelector('.score-consent-cancel').addEventListener('click', () => close(null));
    // LINEログインは画面遷移を伴う。スコアを退避し、コールバック側で記録する。
    dialog.querySelector('.score-consent-line')?.addEventListener('click', () => {
      if (analytics) logEvent(analytics, 'line_login_start');
      startLineLogin({ game, score });
    });
    dialog.querySelector('.score-consent-accept').addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const credential = await signInWithPopup(auth, new GoogleAuthProvider());
        if (analytics) logEvent(analytics, 'google_login');
        await reload(credential.user);
        await syncProfileAcrossScores(credential.user);
        close(credential.user);
      } catch (error) {
        console.error('Google sign-in error:', error);
        dialog.querySelector('.score-consent-error').textContent =
          `認証できませんでした: ${error.message}`;
        button.disabled = false;
      }
    });

    dialog.addEventListener('cancel', () => close(null), { once: true });
    dialog.showModal();
  });
}

export async function recordHighScore(game, score, statusElementId = 'ranking-status') {
  if (!Object.hasOwn(GAME_LABELS, game)) {
    throw new Error(`Unknown game: ${game}`);
  }
  if (!Number.isInteger(score) || score < 0) {
    throw new Error('A score must be a non-negative integer.');
  }

  await authReady;
  let user = currentUser || auth.currentUser;
  if (!user) {
    // 確認ダイアログはセッションに1回だけ。それ以降は静かに記録を見送る（ADR-0016）
    if (!claimRankingPrompt(rankingPromptStorage())) {
      return false;
    }
    user = await confirmAndSignIn(game, score);
    if (!user) {
      setStatus('このハイスコアはランキングに記録されませんでした。', false, statusElementId);
      return false;
    }
  }

  try {
    const scoreRef = doc(db, 'scores', `${game}_${user.uid}`);
    const existing = await getDoc(scoreRef);
    const previousBest = existing.exists() ? existing.data().score : -1;
    if (!isNewHighScore(score, previousBest)) {
      setStatus('ランキングには、これより高いスコアが記録済みです。', false, statusElementId);
      return false;
    }

    await setDoc(scoreRef, {
      uid: user.uid,
      name: user.displayName || user.email || 'プレイヤー',
      photoURL: getProfilePhotoURL(user),
      game,
      score,
      updatedAt: serverTimestamp()
    });
    setStatus('ハイスコアをランキングに記録しました。', false, statusElementId);
    return true;
  } catch (error) {
    console.error('Score recording error:', error);
    setStatus(`ランキングへの記録に失敗しました: ${error.message}`, true, statusElementId);
    return false;
  }
}

export async function loadHighScore(game) {
  if (!Object.hasOwn(GAME_LABELS, game)) {
    throw new Error(`Unknown game: ${game}`);
  }
  await authReady;
  const user = currentUser || auth.currentUser;
  if (!user) return null;

  const snapshot = await getDoc(doc(db, 'scores', `${game}_${user.uid}`));
  if (!snapshot.exists()) return null;
  const score = snapshot.data().score;
  if (!Number.isInteger(score) || score < 0) {
    throw new Error('Invalid score record.');
  }
  return score;
}

export async function loadMapSymbolCloudProgress() {
  await authReady;
  const user = currentUser || auth.currentUser;
  if (!user) return null;

  const progressRef = doc(db, 'users', user.uid, 'mapSymbolProgress', 'progress');
  const scoreRef = doc(db, 'scores', `terrain-quest_${user.uid}`);
  const [progressSnapshot, scoreSnapshot] = await Promise.all([
    getDoc(progressRef),
    getDoc(scoreRef)
  ]);
  const progress = progressSnapshot.exists() ? progressSnapshot.data() : null;
  if (progress && (progress.uid !== user.uid
      || !progress.symbols || typeof progress.symbols !== 'object'
      || Array.isArray(progress.symbols)
      || !Object.hasOwn(progress.symbols, progress.lastUpdatedSymbol)
      || Object.entries(progress.symbols).some(([symbolId, symbolProgress]) =>
        !/^\d{4}$/.test(symbolId)
        || !symbolProgress || typeof symbolProgress !== 'object'
        || !Number.isInteger(symbolProgress.attempts) || symbolProgress.attempts < 1
        || !Number.isInteger(symbolProgress.correctAnswers)
        || symbolProgress.correctAnswers < 0
        || symbolProgress.correctAnswers > symbolProgress.attempts
        || symbolProgress.mastered !== (symbolProgress.correctAnswers > 0)))) {
    throw new Error('Invalid map symbol progress document.');
  }

  const totalPoints = scoreSnapshot.exists() ? scoreSnapshot.data().score : 0;
  if (!Number.isInteger(totalPoints) || totalPoints < 0) {
    throw new Error('Invalid map quiz score record.');
  }
  return { uid: user.uid, symbols: progress?.symbols ?? {}, totalPoints };
}

export async function recordMapSymbolAnswer(symbolId, isCorrect) {
  if (!/^\d{4}$/.test(symbolId) || typeof isCorrect !== 'boolean') {
    throw new Error('Invalid map symbol answer.');
  }

  await authReady;
  const user = currentUser || auth.currentUser;
  if (!user) return null;

  const progressRef = doc(db, 'users', user.uid, 'mapSymbolProgress', 'progress');
  const scoreRef = doc(db, 'scores', `terrain-quest_${user.uid}`);
  return runTransaction(db, async (transaction) => {
    const [progressSnapshot, scoreSnapshot] = await Promise.all([
      transaction.get(progressRef),
      transaction.get(scoreRef)
    ]);
    const previousDocument = progressSnapshot.exists() ? progressSnapshot.data() : null;
    const previousSymbols = previousDocument?.symbols ?? {};
    if (previousDocument && (previousDocument.uid !== user.uid
        || !previousSymbols || typeof previousSymbols !== 'object'
        || Array.isArray(previousSymbols)
        || !Object.hasOwn(previousSymbols, previousDocument.lastUpdatedSymbol)
        || Object.entries(previousSymbols).some(([id, symbolProgress]) =>
          !/^\d{4}$/.test(id)
          || !symbolProgress || typeof symbolProgress !== 'object'
          || !Number.isInteger(symbolProgress.attempts) || symbolProgress.attempts < 1
          || !Number.isInteger(symbolProgress.correctAnswers)
          || symbolProgress.correctAnswers < 0
          || symbolProgress.correctAnswers > symbolProgress.attempts
          || symbolProgress.mastered !== (symbolProgress.correctAnswers > 0)))) {
      throw new Error('Invalid map symbol progress document.');
    }

    const nextProgress = updateMapSymbolProgress(previousSymbols[symbolId] ?? null, symbolId, isCorrect);
    const nextSymbols = {
      ...previousSymbols,
      [symbolId]: {
        attempts: nextProgress.attempts,
        correctAnswers: nextProgress.correctAnswers,
        mastered: nextProgress.mastered
      }
    };
    transaction.set(progressRef, {
      uid: user.uid,
      symbols: nextSymbols,
      lastUpdatedSymbol: symbolId,
      updatedAt: serverTimestamp()
    });

    const previousScore = scoreSnapshot.exists() ? scoreSnapshot.data().score : 0;
    if (!Number.isInteger(previousScore) || previousScore < 0) {
      throw new Error('Invalid map quiz score record.');
    }
    const totalPoints = previousScore + nextProgress.pointsAwarded;
    if (nextProgress.pointsAwarded > 0) {
      transaction.set(scoreRef, {
        uid: user.uid,
        name: user.displayName || user.email || 'プレイヤー',
        photoURL: getProfilePhotoURL(user),
        game: 'terrain-quest',
        score: totalPoints,
        updatedAt: serverTimestamp()
      });
    }
    return { ...nextProgress, totalPoints };
  });
}

// ---- コースづくりレースの保存コース（users/{uid}/courseRace/courses） ----
// 端末の localStorage と同じコース一覧を、Googleログイン中はクラウドにも
// 保存し、別の端末でも呼び出せるようにする。未ログイン時は null / false。

export async function loadCourseRaceCourses() {
  await authReady;
  const user = currentUser || auth.currentUser;
  if (!user) return null;

  const snapshot = await getDoc(doc(db, 'users', user.uid, 'courseRace', 'courses'));
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  if (data.uid !== user.uid || !isValidCourseRaceCourses(data.courses)) {
    throw new Error('Invalid course race courses document.');
  }
  return data.courses.map((course) => ({ name: course.name, grid: course.grid }));
}

export async function saveCourseRaceCourses(courses) {
  if (!isValidCourseRaceCourses(courses)) {
    throw new Error('Invalid course list.');
  }
  await authReady;
  const user = currentUser || auth.currentUser;
  if (!user) return false;

  await setDoc(doc(db, 'users', user.uid, 'courseRace', 'courses'), {
    uid: user.uid,
    courses: courses.map((course) => ({ name: course.name, grid: course.grid })),
    updatedAt: serverTimestamp()
  });
  return true;
}
