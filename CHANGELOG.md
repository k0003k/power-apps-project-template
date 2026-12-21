# 変更履歴

このテンプレートの、開発の進め方を支える仕組み(指示書・プロンプト・エージェント・レビュー観点・ひな形・スキル・ツール・README)の変更をまとめる。

このテンプレートから作ったプロジェクトでは、この表を残したまま、プロジェクトでの仕組みの変更を追記してよい。画面ごとの成果物の変更は、各画面の設計・テスト文書の変更履歴に書く。

## 1. 変更履歴

| # | 区分 | ファイル | 内容 | 日付 |
|---|---|---|---|---|
| 1 | 指示書・プロンプト・文書 | `.github/copilot-instructions.md`<br>`.github/prompts/1_task-research.prompt.md`<br>`.github/prompts/2_task-plan.prompt.md`<br>`.github/prompts/3_task-implement.prompt.md`<br>`README.md`<br>`docs/README.md`<br>`docs/start-here.md`<br>`src/README.md`<br>`.gitignore`<br>`src/app/.gitkeep` | 全文を日本語化。作業ディレクトリを `src/` から `src\app` に変更し、接続エラーの回避方法を追記。3 本のプロンプトに「テスト工程の場合(追加)」、計画の成果物の章立て、実装のステージ適用と完了条件を追加。README 類を汎用の内容で作成(詳細は §2.1) | 2026/12/21 |
| 2 | 指示書・ADR | `.github/instructions/general-coding.instructions.md`<br>`.github/instructions/adr.instructions.md`<br>`docs/adr/template.md`<br>`docs/adr/template.ja.md`<br>`docs/adr/index.md`<br>`docs/adr/index.ja.md` | 共通・ADR の指示書と、ADR のテンプレート・索引を追加。ADR を画面ごとのフォルダーに置く規則を明記(詳細は §2.2) | 2026/12/21 |
| 3 | ひな形 | `.github/prompts/templates/` | 設計(実装計画・step)とテスト(計画・データ・結果)のひな形、設計用とテスト用の依頼文を追加 | 2026/12/21 |
| 4 | レビュー | `.github/agents/review.agent.md`<br>`docs/review/criteria/` | `review` エージェントと、設計・実装・テスト計画・テスト実装・テスト結果の観点を追加 | 2026/12/21 |
| 5 | ツール・スキル | `tools/check-consistency.mjs`<br>`tools/README.md`<br>`.github/skills/doc-consistency/SKILL.md` | 文書の機械的な食い違い(リンク切れ、ADR の索引、Case ID の対応と件数、状態の語、ひな形の章)を検出するツールとスキルを追加(詳細は §2.3) | 2026/12/21 |
| 6 | ナレッジ | `docs/knowledge/knowledge.md` | 実装ナレッジ(Power Fx・SharePoint・Playwright の知見)を追加 | 2026/12/21 |
| 7 | 記録 | `CHANGELOG.md` | この変更履歴を新規作成 | 2026/12/21 |

## 2. 変更詳細

### 2.1 指示書・プロンプト・文書(#1)

- テンプレートから作ったプロジェクトで改善した共通部分を、プロジェクト固有の内容(画面 ID、業務の語、環境名、リスト名)を除いて取り込んだ。
- `sync_canvas` の作業ディレクトリを `src/` にすると、ファイルが 0 件で返り、同期に失敗する。そのため `src\app` に変更し、`src/app/.gitkeep` で構成に示した。
- 第 1 段階では、E2E テストの基盤(`tests/e2e`)とテスト用のスキルを含めない。プロンプトでは、スキルへの言及を外し、守る規則だけを残した(§3)。

### 2.2 ADR の置き場所(#2)

- ADR は、画面ごとのフォルダー `docs/adr/<画面IDの小文字>/` に置き、画面の索引 `index-*.md` に登録する。画面に属さない決定は `docs/adr/index.md` に登録する。
- ADR のテンプレート(`template.md`・`template.ja.md`)は、変更しない規則のため、元のまま取り込んだ。テンプレート内の例のリンク(`0005-example.md`)は、整合確認で L1 のエラーとして出る。

### 2.3 整合確認のツール(#5)

- ツールは、`docs/design/steps/<画面ID>/`、`docs/specs/tests/<画面ID>/`、`docs/review/<画面ID>/`、`docs/adr/<画面IDの小文字>/` の配置を前提にする(`tools/README.md`)。
- `tests/e2e/specs` が無い場合は、C1(YAML と spec の対応)を飛ばす。E2E テストの基盤を導入すると、C1 も確かめる。

## 3. 未対応・保留

| 項目 | 状況 |
|---|---|
| E2E テストの基盤(`tests/e2e`、Playwright)と、テスト用のスキル(テストの雛形、テストの実行と結果書の案、確認用データの追加と削除) | 第 2 段階で取り込む。業務に結びついた部分(リスト名、テストデータ、ロール)を切り出す必要がある |
| テストケースの肥大化防止、特定ケースだけの実行(優先度、`--grep` のタグ) | 検討のみ |
| 証跡、HTML レポート、コンソール出力、Excel の扱い | 後で検討 |
