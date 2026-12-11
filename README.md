# soforge-design

Three-theme React UI primitives — design tokens, theming and 40 a11y-aware components for desktop, web and mobile products.

```bash
npm install soforge-design
```

## Quick start

```tsx
import { ThemeProvider, UiButton } from 'soforge-design';
import 'soforge-design/styles.css';

export function App() {
  return (
    <ThemeProvider theme="ironcore" mode="dark">
      <UiButton variant="primary">Run</UiButton>
    </ThemeProvider>
  );
}
```

`ThemeProvider` writes the active skin onto `<html>` (`data-ui-theme`, `data-theme-style`, `data-theme-mode`) and restores the previous attributes on unmount, so it is safe to mount and unmount inside an existing app shell.

## Theming

| Skin | Mode | Feel |
| --- | --- | --- |
| `ironcore` | dark | amber on charcoal, industrial |
| `nexus` | dark | teal on graphite, technical |
| `daylight` | light | neutral paper, content-first |

```tsx
const { theme, mode, setTheme, setMode } = useTheme();
```

- `ironcore` and `nexus` ship a light and a dark block each; `mode` picks between them.
- `daylight` is always light; its `mode` resolves to `light`.
- When `theme` / `mode` are left uncontrolled, both are persisted to `localStorage` and read back on the next mount. Pass `storageKey` to namespace multiple providers.
- Every visual value is a CSS custom property under `--ui-*` (colors, radii, spacing, typography, shadows, motion). Override a token in your own stylesheet to rebrand without touching component code.

## Custom theme colors

The three presets ship untouched. On top of them, `createTheme` derives a palette from colors you — or your users — pick:

```tsx
import { createTheme, ThemeProvider } from 'soforge-design';

const brand = createTheme({
  name: 'acme',
  extends: 'nexus',                 // preset whose surfaces, radii, type and decorations to keep
  colors: { primary: '#4f7cff' }
});

<ThemeProvider themes={[brand]} theme="acme">
  <App />
</ThemeProvider>
```

`theme` and `setTheme` accept a preset name or any registered custom name. The provider writes `data-theme-style="<extends>"` plus `data-ui-theme="<name>"`, then sets the derived properties inline on `<html>`; inline beats the preset blocks, and switching back to a preset clears them. Because `extends` supplies everything non-chromatic, a custom theme is a color layer, not a fourth skin to maintain.

### What one color gives you

From `colors.primary` the resolver emits seven tokens:

| Token | Rule |
| --- | --- |
| `--ui-color-primary` | the color, verbatim |
| `--ui-color-primary-light` | mixed 30% toward white |
| `--ui-color-primary-hover` | mixed 20% toward black |
| `--ui-color-primary-active` | mixed 32% toward black |
| `--ui-color-on-primary` | `#1a1a1a` or `#ffffff`, whichever wins on WCAG contrast |
| `--ui-color-focus`, `--ui-color-info` | the primary, unless given explicitly |

`colors.secondary` writes `--ui-color-secondary` and `--ui-color-on-secondary` the same way, but no shipped component reads them yet — they exist for application-side custom surfaces, so changing `secondary` alone will not move the preset look. `success`, `warning`, `danger`, `info` and `focus` are used verbatim. Surfaces, text, borders, radii, typography and motion keep coming from the `extends` preset, including its light/dark variant.

Brand-tinted glows are authored as `color-mix(in srgb, var(--ui-color-primary) N%, transparent)` in `tokens.css`, so `--ui-shadow-button-hover`, `--ui-shadow-card-hover` and the outer `--ui-focus-ring` band follow the override instead of staying locked to the preset hue.

### Full control

```tsx
createTheme({
  name: 'brand-dark',
  extends: 'ironcore',
  mode: 'dark',                                  // pin the variant, the way daylight is light-only
  colors: { primary: '#4f7cff', onPrimary: '#ffffff' },
  tokens: { '--ui-color-bg-page': '#0b0d12', '--ui-radius-card': '12px' }
});
```

- `colors` values are validated: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()/rgba()`, `hsl()/hsla()`.
- `tokens` takes any `--ui-*` custom property verbatim and is applied last, so it overrides derived ramps.
- `createTheme` throws on an invalid name, base, mode, color or token, and rejects token values containing quotes, braces or semicolons. Route untrusted input through it rather than writing custom properties by hand.
- `useTheme().theme` is typed `UiThemeName` (`UiTheme | string`); `UiTheme` still names the three presets, also available as `PRESET_THEMES`.

### Reading resolved values

- `resolveThemeVars(theme)` returns the `--ui-*` map for a `createTheme` definition without touching the DOM — for SSR injection, canvas or chart palettes, and native bridges. It only contains what the definition derives; pass the whole definition, not just its colors.
- `getPresetVars('nexus', 'light')` returns the full token set of a shipped preset, also DOM-free, so server-rendered markup can inline the same values `tokens.css` would apply.
- `parseColor(value)` accepts `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()/rgba()` and `hsl()/hsla()` (with or without `deg`) and throws on anything else. `mixColors(from, to, weight)` blends two parsed `UiRgb` values (`weight` is the share of `from`), and `readableTextColor(background, darkInk = '#1a1a1a', lightInk = '#ffffff')` picks whichever ink wins — the same helpers the resolver uses, so a settings UI can reuse its math. `contrastRatio` and `readableTextColor` take a color string or an already parsed `UiRgb`.
- `contrastRatio(a, b)` and `isColor(value)` cover the settings UI: `isColor` gates a text field, `contrastRatio(brand, surface) < 4.5` raises a warning.
- In the browser, `getComputedStyle(document.documentElement).getPropertyValue('--ui-color-primary')` reads what is live.

### Wiring a settings panel

```tsx
const [brand, setBrand] = useState(settings.brand);   // your own persistence

const themes = useMemo(
  () => [createTheme({ name: 'user', extends: settings.base, colors: { primary: brand } })],
  [brand, settings.base]
);

<ThemeProvider themes={themes} theme="user" mode={settings.mode} storageKey="app-theme">
  <App />
</ThemeProvider>
```

The library persists only the selected name and mode (when uncontrolled); the palette belongs to application storage, so it survives alongside the rest of the user's settings.

## Components

**Form** — `UiField` `UiInput` `UiTextarea` `UiSelect` `UiCheckbox` `UiCheckboxGroup` `UiRadio` `UiRadioGroup` `UiSwitch` `UiDatePicker`
**Navigation** — `UiTabs` `UiSteps` `UiMenu` `UiBreadcrumb` `UiPagination` `UiMobileNav` `UiSegmented`
**Overlay** — `UiModal` `UiDrawer` `UiDropdown` `UiPopconfirm` `UiTooltip` `MessageProvider` `UiMessageHost` `message` `useMessage`
**Data display** — `UiTable` `UiDescriptions` `UiTimeline` `UiCollapse` `UiCard` `UiAvatar` `UiBadge` `UiTag` `UiProgress` `UiEmpty` `UiResult`
**Layout / feedback** — `UiSpace` `UiDivider` `UiSpin` `UiSkeleton` `UiAlert` `UiButton`

Controls follow the standard controlled / uncontrolled pattern: pass `value` to own the state, or `defaultValue` to let the component manage it.

Tone-bearing components read from one axis, `UiSemanticTone` (`default` `primary` `success` `warning` `danger` `info`): `UiTag`, `UiBadge` and `UiTimeline` take the full set, `UiProgress` the four it has colors for. `UiAlert` is the one component that spells the danger case `type="error"` — a published name, kept for compatibility.

### Value callbacks

One naming rule per kind of change, with an accepted alias so the common React spelling keeps working. Both names may be passed; whichever you use, the handler fires once per change:

| Primary | Alias | Components |
| --- | --- | --- |
| `onValueChange(value)` | `onChange` | `UiInput` `UiTextarea` `UiSelect` `UiDatePicker` `UiTabs` `UiSegmented` `UiMobileNav` `UiPagination` `UiCollapse` `UiCheckboxGroup` `UiRadioGroup` |
| `onSelect(item)` | `onValueChange` | `UiMenu` `UiDropdown` |
| `onCheckedChange(checked)` | `onChange` | `UiCheckbox` `UiSwitch` `UiRadio` |
| `onVisibleChange(visible)` | `onOpenChange` | `UiTag` |
| `onOpenChange(open: boolean)` | — | every floating layer: `UiModal` `UiDrawer` `UiTooltip` `UiPopconfirm` `UiSelect` `UiDatePicker` `UiDropdown` |
| `onOpenChange(openKeys: string[])` | — | `UiMenu` — the currently open submenu keys, not an open flag |

Two names stay as they are, because they are not a component-level value: `UiTable.rowSelection.onChange(keys, rows)` and `UiTable.expandable.onExpandedRowsChange(keys)` live inside a nested config object that models a checkbox group. Renaming them would be breaking, so they are documented here instead.

`UiCard` is the one component whose handler is gated by a prop: `onClick` (with the `role="button"`, `tabIndex` and Enter / Space activation that come with it) only exists on the type when you write `interactive`. A plain card rejects `onClick` at compile time rather than accepting it and ignoring it.

## Accessibility

What "a11y-aware" means here, concretely:

- Composite widgets follow the ARIA authoring patterns they implement: radiogroup / tablist / menu / combobox with roving tabindex, arrow + Home / End navigation that skips disabled entries, `Escape` to dismiss, and focus returned to the trigger on close.
- Keyboard-highlighted entries are scrolled into view, and overlay panels trap focus while they are open.
- Semantic ink is asserted at build time to clear WCAG AA 4.5:1 — `--ui-color-success`, `--ui-color-warning`, `--ui-color-danger`, `--ui-color-info` and `--ui-color-primary`, each against all four hosting surfaces plain and under the 10 / 12 / 14 % tint its own component mixes (`src/contrast.test.ts`). All five bundled palettes are in that census, and so are the custom-theme shapes the resolver is documented to produce; the 24 % pressed tint is held at the 3:1 non-text bar. The library cannot gate colors you invent: `createTheme` validates a color's *format*, derives `--ui-color-on-primary` and the ramp, and stops there. Run the same pairs against `resolveThemeVars()` in your own build — `contrastRatio` and `readableTextColor` are exported for exactly that.
- `prefers-reduced-motion: reduce` disables every animation and transition the library ships.
- Built-in names and copy are Simplified Chinese and replaceable through `LocaleProvider` (see below).

What has not been done: a screen-reader matrix (NVDA / VoiceOver / TalkBack) and an automated axe run against the playground. Treat those as open verification work rather than passed checks.

## Built-in copy and language

Every string a component renders for its own sake — button labels, empty states, and the internal `aria-label`s — comes from `src/locale.tsx`, not from the components. The built-in set is Simplified Chinese, and it is replaceable as a whole:

```tsx
import { defineLocale, LocaleProvider, zhCN } from 'soforge-design';

const en = defineLocale({
  locale: 'en-US',
  confirm: 'OK',
  cancel: 'Cancel',
  emptyData: 'No data',
  closeDrawer: 'Close drawer',
  selectRow: 'Select row {index}'
});

<LocaleProvider locale={en}>{/* … */}</LocaleProvider>;
```

`defineLocale` merges a partial set over `zhCN`, so a translation only lists what it overrides, and unknown keys fail at compile time. Counted copy interpolates `{name}` braces (`selectRow`, `expandRow`, `perPage`, `unreadCount`, `monthCell`). Props that already take text (`UiModal.confirmText`, `UiTable.emptyText`, `UiTag.closeAriaLabel`, …) still win over the locale; `aria-label` passed as a prop overrides the component's own name, and `lang` is left to the host application.

## Package entry points

| Subpath | Contents |
| --- | --- |
| `soforge-design` | ES module with all components, hooks and types |
| `soforge-design/styles.css` | `@import` of the tokens + all component styles |
| `soforge-design/tokens.css` | the `--ui-*` tokens and theme blocks only, for self-drawn components, native or Tailwind hybrids |

Shipped as ESM only (`"type": "module"`, no `main`/`module` fields — resolution goes through `exports`). `react` and `react-dom` are peer dependencies (`>=18.2.0 <20`); `@floating-ui/react` and `lucide-react` are the only runtime dependencies.

## Browser and React support

The stylesheets lean on `color-mix()` (57 declarations: 39 in the component stylesheet, 18 in `tokens.css`) and `:where()` (4), so the baseline is the evergreen set those landed in: **Chrome / Edge 111+, Safari 16.2+, Firefox 113+** (also recorded as `browserslist` in `package.json`). There is no `@supports` fallback (0 occurrences): below that baseline, tinted surfaces and brand-tinted shadows lose the declaration that uses them — layout, spacing and typography stay intact, and every non-mixed token still applies.

The peer range covers React 18.2 through 19. `scripts/verify-peer.mjs` builds the tarball, installs it in a throwaway project pinned to `react@18.2.0` + `@types/react@^18.2`, and type-checks four real usages (Button with a ref, `UiTable` with an `interface` row model, controlled `UiSelect`, and the public type imports with a `data-*` passthrough). Run it with `node scripts/verify-peer.mjs`; the repository's own suite runs on React 19.

## SSR

`ThemeProvider` and the components guard every `window` / `document` access, so a server render will not throw, and the DOM attributes are applied on the client without hydration mismatches. Floating panels — `UiModal`, `UiDrawer`, `UiSelect`, `UiDropdown`, `UiTooltip`, `UiMessageHost` — portal into `document.body`, so on the server they contribute an empty string and appear after mount; assert "renders without throwing" rather than panel content.

## Development

```bash
npm install
npm run dev            # component playground (Vite)
npm test               # vitest + testing-library
npm run typecheck
npm run gen:tokens     # regenerate src/preset-tokens.ts after editing src/styles/tokens.css
npm run build          # dist/index.js + dist/index.d.ts + dist/*.css
npm run pack:check     # assert the npm tarball contents, export contract and advertised counts
npm run verify:peer    # type-check the tarball against React 18.2 types
```

`npm run pack:check` refuses to pass on a dirty working tree, because `npm publish` ships the files on disk rather than the committed revision. Commit first, or set `ALLOW_DIRTY=1` while iterating; add `--skip-registry` to skip the "is this version already published" probe when offline. It also stops when the dependencies are not installed — the export contract imports `dist/index.js`, which needs `react` on the resolution path.

Never publish with `npm publish --ignore-scripts`. It skips `prepublishOnly` — typecheck, tests, build and `pack:check` — and packs whatever `dist/` already holds on disk, so a stale or unbuilt `dist/` ships as if it had passed every gate.

## License

MIT
