# soforge-design

Three-theme React UI primitives — design tokens, theming and 40 accessible components for desktop, web and mobile products.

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

- `daylight` is always light; its `mode` resolves to `light`.
- When `theme` / `mode` are left uncontrolled, both are persisted to `localStorage` and read back on the next mount. Pass `storageKey` to namespace multiple providers.
- Every visual value is a CSS custom property under `--ui-*` (colors, radii, spacing, typography, shadows, motion). Override a token in your own stylesheet to rebrand without touching component code.

## Components

**Form** — `UiField` `UiInput` `UiTextarea` `UiSelect` `UiCheckbox` `UiCheckboxGroup` `UiRadio` `UiRadioGroup` `UiSwitch` `UiDatePicker`
**Navigation** — `UiTabs` `UiSteps` `UiMenu` `UiBreadcrumb` `UiPagination` `UiMobileNav` `UiSegmented`
**Overlay** — `UiModal` `UiDrawer` `UiDropdown` `UiPopconfirm` `UiTooltip` `MessageProvider` `UiMessageHost` `message` `useMessage`
**Data display** — `UiTable` `UiDescriptions` `UiTimeline` `UiCollapse` `UiCard` `UiAvatar` `UiBadge` `UiTag` `UiProgress` `UiEmpty` `UiResult`
**Layout / feedback** — `UiSpace` `UiDivider` `UiSpin` `UiSkeleton` `UiAlert` `UiButton`

Controls follow the standard controlled / uncontrolled pattern: pass `value` to own the state, or `defaultValue` to let the component manage it.

## Package entry points

| Subpath | Contents |
| --- | --- |
| `soforge-design` | ES module with all components, hooks and types |
| `soforge-design/styles.css` | tokens + component styles, single import |
| `soforge-design/theme.css` | alias for `styles.css` |

Shipped as ESM only (`"type": "module"`). `react` and `react-dom` are peer dependencies (`>=18.2.0 <20`); `@floating-ui/react` and `lucide-react` are the only runtime dependencies.

## SSR

`ThemeProvider` and the components guard every `window` / `document` access, so a server render will not throw, and the DOM attributes are applied on the client without hydration mismatches.

## Development

```bash
npm install
npm run dev            # component playground (Vite)
npm test               # vitest + testing-library
npm run typecheck
npm run build          # dist/index.js + dist/index.d.ts + dist/*.css
npm run pack:check     # assert the npm tarball contents and runtime exports
```

## License

MIT
