# 観点: 実装した画面(implementation)

対象: `src/app/` の画面ファイル、`App.pa.yaml` の関連部分、共有画面の差分。

| # | 観点 | 確認内容 | 突合先 |
|---|---|---|---|
| I1 | 仕様・設計どおり動作する | 機能一覧の各機能、検索条件、初期表示、遷移先が、step-01〜03・ADR と一致する。設計との差分が記録されている | step-01〜03、ADR、research |
| I2 | Power Apps / Power Automate の責務分担が適切 | Automate の要否が設計どおり。重い処理・集計を画面側に持ち込んでいない。画面と UDF の分担が適切 | ADR、research |
| I3 | Patch() などの CRUD が正しい | 更新対象の特定、更新の順序、失敗時の部分更新、更新後の画面反映(`Refresh` の要否)、Form/Patch の使い分け | dev_standard §5 |
| I4 | 必須・入力値チェックが適切 | 空条件、変更なしの更新抑止、対象が見つからない場合、二重実行の防止 | dev_standard §5、§7.3、§7.4 |
| I5 | エラー処理・ログがある | `IfError`、通知、エラーログの追加、保存中フラグなどの状態の戻し忘れ、観測可能性 | dev_standard §2.4、§5.3、§8.9 |
| I6 | Delegation など性能上の問題がない | 委任できない関数、`Distinct`、ネストした `Filter`、データ行の制限(500 件)、AppChecker の結果 | dev_standard §7.6、`get_appchecker_errors` |
| I7 | SharePoint の型・列定義と整合する | Text と Number の変換、Choice/User/Boolean の参照方法、列の内部名、必須・既定値、データソース名 | `docs/specs/sharepoint-lists/`、`get_data_source_schema` |
| I8 | 権限・添付などのセキュリティ上の問題がない | 権限制御の方針(権限制御の ADR)と実装の一致、ログに個人情報が入っていないか、添付の扱い、直接 URL や ID の指定で見えてはいけないものが見えない | 権限制御の ADR、dev_standard §9 |
| I9 | UI・コンテナ・操作性が開発標準に準拠 | コンテナ構成、固定座標、伸縮、色、AccessibleLabel、通知、導線、既存画面との統一、`get_accessibility_errors` の結果 | dev_standard §1〜§3、§8.4 |
| I10 | 命名・共通化・ハードコードなど保守性 | 命名規則、文言・色・ステータス値(「承認済」など)のハードコード、コピペ式、`With`/`If` のネスト、コメント | naming-conventions、dev_standard §7 |

## 補助観点

| # | 観点 | 確認内容 |
|---|---|---|
| X1 | 他画面への影響 | 共有画面(例: メニュー画面)の差分が最小で、既存の動作を壊していない(`git diff --ignore-cr-at-eol`) |
| X2 | ツール結果 | AppChecker、accessibility の指摘のうち、対象画面に関するもの(既存画面の指摘と区別する) |
| X3 | 設計との乖離 | 実装が設計と違う箇所が、ドキュメントに反映されている |
