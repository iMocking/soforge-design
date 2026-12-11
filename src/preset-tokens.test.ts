import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isColor, parseColor, relativeLuminance } from './color.js';
import { PRESET_TOKENS } from './preset-tokens.js';
import { createTheme, getPresetVars, resolveThemeVars } from './theme-config.js';
import type { SoTheme, SoThemeMode } from './theme.js';

type PresetKey = `${SoTheme}:${SoThemeMode}`;
type TokenTable = Record<string, Record<string, string>>;

/**
 * The six keys `PRESET_TOKENS` must expose. `daylight:dark` is a deliberate
 * placeholder that repeats the light map (daylight is light-only in ThemeProvider).
 */
const PRESET_KEYS = [
  'ironcore:dark',
  'ironcore:light',
  'nexus:dark',
  'nexus:light',
  'daylight:light',
  'daylight:dark'
] as const satisfies readonly PresetKey[];

/** Keys the a11y gates in `src/contrast.test.ts` index blindly — kept honest here. */
const REQUIRED_TOKENS = [
  '--so-color-success',
  '--so-color-warning',
  '--so-color-danger',
  '--so-color-on-overlay',
  '--so-color-bg-page',
  '--so-color-bg-surface',
  '--so-color-bg-elevated',
  '--so-color-bg-popover',
  '--so-color-text'
] as const;

/**
 * Mirrors scripts/gen-preset-tokens.mjs deliberately: same block regex, same
 * `--so-*` declaration regex, same cascade merge order (later blocks override the
 * same token name). Editing the generator means editing this too — the coupling is
 * the point: the checked-in table must stay reproducible with `npm run gen:tokens`.
 */
function parseTokensCss(css: string): TokenTable {
  const blocks: Array<{ selector: string; vars: Record<string, string> }> = [];
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = blockRe.exec(css)) !== null) {
    const selector = match[1].trim();
    if (!selector || selector.startsWith('@')) continue;
    const vars: Record<string, string> = {};
    for (const line of match[2].split('\n')) {
      const decl = /^\s*(--so-[a-z0-9-]+)\s*:\s*(.+?);\s*$/.exec(line);
      if (decl) vars[decl[1]] = decl[2].trim();
    }
    blocks.push({ selector, vars });
  }

  const find = (selector: string): Record<string, string> => {
    const block = blocks.find((b) => b.selector.replace(/\s+/g, '') === selector);
    if (!block) throw new Error(`tokens.css block not found: ${selector}`);
    return block.vars;
  };

  const base = find(':root');
  const nexus = find('html[data-theme-style="nexus"]');
  const daylight = find('html[data-theme-style="daylight"]');
  const ironcoreLight = find('html[data-theme-style="ironcore"][data-theme-mode="light"]');
  const nexusLight = find('html[data-theme-style="nexus"][data-theme-mode="light"]');

  return {
    'ironcore:dark': { ...base },
    'ironcore:light': { ...base, ...ironcoreLight },
    'nexus:dark': { ...base, ...nexus },
    'nexus:light': { ...base, ...nexus, ...nexusLight },
    'daylight:light': { ...base, ...daylight },
    'daylight:dark': { ...base, ...daylight }
  };
}

function readTokensCss() {
  return readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
}

describe('PRESET_TOKENS stays generated from tokens.css', () => {
  it('re-parses tokens.css to the exact checked-in table (drift guard)', () => {
    const fromCss = parseTokensCss(readTokensCss());

    expect(Object.keys(PRESET_TOKENS).sort()).toEqual([...PRESET_KEYS].sort());

    const drift: string[] = [];
    for (const key of PRESET_KEYS) {
      const expected = fromCss[key];
      const actual: Record<string, string> = PRESET_TOKENS[key];
      for (const token of Object.keys(expected)) {
        if (actual[token] !== expected[token]) {
          drift.push(`${key} ${token}: preset-tokens.ts=${actual[token]} tokens.css=${expected[token]}`);
        }
      }
      for (const token of Object.keys(actual)) {
        if (!(token in expected)) drift.push(`${key} ${token}: only in preset-tokens.ts`);
      }
    }
    // Red here means tokens.css was edited without running `npm run gen:tokens`.
    expect(drift).toEqual([]);
  });

  it('keeps the same token count per skin as the stylesheet cascade resolves', () => {
    const fromCss = parseTokensCss(readTokensCss());
    for (const key of PRESET_KEYS) {
      const cssCount = Object.keys(fromCss[key]).length;
      // The message carries the pair so a failure reads as "51 vs 50".
      expect(Object.keys(PRESET_TOKENS[key]).length, `${key}: preset-tokens.ts vs tokens.css`).toBe(cssCount);
    }
  });
});

describe('PRESET_TOKENS shape', () => {
  it('ships six complete preset keys, each with the generator minimum', () => {
    expect(Object.keys(PRESET_TOKENS)).toHaveLength(6);
    for (const key of PRESET_KEYS) {
      const vars = PRESET_TOKENS[key];
      // scripts/gen-preset-tokens.mjs:52 throws below 40 before writing the file.
      expect(Object.keys(vars).length, key).toBeGreaterThanOrEqual(40);
    }
  });

  it('resolves every semantic ink the a11y gates read to a concrete color', () => {
    const unreadable: string[] = [];
    for (const key of PRESET_KEYS) {
      const vars = PRESET_TOKENS[key];
      for (const token of REQUIRED_TOKENS) {
        const value = vars[token];
        if (typeof value !== 'string' || value.length === 0) {
          unreadable.push(`${key} ${token} is missing`);
        } else if (!isColor(value)) {
          unreadable.push(`${key} ${token} = "${value}" is not a resolvable color`);
        }
      }
    }
    expect(unreadable).toEqual([]);
  });

  it('maps daylight:dark onto the light-only daylight skin instead of leaving it unimplemented', () => {
    expect(PRESET_TOKENS['daylight:dark']).toEqual(PRESET_TOKENS['daylight:light']);
  });
});

describe('getPresetVars', () => {
  it('returns a defensive copy that cannot poison the generated table', () => {
    const original = PRESET_TOKENS['ironcore:dark']['--so-color-danger'];
    const copy = getPresetVars('ironcore');

    expect(copy).not.toBe(PRESET_TOKENS['ironcore:dark']);
    copy['--so-color-danger'] = '#123456';
    copy['--so-invented-token'] = 'yes';

    expect(PRESET_TOKENS['ironcore:dark']['--so-color-danger']).toBe(original);
    expect(PRESET_TOKENS['ironcore:dark']['--so-invented-token']).toBeUndefined();
    expect(getPresetVars('ironcore')['--so-color-danger']).toBe(original);
  });

  it('defaults to each preset own mode', () => {
    expect(getPresetVars('ironcore')).toEqual(PRESET_TOKENS['ironcore:dark']);
    expect(getPresetVars('nexus')).toEqual(PRESET_TOKENS['nexus:dark']);
    expect(getPresetVars('daylight')).toEqual(PRESET_TOKENS['daylight:light']);
  });
});

describe('P0-4 argument validation', () => {
  it('rejects an unknown preset name, listing the bundled ones', () => {
    const message = () => {
      try {
        getPresetVars('nope');
      } catch (error) {
        return (error as Error).message;
      }
      throw new Error('expected getPresetVars("nope") to throw');
    };

    expect(message()).toMatch(/is not a bundled preset/);
    for (const preset of ['ironcore', 'nexus', 'daylight']) {
      expect(message()).toContain(preset);
    }
    expect(message()).toMatch(/resolveThemeVars/);
  });

  it('rejects a mode that is neither dark nor light', () => {
    const bogus = 'sideways' as SoThemeMode;
    expect(() => getPresetVars('ironcore', bogus)).toThrow(/mode must be "dark" or "light"/);
    expect(() => getPresetVars('ironcore', bogus)).toThrow(/sideways/);
    expect(() => resolveThemeVars('nexus', bogus)).toThrow(/mode must be "dark" or "light"/);
  });

  it('forces daylight to light even when asked for dark', () => {
    const vars = getPresetVars('daylight', 'dark');

    expect(vars).toEqual(PRESET_TOKENS['daylight:light']);
    // Light-mode proof without re-copying hex: page is lighter than body text.
    expect(relativeLuminance(parseColor(vars['--so-color-bg-page']))).toBeGreaterThan(
      relativeLuminance(parseColor(vars['--so-color-text']))
    );
  });

  it('keeps resolveThemeVars(string) identical to getPresetVars', () => {
    for (const theme of ['ironcore', 'nexus', 'daylight'] as const) {
      for (const mode of ['dark', 'light'] as const) {
        expect(resolveThemeVars(theme, mode)).toEqual(getPresetVars(theme, mode));
      }
      expect(resolveThemeVars(theme)).toEqual(getPresetVars(theme));
    }
  });

  it('lets a createTheme definition own tokens override its derived ramp', () => {
    const definition = createTheme({
      name: 'acme',
      extends: 'nexus',
      colors: { primary: '#123456', danger: '#654321' },
      tokens: { '--so-color-primary-light': '#010203', '--so-color-bg-page': '#0f0f0f' }
    });

    const vars = resolveThemeVars(definition);

    expect(vars['--so-color-primary']).toBe('#123456');
    expect(vars['--so-color-danger']).toBe('#654321');
    expect(vars['--so-color-primary-light']).toBe('#010203');
    expect(vars['--so-color-bg-page']).toBe('#0f0f0f');
    // Only overrides are returned; the untouched remainder keeps coming from tokens.css.
    expect(Object.keys(vars).length).toBeLessThan(40);
    expect(vars['--so-color-border']).toBeUndefined();
    expect(PRESET_TOKENS['nexus:dark']['--so-color-bg-page']).not.toBe('#0f0f0f');
  });
});
