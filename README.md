# power-apps-project-template

Power Apps キャンバスアプリを、AI(GitHub Copilot)を使って開発するプロジェクトのテンプレートです。
設計書、仕様、レビュー、AI を使った開発の指示書の置き場と、共通の開発標準(`standards/`)への参照を用意しています。
**アプリの正本は Power Platform** です。`src/app` は、AI を使った開発・分析、ソース管理、レビューのためのローカル表現(`.pa.yaml`)です。

## 開始手順

1. このテンプレートからリポジトリを作り、`--recurse-submodules` 付きで clone します。

   ```powershell
   git clone --recurse-submodules <リポジトリの URL>
   cd <リポジトリ名>
   # 既に clone 済みの場合は、共通標準(submodule)を初期化する:
   .\setup.ps1
   ```

2. この README の 1 行目と冒頭の説明を、プロジェクトの名前と概要に書き換えます。

- このリポジトリと、共通標準のリポジトリ(`k0003k/power-apps-canvas-standards`)の両方へのアクセスが必要です。必要に応じて SAML/SSO 認証を行ってください。トークンを管理対象のファイルに書かないでください。
- AI を使った開発には、GitHub Copilot CLI と Canvas Authoring MCP を使います。接続の手順と、接続エラーの回避方法は [`.github/copilot-instructions.md`](.github/copilot-instructions.md) を参照してください。

初めての方は、[docs/start-here.md](docs/start-here.md) から読んでください。

## 構成と開発手順

| パス | 用途 |
| --- | --- |
| `src/app/` | キャンバスアプリのローカル表現(`.pa.yaml`)。作業ディレクトリは `src\app` を使う([`src/README.md`](src/README.md)) |
| `docs/design/` | 画面ごとの設計書(`steps/<画面ID>/`) |
| `docs/specs/` | データソースの定義(例: `sharepoint-lists/`)、画面の要件、テスト計画・テストケース(`tests/<画面ID>/`) |
| [`docs/adr/`](docs/adr/index.md) | アーキテクチャ決定記録(画面ごとのフォルダーに分けて管理) |
| `docs/review/` | レビューの観点([`criteria/`](docs/review/criteria/README.md))と、画面ごとのレビュー結果 |
| [`docs/knowledge/`](docs/knowledge/knowledge.md) | 実装ナレッジ(Power Fx・SharePoint・テストでつまずいた点と対処) |
| [`tools/`](tools/README.md) | 補助スクリプト。文書の整合確認(`check-consistency.mjs`) |
| [`standards/`](standards/README.md) | 共通の開発標準(Git submodule) |
| [`.github/prompts/`](.github/prompts/) | 開発工程のプロンプト(調査、計画、実装と検証)と、ひな形・依頼文(`templates/`) |
| [`.github/agents/`](.github/agents/review.agent.md) | `review` エージェント(設計、実装、テストを標準と突き合わせてレビューする) |
| [`.github/skills/`](.github/skills/doc-consistency/SKILL.md) | スキル。`doc-consistency`(文書の整合確認) |
| [`.github/instructions/`](.github/instructions/) | ファイル種別ごとの指示(共通、ADR) |
| [`CHANGELOG.md`](CHANGELOG.md) | このテンプレートの仕組みの変更履歴 |

`docs/design/`、`docs/specs/`、`docs/review/<画面ID>/` などのフォルダーは、最初の成果物を作るときに作成します。

重要な開発タスクは、**調査 → 計画 → 実装と検証**の順に進めます。調査と計画を終えるまで、実装は始めません。
プロンプトは再利用できる文書で、スラッシュコマンドではありません。テストの場合は、各プロンプト末尾の「テスト工程の場合(追加)」を使います。
成果物のレビューは、画面 ID と対象(design、implementation、test-plan、test-implementation、test-results)を指定して `review` エージェントに依頼します。結果は `docs/review/<画面ID>/` に出力されます。

判断の優先順位は次のとおりです。

1. `docs/` の、プロジェクトの要件とアーキテクチャ上の決定
2. `standards/` の共通の開発標準
3. このプロジェクトの既存の実装パターン
4. Power Platform の一般的なベストプラクティス

## キャンバスアプリを扱うときの注意

- `sync_canvas` と `compile_canvas` の作業ディレクトリは、`src/` ではなく **`src\app`** を使います(`src/` だとファイルが 0 件で返ります)。
- 「No files returned」や HTTP 401 は未接続のサインです。`connect`(`app_id` と `environment_id` を指定)で再接続してから `sync_canvas` を実行します。
- 同期が完了していない `src/app` は、現在の Power Platform の状態とは限りません。古いファイルに頼らず、同期の失敗を報告してください。
- 調査では、アプリを変更しません。
- `compile_canvas` は、1 つでもエラーがあると何も反映しません。既存の画面のエラーが原因になることがあります。

## テスト

- テスト計画、テストデータ、テストケース(YAML)、結果は `docs/specs/tests/<画面ID>/` に置きます。ひな形は [`.github/prompts/templates/`](.github/prompts/templates/) にあります。
- E2E テストの基盤(Playwright)と、テスト用のスキルは、このテンプレートにはまだ含まれていません。導入する場合は `tests/e2e/` に置きます。

## 共通標準(`standards/`)

- `standards/` は、コピーではなく Git submodule です。作業では変更しません。標準が誤っている、曖昧である、不足している場合は、改善候補として報告してください。
- 版を上げるときは、差分を確認して承認を得たうえで、submodule の参照を明示的に更新します。
