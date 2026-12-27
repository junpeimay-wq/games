# Changelog

## [0.8.0](https://github.com/junpeimay-wq/games/compare/v0.7.1...v0.8.0) (2026-12-27)


### Features

* AI検索対策（llms.txt/構造化データ/FAQ）とsitemap2.xml追加 ([#47](https://github.com/junpeimay-wq/games/issues/47)) ([27c6bed](https://github.com/junpeimay-wq/games/commit/27c6bed690a65de72a32aab29355aa42b136b9ec))
* **auth:** LINEボタンにLINEアイコンを追加 ([#53](https://github.com/junpeimay-wq/games/issues/53)) ([5674ed7](https://github.com/junpeimay-wq/games/commit/5674ed7c527607f5158a5f871daaaf569193f157))
* **auth:** LINEログインでランキング記録できるようにする（ADR-0019） ([#50](https://github.com/junpeimay-wq/games/issues/50)) ([4e3947d](https://github.com/junpeimay-wq/games/commit/4e3947db32306aceb40945f41478c79b3ce01d01))
* **course-race:** 金のスター（ランダムボーナス）を追加 ([#46](https://github.com/junpeimay-wq/games/issues/46)) ([122aaf8](https://github.com/junpeimay-wq/games/commit/122aaf8486a3917577fcc0b274469b8fa2740d7d))
* **course-race:** 難易度見直し（スター必須・制限時間・迷路化・配置上限） ([#44](https://github.com/junpeimay-wq/games/issues/44)) ([8722c2f](https://github.com/junpeimay-wq/games/commit/8722c2fec9956298f80ab6944d4afb32ad8d4a99))
* **firebase-demo:** ランキング確認ダイアログをセッションに1回だけ表示（ADR-0016） ([#37](https://github.com/junpeimay-wq/games/issues/37)) ([a4cac9c](https://github.com/junpeimay-wq/games/commit/a4cac9ca75d7b36ff7d81c6a1eeae51b62adba6f))
* **ranking:** ゲーム別ランキングページに全ゲームへのナビを追加 ([#38](https://github.com/junpeimay-wq/games/issues/38)) ([8e453af](https://github.com/junpeimay-wq/games/commit/8e453af7d2871a061874ab23841bdac6d9b23c3b))
* **retro-fight:** 必殺技ゲージの追加とタッチボタンの2段化 ([#36](https://github.com/junpeimay-wq/games/issues/36)) ([f7b1156](https://github.com/junpeimay-wq/games/commit/f7b11567eb7e7d5ff1db56da51447f620aad2407))
* **snowball:** ゴール表示と難易度調整 ([#55](https://github.com/junpeimay-wq/games/issues/55)) ([ee62f3a](https://github.com/junpeimay-wq/games/commit/ee62f3ab1e2a300f3cffdfcde70778e2367095ef))
* コースづくりレースを追加（クラウド保存対応） ([#43](https://github.com/junpeimay-wq/games/issues/43)) ([7c08ca6](https://github.com/junpeimay-wq/games/commit/7c08ca64927385497a34db9e4af79f79bb06ddaa))
* サムネイル統一（SVG化）とゲーム名の子供向け変更 ([#48](https://github.com/junpeimay-wq/games/issues/48)) ([aa8843f](https://github.com/junpeimay-wq/games/commit/aa8843f98520079260ab57d87dc645fe1fc857d0))
* ゾンビ・ウォーズ（拠点攻防ストラテジー）を追加 ([#41](https://github.com/junpeimay-wq/games/issues/41)) ([b018f5a](https://github.com/junpeimay-wq/games/commit/b018f5ac90f9cea14a1ed43ce60e7185555b2ed1))
* ホリデー新作 ゆきだるまスノーボール ([#54](https://github.com/junpeimay-wq/games/issues/54)) ([56ddccc](https://github.com/junpeimay-wq/games/commit/56ddcccd31019520b14c5352d1f8bdd9740ee5d3))
* まわるおすしキャッチ（2026年12月の新作ゲーム） ([#42](https://github.com/junpeimay-wq/games/issues/42)) ([486a3a5](https://github.com/junpeimay-wq/games/commit/486a3a54a0276877cb7ae9f275399d726f6a7ade))
* レトロ格闘ファイト（対CPU）を追加 ([#34](https://github.com/junpeimay-wq/games/issues/34)) ([7b9fa99](https://github.com/junpeimay-wq/games/commit/7b9fa9911fdf5b8129aeee1c41b4db7b05d5224f))
* 新ゲーム「もちつみタワー」を追加 ([#57](https://github.com/junpeimay-wq/games/issues/57)) ([d09e7b4](https://github.com/junpeimay-wq/games/commit/d09e7b42f680d55adfaaf08690a8a9ce2a869ab9))


### Bug Fixes

* **auth:** LINEログインstate_mismatch修正（localStorage+署名付きstate） ([#51](https://github.com/junpeimay-wq/games/issues/51)) ([75002fe](https://github.com/junpeimay-wq/games/commit/75002fef72dc45eb6d26db4de7c7fdff4922e767))
* **auth:** state_mismatch再発修正（署名state優先＋no-cache） ([#52](https://github.com/junpeimay-wq/games/issues/52)) ([96443fc](https://github.com/junpeimay-wq/games/commit/96443fcac81e75725842bfd733d459fe0c7c71c6))
* minimal sitemap (top + 9 games, no lastmod) ([#56](https://github.com/junpeimay-wq/games/issues/56)) ([1a293c5](https://github.com/junpeimay-wq/games/commit/1a293c5c9bb8682211928ef66e702ff9a1e22fe9))
* **retro-fight:** タブレットでタッチパッドが表示されない問題を修正（ADR-0017） ([#39](https://github.com/junpeimay-wq/games/issues/39)) ([b8b2963](https://github.com/junpeimay-wq/games/commit/b8b29635feb8915114366d2d6df4ae2e6001e2aa))

## [0.7.1](https://github.com/junpeimay-wq/games/compare/v0.7.0...v0.7.1) (2026-10-17)


### Bug Fixes

* Googleプロバイダーの最新画像URLを使用 ([#32](https://github.com/junpeimay-wq/games/issues/32)) ([95dc786](https://github.com/junpeimay-wq/games/commit/95dc786059bc46887f786ea86b649f0decf98c51))

## [0.7.0](https://github.com/junpeimay-wq/games/compare/v0.6.4...v0.7.0) (2026-10-17)


### Features

* Googleプロフィール情報をユーザードキュメントで管理 ([#30](https://github.com/junpeimay-wq/games/issues/30)) ([8b6dff3](https://github.com/junpeimay-wq/games/commit/8b6dff340b765e930aece334712f28a67e4c3abe))

## [0.6.4](https://github.com/junpeimay-wq/games/compare/v0.6.3...v0.6.4) (2026-10-17)


### Bug Fixes

* ランキングアバターの読み込みを安定化 ([#28](https://github.com/junpeimay-wq/games/issues/28)) ([358ee88](https://github.com/junpeimay-wq/games/commit/358ee88c045e78e75c2e31692b97b9f5ea8b654e))

## [0.6.3](https://github.com/junpeimay-wq/games/compare/v0.6.2...v0.6.3) (2026-10-17)


### Bug Fixes

* Googleアカウントのアバター表示を修正 ([#26](https://github.com/junpeimay-wq/games/issues/26)) ([4e976c7](https://github.com/junpeimay-wq/games/commit/4e976c7ac4bfbaa57b3fb33ff8fa4d9af82e8750))

## [0.6.2](https://github.com/junpeimay-wq/games/compare/v0.6.1...v0.6.2) (2026-10-17)


### Bug Fixes

* Analytics障害時もランキングアバターを表示 ([#24](https://github.com/junpeimay-wq/games/issues/24)) ([a8dc545](https://github.com/junpeimay-wq/games/commit/a8dc545fbf3c569718c98abe3ec8be48d1b518ee))

## [0.6.1](https://github.com/junpeimay-wq/games/compare/v0.6.0...v0.6.1) (2026-10-17)


### Bug Fixes

* faviconを正方形塗りつぶしに変更 ([#22](https://github.com/junpeimay-wq/games/issues/22)) ([5394d6c](https://github.com/junpeimay-wq/games/commit/5394d6cd47111ca1abbb7aff444243123a70d960))

## [0.6.0](https://github.com/junpeimay-wq/games/compare/v0.5.0...v0.6.0) (2026-10-16)


### Features

* PWA対応と正方形アイコン追加 ([#20](https://github.com/junpeimay-wq/games/issues/20)) ([a54c33a](https://github.com/junpeimay-wq/games/commit/a54c33a70f5856fb6573249b75f86894b7645918))

## [0.5.0](https://github.com/junpeimay-wq/games/compare/v0.4.0...v0.5.0) (2026-10-16)


### Features

* Googleログイン成功をGA4イベント計測 ([#18](https://github.com/junpeimay-wq/games/issues/18)) ([a9a3430](https://github.com/junpeimay-wq/games/commit/a9a34300e83af0d8916d56315b514130678e0caf))

## [0.4.0](https://github.com/junpeimay-wq/games/compare/v0.3.0...v0.4.0) (2026-10-10)


### Features

* Googleログイン済みユーザーのスコアを端末間で同期 ([#16](https://github.com/junpeimay-wq/games/issues/16)) ([0440ea8](https://github.com/junpeimay-wq/games/commit/0440ea8ed771c115e5eff34a0a1e65c5f7de4080))

## [0.3.0](https://github.com/junpeimay-wq/games/compare/v0.2.2...v0.3.0) (2026-10-10)


### Features

* Firebase Hostingへの完全移行・自動デプロイ設定およびADR追加 ([#12](https://github.com/junpeimay-wq/games/issues/12)) ([d77c82f](https://github.com/junpeimay-wq/games/commit/d77c82f39610fb3a7c968a02beb90be415c54326))

## [0.2.2](https://github.com/junpeimay-wq/games/compare/v0.2.1...v0.2.2) (2026-10-06)


### Bug Fixes

* 地図記号クイズの初期ズームを14に変更 ([#10](https://github.com/junpeimay-wq/games/issues/10)) ([79080fe](https://github.com/junpeimay-wq/games/commit/79080fe67fc5be95e16d6247cd78343093cfe523))

## [0.2.1](https://github.com/junpeimay-wq/games/compare/v0.2.0...v0.2.1) (2026-10-06)


### Bug Fixes

* スマホで地図と解答欄を同時表示 ([#8](https://github.com/junpeimay-wq/games/issues/8)) ([e788722](https://github.com/junpeimay-wq/games/commit/e7887228b0336e4ba04d00e8bb01b1b86f5e237c))

## [0.2.0](https://github.com/junpeimay-wq/games/compare/v0.1.0...v0.2.0) (2026-10-06)


### Features

* 8x8ブロックパズル（同時消しボーナス・IndexedDB保存）の新規開発とADR-0001追加 ([f3385f6](https://github.com/junpeimay-wq/games/commit/f3385f6ff9d22c1cae6297e2d8bdeb6fe0ddad2b))
* CPUのAI思考アルゴリズムを強化（積極的な上書きとリーチ構築）およびADR-0002追加 ([3178d3f](https://github.com/junpeimay-wq/games/commit/3178d3f4231e16336737fea08fdedbdc06268c91))
* Firebase Auth+Firestoreグローバルランキング基盤デモを追加およびADR-0001追加 ([6389628](https://github.com/junpeimay-wq/games/commit/638962807a26b9c04c4e5350478912afc6c14bc3))
* IndexedDBによるハイスコアの保存機能を追加 ([d14d48b](https://github.com/junpeimay-wq/games/commit/d14d48bdfe8c951bf3b4c80deb3d497d9a2264a2))
* ゲーム一覧ページとサムネイル追加 ([aca749f](https://github.com/junpeimay-wq/games/commit/aca749f1bd053cf51e5cf7d4080c67618462002b))
* スマホ・タブレット対応（スワイプ＋方向ボタン） ([bed34cb](https://github.com/junpeimay-wq/games/commit/bed34cbae423fabbd7aa207a0f3d02df8c0c8057))
* ドラッグ＆ドロップ操作、回転機能、中心基準配置、1x1ブロック廃止の追加およびADR-0003追加 ([cfa014d](https://github.com/junpeimay-wq/games/commit/cfa014dc3a1571d7141300bac1567312ec8049fa))
* 上書き可能回数を1回に変更およびADR-0003追加 ([fad2088](https://github.com/junpeimay-wq/games/commit/fad208854053ebe46f7e173e4ccaa3a1430e825b))
* 候補スロット内直接タップ回転とドラッグ＆ドロップ配置の分離追加およびADR-0004追加 ([bfb44d1](https://github.com/junpeimay-wq/games/commit/bfb44d1d581a789873f25e5f5a6f360a48302565))
* 全ページにGoogle Analytics (GA4) タグ (G-FDT7JTRCNE) を導入およびADR-0005追加 ([6c85aa3](https://github.com/junpeimay-wq/games/commit/6c85aa3047a33e880c26fb6c68e055089545b7bc))
* 地図記号クイズとリリース自動化を追加 ([#6](https://github.com/junpeimay-wq/games/issues/6)) ([703e0c2](https://github.com/junpeimay-wq/games/commit/703e0c2f71fcac5d73ee1d682732986e321923a6))
* 戦略的〇×ゲーム（上書きルール追加）の新規開発とADR-0001追加 ([5531583](https://github.com/junpeimay-wq/games/commit/553158372572cc4921adfb983bdbfc0c97c07203))


### Bug Fixes

* CPUの序盤における無意味な初手上書きの回避と温存アルゴリズム追加およびADR-0005追加 ([0227559](https://github.com/junpeimay-wq/games/commit/0227559ec445aa8791b847e054efe15385b49fe7))
* snakeをサブモジュールから通常ファイルに変更 ([a88e1a3](https://github.com/junpeimay-wq/games/commit/a88e1a363d846eadf33f51e78810a5eb86148375))
* ブロックが盤面からはみ出す際の警告・配置キャンセル処理の追加およびADR-0002追加 ([46287ca](https://github.com/junpeimay-wq/games/commit/46287cac8c860352504b4c4e6a7ee2a02c184503))
* 上書き勝利を含むリーチ検出機能をCPU AIに追加およびADR-0004追加 ([96f48e3](https://github.com/junpeimay-wq/games/commit/96f48e3cdaa50f604d237685bd5718a7fb2de4aa))

## Changelog

Notable changes to this project are recorded here. Entries and version numbers are maintained by Release Please.
