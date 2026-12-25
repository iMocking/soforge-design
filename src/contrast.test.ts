import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio, isColor, mixColors, parseColor } from './color.js';
import { PRESET_TOKENS } from './preset-tokens.js';
import { createTheme, getPresetVars, resolveThemeVars } from './theme-config.js';
import type { SoThemeColors, SoRawTokens } from './theme-config.js';
import type { SoTheme, SoThemeMode } from './theme.js';

/**
 * P0-5 regression gate. These are the five real palettes the library ships; every
 * value is read from `PRESET_TOKENS` at runtime so a token edit moves the gate with
 * it — no hex is re-copied here on purpose.
 */
const PALETTES = ['ironcore:dark', 'ironcore:light', 'nexus:dark', 'nexus:light', 'daylight:light'] as const;

/**
 * Inks styles.css paints with `color:` on a tinted or plain host surface. Not the
 * three "semantic" tokens only:
 * - `--so-color-info`: `.so-tag--info` (:1204), `.so-alert--info .so-alert__icon`
 *   (:1724), `.so-message__icon` (:2010), `.so-result__icon` (:2303);
 * - `--so-color-primary`: `.so-tag--primary` (:1180), `.so-step[data-status='current']`
 *   (:1107), `.so-dropdown__item[aria-checked] .so-dropdown__check` (:1148),
 *   `.so-icon-button:hover` (:249).  // `:NNNN` = the `color:` line, re-read 2026-12-13 after GAPS §9.9
 *   (the all-inner focus round inserted 25 lines ahead of every one of them).
 * `--so-color-secondary`/`--so-color-on-secondary` stay out: no `color:` reference
 * exists for them in styles.css (P1-12).
 */
const SEMANTIC_INKS = [
  '--so-color-success',
  '--so-color-warning',
  '--so-color-danger',
  '--so-color-info',
  '--so-color-primary'
] as const;

/**
 * Opaque hosting surfaces a semantic ink can land on. `--so-color-bg-muted` is
 * deliberately out of scope: no semantic text is painted on it.
 */
const HOST_SURFACES = [
  '--so-color-bg-page',
  '--so-color-bg-surface',
  '--so-color-bg-elevated',
  '--so-color-bg-popover'
] as const;

/**
 * GAPS §9.9: the band colour an accent-painted state switches to (`outline-color` in the
 * emphasis group, the selector list that opens with `.so-button.so-button--primary:focus-visible`
 * and closes with `.so-switch[aria-checked='true']:focus-visible`). Named as a constant so the
 * readability sweep below
 * covers it — a `color-mix()` rewrite of this token would otherwise turn the 2:1 bar into NaN
 * comparisons that pass vacuously.
 */
const FOCUS_BAND_TOKEN = '--so-color-focus-on-accent';

/**
 * Tint weights the real consumers use under the same ink: `.so-tag--*` mixes 12%,
 * `.so-button--danger` mixes 14%, 10% is the lighter hover/tag family. 0 is the
 * untinted surface itself.
 */
const TEXT_TINTS = [0, 10, 12, 14] as const;
const AA_TEXT = 4.5;
/**
 * `.so-button--danger:hover:not(:disabled)` mixes the ink at 24% under the same
 * ink text. docs/RELEASE-GAPS.md P0-5 adjudicates that pressed state as a
 * non-text-level surface, so it is gated at 3:1 — deliberately NOT the AA text bar.
 */
const PRESS_TINT = 24;
const AA_NON_TEXT = 3;

type Palette = Record<string, string>;

/**
 * `color-mix(in srgb, ink N%, transparent)` composited onto an opaque host surface is
 * the same linear blend as mixColors(ink, surface, N/100) — alpha compositing over an
 * opaque backdrop collapses to the weighted channel mix.
 *
 * `weight` is the share of the ink, i.e. an already-divided `N / 100`. The two call
 * sites pass `percent / 100` on purpose: an earlier revision divided here as well and
 * silently measured 0.14% instead of 14%, which made every tinted tier a no-op.
 */
function tintedBase(ink: string, surface: string, weight: number) {
  return mixColors(parseColor(ink), parseColor(surface), weight);
}

function gate(palette: Palette, inkToken: string, surfaceToken: string, percent: number) {
  const ink = palette[inkToken];
  const surface = palette[surfaceToken];
  const ratio = percent === 0 ? contrastRatio(ink, surface) : contrastRatio(ink, tintedBase(ink, surface, percent / 100));
  return `${inkToken}(${ink}) on ${surfaceToken}${percent ? `+${percent}% tint` : ''} = ${ratio.toFixed(2)}`;
}

function lineOf(source: string, index: number) {
  return source.slice(0, index).split('\n').length;
}

/**
 * The AA text gate as one reusable function, so a resolved custom-theme map is measured
 * by exactly the same pairs as a bundled palette (see the `custom theme` block).
 */
function textInkFailures(palette: Palette, label: string) {
  const failures: string[] = [];
  for (const ink of SEMANTIC_INKS) {
    for (const surface of HOST_SURFACES) {
      for (const percent of TEXT_TINTS) {
        const ratio =
          percent === 0
            ? contrastRatio(palette[ink], palette[surface])
            : contrastRatio(palette[ink], tintedBase(palette[ink], palette[surface], percent / 100));
        if (ratio < AA_TEXT) failures.push(`${label}: ${gate(palette, ink, surface, percent)}`);
      }
    }
  }
  return failures;
}

/** Nearest declaration start, so we can tell *which* property carries a color literal. */
function propertyOf(source: string, index: number): string {
  const boundary = Math.max(
    source.lastIndexOf(';', index),
    source.lastIndexOf('{', index),
    source.lastIndexOf('}', index)
  );
  const decl = /([-a-z]+)\s*:\s*[^;{}]*$/i.exec(source.slice(boundary + 1, index));
  return decl ? decl[1].toLowerCase() : '';
}

function enclosingSelector(source: string, index: number): string {
  const open = source.lastIndexOf('{', index);
  const previous = Math.max(source.lastIndexOf('}', open), source.lastIndexOf('{', open - 1));
  return source.slice(previous + 1, open).replace(/\s+/g, ' ').trim();
}

function readStyleRule(source: string, selector: string): string {
  const start = source.indexOf(selector);
  expect(start, `missing selector: ${selector}`).toBeGreaterThanOrEqual(0);
  return source.slice(source.indexOf('{', start) + 1, source.indexOf('}', start));
}

function atRuleBody(source: string, header: string): string {
  const start = source.indexOf(header);
  expect(start, `missing at-rule: ${header}`).toBeGreaterThanOrEqual(0);
  let i = source.indexOf('{', start) + 1;
  const from = i;
  let depth = 1;
  while (i < source.length && depth > 0) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') depth -= 1;
    i += 1;
  }
  return source.slice(from, i - 1);
}

function stylesSource() {
  return readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
}

function tokensSource() {
  return readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
}

describe('semantic ink contrast (P0-5 gate)', () => {
  it('keeps success/warning/danger/info/primary readable on every hosting surface and its own 10/12/14% tint', () => {
    const failures: string[] = [];

    for (const paletteKey of PALETTES) {
      failures.push(...textInkFailures(PRESET_TOKENS[paletteKey], paletteKey));
    }

    // 5 palettes x 5 inks x 4 surfaces x 4 weights = 400 measured pairs.
    expect(failures).toEqual([]);
  });

  /**
   * 弱化墨（正文/次要文字）走的是另一条形制：它们从不叠同色 10/12/14% 的底，所以只需要在
   * **未着色**的宿主面上过 AA——菜单描述行 `.so-option__description, .so-dropdown__description`
   * 就是这条（10px 次级信息，图一那排的第二行）。
   *
   * 为什么不并进 `SEMANTIC_INKS`：现算把 `--so-color-text-secondary` 塞进那条四档矩阵会多出
   * **18 条**子 AA 读数（最低 ironcore:dark secondary on bg-popover+14% = 3.817），而那 18 条
   * 对应的是强调色标签/按钮「墨与底同色相叠」的设计意图，与弱化墨无关。分成两条闸，各自的
   * 谓词才对得上各自真实的落点。
   *
   * 边界（本批登记的残留，不扩面）：这条闸只看 0% 着色面。选中行自带 10% primary 着色底，同一枚
   * secondary 在那个面上浏览器实测（`getComputedStyle` 沿祖先链合成 + WCAG 亮度式）ironcore:dark
   * 3.984、nexus:dark 4.308（换墨前 tertiary 是 2.956 / 4.308），仍不足 4.5；要过线得改「选中行的
   * 着色底」本身，那正是上面那条四档矩阵的设计意图，留给 0.4.0。
   */
  const MUTED_INKS = ['--so-color-text', '--so-color-text-secondary'] as const;
  it('keeps the muted text inks readable on every untinted hosting surface', () => {
    const failures: string[] = [];

    for (const paletteKey of PALETTES) {
      for (const ink of MUTED_INKS) {
        for (const surface of HOST_SURFACES) {
          failures.push(
            ...(contrastRatio(PRESET_TOKENS[paletteKey][ink], PRESET_TOKENS[paletteKey][surface]) < AA_TEXT
              ? [`${paletteKey}: ${gate(PRESET_TOKENS[paletteKey], ink, surface, 0)}`]
              : [])
          );
        }
      }
    }

    // 5 palettes x 2 inks x 4 surfaces = 40 measured pairs, all at the 0% weight.
    expect(failures).toEqual([]);
  });

  it('holds the 24% pressed/hover tint at the audit 3:1 non-text bar', () => {
    const failures: string[] = [];

    for (const paletteKey of PALETTES) {
      const palette = PRESET_TOKENS[paletteKey];
      for (const ink of SEMANTIC_INKS) {
        for (const surface of HOST_SURFACES) {
          const ratio = contrastRatio(palette[ink], tintedBase(palette[ink], palette[surface], PRESS_TINT / 100));
          if (ratio < AA_NON_TEXT) failures.push(`${paletteKey}: ${gate(palette, ink, surface, PRESS_TINT)}`);
        }
      }
    }

    // Measured status quo with the tint math fixed: the binding pair is 3.83
    // (ironcore:dark danger on the 24% tint of bg-popover), then 4.19 (nexus:dark danger)
    // and 4.23-4.52 on the three light skins — below AA text, above the 3:1 bar the audit
    // signed off for the pressed surface.
    expect(failures).toEqual([]);
  });

  it('keeps the knockout on-overlay ink readable on solid success/danger badges', () => {
    const failures: string[] = [];

    for (const paletteKey of PALETTES) {
      const palette = PRESET_TOKENS[paletteKey];
      for (const solid of ['--so-color-success', '--so-color-danger'] as const) {
        const ratio = contrastRatio(palette['--so-color-on-overlay'], palette[solid]);
        if (ratio < AA_TEXT) {
          failures.push(
            `${paletteKey}: --so-color-on-overlay(${palette['--so-color-on-overlay']}) on ${solid}(${palette[solid]}) = ${ratio.toFixed(2)}`
          );
        }
      }
    }

    expect(failures).toEqual([]);
  });

  /**
   * GAPS §9.9 / A′-F1. `--so-color-focus` is byte-identical to `--so-color-primary` in every
   * theme block, so on an accent-painted state the band used to merge into its own fill — the
   * measured same-colour side was exactly 1.00. The derived `--so-color-focus-on-accent` breaks
   * that tie, and because this round bans any outward push the fix had to be chromatic.
   *
   * Two bars, both read from PRESET_TOKENS (no hex re-copied):
   * - 2:1 against the accent fill: a visible hue step, deliberately NOT the AA 3:1 bar. One
   *   single-coloured band cannot reach 3:1 on both sides at once unless its two neighbours are
   *   9:1 apart (a/x≥3 and x/p≥3 ⇒ a/p≥9); the real accent↔bg-page spans are 8.10 ironcore:dark,
   *   6.04 ironcore:light, 13.98 nexus:dark, 7.14 nexus:light, 6.76 daylight:light — four of five
   *   are below 9, and counting the whole gradient ramp as the inner neighbour set drops nexus:dark
   *   to a 4.54 two-sided window too. Measured band-vs-fill: 2.15 / 3.07 / 4.12 / 2.69 / 2.89.
   * - 3:1 (`AA_NON_TEXT`) against `--so-color-bg-page`, the neighbour the band touches outside the
   *   control. Measured minima: 17.40 / 18.51 / 3.39 / 19.18 / 19.53. Card surfaces are NOT gated
   *   here: nexus:dark's #5f5f9e reads 2.93 on `--so-color-bg-elevated`/`--so-color-bg-input`, a
   *   near-miss registered as a known limitation in GAPS §9.9 rather than tuned away in the gate.
   */
  it('keeps the accent-state focus band off its own fill and off the page background', () => {
    const BAND_ON_FILL = 2;
    const failures: string[] = [];

    for (const paletteKey of PALETTES) {
      const palette = PRESET_TOKENS[paletteKey];
      const band = palette[FOCUS_BAND_TOKEN];

      if (band === palette['--so-color-focus']) {
        failures.push(`${paletteKey}: ${FOCUS_BAND_TOKEN} equals --so-color-focus (${band})`);
        continue;
      }

      const fill = contrastRatio(band, palette['--so-color-focus']);
      const page = contrastRatio(band, palette['--so-color-bg-page']);
      if (fill < BAND_ON_FILL) {
        failures.push(
          `${paletteKey}: band(${band}) vs accent(${palette['--so-color-focus']}) = ${fill.toFixed(2)} < ${BAND_ON_FILL}`
        );
      }
      if (page < AA_NON_TEXT) {
        failures.push(
          `${paletteKey}: band(${band}) vs --so-color-bg-page(${palette['--so-color-bg-page']}) = ${page.toFixed(2)} < ${AA_NON_TEXT}`
        );
      }
    }

    expect(failures).toEqual([]);
  });

  /**
   * GAPS §9.10 / G-4. The invalid-state band used to be `--so-color-danger`, which is exactly the
   * token the same element's own 1px border paints with (`.so-control--invalid` /
   * `.so-textarea--invalid`), so band-vs-own-border measured 1.00 in 6/6 palettes — the A′-F1
   * failure shape the ruling rejected. It now reuses the derived `--so-color-focus-on-accent`
   * (this round ships no third band-colour token). The token NAME is read out of `styles.css`, so
   * rewriting the declaration back to danger turns this gate red instead of only the pixel leg.
   * Bars mirror the accent-band test on purpose: a 2:1 chromatic step against both neighbours the
   * band actually touches (its own danger border, its own input fill at both gradient ends) and the
   * AA 3:1 against `--so-color-bg-page`. Measured minima across the five real palettes:
   * border 2.10, fill 2.05, page 3.39.
   */
  it('keeps the invalid-state focus band off its own danger border and off its own fill', () => {
    const BAND_ON_NEIGHBOUR = 2;
    const css = stylesSource();
    const failures: string[] = [];

    for (const invalid of [
      '.so-control.so-control--invalid:focus-within',
      '.so-textarea.so-textarea--invalid:focus-within'
    ]) {
      const bandToken = /outline-color:\s*var\((--[\w-]+)\)/.exec(readStyleRule(css, invalid))?.[1];
      if (!bandToken) {
        failures.push(`${invalid}: no outline-color token reference found in styles.css`);
        continue;
      }
      if (bandToken === '--so-color-danger') {
        failures.push(`${invalid}: band token is --so-color-danger, the token its own border uses`);
        continue;
      }

      for (const paletteKey of PALETTES) {
        const palette = PRESET_TOKENS[paletteKey];
        const band = palette[bandToken];
        if (band === undefined) {
          failures.push(`${paletteKey}: ${bandToken} is not a preset token`);
          continue;
        }
        if (band === palette['--so-color-danger']) {
          failures.push(`${paletteKey}: ${bandToken} equals --so-color-danger (${band})`);
          continue;
        }
        const fillTop = mixColors(parseColor(palette['--so-color-bg-input']), parseColor('#ffffff'), 0.88);
        const border = contrastRatio(band, palette['--so-color-danger']);
        const fill = Math.min(
          contrastRatio(band, palette['--so-color-bg-input']),
          contrastRatio(band, fillTop)
        );
        const page = contrastRatio(band, palette['--so-color-bg-page']);
        if (border < BAND_ON_NEIGHBOUR) {
          failures.push(
            `${paletteKey} ${invalid}: band(${band}) vs own danger border(${palette['--so-color-danger']}) = ${border.toFixed(2)} < ${BAND_ON_NEIGHBOUR}`
          );
        }
        if (fill < BAND_ON_NEIGHBOUR) {
          failures.push(
            `${paletteKey} ${invalid}: band(${band}) vs own fill = ${fill.toFixed(2)} < ${BAND_ON_NEIGHBOUR}`
          );
        }
        if (page < AA_NON_TEXT) {
          failures.push(
            `${paletteKey} ${invalid}: band(${band}) vs --so-color-bg-page(${palette['--so-color-bg-page']}) = ${page.toFixed(2)} < ${AA_NON_TEXT}`
          );
        }
      }
    }

    expect(failures).toEqual([]);
  });
});

describe('custom theme coverage', () => {
  /**
   * A `createTheme` definition resolves to inline custom properties written onto the
   * document element over its `extends` preset block, so the values a browser paints
   * with are `{ ...getPresetVars(base, mode), ...resolveThemeVars(def) }`. Feeding that
   * merged map to the same checker is what "the gate covers custom themes" means: the
   * library cannot pre-validate colors a consumer invents, but the pairs are identical.
   */
  function liveVars(
    label: string,
    base: SoTheme,
    mode: SoThemeMode | undefined,
    colors: SoThemeColors,
    tokens?: SoRawTokens
  ): Palette {
    const def = createTheme({ name: label, extends: base, mode, colors, tokens });
    return { ...getPresetVars(base, mode), ...resolveThemeVars(def) };
  }

  const CUSTOM_THEMES: Array<[string, SoTheme, SoThemeMode | undefined, SoThemeColors, SoRawTokens?]> = [
    // Bright brand hue on a dark skin: `--so-color-info` follows primary by rule, so it
    // inherits the same readable-ink requirement as the bundled dark presets.
    ['gate-nexus-sky', 'nexus', undefined, { primary: '#38bdf8' }],
    ['gate-iron-amber', 'ironcore', undefined, { primary: '#fbbf24' }],
    // Deep hue on a light skin, plus the darkened ramp this round shipped in the presets.
    ['gate-day-brand', 'daylight', 'light', { primary: '#155e75' }],
    ['gate-iron-light', 'ironcore', 'light', { primary: '#854d0e' }],
    // Explicit semantic overrides + a moved page surface: the gate re-reads surfaces too.
    [
      'gate-day-full',
      'daylight',
      'light',
      { primary: '#6d28d9', info: '#155e75', success: '#166534', warning: '#92400e', danger: '#991b1b' },
      { '--so-color-bg-page': '#eef2f7' }
    ]
  ];

  it('holds the AA text bar for the documented custom-theme authoring shapes', () => {
    const failures: string[] = [];
    for (const [label, base, mode, colors, tokens] of CUSTOM_THEMES) {
      failures.push(...textInkFailures(liveVars(label, base, mode, colors, tokens), label));
    }

    // 5 fixtures x 5 inks x 4 surfaces x 4 weights = 400 measured pairs.
    expect(failures).toEqual([]);
  });

  it('still fails a custom map whose ink is not readable (gate is not a no-op)', () => {
    const midTone = textInkFailures(liveVars('gate-mid', 'nexus', undefined, { primary: '#4f7cff' }), 'mid-tone primary');
    const deepOnDark = textInkFailures(
      liveVars('gate-deep', 'ironcore', undefined, { primary: '#b91c1c', info: '#f0a030' }),
      'deep danger-family primary'
    );

    // Measured status quo: #4f7cff on nexus bottoms out at 3.84 (--so-color-info, which
    // follows primary by rule, on the 14% tint of bg-elevated), and a dark-red primary
    // reaches 1.96 on the 14% tint of ironcore's bg-popover.
    expect(midTone.length).toBeGreaterThan(0);
    expect(midTone.join('\n')).toMatch(/--so-color-info/);
    expect(deepOnDark.length).toBeGreaterThan(0);
    expect(deepOnDark.join('\n')).toMatch(/--so-color-primary/);
  });
});

describe('stylesheet source contract', () => {
  it('ships no bare hex color literal in styles.css', () => {
    const styles = stylesSource();
    const hits: string[] = [];
    const hexRe = /#[0-9a-f]{3,8}\b/gi;
    let match: RegExpExecArray | null;
    while ((match = hexRe.exec(styles)) !== null) {
      if (/\(\s*#/.test(styles.slice(Math.max(0, match.index - 2), match.index))) continue; // url(#fragment)
      hits.push(`line ${lineOf(styles, match.index)}: ${match[0]}`);
    }

    expect(hits).toEqual([]);
  });

  it('limits rgb()/hsl() literals to box-shadow colors and the two documented decorative sheens', () => {
    const styles = stylesSource();
    const shadow: string[] = [];
    const sheen: string[] = [];
    const violations: string[] = [];
    const literalRe = /(?:rgba?|hsla?)\([^)]*\)/gi;
    let match: RegExpExecArray | null;

    while ((match = literalRe.exec(styles)) !== null) {
      const where = `line ${lineOf(styles, match.index)} in "${propertyOf(styles, match.index)}"`;
      const property = propertyOf(styles, match.index);
      const isWhiteSheen = /^rgb\(\s*255\s+255\s+255\s*\//i.test(match[0]);
      if (property === 'box-shadow') {
        shadow.push(where);
      } else if (property.startsWith('background') && isWhiteSheen && enclosingSelector(styles, match.index).includes('::after')) {
        // Decorative sweep on top of a solid primary button: theme-independent white gloss.
        sheen.push(`${where} -> ${enclosingSelector(styles, match.index)}`);
      } else {
        violations.push(`${where}: ${match[0]} in ${enclosingSelector(styles, match.index)}`);
      }
    }

    // Endorsed status quo at the time of writing: 9 color-function literals in
    // styles.css = 7 box-shadow colors + 2 `::after` white-sheen gradients
    // (the `::after` of `html[data-theme-style='nexus'] .so-button--primary`, and the same
    // compound under `html[data-theme-style='ironcore']`). Line anchors for these two were stale
    // in every round that quoted them — :214 / :249, then §9.8's :237 / :272, then §9.9's
    // :262 / :297 — so they are named by selector now. Anything text/background otherwise fails.
    expect(shadow).toHaveLength(7);
    expect(sheen).toHaveLength(2);
    expect(violations).toEqual([]);
  });

  it('drives .so-space gap from the spacing token instead of a hardcoded 8px', () => {
    const rule = readStyleRule(stylesSource(), '.so-space {');

    expect(rule).toMatch(/gap:\s*var\(--so-space-gap/);
    expect(rule).not.toMatch(/gap:\s*\d/);
  });

  /**
   * 菜单描述行的用墨锁。它是库里唯一「10px 弱化墨直接落在 popover 面上」的正文位，而这条
   * 形制此前没有任何机检——把它换回 tertiary（ironcore:dark 实测 3.552，AA 要 4.5）不会让
   * 任何测试变红。上面的 muted-ink 闸门锁的是「token 值本身够不够」，这条锁的是「这行有没有
   * 用那枚 token」，两半缺一即盲。
   */
  it('paints the menu description row with the AA-safe muted ink', () => {
    const rule = readStyleRule(
      stylesSource(),
      '.so-option__description,\n.so-dropdown__description {'
    );

    expect(rule).toContain('color: var(--so-color-text-secondary)');
    expect(rule).not.toContain('var(--so-color-text-tertiary)');
  });

  it('lists every animated primitive in the reduced-motion whitelist', () => {
    const body = atRuleBody(stylesSource(), '@media (prefers-reduced-motion: reduce)');
    const selectors = new Set(
      body
        .slice(0, body.indexOf('{'))
        .split(',')
        .map((s) => s.trim())
    );
    const required = [
      '.so-control',
      '.so-textarea',
      '.so-select__caret',
      '.so-switch__track',
      '.so-switch__thumb',
      '.so-card',
      '.so-modal',
      '.so-modal-overlay',
      '.so-drawer',
      '.so-drawer-overlay'
    ];

    const missing = required.filter((selector) => !selectors.has(selector));
    expect(missing).toEqual([]);
  });

  it('keeps color-scheme out of :root where P0-2 moved it to the theme blocks', () => {
    const tokens = tokensSource();

    expect(readStyleRule(tokens, ':root {')).not.toMatch(/color-scheme/);
    for (const selector of [
      'html[data-theme-style="nexus"] {',
      'html[data-theme-style="daylight"] {',
      'html[data-theme-style="ironcore"][data-theme-mode="light"] {',
      'html[data-theme-style="nexus"][data-theme-mode="light"] {'
    ]) {
      expect(readStyleRule(tokens, selector), selector).toMatch(/color-scheme:\s*(dark|light)/);
    }
  });
});

describe('gate inputs are readable colors', () => {
  it('resolves every ink and surface the gate indexes', () => {
    const unreadable: string[] = [];

    for (const paletteKey of PALETTES) {
      const palette = PRESET_TOKENS[paletteKey];
      for (const token of [...SEMANTIC_INKS, ...HOST_SURFACES, '--so-color-focus', FOCUS_BAND_TOKEN]) {
        if (!isColor(palette[token])) unreadable.push(`${paletteKey} ${token} = "${palette[token]}"`);
      }
    }

    // A token switched to color-mix()/var() would silently produce NaN ratios above.
    expect(unreadable).toEqual([]);
  });
});
