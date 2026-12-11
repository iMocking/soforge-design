import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  isColor,
  mixColors,
  parseColor,
  readableTextColor,
  relativeLuminance,
  toCssColor
} from './color.js';

describe('parseColor', () => {
  it('reads every hex width', () => {
    expect(parseColor('#f0a030')).toEqual({ r: 240, g: 160, b: 48, a: 1 });
    expect(parseColor('#abc')).toEqual({ r: 170, g: 187, b: 204, a: 1 });
    expect(parseColor('#00f0ff80')).toEqual({ r: 0, g: 240, b: 255, a: 128 / 255 });
    expect(parseColor('  #FFF  ')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
  });

  it('reads rgb and hsl in both syntaxes', () => {
    expect(parseColor('rgb(0 240 255)')).toEqual({ r: 0, g: 240, b: 255, a: 1 });
    expect(parseColor('rgba(10, 20, 30, .5)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor('rgb(50% 50% 50%)')).toEqual({ r: 127.5, g: 127.5, b: 127.5, a: 1 });
    expect(toCssColor(parseColor('hsl(180 100% 50%)'))).toBe('#00ffff');
    expect(toCssColor(parseColor('hsl(0deg, 0%, 0%)'))).toBe('#000000');
    expect(toCssColor(parseColor('hsl(120 100% 50%)'))).toBe('#00ff00');
    expect(toCssColor(parseColor('hsla(210 100% 34% / 0.5)'))).toBe('#0057ad80');
  });

  it('rejects a non-numeric channel', () => {
    expect(() => parseColor('rgb(0 foo 255)')).toThrow(/invalid color channel/);
    expect(() => parseColor('hsl(180 bar% 50%)')).toThrow(/invalid color channel/);
  });

  it('clamps out-of-range channels', () => {
    expect(parseColor('rgb(300 -20 10)')).toEqual({ r: 255, g: 0, b: 10, a: 1 });
  });

  it('rejects anything it cannot resolve to rgb', () => {
    expect(() => parseColor('#12')).toThrow(/invalid color/);
    expect(() => parseColor('rebeccapurple')).toThrow(/invalid color/);
    expect(() => parseColor('var(--so-color-primary)')).toThrow(/invalid color/);
    expect(isColor('#12')).toBe(false);
    expect(isColor('hsl(120 30% 40%)')).toBe(true);
    expect(isColor(undefined)).toBe(false);
  });
});

describe('toCssColor / mixColors', () => {
  it('serialises back to hex, keeping partial alpha', () => {
    expect(toCssColor({ r: 240, g: 160, b: 48, a: 1 })).toBe('#f0a030');
    expect(toCssColor({ r: 0, g: 0, b: 0, a: 0 })).toBe('#00000000');
  });

  it('mixes by the share of the first colour', () => {
    expect(toCssColor(mixColors(parseColor('#f0a030'), { r: 255, g: 255, b: 255, a: 1 }, 0.7))).toBe('#f5bd6e');
    expect(toCssColor(mixColors(parseColor('#f0a030'), { r: 0, g: 0, b: 0, a: 1 }, 0.8))).toBe('#c08026');
    expect(toCssColor(mixColors(parseColor('#f0a030'), { r: 0, g: 0, b: 0, a: 1 }, 1))).toBe('#f0a030');
  });
});

describe('contrast', () => {
  it('matches the WCAG reference ratios', () => {
    expect(relativeLuminance(parseColor('#000'))).toBe(0);
    expect(relativeLuminance(parseColor('#fff'))).toBeCloseTo(1, 6);
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 6);
    expect(contrastRatio('#767676', '#fff')).toBeCloseTo(4.54, 2);
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 6);
  });

  it('picks the ink each bundled preset actually uses', () => {
    expect(readableTextColor('#f0a030')).toBe('#1a1a1a');
    expect(readableTextColor('#00f0ff')).toBe('#1a1a1a');
    expect(readableTextColor('#0e7490')).toBe('#ffffff');
    expect(readableTextColor('#985600')).toBe('#ffffff');
  });
});
