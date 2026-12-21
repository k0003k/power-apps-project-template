# はじめに

初めてこのリポジトリで作業する方向けの手順です。詳しい構成は、[ルートの README](../README.md) を参照してください。

## 1. 準備する

1. リポジトリを `--recurse-submodules` 付きで clone する(clone 済みなら、ルートで `.\setup.ps1`)。
2. GitHub Copilot CLI と Canvas Authoring MCP を使えるようにする([`.github/copilot-instructions.md`](../.github/copilot-instructions.md))。

## 2. 読む順番

1. [`.github/copilot-instructions.md`](../.github/copilot-instructions.md): 開発の進め方(調査、計画、実装と検証)と、キャンバスアプリの扱い。
2. [`standards/README.md`](../standards/README.md): 共通の開発標準の索引。必要な文書だけを読む。
3. 対象の画面の設計書(`design/steps/<画面ID>/`)と、データソースの定義(例: `specs/sharepoint-lists/`)。
4. [`knowledge/knowledge.md`](knowledge/knowledge.md): 実装ナレッジ。計画と実装の前に、関係する項目を読む。

## 3. 作業の流れ

| 工程 | 使うもの |
| --- | --- |
| 調査 | [`.github/prompts/1_task-research.prompt.md`](../.github/prompts/1_task-research.prompt.md) |
| 計画 | [`.github/prompts/2_task-plan.prompt.md`](../.github/prompts/2_task-plan.prompt.md) |
| 実装と検証 | [`.github/prompts/3_task-implement.prompt.md`](../.github/prompts/3_task-implement.prompt.md) |
| レビュー | `review` エージェント(画面 ID と対象を指定)。結果は `docs/review/<画面ID>/` |
| 整合確認 | スキル `doc-consistency`([`tools/README.md`](../tools/README.md))。文書を作成・更新した後、レビューの前に実行する |

- 調査と計画を終えるまで、実装は始めません。
- テストの場合は、各プロンプト末尾の「テスト工程の場合(追加)」を使い、成果物は `docs/specs/tests/<画面ID>/` に置きます。
- 依頼文の雛形は [`.github/prompts/templates/`](../.github/prompts/templates/) にあります。

## 4. キャンバスアプリを変更するとき

1. 作業の前に、`sync_canvas`(作業ディレクトリは `src\app`)で最新の状態を取り込む。
2. 変更はキャンバスアプリのオーサリングツールで行い、`.pa.yaml` を直接書き換えない。
3. 変更後は `compile_canvas`、`sync_canvas` の順に実行して、結果を確認する。
4. Studio で保存と公開をする。

接続が切れたときの対処は、[ルートの README](../README.md) の「キャンバスアプリを扱うときの注意」を参照してください。

## 5. 困ったとき

- つまずいた点と対処は、[`knowledge/knowledge.md`](knowledge/knowledge.md) にまとめています。新しく分かったことは追記してください。
- 画面の仕様に不明点がある場合は、推測せずに担当者への確認事項として書いてください。
