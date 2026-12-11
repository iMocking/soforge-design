export interface UiRgb {
  r: number;
  g: number;
  b: number;
  a: number;
}

export const BLACK: UiRgb = { r: 0, g: 0, b: 0, a: 1 };
export const WHITE: UiRgb = { r: 255, g: 255, b: 255, a: 1 };

const HEX_RE = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNC_RE = /^rgba?\((.+)\)$/i;
const HSL_RE = /^hsla?\((.+)\)$/i;
const SUPPORTED = 'supported formats are #rgb, #rgba, #rrggbb, #rrggbbaa, rgb()/rgba() and hsl()/hsla()';

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function clamp255(value: number) {
  return clamp(Math.round(value), 0, 255);
}

function channelTo255(raw: string): number {
  if (raw.endsWith('%')) return clamp((Number(raw.slice(0, -1)) / 100) * 255, 0, 255);
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`invalid color channel "${raw}"`);
  return clamp(value, 0, 255);
}

function toUnit(raw: string): number {
  const value = raw.endsWith('%') ? Number(raw.slice(0, -1)) / 100 : Number(raw);
  if (!Number.isFinite(value)) throw new Error(`invalid color channel "${raw}"`);
  return clamp(value, 0, 1);
}

function splitChannels(body: string): string[] {
  return body
    .replace(/\s*\/\s*/, ' ')
    .split(/[, ]+/)
    .filter(Boolean);
}

function hueToRgb(p: number, q: number, tRaw: number): number {
  let t = tRaw;
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  if (s === 0) {
    const grey = l * 255;
    return { r: grey, g: grey, b: grey };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: hueToRgb(p, q, h + 1 / 3) * 255,
    g: hueToRgb(p, q, h) * 255,
    b: hueToRgb(p, q, h - 1 / 3) * 255
  };
}

export function parseColor(input: string): UiRgb {
  const value = input.trim();

  const hex = HEX_RE.exec(value);
  if (hex) {
    const digits = hex[1];
    if (digits.length <= 4) {
      const r = parseInt(digits[0].repeat(2), 16);
      const g = parseInt(digits[1].repeat(2), 16);
      const b = parseInt(digits[2].repeat(2), 16);
      const a = digits.length === 4 ? parseInt(digits[3].repeat(2), 16) / 255 : 1;
      return { r, g, b, a };
    }
    return {
      r: parseInt(digits.slice(0, 2), 16),
      g: parseInt(digits.slice(2, 4), 16),
      b: parseInt(digits.slice(4, 6), 16),
      a: digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1
    };
  }

  const rgb = FUNC_RE.exec(value);
  if (rgb) {
    const parts = splitChannels(rgb[1]);
    if (parts.length < 3) throw new Error(`invalid color "${input}"`);
    return {
      r: channelTo255(parts[0]),
      g: channelTo255(parts[1]),
      b: channelTo255(parts[2]),
      a: parts.length > 3 ? toUnit(parts[3]) : 1
    };
  }

  const hsl = HSL_RE.exec(value);
  if (hsl) {
    const parts = splitChannels(hsl[1]);
    if (parts.length < 3) throw new Error(`invalid color "${input}"`);
    const rawHue = parts[0];
    const hue = rawHue.endsWith('deg')
      ? Number(rawHue.slice(0, -3)) / 360
      : Number(rawHue) / 360;
    if (!Number.isFinite(hue)) throw new Error(`invalid hue "${parts[0]}"`);
    const s = toUnit(parts[1]);
    const l = toUnit(parts[2]);
    const { r, g, b } = hslToRgb(((hue % 1) + 1) % 1, s, l);
    return { r, g, b, a: parts.length > 3 ? toUnit(parts[3]) : 1 };
  }

  throw new Error(`invalid color "${input}": ${SUPPORTED}`);
}

export function isColor(input: unknown): input is string {
  if (typeof input !== 'string') return false;
  try {
    parseColor(input);
    return true;
  } catch {
    return false;
  }
}

export function toCssColor(color: UiRgb): string {
  const hex = `#${[color.r, color.g, color.b].map((c) => clamp255(c).toString(16).padStart(2, '0')).join('')}`;
  if (color.a >= 1) return hex;
  const alpha = clamp255(color.a * 255).toString(16).padStart(2, '0');
  return `${hex}${alpha}`;
}

/** `weight` is the share of `from`; the remainder comes from `to`. */
export function mixColors(from: UiRgb, to: UiRgb, weight: number): UiRgb {
  const w = clamp(weight, 0, 1);
  return {
    r: from.r * w + to.r * (1 - w),
    g: from.g * w + to.g * (1 - w),
    b: from.b * w + to.b * (1 - w),
    a: from.a * w + to.a * (1 - w)
  };
}

export function relativeLuminance(color: UiRgb): number {
  const channel = (raw: number) => {
    const c = raw / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

export function contrastRatio(a: string | UiRgb, b: string | UiRgb): number {
  const first = typeof a === 'string' ? parseColor(a) : a;
  const second = typeof b === 'string' ? parseColor(b) : b;
  const l1 = relativeLuminance(first);
  const l2 = relativeLuminance(second);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Custom properties are resolved by the browser, so a mid-tone brand colour needs
 * an explicit choice here: both presets and derived ramps ship opaque inks.
 */
export function readableTextColor(
  background: string | UiRgb,
  darkInk = '#1a1a1a',
  lightInk = '#ffffff'
): string {
  const bg = typeof background === 'string' ? parseColor(background) : background;
  return contrastRatio(bg, lightInk) >= contrastRatio(bg, darkInk) ? lightInk : darkInk;
}
