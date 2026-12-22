# docs の案内

このフォルダーは、アプリの設計、仕様、レビュー、ナレッジを置く場所です。リポジトリ全体の説明は、[ルートの README](../README.md) を参照してください。

| フォルダー・ファイル | 内容 |
| --- | --- |
| [`start-here.md`](start-here.md) | 初めての方向けの読み方と、作業の始め方 |
| `design/` | 画面ごとの設計書(`steps/<画面ID>/`)、画面イメージ(`screens/`) |
| `specs/` | データソースの定義(例: `sharepoint-lists/`)、画面の要件、テスト計画・テストケース(`tests/<画面ID>/`) |
| [`adr/`](adr/index.md) | アーキテクチャ決定記録。画面ごとのフォルダー(`adr/<画面IDの小文字>/`)に分ける |
| `review/` | レビューの観点([`criteria/`](review/criteria/README.md))、画面ごとのレビュー結果(`review/<画面ID>/`) |
| [`knowledge/`](knowledge/knowledge.md) | 実装ナレッジ |
| `reference/` | 原本の参考資料(編集しない) |

`design/`、`specs/`、`reference/` などのフォルダーは、最初の成果物を置くときに作成します。

## 画面ごとの成果物

画面 ID(例: `XX-01`)ごとに、次の場所に成果物を置きます。整合確認のツール([`tools/check-consistency.mjs`](../tools/README.md))は、この配置を前提にしています。

| 工程 | 場所 |
| --- | --- |
| 調査 | `design/steps/<画面ID>/<画面ID>_research.md` |
| 計画・設計 | `design/steps/<画面ID>/`(実装計画、step 文書) |
| ADR | `adr/<画面IDの小文字>/`(ADR の本文 `NNNN-*.md` と、画面の索引 `index-*.md`。ADR のある画面のみ) |
| テスト | `specs/tests/<画面ID>/` |
| レビュー結果 | `review/<画面ID>/` |

## 注意

- `reference/` の資料は原本です。実装の根拠にする場合は、`design/` と `specs/` に整理した版を使ってください。
- 確定していない内容は、「仮置き」または「確認中」と明記します。
