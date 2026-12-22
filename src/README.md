# アプリのソース(src)

Power Apps キャンバスアプリのローカル表現を置く場所です。
**現在のアプリの正本は Power Platform** です。このフォルダーのファイルは、AI を使った開発・分析、ソース管理、レビューのための写しです。

## 構成

`sync_canvas` で同期すると、`app/` に次のファイルができます(`app/.gitkeep` は、空のフォルダーを Git に残すためのものです)。

| パス | 内容 |
| --- | --- |
| `app/App.pa.yaml` | アプリ全体の定義(`OnStart`、共通の関数(`Formulas`)、スタート画面など) |
| `app/_EditorState.pa.yaml` | Studio のエディターの状態(画面の並びなど)。手で編集しない |
| `app/scr*.pa.yaml` | 画面ごとの定義(1 画面 1 ファイル) |
| `app/Components/` | コンポーネントと関数の定義 |

画面ごとの設計は `docs/design/steps/<画面ID>/` に置きます。画面 ID と、画面のファイル名の対応は、各画面の設計書(step 文書)に書きます。

## 扱い方

- 作業ディレクトリは **`src\app`** です(`src/` ではない)。`sync_canvas` と `compile_canvas` には、リポジトリのルートからの絶対パスで `src\app` を指定します。
- 変更の前に、必ず `sync_canvas` で Studio の最新の状態を取り込みます。同期が完了していないファイルを、現在の状態と見なさないでください。
- `.pa.yaml` を通常のソースファイルとして直接編集せず、キャンバスアプリのオーサリングスキルと Canvas Authoring MCP ツールで変更します。変更後は `compile_canvas` と `sync_canvas` で、結果を確認します。
- 「No files returned」や HTTP 401 は未接続のサインです。`connect` で再接続してから同期します(手順は [`.github/copilot-instructions.md`](../.github/copilot-instructions.md))。
- 調査の作業では、アプリを変更しません。
- Studio での保存と公開は、人が行います。E2E テストを行う場合は、公開済みのアプリを対象にします。

## 同期のあとに確認すること

- 同期のたびに、Studio が既定値のプロパティを落とすことがあります。大きな置換の前には、現在の文字列を見直してください。
- 削除したはずの画面が復活していないか、`git status` で確認してください。
