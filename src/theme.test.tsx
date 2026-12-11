import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThemeProvider, useTheme } from './theme.js';

function Harness() {
  const { theme, setTheme, mode, setMode } = useTheme();
  const [count, setCount] = useState(0);

  return (
    <div>
      <span data-testid="theme">{theme}:{mode}</span>
      <span data-testid="count">{count}</span>
      <button onClick={() => setCount((value) => value + 1)}>increment</button>
      <button onClick={() => setTheme(theme === 'ironcore' ? 'nexus' : 'ironcore')}>theme</button>
      <button onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>mode</button>
      <button onClick={() => { setTheme('daylight'); setMode('dark'); }}>daylight</button>
    </div>
  );
}

describe('ThemeProvider', () => {
  it('switches root attributes without remounting children', () => {
    render(<ThemeProvider defaultTheme="ironcore"><Harness /></ThemeProvider>);
    fireEvent.click(screen.getByText('increment'));
    fireEvent.click(screen.getByText('theme'));
    fireEvent.click(screen.getByText('mode'));

    expect(screen.getByTestId('theme')).toHaveTextContent('nexus:light');
    expect(screen.getByTestId('count')).toHaveTextContent('1');
    expect(document.documentElement).toHaveAttribute('data-theme-style', 'nexus');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'light');
    expect(document.documentElement.style.getPropertyValue('color-scheme')).toBe('light');
  });

  it('restores pre-existing root attributes on unmount', () => {
    document.documentElement.setAttribute('data-theme-style', 'daylight');
    document.documentElement.setAttribute('data-so-theme', 'existing');
    document.documentElement.style.setProperty('color-scheme', 'light');
    const view = render(<ThemeProvider defaultTheme="ironcore"><div /></ThemeProvider>);

    expect(document.documentElement).toHaveAttribute('data-theme-style', 'ironcore');
    expect(document.documentElement.style.getPropertyValue('color-scheme')).toBe('dark');
    view.unmount();
    expect(document.documentElement).toHaveAttribute('data-theme-style', 'daylight');
    expect(document.documentElement).toHaveAttribute('data-so-theme', 'existing');
    expect(document.documentElement.style.getPropertyValue('color-scheme')).toBe('light');
  });

  it('falls back to light mode for daylight', () => {
    render(<ThemeProvider defaultTheme="ironcore"><Harness /></ThemeProvider>);
    fireEvent.click(screen.getByText('daylight'));

    expect(screen.getByTestId('theme')).toHaveTextContent('daylight:light');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'light');
    expect(document.documentElement.style.getPropertyValue('color-scheme')).toBe('light');
    expect(localStorage.getItem('spaceforge-react-ui-theme-mode')).toBe('light');
  });

  it('reads a persisted theme before rendering the application', () => {
    localStorage.setItem('spaceforge-react-ui-theme', 'daylight');
    render(<ThemeProvider><Harness /></ThemeProvider>);
    expect(screen.getByTestId('theme')).toHaveTextContent('daylight:light');
  });

  // D2 (docs/RENAME-SO-PLAN.md §8) keeps the persisted key byte-for-byte: rewriting it would
  // silently reset every existing visitor's selection, and the key carries the pre-rename
  // product id, which is registered as debt rather than fixed here. The constant is
  // module-private, so the lock is this test spelling the string out: renaming the value stops
  // the restore (first two assertions) and shows up as a third key (last one).
  it('restores the retained key into data-so-theme and writes no other key', () => {
    localStorage.setItem('spaceforge-react-ui-theme', 'nexus');
    localStorage.setItem('spaceforge-react-ui-theme-mode', 'light');
    render(<ThemeProvider><Harness /></ThemeProvider>);

    expect(document.documentElement).toHaveAttribute('data-so-theme', 'nexus');
    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'light');
    expect(Object.keys(localStorage).sort()).toEqual([
      'spaceforge-react-ui-theme',
      'spaceforge-react-ui-theme-mode'
    ]);
  });
});
