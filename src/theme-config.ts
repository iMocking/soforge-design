import { BLACK, WHITE, isColor, mixColors, parseColor, readableTextColor, toCssColor } from './color.js';
import { PRESET_TOKENS } from './preset-tokens.js';
import type { SoTheme, SoThemeMode } from './theme.js';

export const PRESET_THEMES = ['ironcore', 'nexus', 'daylight'] as const;

/** Preset names keep their autocomplete; registered custom names are still accepted. */
export type SoThemeName = SoTheme | (string & {});

export const PRESET_MODES: Record<SoTheme, SoThemeMode> = {
  ironcore: 'dark',
  nexus: 'dark',
  daylight: 'light'
};

export interface SoThemeColors {
  primary?: string;
  secondary?: string;
  success?: string;
  warning?: string;
  danger?: string;
  info?: string;
  focus?: string;
  onPrimary?: string;
  onSecondary?: string;
}

export type SoRawTokens = Record<string, string>;

export interface SoThemeInput {
  name: string;
  /** Preset whose surfaces, radii, typography and decorations the theme inherits. */
  extends?: SoTheme;
  /** Pin the light/dark variant, the way the `daylight` preset is light-only. */
  mode?: SoThemeMode;
  colors?: SoThemeColors;
  /** Exact `--so-*` custom properties, applied after the derived ramp. */
  tokens?: SoRawTokens;
}

export interface SoThemeDefinition {
  name: string;
  extends: SoTheme;
  mode?: SoThemeMode;
  colors: SoThemeColors;
  tokens: SoRawTokens;
}

const NAME_RE = /^[a-z][a-z0-9-]{1,31}$/i;
const TOKEN_RE = /^--[a-z][a-z0-9-]*$/i;
const UNSAFE_VALUE_RE = /["'<>{};\\]|\r|\n/;

/** Shares mirror the ratios the bundled presets use for their own ramps. */
const RAMP = {
  light: 0.7,
  hover: 0.8,
  active: 0.68
} as const;

const COLOR_HINT = 'valid #rgb/#rrggbb/#rrggbbaa, rgb()/rgba() or hsl()/hsla() value';

function assertColor(field: string, value: string) {
  if (!isColor(value)) {
    throw new Error(`createTheme: colors.${field} "${value}" is not a ${COLOR_HINT}`);
  }
}

function isPresetName(value: string): value is SoTheme {
  return (PRESET_THEMES as readonly string[]).includes(value);
}

export function createTheme(input: SoThemeInput): SoThemeDefinition {
  const name = input.name?.trim() ?? '';
  if (!NAME_RE.test(name)) {
    throw new Error(
      `createTheme: name "${input.name}" must be 2-32 characters of letters, digits or dashes, starting with a letter`
    );
  }
  if (isPresetName(name)) {
    throw new Error(`createTheme: name "${name}" is reserved by a bundled preset`);
  }

  const base = input.extends ?? 'ironcore';
  if (!isPresetName(base)) {
    throw new Error(`createTheme: extends "${String(input.extends)}" must be one of ${PRESET_THEMES.join(', ')}`);
  }
  if (input.mode !== undefined && input.mode !== 'dark' && input.mode !== 'light') {
    throw new Error(`createTheme: mode must be "dark" or "light", got "${String(input.mode)}"`);
  }

  const colors: SoThemeColors = {};
  for (const [field, value] of Object.entries(input.colors ?? {}) as [keyof SoThemeColors, string][]) {
    if (value === undefined || value === null || value === '') continue;
    assertColor(field, String(value));
    colors[field] = String(value).trim();
  }

  const tokens: SoRawTokens = {};
  for (const [key, value] of Object.entries(input.tokens ?? {})) {
    if (!TOKEN_RE.test(key)) {
      throw new Error(`createTheme: tokens key "${key}" must be a custom property name such as --so-color-primary`);
    }
    if (typeof value !== 'string' || UNSAFE_VALUE_RE.test(value)) {
      throw new Error(`createTheme: tokens["${key}"] must be a string without quotes, braces or semicolons`);
    }
    tokens[key] = value.trim();
  }

  return { name, extends: base, mode: input.mode, colors, tokens };
}

/**
 * Full `--so-*` map of a bundled preset, generated from tokens.css and DOM-free, so it
 * serves SSR injection, canvas or chart palettes and native bridges. `daylight` is
 * light-only, matching the theme resolution in `ThemeProvider`.
 */
export function getPresetVars(theme: SoThemeName, mode?: SoThemeMode): SoRawTokens {
  if (!isPresetName(theme)) {
    throw new Error(
      `getPresetVars: "${String(theme)}" is not a bundled preset (${PRESET_THEMES.join(', ')}); pass a createTheme definition to resolveThemeVars for custom themes`
    );
  }
  if (mode !== undefined && mode !== 'dark' && mode !== 'light') {
    throw new Error(`getPresetVars: mode must be "dark" or "light", got "${String(mode)}"`);
  }
  const resolved: SoThemeMode = theme === 'daylight' ? 'light' : mode ?? PRESET_MODES[theme];
  return { ...PRESET_TOKENS[`${theme}:${resolved}`] };
}

/**
 * Two shapes on purpose:
 * - a preset name returns that skin's complete `--so-*` map (see `getPresetVars`);
 * - a `createTheme` definition returns only the **derived overrides**, which is what
 *   `ThemeProvider` writes inline onto the document element; the untouched remainder
 *   keeps coming from the `extends` preset block in tokens.css.
 *
 * Values are written onto the document element as inline custom properties, which
 * outrank the preset blocks in tokens.css without rewriting them.
 */
export function resolveThemeVars(
  input: SoThemeName | SoThemeDefinition,
  mode?: SoThemeMode
): SoRawTokens {
  if (typeof input === 'string') return getPresetVars(input, mode);

  const vars: SoRawTokens = {};
  const { colors } = input;

  if (colors.primary) {
    const primary = parseColor(colors.primary);
    vars['--so-color-primary'] = toCssColor(primary);
    vars['--so-color-primary-light'] = toCssColor(mixColors(primary, WHITE, RAMP.light));
    vars['--so-color-primary-hover'] = toCssColor(mixColors(primary, BLACK, RAMP.hover));
    vars['--so-color-primary-active'] = toCssColor(mixColors(primary, BLACK, RAMP.active));
    vars['--so-color-on-primary'] = colors.onPrimary ?? readableTextColor(primary);
    vars['--so-color-focus'] = colors.focus ?? vars['--so-color-primary'];
    if (!colors.info) vars['--so-color-info'] = vars['--so-color-primary'];
  } else if (colors.focus) {
    vars['--so-color-focus'] = colors.focus;
  }

  if (colors.secondary) {
    const secondary = parseColor(colors.secondary);
    vars['--so-color-secondary'] = toCssColor(secondary);
    vars['--so-color-on-secondary'] = colors.onSecondary ?? readableTextColor(secondary);
  }

  if (colors.success) vars['--so-color-success'] = colors.success;
  if (colors.warning) vars['--so-color-warning'] = colors.warning;
  if (colors.danger) vars['--so-color-danger'] = colors.danger;
  if (colors.info) vars['--so-color-info'] = colors.info;

  return { ...vars, ...input.tokens };
}

export function findTheme(
  themes: readonly SoThemeDefinition[] | undefined,
  name: string
): SoThemeDefinition | undefined {
  return themes?.find((theme) => theme.name === name);
}
