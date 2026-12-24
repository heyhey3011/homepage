# 詩吟大辞典の作り方

2026-12-24 に、1つの画面で切り替える方式から「1項目＝1ページ」に作り替えました。

- 文章の元：`apps/shigin-jiten/data/*.js`（直すのはここだけ。`k/` などのページは自動で作られるので手で直さない）
- 並べ方・困りごとの入口・同じ意味の言葉：`scripts/jiten/config.cjs`
- 見た目と動き：`apps/shigin-jiten/assets/jiten.css`、`jiten.js`

## 文章を足す・直すとき

1. `data/` のファイルを直す
2. 新しい項目は、`config.cjs` の並べ方にも id を足す（足さないと「そのほか」に入る）
3. `node scripts/jiten/build.cjs`（ページとサイト地図を作り直す）
4. `node scripts/jiten/check.cjs`（リンク切れ・取りこぼしの点検。「問題なし」になるまで直す）
5. `data/` と作り直したページをまとめて公開する

項目の id はページの住所になるので、公開後は変えない。
