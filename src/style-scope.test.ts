import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * P0-2 style-isolation gate at the stylesheet level.
 *
 * The library CSS is imported by the host document, so any selector that reaches the
 * host's own `:root` / `html` / `body` / `*` without a theme attribute qualifier is a
 * leak. `src/styles/styles.css:3345` (numbering as of that fix) shipped exactly that — an
 * indented `:root,` inside
 * `@media (pointer: coarse), (max-width: 640px)` — and rewrote the root font size of
 * every host page on touch or narrow viewports (acceptance BLK-1).
 *
 * `docs/RELEASE-GAPS.md` P0-2 originally signed that off with `grep -c '^:root'` = 0, a
 * false negative: a line-start anchor never sees an indented selector. This scanner walks
 * braces instead of lines, splits selector lists on top-level commas, and the last case
 * feeds it a synthetic copy of the exact leak shape to prove the census is sensitive.
 */

interface ScannedRule {
  /** Text before `{`: a selector list, or an at-rule prelude. */
  prelude: string;
  body: string;
  /** Prelude ancestors, outermost first — used to detect `@media`-nested rules. */
  ancestors: string[];
  /** Offset of the first selector character, for 1-based line numbers. */
  selectorStart: number;
}

/** Blanks out block comments but keeps newlines so line numbers stay honest. */
function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, (match) => match.replace(/[^\n]/g, ' '));
}

/**
 * Brace state machine: every `{...}` becomes a rule carrying its prelude and the preludes
 * it is nested in. Deliberately not a CSS parser — the only question asked is which
 * selector lists exist and where they sit.
 */
function scanRules(css: string): ScannedRule[] {
  const rules: ScannedRule[] = [];
  const stack: Array<{ prelude: string; selectorStart: number; bodyStart: number }> = [];
  let buffer = '';

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    // A top-level `;` ends a statement (`@import`, `@charset`). Without this flush the next
    // rule's prelude inherits it, starts with `@` and silently drops out of the census —
    // which is how `html[data-so-theme]` right after `@import './tokens.css'` went unseen.
    if (ch === ';' && stack.length === 0) {
      buffer = '';
      continue;
    }
    if (ch === '{') {
      const leading = buffer.length - buffer.replace(/^\s+/, '').length;
      stack.push({ prelude: buffer.trim(), selectorStart: i - buffer.length + leading, bodyStart: i });
      buffer = '';
      continue;
    }
    if (ch === '}') {
      const open = stack.pop();
      if (open) {
        rules.push({
          prelude: open.prelude,
          body: css.slice(open.bodyStart + 1, i),
          ancestors: stack.map((frame) => frame.prelude),
          selectorStart: open.selectorStart
        });
      }
      buffer = '';
      continue;
    }
    buffer += ch;
  }

  return rules;
}

/** Split a selector list on commas that sit outside functional selectors. */
function splitSelectorList(prelude: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';

  for (const ch of prelude) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;

    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current.trim());
  return parts.filter(Boolean);
}

/**
 * `[data-so-theme]` / `[data-theme-style=…]` / `[data-theme-mode=…]` gate the host out.
 *
 * Deliberately the shipped prefix only: the rename moved the whole namespace, so a rule gated
 * on the retired attribute would paint a host that never opted in. Treating it as a gate would
 * hide exactly the bug the census exists to find — the retired spelling is asserted as a leak
 * below, assembled at runtime so this file carries no old-name literal of its own.
 */
function isThemeQualified(segment: string): boolean {
  return /\[data-(so-theme|theme-style|theme-mode)\b/i.test(segment);
}

/** Reaches an element the host owns: `:root`, bare `html` / `body`, or an unscoped `*`. */
function isHostReachable(segment: string): boolean {
  const trimmed = segment.trim();
  const head = trimmed.replace(/^(?:::?(?:where|is|not|has))\(\s*/i, '');

  if (/::?root\b/i.test(trimmed)) return true;
  if (!isThemeQualified(trimmed)) {
    if (/^html(?![a-z0-9-])(?=$|[\s>+~.:*#[,\[])/i.test(head)) return true;
    if (/^body(?![a-z0-9-])(?=$|[\s>+~.:*#[,\[])/i.test(head)) return true;
    if (/^\*(?:::?[a-z-]+)?\s*(?:,|$)/i.test(head)) return true;
  }
  return false;
}

const KEYFRAME_STEP = /^(?:from|to|\d+(?:\.\d+)?%)$/i;

const lineOf = (css: string, index: number) => css.slice(0, index).split('\n').length;

/* ------------------------------------------------------------------ *
 * Round-2 hardening.
 *
 * `isHostReachable` above only knew about `html` / `body` / `*` / `:root`, and it let a
 * segment off the hook as soon as the literal `[data-so-theme` appeared *anywhere* in it.
 * Two leak shapes walked straight through:
 *   1. `button { color: red }` — a bare type selector retargets every host `<button>`;
 *   2. `html:not([data-so-theme]) body { … }` — the theme attribute sits inside a
 *      negation, so the rule fires precisely on hosts that did NOT opt in.
 *
 * The census below replaces that check. Stated as a rule:
 *
 *   A selector segment is a violation when its TARGET compound (the rightmost one, which
 *   is what the rule actually paints) can match a node the library does not own — a bare
 *   element type, `*`, a bare attribute or a bare pseudo-element — and no compound in the
 *   segment carries a POSITIVE theme gate (`[data-so-theme]`, `[data-theme-style=…]`,
 *   `[data-theme-mode=…]`) or a `so-`-namespaced class.
 *
 * Details that keep it honest:
 *   - Negation-ish functions (`:not`, `:has`, `:nth-*`, `:lang`, `:dir`) have their
 *     argument dropped before the gate test, so they can never shield anything.
 *   - `:where()` / `:is()` are transparent to matching, so they are unwrapped to reach the
 *     element list inside; `:where(html[data-so-theme])` still gates, `:where(button)` still
 *     leaks.
 *   - A `so-` class anywhere in the segment scopes the target to a subtree the library
 *     renders, which is the convention the namespaced-segment count below relies on
 *     (`selectorCensus`, so the figure is measured there and never quoted here).
 *   - `@keyframes` steps and `@font-face` descriptors are exempt (they never match an
 *     element). `@media` and `@supports` are NOT exemptions: a conditional at-rule guards
 *     when a declaration applies, not which node it can reach, so `@supports (…) { button {
 *     … } }` still leaks. A properly gated rule nested in either yields no finding, so
 *     neither produces a false positive.
 * ------------------------------------------------------------------ */

/** Functions whose argument must not be read as a positive theme gate. */
const NEGATING = [':not', ':has', ':nth-child', ':nth-last-child', ':nth-of-type', ':nth-last-of-type', ':lang', ':dir'];

/** `:where` / `:is` / `:matches` / `:any` match exactly their argument list. */
const TRANSPARENT = /^:(?:where|is|matches|any)\(([\s\S]*)\)$/i;

/** Blanks the argument of each negating function, keeping the function itself. */
function dropNegationArguments(segment: string): string {
  let out = '';
  let i = 0;

  while (i < segment.length) {
    const rest = segment.slice(i).toLowerCase();
    const hit = NEGATING.find((name) => rest.startsWith(name) && rest[name.length] === '(');

    if (!hit) {
      out += segment[i];
      i += 1;
      continue;
    }

    let depth = 0;
    let k = i + hit.length;
    for (; k < segment.length; k += 1) {
      if (segment[k] === '(') depth += 1;
      else if (segment[k] === ')') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    out += `${hit}()`;
    i = k + 1;
  }

  return out;
}

/** Split a complex selector into compounds on combinators that sit at depth zero. */
function splitCompounds(segment: string): string[] {
  const compounds: string[] = [];
  let depth = 0;
  let current = '';

  for (const ch of segment) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;

    if (depth === 0 && /[\s>+~]/.test(ch)) {
      if (current.trim()) compounds.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) compounds.push(current.trim());
  return compounds;
}

/** Element names the target compound can paint; `*` for anything not class-scoped. */
function targetedElements(compound: string): string[] {
  const inner = compound.match(TRANSPARENT);
  const parts = inner ? splitSelectorList(inner[1]) : [compound];
  const names: string[] = [];

  for (const part of parts) {
    const type = part.match(/^([a-z][a-z0-9-]*)/i);
    // `.so-x`, `#id`, `:hover` lead with punctuation, so they own nothing global.
    if (type) names.push(type[1].toLowerCase());
    else if (/^\*/.test(part) || /^::[a-z-]/i.test(part) || /^\[/.test(part)) names.push('*');
  }
  return names;
}

const SO_NAMESPACE = /\.so-[a-z0-9_-]/i;

interface HostTarget {
  line: number;
  segment: string;
  elements: string[];
  /** `theme` = positive attribute gate, `namespace` = a `so-` class scopes the subtree. */
  gatedBy: 'theme' | 'namespace' | null;
}

/** Every segment that paints a node by element name / universal / attribute selector. */
function hostTargets(css: string): { targets: HostTarget[]; leaks: HostTarget[] } {
  const stripped = stripComments(css);
  const targets: HostTarget[] = [];
  const leaks: HostTarget[] = [];

  for (const rule of scanRules(stripped)) {
    if (!rule.prelude || rule.prelude.startsWith('@')) continue;
    // Keyframe steps and @font-face descriptors never match an element.
    if (
      rule.ancestors.some((ancestor) => /^@(?:keyframes|font-face)/i.test(ancestor)) ||
      KEYFRAME_STEP.test(rule.prelude)
    ) {
      continue;
    }

    const line = lineOf(stripped, rule.selectorStart);
    for (const segment of splitSelectorList(rule.prelude)) {
      const compounds = splitCompounds(dropNegationArguments(segment));
      const elements = targetedElements(compounds[compounds.length - 1] ?? '');
      if (elements.length === 0) continue;

      const gatedBy = compounds.some((c) => isThemeQualified(c))
        ? 'theme' as const
        : compounds.some((c) => SO_NAMESPACE.test(c))
          ? 'namespace' as const
          : null;

      const target: HostTarget = { line, segment: segment.replace(/\s+/g, ' '), elements, gatedBy };
      targets.push(target);
      if (!gatedBy) leaks.push(target);
    }
  }

  return { targets, leaks };
}

const describeTarget = (source: string, t: HostTarget) =>
  `${source} line ${t.line}: [${t.elements.join(',')}] ${t.segment}`;

/** Legacy shim: the original `html`/`body`/`*`/`:root` census, now on top of the new engine. */
function hostLeaks(css: string): string[] {
  const stripped = stripComments(css);
  const hits: string[] = [];

  for (const rule of scanRules(stripped)) {
    if (!rule.prelude || rule.prelude.startsWith('@')) continue;
    if (rule.ancestors.some((ancestor) => /^@keyframes/i.test(ancestor)) || KEYFRAME_STEP.test(rule.prelude)) continue;

    const media = rule.ancestors.filter((ancestor) => ancestor.startsWith('@')).join(' ');
    for (const segment of splitSelectorList(rule.prelude)) {
      if (isHostReachable(segment)) {
        hits.push(`line ${lineOf(stripped, rule.selectorStart)}${media ? ` in ${media}` : ''}: ${segment.replace(/\s+/g, ' ')}`);
      }
    }
  }

  return hits;
}

/** The nine host-reachable segments the shipped stylesheet deliberately keeps, in file order. */
const STYLESHEET_BASELINE = [
  'html|html[data-so-theme]',
  'body|html[data-so-theme] body',
  '*|html[data-so-theme] *',
  '*|html[data-so-theme] *::before',
  '*|html[data-so-theme] *::after',
  'button,input,textarea,select|:where(html[data-so-theme]) :where(button, input, textarea, select)',
  'button|:where(html[data-so-theme]) :where(button)',
  'svg|.so-popconfirm__warning > svg',
  'body|html[data-so-theme] body'
];

/**
 * Selector census on the shipped `so-` vocabulary. `segments` counts every selector segment
 * the file declares (at-rule preludes and keyframe steps excluded), `namespaced` the ones
 * carrying a `.so-` class, `themeGated` the ones carrying a positive theme attribute gate,
 * `hostPainting` / `leaks` the ones reaching a node the host owns.
 */
function selectorCensus(css: string) {
  const stripped = stripComments(css);
  let segments = 0;
  let namespaced = 0;
  let themeGated = 0;

  for (const rule of scanRules(stripped)) {
    if (!rule.prelude || rule.prelude.startsWith('@')) continue;
    if (
      rule.ancestors.some((ancestor) => /^@(?:keyframes|font-face)/i.test(ancestor)) ||
      KEYFRAME_STEP.test(rule.prelude)
    ) {
      continue;
    }

    for (const segment of splitSelectorList(dropNegationArguments(rule.prelude))) {
      segments += 1;
      const compounds = splitCompounds(segment);
      if (compounds.some((c) => isThemeQualified(c))) themeGated += 1;
      if (compounds.some((c) => SO_NAMESPACE.test(c))) namespaced += 1;
    }
  }

  const { targets, leaks } = hostTargets(css);
  return { segments, namespaced, themeGated, hostPainting: targets.length, leaks: leaks.length };
}

// G0-3 把 8 处组件行内样式挪进 styles.css，其中 7 处需要新规则（`.so-select__control`、
// `.so-select__trigger--clear`、`.so-select__clear`、`.so-select__menu`、`.so-option__body`、
// `.so-date-picker__grid--months`、`.so-date-picker__time-label`），另 1 处（日历 `maxWidth`）
// 并入了既有规则——所以段数从 648 涨到 655，且全部落在 `so-` 命名空间内。
// 焦点指示改内侧 outline（GAPS §9.8 / A′）净 +3 段 → 658 / 650：新增 4 段（`.so-control--invalid:focus-within`、
// `.so-textarea--invalid:focus-within`、`.so-button:focus-visible`、`.so-icon-button:focus-visible`），
// 删掉 1 段（`.so-select__trigger:focus-visible { outline: none }`）。themeGated / hostPainting /
// leaks 三项不变（新规则无主题门、无裸 `:root`/`html`/`body`/`*`）。
// §9.9 全内侧二轮再净 +15 段 → 673 / 665：载体组 9→16 段（补 7 个此前只靠 UA 环的部件），
// 删掉把环推出盒外的 `.so-button:focus-visible, .so-icon-button:focus-visible` 2 段，
// 新增强调态换色组 10 段。三项限定值仍不变——新组段全是类名/属性选择器，无主题门、无宿主节点。
// §9.10 B 桶 G-6 再 +1 段 → 674 / 666：载体组 16→17 段，补的是 `SoDropdown` 自带触发器
// `.so-dropdown__trigger:focus-visible`（该类名此前在 styles.css 里 0 命中，组件侧同轮落地）。
// themeGated / hostPainting / leaks 三项不变——新段是类名选择器，无主题门、不触宿主节点。
// AI workflow 轮（SoChatComposer / SoModelPicker / SoSessionStatus）+53 段 → 727 / 719：三个新
// 组件的样式连同它们进共享焦点载体组、触摸命中区与 reduced-motion 白名单的条目；全部落在
// `.so-` 命名空间内，themeGated / hostPainting / leaks 仍为 32 / 9 / 0。
// SoWorktable 轮 +22 段 → 749 / 741：三区域排版与其两条降级修饰类、sash 的命中条与可见线
// （`::after`）、命中条进 coarse 触摸目标块的那 1 段、拖动期的 `user-select` 锁、共享焦点载体组的
// 1 段、reduced-motion 白名单的 1 段，以及并入既有 480 断点块的 6 段堆叠降级。全部落在 `.so-`
// 命名空间内，themeGated / hostPainting / leaks 仍为 32 / 9 / 0（新增段没有主题门，也没有裸
// `:root`/`html`/`body`/`*`）。
// SoChatComposer 三项完全体轮 +24 段 → 773 / 765：附件卡从 composer 里搬出来自成一套
// （`.so-attachment-card*` 15 段，减掉旧的 `.so-chat-composer__attachment*` 7 段＝净 +8）、内建访问
// 权限选择器 12 段（含麦克风按下态与隐藏的 file input 各 1 段）、共享焦点载体组 +2（`.so-attachment-card__preview`
// 与 `.so-chat-composer__access-trigger`；`__attachment-remove` → `__remove` 是改名，不增段）、
// coarse 触摸块 +1、reduced-motion 白名单 +1。themeGated / hostPainting / leaks 仍为 32 / 9 / 0。
// SoChatComposer 修复轮 +2 段 → 775 / 767：`selectorCensus` 按逗号项计段，本轮把
// `[aria-checked='true']` 那一项并进了 `.so-dropdown__item--danger` 的选择器组（+1），又为勾选符
// 新写了一条同态覆写规则（+1）。菜单描述行换用现成 `--so-color-text-secondary` 只动声明、不动
// 选择器，不占段。themeGated / hostPainting / leaks 仍为 32 / 9 / 0（新增段仍是 `.so-` 类名/属性
// 选择器，无主题门、不触宿主节点）。
// SoAttachmentCard 卡尺传参轮 +0 段 → 775 / 767 不变：本棒只动声明与档名——卡片基础规则的
// width/height 换成 `var(--so-attachment-card-w, 64px)` / `-h` 兜底（默认值留在样式表，JS 只在
// `mediaSize` 合法时写属性），展示类 `__size` 改名 `__bytes`（改名不占段）。
// themeGated / hostPainting / leaks 仍为 32 / 9 / 0。
const SRC_STYLESHEET_CENSUS = { segments: 775, namespaced: 767, themeGated: 32, hostPainting: 9, leaks: 0 };
const DIST_STYLESHEET_CENSUS = { segments: 775, namespaced: 767, themeGated: 32, hostPainting: 9, leaks: 0 };

function readSource(rel: string): string | undefined {
  const abs = resolve(process.cwd(), rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : undefined;
}

describe('host selector isolation (P0-2)', () => {
  it('ships no host-reachable unqualified selector in the component stylesheet', () => {
    const scanned: string[] = [];
    const leaks: string[] = [];

    for (const source of ['src/styles/styles.css', 'dist/styles.css']) {
      const css = readSource(source);
      if (css === undefined) continue;
      scanned.push(source);
      for (const hit of hostLeaks(css)) leaks.push(`${source} ${hit}`);
    }

    // src/styles/ is in the repo, so a missing dist/ can never vacate the census.
    expect(scanned).toContain('src/styles/styles.css');
    expect(leaks).toEqual([]);
  });

  it('flags bare element selectors and negated-theme leaks (round-2 sensitivity)', () => {
    // Shape 1: a bare element block retargets every matching host node.
    expect(hostTargets('button { color: red }').leaks.map((t) => t.segment)).toEqual(['button']);
    expect(hostTargets('a { color: red }').leaks.map((t) => t.segment)).toEqual(['a']);
    expect(hostTargets('input { color: red }').leaks.map((t) => t.segment)).toEqual(['input']);
    expect(hostTargets('svg { color: red }').leaks.map((t) => t.segment)).toEqual(['svg']);
    expect(hostTargets('div.host-thing { color: red }').leaks.map((t) => t.elements)).toEqual([['div']]);
    // A `so-` class anywhere scopes the target to a subtree the library renders, which is
    // the convention the namespaced-segment census below relies on — so this one is
    // deliberately not a leak, and dropping the prefix turns it back into one.
    expect(hostTargets('div.so-thing { color: red }').leaks).toEqual([]);
    expect(hostTargets('div.thing { color: red }').leaks.map((t) => t.elements)).toEqual([['div']]);
    expect(hostTargets('.so-x, a, .so-y { color: red }').leaks.map((t) => t.segment)).toEqual(['a']);
    // :where / :is are transparent, so they neither add nor remove a gate.
    expect(hostTargets(':where(button, input) { color: red }').leaks.map((t) => t.elements)).toEqual([
      ['button', 'input']
    ]);
    expect(hostTargets(':is(html[data-so-theme]) input { color: red }').leaks).toEqual([]);

    // Migration guard: only the shipped `so-` theme attribute qualifies a rule. Any other
    // spelling — the retired prefix or a foreign one — leaves the rule unscoped, so a
    // half-renamed stylesheet reports as the leak it is. The retired prefix is assembled at
    // runtime so the rename census has no old-name literal to except in this file.
    const RETIRED_PREFIX = 'ui-';
    const retiredAttr = `data-${RETIRED_PREFIX}theme`;
    expect(hostTargets(`html[${retiredAttr}] body { color: red }`).leaks.map((t) => t.segment)).toEqual([
      `html[${retiredAttr}] body`
    ]);
    expect(hostTargets(`div.${RETIRED_PREFIX}thing { color: red }`).leaks.map((t) => t.elements)).toEqual([['div']]);
    for (const attr of ['data-x-theme', 'data-theme']) {
      expect(hostTargets(`html[${attr}] body { color: red }`).leaks.map((t) => t.segment)).toEqual([
        `html[${attr}] body`
      ]);
    }
    // Positive control: the shipped attribute does gate the same shape off.
    expect(hostTargets('html[data-so-theme] body { color: red }').leaks).toEqual([]);

    // Shape 2: the theme attribute sits inside a negation, so it matches hosts that opted OUT.
    expect(hostTargets('html:not([data-so-theme]) body { color: red }').leaks.map((t) => t.segment)).toEqual([
      'html:not([data-so-theme]) body'
    ]);
    expect(hostTargets('html:not([data-so-theme]) .so-x, html:not([data-so-theme]) a { c: 1 }').leaks.map((t) => t.segment)).toEqual([
      'html:not([data-so-theme]) a'
    ]);

    // Both shapes used to pass the round-1 gate; assert that explicitly so the blind spot
    // cannot come back with the old helper.
    expect(hostLeaks('button { color: red }')).toEqual([]);
    expect(hostLeaks('html:not([data-so-theme]) body { color: red }')).toEqual([]);
  });

  it('leaves legitimate constructs alone (no false positives)', () => {
    const legal = [
      // The @media shape the file actually ships.
      '@media (pointer: coarse), (max-width: 640px) { html[data-so-theme] body { font-size: 14px } }',
      '@keyframes so-spin { from { transform: rotate(0) } 50% { opacity: .5 } to { transform: rotate(360deg) } }',
      '@font-face { font-family: "X"; src: url(a.woff2) format("woff2") }',
      '@supports (display: grid) { html[data-so-theme] .so-x > button { display: block } }',
      // Pseudo-element-only compound under a namespaced class.
      '.so-button::before { content: "" }',
      // Plain component rules — the bulk of the file.
      '.so-button { color: red }',
      '.so-icon-button:hover:not(:disabled) { color: red }'
    ];

    for (const css of legal) {
      expect(hostTargets(css).leaks, css).toEqual([]);
    }
  });

  it('keeps :root out of styles.css, including inside media blocks', () => {
    const css = readSource('src/styles/styles.css');
    expect(css, 'src/styles/styles.css missing').toBeDefined();

    const rootSegments = scanRules(stripComments(css!))
      .filter((rule) => rule.prelude && !rule.prelude.startsWith('@'))
      .flatMap((rule) => splitSelectorList(rule.prelude))
      .filter((segment) => /::?root\b/i.test(segment));

    // Regression anchor for the shape BLK-1 reproduced: `:root,` indented in an @media.
    expect(rootSegments).toEqual([]);
  });

  it('limits tokens.css :root to --so-* custom properties only', () => {
    for (const source of ['src/styles/tokens.css', 'dist/tokens.css']) {
      const css = readSource(source);
      if (css === undefined) continue;

      const roots = scanRules(stripComments(css)).filter((rule) => rule.prelude.replace(/\s+/g, '') === ':root');
      expect(roots, source).toHaveLength(1);

      const declarations = roots[0].body
        .split(';')
        .map((decl) => decl.trim())
        .filter(Boolean);
      const nonToken = declarations.filter((decl) => !/^--so-[a-z0-9-]+\s*:/i.test(decl));

      // Host-affecting properties (color-scheme, font-size…) belong to the theme blocks.
      expect(nonToken, `${source}: ${nonToken.join(' | ')}`).toEqual([]);
      // Exact, not "> 40": the rename is byte-neutral and must not add or drop a key.
      // 51 → 52 on 2026-12-13: GAPS §9.9 adds one derived semantic token,
      // `--so-color-focus-on-accent`, and it is the only key added in this round.
      expect(declarations.length, `${source} token declarations`).toBe(52);
    }
  });

  it('counts the leak it is meant to catch (sensitivity guard, no line-start anchor)', () => {
    // Verbatim shape of src/styles/styles.css:3345 before the fix — indented inside an
    // @media block, which is exactly what `grep -c '^:root'` reported as 0. That block is the
    // one whose first rule is `html[data-so-theme] body { font-size: 14px }` — named rather
    // than numbered, because numbering it went stale twice after GAPS §9.10 recorded the line.
    const leaky = [
      '@media (pointer: coarse), (max-width: 640px) {',
      '  :root,',
      '  html[data-so-theme] body {',
      '    font-size: 14px;',
      '  }',
      '}'
    ].join('\n');

    expect(hostLeaks(leaky)).toEqual(['line 2 in @media (pointer: coarse), (max-width: 640px): :root']);

    // The scoped rewrite of the same rule is clean, and bare host selectors still trip it.
    expect(hostLeaks('@media (max-width: 640px) {\n  html[data-so-theme] body { font-size: 14px }\n}')).toEqual([]);
    expect(hostLeaks('body { margin: 0 }\n*, html:not([data-so-theme]) * { box-sizing: border-box }')).toEqual([
      'line 1: body',
      'line 2: *'
    ]);
  });

  it('counts every host-painting segment in both stylesheets against the audited baseline', () => {
    const signature = (t: HostTarget) => `${t.elements.join(',')}|${t.segment}`;

    for (const source of ['src/styles/styles.css', 'dist/styles.css']) {
      const css = readSource(source);
      if (css === undefined) continue;

      const { targets, leaks } = hostTargets(css);

      // Nine, derived from the source rather than tuned to a green run: the theme root (line
      // 10), the two body rules (20, and the one under `@media (pointer: coarse), (max-width:
      // 640px)`), the border-box trio (29), the two :where form-control resets (35, 39) and
      // `.so-popconfirm__warning > svg`. Every one carries a positive gate; nothing else in the
      // stylesheet paints a host node. The last two were still quoted as line numbers until the
      // worktable round; they name the rule instead, because every stylesheet round moves every
      // anchor below the first one — a line count quoted here would be stale by the next round.
      // Numbers re-read on 2026-12-12 after the @layer wrap inserted 14 lines ahead of them,
      // on 2026-12-13 after the focus round's +13/+9/+10 offsets (GAPS §9.8), after the
      // all-inner round's +25 lines (GAPS §9.9), and after G-6's +1 selector line (§9.10).
      // The AI workflow block (SoChatComposer / SoModelPicker / SoSessionStatus) adds only
      // `.so-`-scoped selectors, so the same nine host-painting segments remain, and so does the
      // worktable block (`.so-worktable*` plus one `data-resizing` attribute selector on the root).
      expect(leaks.map((t) => describeTarget(source, t)), `${source} unscoped leaks`).toEqual([]);
      expect(targets.length, `${source} host-painting segments`).toBe(9);
      expect(targets.map(signature).sort(), source).toEqual([...STYLESHEET_BASELINE].sort());
      expect(targets.every((t) => t.gatedBy !== null), source).toBe(true);

      // Census recomputed for the `so-` vocabulary after the Ui -> So identity rename. These
      // are the numbers the gate is really standing on: without the namespace count the
      // baseline above would pass even if every component rule lost its qualifier, because a
      // bare `.foo { }` paints nothing host-reachable.
      const counted = selectorCensus(css);
      expect(counted, source).toEqual(
        source === 'src/styles/styles.css' ? SRC_STYLESHEET_CENSUS : DIST_STYLESHEET_CENSUS
      );
    }
  });
});
