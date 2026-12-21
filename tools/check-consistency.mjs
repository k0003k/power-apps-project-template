#!/usr/bin/env node
// 文書の機械的な食い違いを検出する(文書は変更しない)。使い方は tools/README.md。
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STATUS_WORDS = ['draft', 'approved', 'active', 'suspended', 'retired'];
const RESULT_STATUS_WORDS = ['draft', 'approved', 'retired'];
const EXCLUDE_DIRS = ['standards', 'node_modules', '.git', 'playwright-report', 'test-results', 'evidence', 'tools/out'];
const TEMPLATE_DIR = '.github/prompts/templates';
const SPEC_DIR = 'tests/e2e/specs';
const OLD_PATH_WORDS = /旧|削除|移動|廃止/;
const OLD_CASE_WORDS = /旧|廃止|欠番|仮番号|削除/;
const SPEC_AUTOMATION = ['automated', 'hybrid'];

// ---------- 引数 ----------
function parseArgs(argv) {
  const args = { mode: 'changed', screen: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') args.mode = 'all';
    else if (a === '--screen') {
      args.mode = 'screen';
      args.screen = (argv[++i] ?? '').toUpperCase();
    } else if (a === '--out') args.out = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log('node tools/check-consistency.mjs [--all | --screen <画面ID>] [--out <ファイル>]');
      process.exit(0);
    } else {
      console.error(`不明な引数: ${a}`);
      process.exit(2);
    }
  }
  if (args.mode === 'screen' && !args.screen) {
    console.error('--screen に画面 ID を指定してください(例: --screen XX-01)');
    process.exit(2);
  }
  return args;
}

// ---------- ファイル ----------
const rel = (p) => relative(ROOT, p).split(sep).join('/');
const abs = (p) => join(ROOT, ...p.split('/'));
const readText = (p) => readFileSync(abs(p), 'utf8').replace(/^\uFEFF/, '');
const readLines = (p) => readText(p).split(/\r?\n/);

function isExcluded(relPath) {
  return EXCLUDE_DIRS.some((d) => relPath === d || relPath.startsWith(`${d}/`) || relPath.includes(`/${d}/`));
}

function walk(relDir, filter) {
  const out = [];
  const start = abs(relDir);
  if (!existsSync(start)) return out;
  const stack = [start];
  while (stack.length) {
    const d = stack.pop();
    for (const name of readdirSync(d)) {
      const full = join(d, name);
      const r = rel(full);
      if (isExcluded(r)) continue;
      if (statSync(full).isDirectory()) stack.push(full);
      else if (filter(r)) out.push(r);
    }
  }
  return out.sort();
}

function changedFiles() {
  const raw = execFileSync('git', ['-c', 'core.quotepath=false', 'status', '--porcelain=v1', '-z', '--untracked-files=all'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const files = [];
  const parts = raw.split('\0');
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (!entry) continue;
    const code = entry.slice(0, 2);
    files.push(entry.slice(3));
    if (code.startsWith('R') || code.startsWith('C')) i++; // 移動元を読み飛ばす
  }
  return files.filter((f) => existsSync(abs(f)) && !isExcluded(f));
}

// ---------- 画面 ----------
const screenDirs = {
  design: (s) => `docs/design/steps/${s}`,
  tests: (s) => `docs/specs/tests/${s}`,
  review: (s) => `docs/review/${s}`,
};
const adrDirOf = (s) => `docs/adr/${s.toLowerCase()}`;

function screenOfPath(p) {
  let m = p.match(/^docs\/(?:design\/steps|specs\/tests|review)\/([^/]+)\//);
  if (m) return m[1].toUpperCase();
  m = p.match(/^docs\/adr\/([^/]+)\//);
  if (m) return m[1].toUpperCase();
  m = p.match(/^tests\/e2e\/specs\/FUT-(.+)-\d{3}\.spec\.ts$/);
  if (m) return m[1].toUpperCase();
  return null;
}

function allScreens() {
  const set = new Set();
  for (const base of ['docs/design/steps', 'docs/specs/tests', 'docs/adr']) {
    const d = abs(base);
    if (!existsSync(d)) continue;
    for (const name of readdirSync(d)) if (statSync(join(d, name)).isDirectory()) set.add(name.toUpperCase());
  }
  return [...set].sort();
}

const isMd = (p) => p.endsWith('.md');

// ---------- 結果 ----------
const findings = [];
const preTemplateDocs = [];
const notes = [];
function add(id, sev, file, line, msg) {
  findings.push({ id, sev, file, line, msg });
}

// ---------- md の解析 ----------
// フェンス(``` / ````)の中の行を除いた行を返す
function mdLines(p) {
  const lines = readLines(p);
  const result = [];
  let fence = null;
  lines.forEach((text, i) => {
    const m = text.match(/^\s*(`{3,}|~{3,})/);
    if (m) {
      if (!fence) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      return;
    }
    if (!fence) result.push({ no: i + 1, text });
  });
  return result;
}

function headerStatus(p) {
  const lines = readLines(p).slice(0, 40);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\|\s*状態\s*\|(.*)\|\s*$/);
    if (m) return { no: i + 1, value: m[1].trim() };
  }
  return null;
}

function statusWordsIn(value) {
  return STATUS_WORDS.filter((w) => new RegExp(`\\b${w}\\b`).test(value));
}

// 冒頭の状態がひな形の語で始まる文書だけを、ひな形の対象とする
function templateStatus(p) {
  const st = headerStatus(p);
  if (!st) return null;
  const m = st.value.match(/^[*`\s<]*([a-z]+)\b/);
  if (m && STATUS_WORDS.includes(m[1])) return { ...st, word: m[1] };
  return { ...st, word: null };
}

// ---------- L1・L2 リンクとパス ----------
function checkLinks(p) {
  const dir = dirname(p);
  for (const { no, text } of mdLines(p)) {
    const noCode = text.replace(/`[^`]*`/g, '');
    const re = /\[[^\]]*\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g;
    for (const m of noCode.matchAll(re)) {
      if (/[<>]/.test(m[1])) continue;
      let target = m[1];
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
      target = target.split('#')[0];
      try {
        target = decodeURIComponent(target);
      } catch {}
      if (!target) continue;
      const resolved = rel(resolve(abs(dir), target));
      if (!existsSync(abs(resolved))) add('L1', 'エラー', p, no, `リンク先がない: ${m[1]}`);
    }
    for (const m of text.matchAll(/`([^`]+)`/g)) {
      let target = m[1].trim().replace(/\\/g, '/');
      if (!/^(docs|tests|src|\.github|standards|tools)\//.test(target)) continue;
      if (/[<>*{}$…〜～\s]|\.\.\./.test(target)) continue;
      if (OLD_PATH_WORDS.test(text)) continue;
      target = target.replace(/(:\d+(-\d+)?|#.*)$/, '');
      if (!existsSync(abs(target)) && !existsSync(resolve(abs(dir), target)))
        add('L2', '警告', p, no, `パスの先がない: \`${m[1]}\``);
    }
  }
}

// ---------- A1・A2 ADR ----------
function checkAdr(screen) {
  const dir = adrDirOf(screen);
  if (!existsSync(abs(dir))) return;
  const files = readdirSync(abs(dir));
  const index = files.find((f) => /^index-.*\.md$/.test(f));
  const adrFiles = files.filter((f) => /^\d{4}-.*\.md$/.test(f));
  if (!index) {
    if (adrFiles.length) add('A1', 'エラー', dir, null, '画面の索引(index-*.md)がない');
    return;
  }
  const indexPath = `${dir}/${index}`;
  const rows = new Map();
  readLines(indexPath).forEach((text, i) => {
    const cells = text.split('|').map((c) => c.trim());
    if (cells.length < 6 || !/^\d{4}$/.test(cells[1])) return;
    const link = cells[2].match(/\]\(([^)]+)\)/);
    rows.set(cells[1], { no: i + 1, file: link ? link[1] : null, status: cells[3], date: cells[4] });
  });
  for (const f of adrFiles) {
    const num = f.slice(0, 4);
    const row = rows.get(num);
    const p = `${dir}/${f}`;
    if (!row) {
      add('A1', 'エラー', indexPath, null, `索引に ${num}(${f})がない`);
      continue;
    }
    if (row.file && basename(row.file) !== f) add('A1', 'エラー', indexPath, row.no, `${num} のリンク先(${row.file})がファイル名(${f})と違う`);
    const body = readLines(p).slice(0, 15).join('\n');
    const st = body.match(/ステータス\s*[:：]\s*([A-Za-z]+)/);
    const dt = body.match(/日付\s*[:：]\s*(\d{4}-\d{2}-\d{2})/);
    const idxSt = row.status.match(/[A-Za-z]+/);
    if (st && idxSt && st[1].toLowerCase() !== idxSt[0].toLowerCase())
      add('A2', 'エラー', indexPath, row.no, `${num} のステータスが本文(${st[1]})と違う(索引: ${idxSt[0]})`);
    if (dt && row.date && !row.date.includes(dt[1])) add('A2', 'エラー', indexPath, row.no, `${num} の日付が本文(${dt[1]})と違う(索引: ${row.date})`);
  }
  for (const [num, row] of rows) {
    if (!adrFiles.some((f) => f.startsWith(`${num}-`))) add('A1', 'エラー', indexPath, row.no, `${num} の ADR ファイルがない`);
  }
}

// ---------- テスト文書の読み取り ----------
function readYaml(p) {
  const lines = readLines(p);
  const spec = { path: p, id: null, status: null, statusLine: null, automation: null, cases: new Map() };
  let current = null;
  lines.forEach((text, i) => {
    let m = text.match(/^test_spec_id:\s*(\S+)/);
    if (m) spec.id = m[1];
    m = text.match(/^status:\s*(\S+)/);
    if (m) {
      spec.status = m[1];
      spec.statusLine = i + 1;
    }
    m = text.match(/^automation:\s*(\S+)/);
    if (m) spec.automation = m[1];
    m = text.match(/^\s*-\s*\{?\s*case_id:\s*(C\d{3})/);
    if (m) {
      if (spec.cases.has(m[1])) {
        current = null; // 別の一覧(n_a など)での再掲は読まない
        return;
      }
      const inline = text.match(/[{,]\s*automation:\s*([\w-]+)/);
      current = { id: m[1], automation: inline ? inline[1] : null };
      spec.cases.set(m[1], current);
      return;
    }
    if (/^\S/.test(text)) current = null;
    m = text.match(/^\s+automation:\s*(\S+)/);
    if (m && current) current.automation = m[1];
  });
  return spec;
}

function specCases(specId) {
  const p = `${SPEC_DIR}/${specId}.spec.ts`;
  if (!existsSync(abs(p))) return null;
  const text = readText(p);
  const ids = new Set();
  for (const m of text.matchAll(/\$\{SPEC\}-(C\d{3})\b/g)) ids.add(m[1]);
  for (const m of text.matchAll(/['"`](C\d{3})['"`]/g)) ids.add(m[1]);
  return { path: p, ids };
}

function expandCaseIds(cell) {
  const ids = new Set();
  for (const m of cell.matchAll(/C(\d{3})\s*[〜～~]\s*C?(\d{3})/g)) {
    for (let n = Number(m[1]); n <= Number(m[2]); n++) ids.add(`C${String(n).padStart(3, '0')}`);
  }
  for (const m of cell.matchAll(/C\d{3}/g)) ids.add(m[0]);
  return ids;
}

// 計画書の 3 章(Case 数)と 6 章(Spec ごとの Case)
function readPlan(p) {
  const plan = { counts: new Map(), cases: new Map() };
  let chapter = null;
  let countCol = -1;
  let spec = null;
  let specLevel = 0;
  for (const { no, text } of mdLines(p)) {
    const h = text.match(/^(#{2,5})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      if (level === 2) {
        chapter = (h[2].match(/^(\d+)[.\s]/) || [])[1] ?? null;
        spec = null;
        countCol = -1;
        continue;
      }
      const fut = h[2].match(/^(FUT-[A-Za-z0-9-]+-\d{3})(?![\w-])/);
      if (chapter === '6' && fut) {
        spec = fut[1];
        specLevel = level;
        if (!plan.cases.has(spec)) plan.cases.set(spec, { no, ids: new Set() });
      } else if (spec && level <= specLevel) spec = null;
      continue;
    }
    if (!text.startsWith('|')) continue;
    const cells = text.split('|').slice(1, -1).map((c) => c.trim());
    if (chapter === '3') {
      const idx = cells.findIndex((c) => /Case\s*数/.test(c));
      if (idx >= 0) {
        countCol = idx;
        continue;
      }
      const fut = cells[0]?.match(/^(FUT-[A-Za-z0-9-]+-\d{3})$/);
      if (fut && countCol >= 0) {
        const n = cells[countCol]?.match(/^\d+/);
        if (n) plan.counts.set(fut[1], { no, count: Number(n[0]) });
      }
    }
    if (chapter === '6' && spec && /^C\d{3}/.test(cells[0] ?? '') && !/^\**[(（]?欠番/.test(cells[1] ?? '')) {
      for (const id of expandCaseIds(cells[0])) plan.cases.get(spec).ids.add(id);
    }
  }
  return plan;
}

// ---------- C・R・S2 画面のテスト ----------
function checkTests(screen) {
  const dir = screenDirs.tests(screen);
  if (!existsSync(abs(dir))) return;
  const files = readdirSync(abs(dir));
  const yamls = new Map();
  for (const f of files.filter((f) => /\.ya?ml$/.test(f))) {
    const y = readYaml(`${dir}/${f}`);
    if (y.id) yamls.set(y.id, y);
  }
  const prefix = `FUT-${screen}-`;

  // S2: YAML の status
  for (const y of yamls.values()) {
    if (y.status && !STATUS_WORDS.includes(y.status))
      add('S2', 'エラー', y.path, y.statusLine, `status が規定の語でない: ${y.status}`);
  }

  // C1: YAML と spec(tests/e2e/specs がなければ飛ばす)
  const hasSpecDir = existsSync(abs(SPEC_DIR));
  if (!hasSpecDir && yamls.size) notes.push(`${dir}: ${SPEC_DIR} がないため、YAML と spec の C1 を飛ばした`);
  for (const y of hasSpecDir ? yamls.values() : []) {
    const sc = specCases(y.id);
    const needed = [...y.cases.values()].filter((c) => SPEC_AUTOMATION.includes(c.automation ?? y.automation ?? 'automated')).map((c) => c.id);
    if (!sc) {
      if (needed.length) add('C1', 'エラー', y.path, null, `spec(tests/e2e/specs/${y.id}.spec.ts)がない`);
      continue;
    }
    const missing = needed.filter((id) => !sc.ids.has(id));
    const extra = [...sc.ids].filter((id) => !y.cases.has(id));
    if (missing.length) add('C1', 'エラー', sc.path, null, `YAML の Case が spec にない: ${missing.join(', ')}`);
    if (extra.length) add('C1', 'エラー', sc.path, null, `spec の Case が YAML にない: ${extra.join(', ')}`);
  }

  // C1・C2・S2: 計画書と YAML
  for (const f of files.filter((f) => /_unit-test-plan(_r\d+)?\.md$/.test(f))) {
    const p = `${dir}/${f}`;
    const plan = readPlan(p);
    if (!plan.cases.size) notes.push(`${p}: 6 章に Spec ごとの Case の表が見つからないため、C1 を飛ばした`);
    for (const [specId, { no, ids }] of plan.cases) {
      const y = yamls.get(specId);
      if (!y) {
        add('C1', 'エラー', p, no, `${specId} の YAML がない`);
        continue;
      }
      const missing = [...y.cases.keys()].filter((id) => !ids.has(id));
      const extra = [...ids].filter((id) => !y.cases.has(id));
      if (missing.length) add('C1', 'エラー', p, no, `${specId}: YAML の Case が計画書にない: ${missing.join(', ')}`);
      if (extra.length) add('C1', 'エラー', p, no, `${specId}: 計画書の Case が YAML にない: ${extra.join(', ')}`);
    }
    for (const [specId, { no, count }] of plan.counts) {
      const y = yamls.get(specId);
      if (y && y.cases.size !== count) add('C2', 'エラー', p, no, `${specId}: 3 章の Case 数 ${count} が YAML の ${y.cases.size} 件と違う`);
    }
    const st = templateStatus(p);
    if (st?.word) {
      for (const specId of plan.cases.keys()) {
        const y = yamls.get(specId);
        if (y?.status && y.status !== st.word)
          add('S2', 'エラー', y.path, y.statusLine, `status(${y.status})が計画書の状態(${st.word})と違う`);
      }
    }
  }

  // C3・R1: 文書に書いた Case ID と範囲
  const specNums = [...yamls.keys()].filter((id) => id.startsWith(prefix)).map((id) => Number(id.slice(prefix.length)));
  const seriesMax = new Map();
  const seriesMin = new Map();
  for (const n of specNums) {
    const s = Math.floor(n / 100);
    seriesMax.set(s, Math.max(seriesMax.get(s) ?? n, n));
    seriesMin.set(s, Math.min(seriesMin.get(s) ?? n, n));
  }
  const esc = prefix.replace(/[-]/g, '\\-');
  const caseRe = new RegExp(`(?<![\\w-])(?:${esc})?(\\d{3})-(C\\d{3})(?!\\d)`, 'g');
  const rangeRe = new RegExp(`(?<![\\w-])(?:${esc})?(\\d{3})\\s*[〜～~]\\s*(?:${esc})?(\\d{3})(?!\\d)`, 'g');
  const docs = [...files.filter(isMd).map((f) => `${dir}/${f}`), ...walk(screenDirs.design(screen), isMd)];
  const others = allScreens().filter((s) => s !== screen);
  const otherScreenRe = others.length ? new RegExp(`(?<![\\w-])(?:${others.map((s) => s.replace(/-/g, '-?')).join('|')})(?![\\w])`, 'i') : null;
  for (const p of docs) {
    let oldSection = false;
    let otherTable = null;
    for (const { no, text } of mdLines(p)) {
      const h = text.match(/^#{1,6}\s+(.*)$/);
      if (h) oldSection = OLD_CASE_WORDS.test(h[1]);
      if (!text.startsWith('|')) otherTable = null;
      else if (otherTable === null) otherTable = otherScreenRe?.test(text) ?? false; // 表の見出し行
      const skipCase = oldSection || otherTable || OLD_CASE_WORDS.test(text) || (otherScreenRe?.test(text) ?? false);
      for (const m of skipCase ? [] : text.matchAll(caseRe)) {
        const y = yamls.get(`${prefix}${m[1]}`);
        if (!y) continue; // 他の番号体系(日付など)の誤検出を避ける
        if (!y.cases.has(m[2])) add('C3', 'エラー', p, no, `${m[1]}-${m[2]} が YAML(${y.id})にない`);
      }
      for (const m of text.matchAll(rangeRe)) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        const s = Math.floor(a / 100);
        if (!specNums.includes(a) || !specNums.includes(b) || Math.floor(b / 100) !== s) continue;
        if (a === seriesMin.get(s) && b < seriesMax.get(s))
          add('R1', '警告', p, no, `範囲 ${m[0]} の終わりが最新の Spec(${String(seriesMax.get(s)).padStart(3, '0')})より前(過去の記録なら問題なし)`);
      }
    }
  }
}

// ---------- S1・T1 状態とひな形の章 ----------
function templateKind(p) {
  const f = basename(p);
  if (/_implementation-plan\.md$/.test(f)) return { file: 'design-plan.template.md' };
  if (/^step-00_.*_change-\d{8}\.md$/.test(f)) return { file: 'design-step.template.md', block: 'D' };
  if (/^step-\d{2}_.*container\.md$/.test(f)) return { file: 'design-step.template.md', block: 'A' };
  if (/^step-\d{2}_.*layout\.md$/.test(f)) return { file: 'design-step.template.md', block: 'B' };
  if (/^step-\d{2}_.*logic\.md$/.test(f)) return { file: 'design-step.template.md', block: 'C' };
  if (/_unit-test-plan(_r\d+)?\.md$/.test(f)) return { file: 'test-plan.template.md' };
  if (/_test-data(_r\d+)?\.md$/.test(f)) return { file: 'test-data.template.md' };
  if (/_test-results(_r\d+)?\.md$/.test(f)) return { file: 'test-results.template.md', results: true };
  return null;
}

const templateCache = new Map();
function templateHeadings(kind) {
  const key = `${kind.file}#${kind.block ?? ''}`;
  if (templateCache.has(key)) return templateCache.get(key);
  const lines = readLines(`${TEMPLATE_DIR}/${kind.file}`);
  let body = lines;
  if (kind.block) {
    const start = lines.findIndex((l) => new RegExp(`^## ${kind.block}\\s`).test(l));
    const open = lines.findIndex((l, i) => i > start && /^````/.test(l));
    const close = lines.findIndex((l, i) => i > open && /^````\s*$/.test(l));
    body = start >= 0 && open > start && close > open ? lines.slice(open + 1, close) : [];
  }
  const heads = [];
  let fence = null;
  for (const l of body) {
    const f = l.match(/^\s*(`{3,}|~{3,})/);
    if (f) {
      if (!fence) fence = f[1];
      else if (f[1].length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;
    const h = l.match(/^##\s+(.*)$/);
    if (h) heads.push(splitHeading(h[1]));
  }
  templateCache.set(key, heads);
  return heads;
}

function splitHeading(t) {
  const m = t.match(/^(<[^>]+>|\d+|[A-Z])\.\s*(.*)$/);
  return m ? { num: m[1], name: m[2].trim() } : { num: null, name: t.trim() };
}

function nameMatcher(name) {
  const parts = name.split(/<[^>]+>/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`^${parts.join('.+?')}`);
}

function checkTemplateDoc(p) {
  const kind = templateKind(p);
  if (!kind || p.startsWith(`${TEMPLATE_DIR}/`)) return;
  const st = templateStatus(p);
  if (!st) return;
  const words = statusWordsIn(st.value);
  if (words.length > 1) {
    add('S1', 'エラー', p, st.no, `状態に語が ${words.length} つある(ひな形の <> の消し忘れ): ${st.value}`);
    return;
  }
  if (!st.word) {
    preTemplateDocs.push(p);
    return;
  }
  if (kind.results && !RESULT_STATUS_WORDS.includes(st.word))
    add('S1', 'エラー', p, st.no, `テスト結果の状態に ${st.word} は使わない(draft / approved / retired)`);

  const expected = templateHeadings(kind);
  if (!expected.length) {
    notes.push(`${p}: ひな形(${kind.file} ${kind.block ?? ''})の章を読めなかったため、T1 を飛ばした`);
    return;
  }
  const actual = mdLines(p)
    .filter(({ text }) => /^##\s/.test(text))
    .map(({ no, text }) => ({ no, ...splitHeading(text.replace(/^##\s+/, '')) }));
  let pos = 0;
  for (const exp of expected) {
    const re = nameMatcher(exp.name);
    const idx = actual.findIndex((a, i) => i >= pos && re.test(a.name));
    if (idx < 0) {
      const earlier = actual.find((a) => re.test(a.name));
      if (earlier) add('T1', 'エラー', p, earlier.no, `章「${exp.name}」の順番がひな形と違う`);
      else add('T1', 'エラー', p, null, `ひな形の章「${exp.num ? `${exp.num}. ` : ''}${exp.name}」がない`);
      continue;
    }
    const a = actual[idx];
    if (exp.num && /^\d+$/.test(exp.num) && a.num !== exp.num)
      add('T1', 'エラー', p, a.no, `章「${exp.name}」の番号が ${a.num ?? 'なし'}(ひな形は ${exp.num})`);
    pos = idx + 1;
  }
}

// ---------- 出力 ----------
function report(args, targets, screens) {
  const order = { エラー: 0, 警告: 1 };
  findings.sort((a, b) => order[a.sev] - order[b.sev] || a.id.localeCompare(b.id) || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
  const errors = findings.filter((f) => f.sev === 'エラー').length;
  const warnings = findings.length - errors;
  const byId = {};
  for (const f of findings) byId[f.id] = (byId[f.id] ?? 0) + 1;
  const label = args.mode === 'screen' ? args.screen : args.mode;
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const outPath = args.out ? resolve(args.out) : abs(`tools/out/consistency_${label}_${stamp}.md`);
  const loc = (f) => `${f.file}${f.line ? `:${f.line}` : ''}`;

  const md = [
    `# 整合確認の結果(${label})`,
    '',
    '| 項目 | 内容 |',
    '|---|---|',
    `| 実行日時 | ${now.toISOString()} |`,
    `| 対象 | ${args.mode === 'changed' ? '変更した文書(git の未コミット・未追跡)' : args.mode === 'all' ? 'docs 全体' : `画面 ${args.screen}`} |`,
    `| 文書の数 | ${targets.length} |`,
    `| 画面 | ${screens.join(', ') || 'なし'} |`,
    `| 件数 | エラー ${errors} / 警告 ${warnings}(${Object.entries(byId).map(([k, v]) => `${k}: ${v}`).join('、') || 'なし'}) |`,
    '',
    '検出の意味は `tools/README.md` を参照。このスクリプトは文書を変更しない。',
    '',
    '## 検出',
    '',
    '| # | ID | 重大度 | 場所 | 内容 |',
    '|---|---|---|---|---|',
    ...findings.map((f, i) => `| ${i + 1} | ${f.id} | ${f.sev} | \`${loc(f)}\` | ${f.msg.replace(/\|/g, '\\|')} |`),
    '',
    '## ひな形の前の文書(S1・T1 を飛ばした)',
    '',
    ...(preTemplateDocs.length ? preTemplateDocs.map((p) => `- \`${p}\``) : ['なし']),
    '',
    '## 補足',
    '',
    ...(notes.length ? notes.map((n) => `- ${n}`) : ['なし']),
    '',
  ].join('\n');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, md, 'utf8');

  console.log(`整合確認(${label}): 文書 ${targets.length} 件、画面 ${screens.join(', ') || 'なし'}`);
  console.log(`エラー ${errors} / 警告 ${warnings}  ${Object.entries(byId).map(([k, v]) => `${k}:${v}`).join(' ')}`);
  for (const f of findings.slice(0, 10)) console.log(`- [${f.id} ${f.sev}] ${loc(f)} ${f.msg}`);
  if (findings.length > 10) console.log(`…ほか ${findings.length - 10} 件`);
  console.log(`ひな形の前の文書: ${preTemplateDocs.length} 件`);
  console.log(`結果: ${rel(outPath)}`);
  return errors;
}

// ---------- 本体 ----------
function main() {
  const args = parseArgs(process.argv.slice(2));
  let targets = [];
  let screens = [];
  if (args.mode === 'all') {
    targets = [...walk('docs', isMd), ...walk('.github', isMd), ...['README.md', 'CHANGELOG.md'].filter((f) => existsSync(abs(f)))];
    screens = allScreens();
  } else if (args.mode === 'screen') {
    const s = args.screen;
    targets = [...Object.values(screenDirs).flatMap((fn) => walk(fn(s), isMd)), ...walk(adrDirOf(s), isMd)];
    screens = [s];
  } else {
    const changed = changedFiles();
    targets = changed.filter(isMd);
    const known = allScreens();
    screens = [...new Set(changed.map(screenOfPath).filter((s) => s && known.includes(s)))].sort();
  }
  targets = [...new Set(targets)];

  for (const p of targets) {
    checkLinks(p);
    checkTemplateDoc(p);
  }
  for (const s of screens) {
    checkAdr(s);
    checkTests(s);
  }
  const errors = report(args, targets, screens);
  process.exit(errors ? 1 : 0);
}

main();
