# tools

リポジトリ全体で使う補助スクリプトを置く。

| ファイル | 用途 |
|---|---|
| `check-consistency.mjs` | 文書の機械的な食い違い(リンク切れ、ADR の索引、Case ID、状態、ひな形の章)を検出する。スキル `doc-consistency` から使う |

## check-consistency.mjs

### 使い方

Node.js 20 以上で、リポジトリ直下から実行する。外部パッケージは使わない。

```powershell
node tools/check-consistency.mjs                  # 変更した文書(git の未コミット・未追跡)
node tools/check-consistency.mjs --screen XX-01   # 画面ごと
node tools/check-consistency.mjs --all            # docs 全体
node tools/check-consistency.mjs --screen XX-01 --out tmp.md   # 結果の出力先を指定
```

- 結果は `tools/out/consistency_<対象>_<yyyymmdd-hhmmss>.md` に全件を書く(Git の管理外)。画面には件数と上位 10 件だけを出す。
- 終了コードは、エラーがあれば 1、なければ 0(警告だけなら 0)。引数の誤りは 2。
- **文書は変更しない**。直すかどうかは、結果を見て人が決める。
- リポジトリ直下は、スクリプトの場所(`tools/` の 1 つ上)で決まる。実行するフォルダーには依らない。

### 前提とするフォルダーの規約

画面ごとの文書は、次の場所に置く。画面 ID は、`docs/design/steps/`・`docs/specs/tests/`・`docs/adr/` の直下のフォルダー名を大文字にしたもの(`--screen` の値も大文字にして比べる)。`docs/adr/` の直下のフォルダーは、すべて画面として扱う。

| 場所 | 置くもの | 使う検出 |
|---|---|---|
| `docs/design/steps/<画面ID>/`(下のフォルダーも含む) | 設計の文書(`*_implementation-plan.md`、`step-NN_*.md`) | L1・L2・S1・T1、C3・R1(文書に書いた Case ID と範囲) |
| `docs/specs/tests/<画面ID>/` | Test Specification の YAML(`*.yaml`・`*.yml`)、単体テスト計画書(`*_unit-test-plan(_rN).md`)、テストデータ・テスト結果などの文書 | L1・L2・S1・T1、C1・C2・C3・R1・S2(C・R・S2 は直下のファイルだけを読む) |
| `docs/review/<画面ID>/` | レビュー結果 | L1・L2(`--screen` と `--all` の対象。画面 ID の一覧には加えない) |
| `docs/adr/<画面ID の小文字>/` | 画面の ADR の索引 `index-*.md`(1 つ)と、ADR `NNNN-*.md`(4 桁の番号) | L1・L2・A1・A2 |
| `tests/e2e/specs/<test_spec_id>.spec.ts` | Playwright の spec | C1(YAML と spec)。**フォルダーがなければ、YAML と spec の C1 を飛ばす**(結果の「補足」に出す) |
| `.github/prompts/templates/` | ひな形(文書のファイル名との対応は「検出」の後の表) | T1 |

ファイルの中で読むもの:

- **YAML**: 行頭の `test_spec_id:`(`FUT-<画面ID>-NNN`、NNN は 3 桁)、`status:`、`automation:` と、`cases` の `- case_id: Cnnn`(1 行で書く `- { case_id: Cnnn, automation: … }` も読む)と、Case の下の `automation:`。同じ `case_id` が 2 回目に出たら(別の一覧での再掲)読まない。Case の `automation` がなければ Spec の `automation`、それもなければ `automated` とみなす。
- **spec**: `${SPEC}-Cnnn` と、引用符(`'`・`"`・バッククォート)で囲んだ `Cnnn` を Case ID として読む。
- **計画書**: `## 3.` の表で「Case 数」の列がある表の `FUT-…-NNN` の行と、`## 6.` の中で `FUT-…-NNN` で始まる見出し(`###` 以下)の下の表で、1 列目が `Cnnn` の行(2 列目が「欠番」の行は除く)。
- **ADR の索引**: `| NNNN | [題名](ファイル) | ステータス | 日付 |` の形の行(1 列目が 4 桁の番号)。
- **ADR**: 冒頭 15 行の「ステータス: Accepted」のような英語の語と、「日付: yyyy-mm-dd」。
- **Spec の系列**(R1): Spec 番号の 100 の位が同じものを、同じ系列とする(例: 101〜107)。

### 対象

| 指定 | 文書 | 画面ごとの検出(A・C・R・S2) |
|---|---|---|
| なし | `git status` の変更・未追跡の `.md`(移動元は除く) | 変更したファイルがある画面 |
| `--screen <画面ID>` | `docs/design/steps/<画面ID>/`、`docs/specs/tests/<画面ID>/`、`docs/review/<画面ID>/`、`docs/adr/<小文字の画面ID>/` | 指定した画面 |
| `--all` | `docs/`、`.github/`(ひな形を含む)、`README.md`、`CHANGELOG.md` | すべての画面 |

除外するフォルダー: `standards`、`node_modules`、`.git`、`playwright-report`、`test-results`、`evidence`、`tools/out`。

### 検出

| ID | 重大度 | 内容 | 除外・補足 |
|---|---|---|---|
| L1 | エラー | md の相対リンク `[..](..)` の先がない | http などの URL、`#` だけ、`<>` を含むもの、フェンスとインラインコードの中は除く |
| L2 | 警告 | バッククォートで書いた `docs/`・`tests/`・`src/`・`.github/`・`standards/`・`tools/` のパスの先が、リポジトリ直下からも、その文書のフォルダーからもない | `<>*{}$…〜` や空白を含むもの、同じ行に「旧・削除・移動・廃止」がある行は除く。`:行番号` と `#…` は外して確かめる |
| A1 | エラー | ADR の索引(`docs/adr/<画面>/index-*.md`)と ADR ファイルの抜け・リンクの食い違い | |
| A2 | エラー | 索引のステータス・日付が、ADR 本文の「ステータス:」「日付:」と違う | ステータスは英語の語だけを比べる(大小文字は無視) |
| C1 | エラー | Case ID の対応: YAML の `case_id` と spec、計画書 6 章の Case の表と YAML | spec と比べるのは `automation` が `automated`・`hybrid` の Case だけ。`tests/e2e/specs` がなければ、YAML と spec の対応は飛ばす。計画書の「欠番」の行は除く。`C001〜C005` は展開する |
| C2 | エラー | 計画書 3 章の「Case 数」の列と、YAML の Case の数が違う | 「Case 数」の列がない計画書は飛ばす |
| C3 | エラー | 文書に書いた `108-C004`・`FUT-XX-01-108-C004` が YAML にない | YAML がない番号、「旧・廃止・欠番・仮番号・削除」を含む行と章、他の画面の ID がある行と表は除く |
| R1 | 警告 | `101〜107` のような範囲の終わりが、同じ系列の最新の Spec より前 | 過去の記録(その時点の範囲)なら問題ない |
| S1 | エラー | 冒頭の `\| 状態 \|` に、ひな形の語が 2 つ以上ある(`<>` の消し忘れ)。テスト結果に `active`・`suspended` がある | |
| S2 | エラー | YAML の `status` が 5 つの語以外。計画書の状態と YAML の `status` が違う | |
| T1 | エラー | `##` の章の名前・番号・順番が、ひな形(`.github/prompts/templates/`)と違う | 名前は前方一致。`<n+1>` などの番号は問わない |

状態の語は `draft` / `approved` / `active` / `suspended` / `retired`(テスト結果は `draft` / `approved` / `retired`)。

文書の種類はファイル名で決める。

| ファイル名 | ひな形 |
|---|---|
| `*_implementation-plan.md` | `design-plan.template.md` |
| `step-NN_*container.md` / `*layout.md` / `*logic.md` | `design-step.template.md` の A / B / C |
| `step-00_*_change-yyyymmdd.md` | `design-step.template.md` の D |
| `*_unit-test-plan(_rN).md` | `test-plan.template.md` |
| `*_test-data(_rN).md` | `test-data.template.md` |
| `*_test-results(_rN).md` | `test-results.template.md` |

### ひな形の前の文書

冒頭の状態が日本語(例: 「承認済み」)の文書は、ひな形を作る前の文書として、S1・T1 を飛ばし、結果の「ひな形の前の文書」に一覧だけを出す。既存の文書をひな形に合わせて書き直さない方針に合わせるため。

### 検出しないこと

- 内容の正しさ(要件と設計の一致、期待結果の妥当性)。これは `review` エージェントが見る。
- `src/app/` の `.pa.yaml`、Excel、画像の中身。
- 他の画面の Case ID(例: XX-02 の文書に書いた XX-01 の `006-C007`)。
- 過去の記録の判定。R1 と、過去の記録に残った旧 ID の C3 は、人が見て判断する。
