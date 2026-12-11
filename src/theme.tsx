import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef
} from 'react';
import type { ReactNode } from 'react';
import { useControllableState } from './utils.js';
import { findTheme, PRESET_MODES, resolveThemeVars } from './theme-config.js';
import type { UiThemeDefinition, UiThemeName } from './theme-config.js';

export type UiTheme = 'ironcore' | 'nexus' | 'daylight';
export type UiThemeMode = 'dark' | 'light';

export interface ThemeProviderProps {
  children: ReactNode;
  theme?: UiThemeName;
  defaultTheme?: UiThemeName;
  mode?: UiThemeMode;
  defaultMode?: UiThemeMode;
  storageKey?: string;
  /** Themes built with `createTheme`, selectable through `theme` / `defaultTheme` / `setTheme`. */
  themes?: readonly UiThemeDefinition[];
}

export interface ThemeContextValue {
  theme: UiThemeName;
  mode: UiThemeMode;
  setTheme: (theme: UiThemeName) => void;
  setMode: (mode: UiThemeMode) => void;
}

const THEME_STORAGE_KEY = 'spaceforge-react-ui-theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);
const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

function isTheme(value: string | null): value is UiTheme {
  return value === 'ironcore' || value === 'nexus' || value === 'daylight';
}

function isMode(value: string | null): value is UiThemeMode {
  return value === 'dark' || value === 'light';
}

function readStoredTheme(storageKey?: string, themes?: readonly UiThemeDefinition[]) {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(storageKey ?? THEME_STORAGE_KEY);
    if (value === null) return null;
    return isTheme(value) || findTheme(themes, value) ? value : null;
  } catch {
    return null;
  }
}

function readStoredMode(storageKey?: string) {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(`${storageKey ?? THEME_STORAGE_KEY}-mode`);
    return isMode(value) ? value : null;
  } catch {
    return null;
  }
}

export function ThemeProvider({
  children,
  theme,
  defaultTheme = 'ironcore',
  mode,
  defaultMode,
  storageKey,
  themes
}: ThemeProviderProps) {
  const initialTheme = theme ?? readStoredTheme(storageKey, themes) ?? defaultTheme;
  const initialDefinition = findTheme(themes, initialTheme);
  const initialBase = initialDefinition?.extends ?? initialTheme;
  const initialMode =
    mode ??
    readStoredMode(storageKey) ??
    defaultMode ??
    initialDefinition?.mode ??
    PRESET_MODES[initialBase as UiTheme] ??
    'dark';
  const [currentTheme, setCurrentTheme] = useControllableState<UiThemeName>({
    value: theme,
    defaultValue: initialTheme
  });
  const [currentMode, setCurrentMode] = useControllableState<UiThemeMode>({
    value: mode,
    defaultValue: initialMode
  });
  const definition = findTheme(themes, currentTheme);
  const styleTheme = definition?.extends ?? currentTheme;
  const resolvedMode = styleTheme === 'daylight' ? 'light' : definition?.mode ?? currentMode;
  const rootRef = useRef<HTMLElement | null>(null);
  const ownedVars = useRef<Record<string, string | null>>({});

  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    rootRef.current = root;
    const previous = {
      themeStyle: root.getAttribute('data-theme-style'),
      themeMode: root.getAttribute('data-theme-mode'),
      uiTheme: root.getAttribute('data-ui-theme'),
      colorScheme: root.style.getPropertyValue('color-scheme')
    };

    return () => {
      restoreAttribute(root, 'data-theme-style', previous.themeStyle);
      restoreAttribute(root, 'data-theme-mode', previous.themeMode);
      restoreAttribute(root, 'data-ui-theme', previous.uiTheme);
      if (previous.colorScheme === '') root.style.removeProperty('color-scheme');
      else root.style.setProperty('color-scheme', previous.colorScheme);
    };
  }, [rootRef]);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current ?? document.documentElement;
    root.setAttribute('data-theme-style', styleTheme);
    root.setAttribute('data-theme-mode', resolvedMode);
    root.setAttribute('data-ui-theme', currentTheme);
    // `color-scheme` is a CSS property, not an HTML attribute: inline wins over the
    // preset blocks in tokens.css, which only cover a stylesheet-only (no provider) page.
    root.style.setProperty('color-scheme', resolvedMode);
  }, [currentTheme, resolvedMode, styleTheme, rootRef]);

  const themeVars = definition ? resolveThemeVars(definition) : null;
  // Keyed by content so a caller rebuilding the definition on every render does not
  // re-apply, and so switching back to a preset clears the custom properties.
  const themeVarsKey = themeVars ? JSON.stringify(themeVars) : '';

  useIsomorphicLayoutEffect(() => {
    if (!themeVars) return;
    const root = rootRef.current ?? document.documentElement;
    for (const [name, value] of Object.entries(themeVars)) {
      if (!(name in ownedVars.current)) {
        ownedVars.current[name] = root.style.getPropertyValue(name) || null;
      }
      root.style.setProperty(name, value);
    }
    const owned = ownedVars.current;
    return () => {
      for (const [name, previous] of Object.entries(owned)) {
        if (previous === null) root.style.removeProperty(name);
        else root.style.setProperty(name, previous);
      }
      ownedVars.current = {};
    };
  }, [themeVarsKey]);

  useEffect(() => {
    if (theme !== undefined || mode !== undefined || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        storageKey ?? THEME_STORAGE_KEY,
        currentTheme
      );
      window.localStorage.setItem(
        `${storageKey ?? THEME_STORAGE_KEY}-mode`,
        resolvedMode
      );
    } catch {
      return;
    }
  }, [resolvedMode, currentTheme, mode, storageKey, theme]);

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      theme: currentTheme,
      mode: resolvedMode,
      setTheme: setCurrentTheme,
      setMode: setCurrentMode
    }),
    [resolvedMode, currentTheme, setCurrentMode, setCurrentTheme]
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

function restoreAttribute(root: HTMLElement, name: string, value: string | null) {
  if (value === null) root.removeAttribute(name);
  else root.setAttribute(name, value);
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}
