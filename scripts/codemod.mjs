#!/usr/bin/env node
/**
 * G1-10 的迁移通道：把 `scripts/deprecations.mjs` 里的改名，机械地落到 `.ts/.tsx` 上。0.3.0 只建工具、
 * 不落地任何改名，所以库自己 (`src/components/*.tsx`) 里旧名仍是唯一写法；对着本仓预演会报出调用点
 * （playground 与测试里 `<SoTag visible>`、`items={[{ title }]}`），那是 0.4.0 落地这一棒要改的东西，
 * 本轮不 `--write`。
 * 命中面由 `scripts/codemod.test.mjs` 用内联样例证明。
 *
 *   node scripts/codemod.mjs --list
 *   node scripts/codemod.mjs [--only=<id>] [--write] <文件或目录>...
 *
 * 默认是预演（只打印站点），要落盘必须显式 `--write`。
 *
 * 三档台账对工具的两种语义（修 0.3.0 验收的「codemod 抢跑于改名」）：
 *  · `announced` 替换名今天就能用 → 预演与 `--write` 都照改。
 *  · `announced-prerelease` 改名已公告、替换名要等 0.4.0 → 预演照报（带 HELD 行），`--write` 拒绝：
 *    `--only` 点名它时整条命令退出码 1；不点名时改能改的、把改不了的站点数与规则 id 打印出来并返回 1。
 *    理由不是保守，而是那条改写会产出**编译得过、行为静默错**的代码（`<SoTag visible={false}>` 改成
 *    `<SoTag open={false}>` 之后，`open` 落到 `...rest` 上，标签永远关不上）。
 *  · `blocked` 名字还没定 → 预演也不打印（打印等于暗示可改），`--only` 点名时退出码 1。
 * 目录扫描跳过 `*.before.tsx` / `*.orig` / `*~` 这类备份文件（显式点名仍然处理），否则 `--write` 会把
 * 上一次预演的备份一起改，报出的文件数就包含不是消费者代码的路径。
 *
 * 为什么不用 jscodeshift：本包 `files` 只发 `dist` + `CHANGELOG.md`，多一个运行时依赖就得进
 * `dependencies`，而这个通道要能被最轻的方式调用。代价是它不解析语法，只做四处刻意收窄：
 *  · `jsx-prop` 只改 JSX 开标签属性区里的标识符；`item-field` 只改 `items={[ … ]}` 内联数组里
 *    那些「父容器是数组的对象字面量」的键名。写在变量里的数组看不见，看不见就不改，它会进
 *    「需人工确认」清单，而不是被猜。
 *  · 新名与旧名同时出现在同一标签 / 同一对象里时不改（skipped）；标签里带 `{...spread}` 时同理，
 *    spread 可能正带着这两个名字之一。这正是 G1-3/G1-4 验收要求先定义「谁胜出」的场景，
 *    工具无权替产品拍板。
 *  · 容器配对按「任意开符 +1 / 任意闭符 -1」计数，不校验类型配对；除字符串外也不认正则字面量。
 *    这两条只影响极少数写法，且都偏向少改（漏改会出现在清单里，错改不会）。
 *  · 组件名按文本匹配，注释/字符串里写的 `<SoTag visible />` 会被当成标签。测试样例靠这一点构造，
 *    真实代码里同一份 prop 名在注释中出现时，预演输出的行号足以让人复核。
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEPRECATIONS,
  applicableDeprecations,
  heldDeprecations,
  writableDeprecations
} from './deprecations.mjs';

const IDENT = /[A-Za-z_$][\w$]*/y;
const CLOSERS = { '{': '}', '[': ']', '(': ')' };

function isIdentChar(ch) {
  return ch !== undefined && /[\w$]/.test(ch);
}

function readIdent(source, i) {
  IDENT.lastIndex = i;
  const match = IDENT.exec(source);
  return match && match.index === i ? match[0] : null;
}

/** 引号串（单、双、反引号）的结束位置（闭引号之后）。模板串的 `${…}` 按普通字符跳过。 */
function skipString(source, start) {
  const quote = source[start];
  let i = start + 1;
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2;
      continue;
    }
    if (source[i] === quote) return i + 1;
    i += 1;
  }
  return i;
}

/** 从 `source[open]` 处的 `{`/`[`/`(` 扫到配对闭符，返回两者的内层区间 `[start, end)`。 */
function bodyRange(source, open, limit) {
  if (!CLOSERS[source[open]]) return null;
  let depth = 0;
  let i = open;
  while (i < limit) {
    const ch = source[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      i = skipString(source, i);
      continue;
    }
    if (CLOSERS[ch]) depth += 1;
    else if (ch === '}' || ch === ']' || ch === ')') {
      depth -= 1;
      if (depth === 0) return [open + 1, i];
    }
    i += 1;
  }
  return null;
}

function skipSpace(source, i, limit) {
  while (i < limit && /\s/.test(source[i])) i += 1;
  return i;
}

/**
 * 定位 `component` 的每个开标签，返回属性区 `[from, to)`：`from` 在标签名之后，`to` 在收尾 `>`
 * （或自闭合的 `/`）之前。字符串与 `{…}` 内部的 `>`（箭头、比较、泛型）不算结束，所以
 * `visible={() => a > b}` 不会被腰斩。
 */
function openingTags(source, component) {
  const tags = [];
  const pattern = new RegExp(`<\\s*${component}\\b`, 'g');
  let match;
  while ((match = pattern.exec(source)) !== null) {
    const lt = match.index;
    let i = lt + match[0].length;
    let brace = 0;
    let end = -1;
    while (i < source.length) {
      const ch = source[i];
      if (ch === '"' || ch === "'" || ch === '`') {
        i = skipString(source, i);
        continue;
      }
      if (ch === '{') brace += 1;
      else if (ch === '}') brace -= 1;
      else if (brace === 0 && ch === '>') {
        end = i;
        break;
      } else if (brace === 0 && ch === '/' && source[i + 1] === '>') {
        end = i;
        break;
      }
      i += 1;
    }
    if (end === -1) break;
    tags.push({ lt, from: lt + match[0].length, to: end });
    pattern.lastIndex = end;
  }
  return tags;
}

/**
 * 扫属性区，收集 `{ names: Map<名字, 区间[]>, spreads: [`{` 位] }`。在深度 0 上，JSX 属性区里
 * 能出现的裸标识符只有属性名（值要么是字符串、要么是 `{…}` 表达式，都不在此深度），所以不需要
 * 「后面必须跟 `=`」这种额外判据；`{...props}` 在深度 1，只登记为 spread。
 */
function attributes(source, from, to) {
  const names = new Map();
  const spreads = [];
  let i = from;
  let brace = 0;
  while (i < to) {
    const ch = source[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      i = skipString(source, i);
      continue;
    }
    if (ch === '{') {
      brace += 1;
      if (source.slice(i + 1, i + 4) === '...') spreads.push(i);
      i += 1;
      continue;
    }
    if (ch === '}') {
      brace -= 1;
      i += 1;
      continue;
    }
    if (brace === 0 && isIdentChar(ch) && !isIdentChar(source[i - 1])) {
      const name = readIdent(source, i);
      if (name) {
        if (!names.has(name)) names.set(name, []);
        names.get(name).push([i, i + name.length]);
        i += name.length;
        continue;
      }
    }
    i += 1;
  }
  return { names, spreads };
}

/**
 * 把 `items={[{ … }]}` 表达式里的对象字面量按元素分组：`Map<对象 `{` 位, Map<键名, 区间[]>>`。
 * 只收「父容器是数组」的对象，于是 `[{ title: 1, meta: { title: 2 } }]` 只命中外层，
 * `x => ({ title: 1 })` 因父容器是括号而不命中（它是不是列表项，文本层无从判断）。
 * 键后必须是 `:`，所以简写 `{ title }`（那是变量）不改。
 */
function arrayElementKeys(source, from, to) {
  const groups = new Map();
  const stack = [{ kind: 'expr', start: -1 }];
  let i = from;
  while (i < to) {
    const ch = source[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      i = skipString(source, i);
      continue;
    }
    if (ch === '{' || ch === '[' || ch === '(') {
      stack.push({ kind: ch === '{' ? 'object' : ch === '[' ? 'array' : 'call', start: i });
      i += 1;
      continue;
    }
    if (ch === '}' || ch === ']' || ch === ')') {
      if (stack.length > 1) stack.pop();
      i += 1;
      continue;
    }
    if (isIdentChar(ch) && !isIdentChar(source[i - 1])) {
      const name = readIdent(source, i);
      if (name) {
        const depth = stack.length;
        if (
          stack[depth - 1].kind === 'object' &&
          stack[depth - 2].kind === 'array' &&
          /^\s*:/.test(source.slice(i + name.length, to))
        ) {
          const start = stack[depth - 1].start;
          if (!groups.has(start)) groups.set(start, new Map());
          const keys = groups.get(start);
          if (!keys.has(name)) keys.set(name, []);
          keys.get(name).push([i, i + name.length]);
        }
        i += name.length;
        continue;
      }
    }
    i += 1;
  }
  return groups;
}

function lineOf(source, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (source[i] === '\n') line += 1;
  return line;
}

/**
 * 一条规则作用到一份源码。返回 `{ source, sites, manual }`：`sites` 是已改写的站点，
 * `manual` 是「看见但不敢改」的站点（带行号与原因）。`pieces`/`cursor` 让改写只前进不回退。
 * 行号按**输入**文本计：单次调用内准确，但 `transform()` 把多条规则串起来时，后一条看到的是前一条
 * 改过的字节（改名不等长），所以聚合打印的行号相对原文件可能偏——落盘内容不受影响，
 * 逐规则跑（`--only=<id>`）时行号就是准确的。
 */
export function applyEntry(source, entry) {
  const sites = [];
  const manual = [];
  const pieces = [];
  let cursor = 0;
  const rewrite = (ranges) => {
    for (const [start, stop] of ranges) {
      pieces.push(source.slice(cursor, start), entry.to);
      cursor = stop;
      sites.push({ line: lineOf(source, start), kind: entry.kind, from: entry.from, to: entry.to });
    }
  };
  for (const tag of openingTags(source, entry.component)) {
    const attrs = attributes(source, tag.from, tag.to);
    if (entry.kind === 'jsx-prop') {
      const ranges = attrs.names.get(entry.from) ?? [];
      if (ranges.length === 0) continue;
      const reason = attrs.names.has(entry.to)
        ? `${entry.component} tag has ${entry.from} and ${entry.to} together`
        : attrs.spreads.length > 0
          ? `${entry.component} tag spreads {...props}, which may carry either name`
          : null;
      if (reason) {
        manual.push({ line: lineOf(source, tag.lt), id: entry.id, reason });
        continue;
      }
      rewrite(ranges);
      continue;
    }
    const at = (attrs.names.get(entry.prop) ?? [])[0];
    if (!at) continue;
    let open = skipSpace(source, at[1], tag.to);
    if (source[open] === '=') open = skipSpace(source, open + 1, tag.to);
    const expr = source[open] === '{' ? bodyRange(source, open, tag.to) : null;
    const literal = expr && source[skipSpace(source, expr[0], expr[1])] === '[' ? expr : null;
    if (!literal) {
      manual.push({
        line: lineOf(source, tag.lt),
        id: entry.id,
        reason: `${entry.component}.${entry.prop}={…} is not an inline array literal`
      });
      continue;
    }
    for (const [start, keys] of arrayElementKeys(source, ...literal)) {
      const ranges = keys.get(entry.from) ?? [];
      if (ranges.length === 0) continue;
      if (keys.has(entry.to)) {
        manual.push({
          line: lineOf(source, start),
          id: entry.id,
          reason: `list item has ${entry.from} and ${entry.to} together`
        });
        continue;
      }
      rewrite(ranges);
    }
  }
  if (sites.length === 0) return { source, sites, manual };
  pieces.push(source.slice(cursor));
  return { source: pieces.join(''), sites, manual };
}

/** 台账顺序把多条规则作用到同一份源码：一条的产物是下一条的输入，所以同文件多规则可叠加。 */
export function transform(source, entries) {
  let text = source;
  const sites = [];
  const manual = [];
  for (const entry of entries) {
    const result = applyEntry(text, entry);
    text = result.source;
    sites.push(...result.sites.map((site) => ({ ...site, id: entry.id })));
    manual.push(...result.manual);
  }
  return { source: text, sites, manual };
}

/** 上一次预演/回退留下的备份不是消费者代码：目录扫描跳过，显式点名仍处理（见 `main` 的调用方式）。 */
const BACKUP = /\.(before|orig|bak|backup|old)(\.(tsx|jsx|ts|js))?$|~$/i;

function collect(target, out, skipped, explicit) {
  const st = statSync(target);
  if (st.isDirectory()) {
    for (const child of readdirSync(target)) {
      if (child === 'node_modules' || child === 'dist' || child.startsWith('.')) continue;
      collect(join(target, child), out, skipped, false);
    }
    return out;
  }
  if (!explicit && BACKUP.test(target)) {
    skipped.push(target);
    return out;
  }
  if (/\.(tsx|jsx|ts|js)$/.test(target)) out.push(target);
  return out;
}

const USAGE =
  'usage: node scripts/codemod.mjs --list\n' +
  '       node scripts/codemod.mjs [--only=<id>] [--write] <文件或目录>...';

function list() {
  for (const entry of DEPRECATIONS) {
    const scope =
      entry.kind === 'jsx-prop'
        ? `${entry.component}.${entry.from}`
        : `${entry.interface}.${entry.from}`;
    console.log(
      `${entry.status.padEnd(21)} ${entry.id.padEnd(28)} ${scope.padEnd(28)} → ${entry.to.padEnd(15)} remove in ${entry.removeIn}`
    );
  }
  const counts = DEPRECATIONS.reduce((acc, entry) => {
    acc[entry.status] = (acc[entry.status] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`\n${DEPRECATIONS.length} entries: ${JSON.stringify(counts)}`);
  console.log(
    'announced = --write applies it; announced-prerelease = preview only (the replacement name is not published yet); blocked = refused everywhere.'
  );
}

export function main(argv) {
  const flags = argv.filter((arg) => arg.startsWith('--'));
  const unknown = flags.filter(
    (arg) => arg !== '--list' && arg !== '--write' && !arg.startsWith('--only=')
  );
  if (unknown.length > 0) {
    console.error(`unknown flag: ${unknown[0]} — a typo here must not silently mean "dry run"\n${USAGE}`);
    return 1;
  }
  if (flags.includes('--list')) {
    list();
    return 0;
  }

  const write = flags.includes('--write');
  const only = flags.find((arg) => arg.startsWith('--only='))?.slice('--only='.length);
  const entries = applicableDeprecations(only);
  if (entries.length === 0) {
    const named = only ? DEPRECATIONS.find((entry) => entry.id === only) : undefined;
    console.error(
      named
        ? `${named.id} is status '${named.status}', not 'announced' — the ledger refuses to apply it`
        : `no announced entry named ${only ?? '(nothing is announced yet)'}`
    );
    return 1;
  }
  const held = heldDeprecations(only);
  const targets = [...new Set(held.map((entry) => entry.to))];
  if (write && held.length > 0 && held.length === entries.length) {
    console.error(
      `--write refuses ${held.map((entry) => entry.id).join(', ')}: status 'announced-prerelease' — ` +
        `${targets.map((name) => `'${name}'`).join(' / ')} ${targets.length === 1 ? 'is' : 'are'} not published yet, ` +
        `so the rewrite targets a prop the component ignores (it lands on the root element via the attribute spread). ` +
        `Preview the same command without --write.`
    );
    return 1;
  }
  const apply = write ? entries.filter((entry) => !held.includes(entry)) : entries;
  const prerelease = new Set(held.map((entry) => entry.id));

  const paths = argv.filter((arg) => !arg.startsWith('--'));
  if (paths.length === 0) {
    console.error(`no target path — refusing to default to the repo root\n${USAGE}`);
    return 1;
  }
  const files = [];
  const skipped = [];
  for (const path of paths) {
    const target = resolve(path);
    collect(target, files, skipped, statSync(target).isFile());
  }

  let sites = 0;
  let liveSites = 0;
  let reviews = 0;
  let touched = 0;
  let heldSites = 0;
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const result = transform(source, apply);
    const refused = write && held.length > 0 ? transform(source, held) : null;
    const refusedSites = refused ? refused.sites.length : 0;
    sites += result.sites.length;
    liveSites += result.sites.filter((site) => !prerelease.has(site.id)).length;
    reviews += result.manual.length;
    heldSites += refusedSites;
    if (result.sites.length === 0 && result.manual.length === 0 && refusedSites === 0) continue;
    if (result.sites.length > 0 || result.manual.length > 0) touched += 1;
    console.log(file);
    for (const site of result.sites) {
      console.log(
        `  ${String(site.line).padStart(4)}  ${site.from} → ${site.to}  (${site.id}${
          prerelease.has(site.id) ? ' · prerelease, --write refuses this' : ''
        })`
      );
    }
    for (const item of result.manual) {
      console.log(`  ${String(item.line).padStart(4)}  NEEDS REVIEW  ${item.reason}  (${item.id})`);
    }
    for (const site of refused ? refused.sites : []) {
      console.log(
        `  ${String(site.line).padStart(4)}  HELD  ${site.from} → ${site.to}  (${site.id}: '${site.to}' is not published yet)`
      );
    }
    if (write && result.sites.length > 0) writeFileSync(file, result.source, 'utf8');
  }
  console.log(
    `\n${sites} site(s) ${write ? 'rewritten' : 'would be rewritten'} and ${reviews} needing review ` +
      `in ${touched} file(s); ${files.length} file(s) scanned.` +
      (!write && liveSites > 0 ? ' Re-run with --write to apply.' : '')
  );
  const excluded = only ? [] : DEPRECATIONS.filter((entry) => entry.status === 'blocked');
  if (excluded.length > 0) {
    console.log(
      `${excluded.length} blocked rule(s) excluded — handle by hand: ${excluded.map((entry) => entry.id).join(', ')}`
    );
  }
  if (held.length > 0) {
    console.log(
      write
        ? `${held.length} prerelease rule(s) refused by --write: ${held.map((entry) => entry.id).join(', ')} — ` +
          `${heldSites} site(s) left on the old name because ${targets.map((name) => `'${name}'`).join(' / ')} ${targets.length === 1 ? 'is' : 'are'} not published yet.`
        : `${held.length} rule(s) above are prerelease (replacement name not published yet): ` +
          `${held.map((entry) => entry.id).join(', ')} — --write refuses them.`
    );
  }
  if (skipped.length > 0) {
    console.log(
      `${skipped.length} backup file(s) skipped${skipped.length <= 3 ? `: ${skipped.join(', ')}` : ''}`
    );
  }
  if (write && heldSites > 0) {
    console.error(
      '--write stopped short: the announced rules were applied, the prerelease ones above were refused. Exit code 1 so a script cannot read this as a finished migration.'
    );
    return 1;
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exit(main(process.argv.slice(2)));
}
