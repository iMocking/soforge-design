import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * P0-2 style-isolation gate at the stylesheet level.
 *
 * The library CSS is imported by the host document, so any selector that reaches the
 * host's own `:root` / `html` / `body` / `*` without a theme attribute qualifier is a
 * leak. `src/styles/styles.css:3345` shipped exactly that — an indented `:root,` inside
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

/** `[data-ui-theme]` / `[data-theme-style=…]` / `[data-theme-mode=…]` gate the host out. */
function isThemeQualified(segment: string): boolean {
  return /\[data-(ui-theme|theme-style|theme-mode)\b/i.test(segment);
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

/** Every selector segment in a stylesheet that a host page can be matched by. */
function hostLeaks(css: string): string[] {
  const stripped = stripComments(css);
  const hits: string[] = [];

  for (const rule of scanRules(stripped)) {
    if (!rule.prelude || rule.prelude.startsWith('@')) continue;
    // `from` / `to` / `50%` belong to @keyframes, they never match an element.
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

  it('limits tokens.css :root to --ui-* custom properties only', () => {
    for (const source of ['src/styles/tokens.css', 'dist/tokens.css']) {
      const css = readSource(source);
      if (css === undefined) continue;

      const roots = scanRules(stripComments(css)).filter((rule) => rule.prelude.replace(/\s+/g, '') === ':root');
      expect(roots, source).toHaveLength(1);

      const declarations = roots[0].body
        .split(';')
        .map((decl) => decl.trim())
        .filter(Boolean);
      const nonToken = declarations.filter((decl) => !/^--ui-[a-z0-9-]+\s*:/i.test(decl));

      // Host-affecting properties (color-scheme, font-size…) belong to the theme blocks.
      expect(nonToken, `${source}: ${nonToken.join(' | ')}`).toEqual([]);
      expect(declarations.length, `${source} token declarations`).toBeGreaterThan(40);
    }
  });

  it('counts the leak it is meant to catch (sensitivity guard, no line-start anchor)', () => {
    // Verbatim shape of src/styles/styles.css:3345 before the fix — indented inside an
    // @media block, which is exactly what `grep -c '^:root'` reported as 0.
    const leaky = [
      '@media (pointer: coarse), (max-width: 640px) {',
      '  :root,',
      '  html[data-ui-theme] body {',
      '    font-size: 14px;',
      '  }',
      '}'
    ].join('\n');

    expect(hostLeaks(leaky)).toEqual(['line 2 in @media (pointer: coarse), (max-width: 640px): :root']);

    // The scoped rewrite of the same rule is clean, and bare host selectors still trip it.
    expect(hostLeaks('@media (max-width: 640px) {\n  html[data-ui-theme] body { font-size: 14px }\n}')).toEqual([]);
    expect(hostLeaks('body { margin: 0 }\n*, html:not([data-ui-theme]) * { box-sizing: border-box }')).toEqual([
      'line 1: body',
      'line 2: *'
    ]);
  });
});
