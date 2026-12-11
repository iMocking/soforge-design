import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createTheme, resolveThemeVars } from './theme-config.js';
import { ThemeProvider, useTheme } from './theme.js';
import type { SoThemeDefinition } from './theme-config.js';

const brand = createTheme({
  name: 'brand-blue',
  extends: 'nexus',
  colors: { primary: '#4f7cff', secondary: '#ff2d95' }
});

const amber = createTheme({ name: 'amber-only', extends: 'ironcore', colors: { primary: '#f0a030' } });
const pinned = createTheme({ name: 'paper', extends: 'ironcore', mode: 'light', colors: { primary: '#0e7490' } });
const dayBase = createTheme({ name: 'soft-day', extends: 'daylight', colors: { primary: '#7c3aed' } });

function Reader() {
  const { theme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <button onClick={() => setTheme('brand-blue')}>use brand</button>
      <button onClick={() => setTheme('nexus')}>use preset</button>
    </div>
  );
}

describe('createTheme', () => {
  it('normalises a definition and keeps the base preset', () => {
    expect(brand).toEqual({
      name: 'brand-blue',
      extends: 'nexus',
      mode: undefined,
      colors: { primary: '#4f7cff', secondary: '#ff2d95' },
      tokens: {}
    });
  });

  it('rejects names that collide with presets or cannot be attribute-safe', () => {
    expect(() => createTheme({ name: 'nexus' })).toThrow(/reserved by a bundled preset/);
    expect(() => createTheme({ name: 'a' })).toThrow(/must be 2-32 characters/);
    expect(() => createTheme({ name: '1brand' })).toThrow(/must be 2-32 characters/);
    expect(() => createTheme({ name: 'brand"onmouseover=x' })).toThrow(/must be 2-32 characters/);
  });

  it('rejects unknown bases, modes and colours', () => {
    expect(() => createTheme({ name: 'ok', extends: 'violet' as never })).toThrow(/must be one of/);
    expect(() => createTheme({ name: 'ok', mode: 'sepia' as never })).toThrow(/mode must be/);
    expect(() => createTheme({ name: 'ok', colors: { primary: '#12' } })).toThrow(/colors.primary/);
    expect(() => createTheme({ name: 'ok', colors: { primary: 'brandred' } })).toThrow(/colors.primary/);
  });

  it('rejects raw tokens that are not plain custom properties', () => {
    expect(() => createTheme({ name: 'ok', tokens: { 'so-color-primary': 'red' } })).toThrow(/custom property/);
    expect(() => createTheme({ name: 'ok', tokens: { '--so-color-primary': 'red};x{' } })).toThrow(/quotes, braces/);
    expect(() => createTheme({ name: 'ok', tokens: { '--so-radius-card': '3px' } })).not.toThrow();
  });

  it('drops empty colour entries so the base preset stays in charge', () => {
    expect(createTheme({ name: 'ok', colors: { primary: '#fff', secondary: '' } }).colors).toEqual({
      primary: '#fff'
    });
  });
});

describe('resolveThemeVars', () => {
  it('builds a primary ramp and the on-colours it needs', () => {
    const vars = resolveThemeVars(brand);
    expect(vars['--so-color-primary']).toBe('#4f7cff');
    expect(vars['--so-color-primary-light']).toBe('#84a3ff');
    expect(vars['--so-color-primary-hover']).toBe('#3f63cc');
    expect(vars['--so-color-primary-active']).toBe('#3654ad');
    expect(vars['--so-color-on-primary']).toBe('#1a1a1a');
    expect(vars['--so-color-secondary']).toBe('#ff2d95');
    expect(vars['--so-color-on-secondary']).toBe('#1a1a1a');
    expect(vars['--so-color-focus']).toBe('#4f7cff');
    expect(vars['--so-color-info']).toBe('#4f7cff');
  });

  it('leaves tokens the user did not touch undefined', () => {
    const vars = resolveThemeVars(amber);
    expect(Object.keys(vars).sort()).toEqual([
      '--so-color-focus',
      '--so-color-info',
      '--so-color-on-primary',
      '--so-color-primary',
      '--so-color-primary-active',
      '--so-color-primary-hover',
      '--so-color-primary-light'
    ]);
    expect(vars['--so-color-on-primary']).toBe('#1a1a1a');
  });

  it('lets explicit colours and raw tokens win over the derived values', () => {
    const vars = resolveThemeVars(
      createTheme({
        name: 'wins',
        colors: { primary: '#4f7cff', onPrimary: '#001030', info: '#123456' },
        tokens: { '--so-color-primary-hover': '#000', '--so-radius-card': '0px' }
      })
    );
    expect(vars['--so-color-on-primary']).toBe('#001030');
    expect(vars['--so-color-info']).toBe('#123456');
    expect(vars['--so-color-focus']).toBe('#4f7cff');
    expect(vars['--so-color-primary-hover']).toBe('#000');
    expect(vars['--so-radius-card']).toBe('0px');
  });
});

describe('ThemeProvider with custom themes', () => {
  it('applies the derived custom properties and keeps the base preset for structural css', () => {
    render(
      <ThemeProvider themes={[brand]} defaultTheme="brand-blue" storageKey="ct-apply">
        <Reader />
      </ThemeProvider>
    );
    const root = document.documentElement;

    expect(root).toHaveAttribute('data-so-theme', 'brand-blue');
    expect(root).toHaveAttribute('data-theme-style', 'nexus');
    expect(root.style.getPropertyValue('--so-color-primary')).toBe('#4f7cff');
    expect(root.style.getPropertyValue('--so-color-primary-hover')).toBe('#3f63cc');
    expect(screen.getByTestId('theme')).toHaveTextContent('brand-blue');
  });

  it('leaves preset rendering untouched when no definition matches', () => {
    render(<ThemeProvider defaultTheme="nexus" storageKey="ct-preset"><Reader /></ThemeProvider>);
    const root = document.documentElement;

    expect(root).toHaveAttribute('data-theme-style', 'nexus');
    expect(root.style.getPropertyValue('--so-color-primary')).toBe('');
  });

  it('clears the custom properties when switching back to a preset', () => {
    render(
      <ThemeProvider themes={[brand]} defaultTheme="nexus" storageKey="ct-clear">
        <Reader />
      </ThemeProvider>
    );
    expect(document.documentElement.style.getPropertyValue('--so-color-primary')).toBe('');

    fireEvent.click(screen.getByText('use brand'));
    expect(document.documentElement.style.getPropertyValue('--so-color-primary')).toBe('#4f7cff');

    fireEvent.click(screen.getByText('use preset'));
    expect(document.documentElement.style.getPropertyValue('--so-color-primary')).toBe('');
    expect(document.documentElement).toHaveAttribute('data-theme-style', 'nexus');
    expect(document.documentElement).toHaveAttribute('data-so-theme', 'nexus');
  });

  it('applies a custom theme chosen through setTheme and restores an authored var on unmount', () => {
    document.documentElement.style.setProperty('--so-color-primary', '#123456');
    const view = render(
      <ThemeProvider themes={[brand, amber]} defaultTheme="ironcore" storageKey="ct-set">
        <Reader />
      </ThemeProvider>
    );
    expect(document.documentElement.style.getPropertyValue('--so-color-primary')).toBe('#123456');

    fireEvent.click(screen.getByText('use brand'));
    expect(screen.getByTestId('theme')).toHaveTextContent('brand-blue');
    expect(document.documentElement.style.getPropertyValue('--so-color-primary')).toBe('#4f7cff');

    view.unmount();
    expect(document.documentElement.style.getPropertyValue('--so-color-primary')).toBe('#123456');
  });

  it('honours a pinned mode and a light-only base', () => {
    const view = render(
      <ThemeProvider themes={[pinned]} defaultTheme="paper" storageKey="ct-mode"><Reader /></ThemeProvider>
    );
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'light');
    expect(document.documentElement.style.getPropertyValue('color-scheme')).toBe('light');
    view.unmount();

    render(
      <ThemeProvider themes={[dayBase]} defaultTheme="soft-day" storageKey="ct-day">
        <Reader />
      </ThemeProvider>
    );
    expect(document.documentElement).toHaveAttribute('data-theme-style', 'daylight');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'light');
  });

  it('restores a persisted custom theme and falls back while it is not registered yet', () => {
    localStorage.setItem('spaceforge-react-ui-theme', 'brand-blue');
    render(<ThemeProvider themes={[brand]}><Reader /></ThemeProvider>);
    expect(screen.getByTestId('theme')).toHaveTextContent('brand-blue');
  });

  it('ignores a persisted name that no caller has registered', () => {
    localStorage.setItem('spaceforge-react-ui-theme', 'brand-blue');
    const view = render(<ThemeProvider defaultTheme="nexus"><Reader /></ThemeProvider>);
    expect(screen.getByTestId('theme')).toHaveTextContent('nexus');
    view.unmount();

    render(
      <ThemeProvider themes={[{} as SoThemeDefinition]} defaultTheme="nexus"><Reader /></ThemeProvider>
    );
    expect(screen.getByTestId('theme')).toHaveTextContent('nexus');
  });
});
