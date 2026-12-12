# ADR-0019: LINEログインでもランキングに記録できるようにする

## ステータス
承認済み（純平指示 2026-12-12）

## 日付
2026-12-12

## コンテキスト
ランキング記録の認証はGoogleのみだった。日本の利用者にはLINEの方が身近で、LINE公式アカウント（@523xhmkk）の友だち集めの導線にもなるため、LINEログインをGoogleと並列に追加する。

Firebase AuthenticationにはLINEプロバイダが標準でない。Identity PlatformのOIDC連携は有料プラン前提のため、無料枠で完結する自前方式を採る。

## 決定
- LINEログイン（OAuth 2.0認可コードフロー、scope `profile openid`）で認証し、Cloudflare Worker `game-arcade-line-auth` がid_tokenをLINEのverifyエンドポイントで検証（state/nonce照合）してFirebaseカスタムトークンを発行する。クライアントは `signInWithCustomToken` でログインする。
- uidは `line:<LINE userId>`。表示名・アイコンはLINEプロフィールから取得し、既存のプロフィール同期（`syncProfileAcrossScores`）に乗せる。Firestoreルールはuid形式に依存しないため変更なし。
- ログイン画面では `bot_prompt=normal` で公式アカウントの友だち追加オプションを表示する。
- ランキング記録ダイアログ（ADR-0016、セッション1回）に「Googleで記録」「LINEで記録」を並列表示する。LINEは画面遷移を伴うため、記録予定スコアをsessionStorageに退避し、コールバック（`/line-callback.html`）でログイン後に自動記録して元のゲームへ戻る。
- LINEチャネルID未設定の間はLINEボタンを表示しない（`firebase-demo/line-auth-config.js`）。設定後に表示される。
- WorkerのCORSは `https://junpeimay-games.web.app` のみ許可。シークレット（LINEチャネルシークレット、Firebaseサービスアカウント鍵）はWorkerシークレットにのみ置き、コード・repoに書かない。

## 理由
- 無料枠（Cloudflare Workers無料プラン、LINEログイン無料）で完結する。
- 既存の共通基盤（score-service.js）への追加で全ゲームに展開でき、ランキングの仕組み（ゲーム別、ハイスコア更新時のみ自動送信）は変えない。

## トレードオフ
- GoogleアカウントとLINEアカウントは別ユーザーとして扱われ、スコアは統合されない。
- サービスアカウント鍵をWorkerに置くため、鍵の管理責任が増える。漏えい時はFirebaseコンソールで鍵を失効させる。
- LINEログインは画面遷移するため、ゲームの状態は保持されない（スコアのみ退避）。

## 関連
- [ADR-0001](0001-game-scores-and-rankings.md) ランキングの基本方針
- [ADR-0016](0016-ranking-sign-in-prompt-once-per-session.md) 確認ダイアログはセッション1回
- Worker実装とセットアップ手順は infrastructure repo の `line-auth/`
