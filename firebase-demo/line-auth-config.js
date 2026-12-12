// LINEログインの設定。チャネル作成後に LINE_CHANNEL_ID を実値へ差し替える。
// 空の間はLINEログインボタンを表示しない（未設定で壊れた導線を出さないため）。
export const LINE_CHANNEL_ID = '2013148299';
export const LINE_AUTH_WORKER_URL = 'https://game-arcade-line-auth.junpeimay.workers.dev';
export const LINE_REDIRECT_URI = 'https://junpeimay-games.web.app/line-callback.html';
// 公式アカウント @523xhmkk の友だち追加オプション（bot_prompt）をログイン画面に出す。
export const LINE_BOT_PROMPT = 'aggressive';

export function isLineLoginConfigured() {
  return LINE_CHANNEL_ID.trim() !== '';
}
