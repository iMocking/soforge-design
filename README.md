# soforge-design

Three-theme React UI primitives — design tokens, theming and 45 a11y-aware components for desktop, web and mobile products.

```bash
npm install soforge-design
```

0.2.0 moved the identity prefix to `So` / `so-` — components, types, tokens, class names
and `data-so-theme` — and ships no compatibility aliases for the 0.1.x prefix. The full
old→new pairing and a same-length migration recipe are in [CHANGELOG.md](CHANGELOG.md).

## Quick start

```tsx
import { ThemeProvider, SoButton } from 'soforge-design';
import 'soforge-design/styles.css';

export function App() {
  return (
    <ThemeProvider theme="ironcore" mode="dark">
      <SoButton variant="primary">Run</SoButton>
    </ThemeProvider>
  );
}
```

`ThemeProvider` writes the active skin onto `<html>` (`data-so-theme`, `data-theme-style`, `data-theme-mode`) and restores the previous attributes on unmount, so it is safe to mount and unmount inside an existing app shell.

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
- Every visual value is a CSS custom property under `--so-*` (colors, radii, spacing, typography, shadows, motion). Override a token in your own stylesheet to rebrand without touching component code.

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

`theme` and `setTheme` accept a preset name or any registered custom name. The provider writes `data-theme-style="<extends>"` plus `data-so-theme="<name>"`, then sets the derived properties inline on `<html>`; inline beats the preset blocks, and switching back to a preset clears them. Because `extends` supplies everything non-chromatic, a custom theme is a color layer, not a fourth skin to maintain.

### What one color gives you

From `colors.primary` the resolver emits seven tokens:

| Token | Rule |
| --- | --- |
| `--so-color-primary` | the color, verbatim |
| `--so-color-primary-light` | mixed 30% toward white |
| `--so-color-primary-hover` | mixed 20% toward black |
| `--so-color-primary-active` | mixed 32% toward black |
| `--so-color-on-primary` | `#1a1a1a` or `#ffffff`, whichever wins on WCAG contrast |
| `--so-color-focus`, `--so-color-info` | the primary, unless given explicitly |

`colors.secondary` writes `--so-color-secondary` and `--so-color-on-secondary` the same way, but no shipped component reads them yet — they exist for application-side custom surfaces, so changing `secondary` alone will not move the preset look. `success`, `warning`, `danger`, `info` and `focus` are used verbatim. Surfaces, text, borders, radii, typography and motion keep coming from the `extends` preset, including its light/dark variant.

Brand-tinted glows are authored as `color-mix(in srgb, var(--so-color-primary) N%, transparent)` in `tokens.css`, so `--so-shadow-button-hover` and `--so-shadow-card-hover` follow the override instead of staying locked to the preset hue. The focus indicator itself is a 2px `outline` in `--so-color-focus` drawn **inside** the control's border box (`outline-offset: -2px`, and every carrier in the stylesheet uses that value — nothing paints outside its own box), so `colors.focus` is the knob that recolors it. Two groups deliberately do not read `--so-color-focus`: a control that is invalid paints the band in `--so-color-danger`, and a band that would sit on its own accent fill (primary button, active pager item, selected day/tab, checked checkbox or radio, switched switch) reads `--so-color-focus-on-accent` — the theme's high-contrast neutral, because a band in its own hue would only change thickness. `colors.focus` moves neither of those two, so reshape them through `tokens: { '--so-color-danger': …, '--so-color-focus-on-accent': … }` if you need to. `--so-focus-ring` still ships (four definitions in `tokens.css`, six entries in the generated `src/preset-tokens.ts`) but no library focus rule reads it any more — a host that used to override it must now override `--so-color-focus`, or add one unlayered `outline` rule, to reshape the band (unlayered declarations beat every `@layer` in this stylesheet, so no `!important` is needed).

### Full control

```tsx
createTheme({
  name: 'brand-dark',
  extends: 'ironcore',
  mode: 'dark',                                  // pin the variant, the way daylight is light-only
  colors: { primary: '#4f7cff', onPrimary: '#ffffff' },
  tokens: { '--so-color-bg-page': '#0b0d12', '--so-radius-card': '12px' }
});
```

- `colors` values are validated: `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()/rgba()`, `hsl()/hsla()`.
- `tokens` takes any `--so-*` custom property verbatim and is applied last, so it overrides derived ramps.
- `createTheme` throws on an invalid name, base, mode, color or token, and rejects token values containing quotes, braces or semicolons. Route untrusted input through it rather than writing custom properties by hand.
- `useTheme().theme` is typed `SoThemeName` (`SoTheme | string`); `SoTheme` still names the three presets, also available as `PRESET_THEMES`.

### Reading resolved values

- `resolveThemeVars(theme)` returns the `--so-*` map for a `createTheme` definition without touching the DOM — for SSR injection, canvas or chart palettes, and native bridges. It only contains what the definition derives; pass the whole definition, not just its colors.
- `getPresetVars('nexus', 'light')` returns the full token set of a shipped preset, also DOM-free, so server-rendered markup can inline the same values `tokens.css` would apply.
- `parseColor(value)` accepts `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`, `rgb()/rgba()` and `hsl()/hsla()` (with or without `deg`) and throws on anything else. `mixColors(from, to, weight)` blends two parsed `SoRgb` values (`weight` is the share of `from`), and `readableTextColor(background, darkInk = '#1a1a1a', lightInk = '#ffffff')` picks whichever ink wins — the same helpers the resolver uses, so a settings UI can reuse its math. `contrastRatio` and `readableTextColor` take a color string or an already parsed `SoRgb`.
- `contrastRatio(a, b)` and `isColor(value)` cover the settings UI: `isColor` gates a text field, `contrastRatio(brand, surface) < 4.5` raises a warning.
- In the browser, `getComputedStyle(document.documentElement).getPropertyValue('--so-color-primary')` reads what is live.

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

**Form** — `SoField` `SoInput` `SoTextarea` `SoSelect` `SoCheckbox` `SoCheckboxGroup` `SoRadio` `SoRadioGroup` `SoSwitch` `SoDatePicker`
**Navigation** — `SoTabs` `SoSteps` `SoMenu` `SoBreadcrumb` `SoPagination` `SoMobileNav` `SoSegmented`
**Overlay** — `SoModal` `SoDrawer` `SoDropdown` `SoPopconfirm` `SoTooltip` `MessageProvider` `SoMessageHost` `message` `useMessage`
**Data display** — `SoTable` `SoDescriptions` `SoTimeline` `SoCollapse` `SoCard` `SoAvatar` `SoBadge` `SoTag` `SoProgress` `SoEmpty` `SoResult`
**Layout / feedback** — `SoSpace` `SoDivider` `SoSpin` `SoSkeleton` `SoAlert` `SoButton` `SoWorktable`
**AI session** — `SoChatComposer` `SoAttachmentCard` `SoModelPicker` `SoSessionStatus`

Controls follow the standard controlled / uncontrolled pattern: pass `value` to own the state, or `defaultValue` to let the component manage it.

Tone-bearing components read from one axis, `SoSemanticTone` (`default` `primary` `success` `warning` `danger` `info`): `SoTag`, `SoBadge` and `SoTimeline` take the full set, `SoProgress` the four it has colors for. `SoAlert` is the one component that spells the danger case `type="error"` — a published name, kept for compatibility.

### AI session surface

`SoChatComposer` is the conversation card, `SoAttachmentCard` the attachment thumbnail it draws, `SoModelPicker` the model trigger and its menu, and `SoSessionStatus` the one-line workspace bar:

```tsx
import { useState } from 'react';
import {
  SoChatComposer,
  SoModelPicker,
  SoSessionStatus
} from 'soforge-design';
import type { SoChatComposerAccessOption, SoChatComposerAttachment } from 'soforge-design';

const tiers: SoChatComposerAccessOption[] = [
  { key: 'ask', label: '每次询问', description: '每一步都等你点头' },
  { key: 'auto', label: '自动审批', description: '常规动作直接做' },
  { key: 'full', label: '完全访问', description: '不再确认，含删除', danger: true, divider: true }
];

function PromptBar() {
  const [model, setModel] = useState('deepseek');
  const [attachments, setAttachments] = useState<SoChatComposerAttachment[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <SoChatComposer
        voice
        recording={recording}
        onRecordingChange={setRecording}
        busy={busy}
        onStop={() => setBusy(false)}
        accessOptions={tiers}
        defaultAccessMode="ask"
        accept="image/*"
        onAddFiles={(files, origin) =>
          setAttachments((all) =>
            all.concat(
              files.map((file, index) => ({
                key: `${file.name}-${origin}-${index}`,
                name: file.name,
                size: file.size,
                src: URL.createObjectURL(file),
                status: 'uploading'
              }))
            )
          )
        }
        leading={<button type="button">+</button>}
        trailing={
          <SoModelPicker
            options={[
              { key: 'deepseek', label: 'DeepSeek-Flash', badge: '上新', meta: '0.1×' },
              { key: 'glm', label: 'GLM-5.4', meta: '0.8×' }
            ]}
            value={model}
            detail="最大"
            onValueChange={(option) => setModel(option.key)}
            onManage={() => console.log('open model manager')}
          />
        }
        attachments={attachments}
        onRemoveAttachment={(key) =>
          setAttachments((all) => all.filter((item) => item.key !== key))
        }
        onSubmit={(text) => {
          setBusy(true);
          console.log('send', text, attachments);
        }}
      />
      <SoSessionStatus
        environment="本地"
        workspace="soforge-harness"
        branch="main"
        percent={81}
      />
    </>
  );
}
```

- **`SoChatComposer`** — the toolbar above the dashed divider is split into two slots: `leading` fills the left group and `trailing` fills the right group immediately before the built-in action. In the left group the attach entry is appended after `leading` and the built-in access selector after that; in the right group the voice mic is appended after `trailing`, and the action is last. The action exists when `onSubmit`, `voice` or `busy` is set (`showAction={false}` hides it, not the mic).

  It has **three states, in priority order**: `busy` shows the stop glyph (clickable only with `onStop`, otherwise rendered disabled; named `chatStopGeneration` — stopping a generation is a different act from stopping a recording, which is what `chatStop` names) and never submits; otherwise a live recording shows the audio-wave glyph, which ends the recording on click; otherwise the up arrow submits and is enabled exactly when there is content and nothing blocks it. `submitOnEnter` (default `true`) submits on Enter, ignores Shift / Ctrl / Meta / Alt combinations and IME composition. `value` / `defaultValue` / `onValueChange` (alias `onChange`) control the text; a controlled value is left for the parent to update after submit, an uncontrolled one clears. The textarea auto-resizes through `autoResize` (default `true`), takes `rows`, `maxLength`, `id` and `name`, and `ref` forwards the `<textarea>` element.

  With `voice`, `voiceMode="toggle"` (the default from this release) puts recording on an independent mic button carrying `aria-pressed`, leaving the action to its three states; `voiceMode="hold"` is the 0.3.1 shape, where the action itself is the hold-to-talk button (pointer hold, or Space / Enter while focused) that morphs into send as soon as the box has content. `recording` / `defaultRecording` / `onRecordingChange` make it controllable, and recording is force-released whenever `voice` is off, or the composer is `disabled` / `readOnly` / `busy`, or the box has content. `onVoiceStart` / `onVoiceEnd` fire on every transition in both modes.

  `attachments` render as a horizontal `role="list"` of `SoAttachmentCard` (64×64 square crop by default, `attachmentSize` to change it, extension fallback, upload state, remove button); `renderAttachment` takes over the row entirely — and with it the size, since `attachmentSize` never reaches that path. `onPreviewAttachment(attachment)` turns the built-in card's media into a button that reports the attachment (the zoom overlay stays the consumer's; `renderAttachment` bypasses it). `onAddFiles(files, origin)` is the switch for file intake: it adds the paperclip button and paste handling, with `origin` distinguishing `"picker"` from `"paste"`, `accept` / `multiple` (default `true`) on the hidden input, and `attach` replacing the icon (`false` removes the entry). The library never calls `URL.createObjectURL` — pass `src`. `accessOptions` renders the built-in tier selector on `SoDropdown`: the trigger mirrors the selected tier's icon and label and carries `data-access-mode`, `accessMode` / `defaultAccessMode` / `onAccessModeChange(key, option)` pick it, `accessPlaceholder` covers the unselected case, `danger: true` uses the existing danger red — and the tier keeps that red in the checked state, where the selected-row ink would otherwise repaint it primary, and the library bakes in no tiers. `disabled` turns off the textarea, action, mic, attach entry, access selector and attachment remove buttons; `readOnly` keeps the text visible and disables the textarea, action, mic, attach entry and access selector.

- **`SoAttachmentCard`** — the thumbnail the composer row uses, also usable on its own. The box defaults to **64×64**; `mediaSize` takes one number for an equal-sided box or a `[width, height]` pair, and a malformed value (non-finite, `<= 0`, an array that is not a pair) is treated as not-given rather than clamped. The size reaches the stylesheet as `--so-attachment-card-w` / `--so-attachment-card-h` on the root — the same custom-property convention as the worktable's `--so-worktable-aside-width` — and those two are written **only** when `mediaSize` is usable, so an overriding consumer class or `partStyle` still wins. `name` is the required title and image `alt`; `src` draws the `object-fit: cover` crop and `kind="file"` (or no `src`) falls back to a paperclip block with the last extension (`≤4` chars) and a formatted `bytes`. `status="uploading"` adds `aria-busy`, a spinner and a dimmed media area; `status="error"` swaps in the danger outline and an alert glyph. A broken image degrades to the fallback instead of a torn icon. `onRemove` adds the top-right remove button, named by `removeAttachment` (`{name}`) — hidden on pointer-fine input until the card is hovered or keyboard-focused, and *unhittable* while hidden, so it never eats the click that meant to preview; under `(pointer: coarse)` or below 640px it stays visible inside the shared 44×44 band, which reaches along the row rather than over the thumbnail; `onPreview` turns the media into a real button but opens nothing — the library ships no zoom overlay. `children` replace the media area — they win over the `src` crop, not just over the fallback — while the name, status and remove control stay the card's. Accepts `rootRef`, spreads the rest onto the root.
- **`SoModelPicker`** — wraps `SoDropdown`. Options carry `icon`, `badge`, right-aligned `meta` and `disabled`; the trigger shows the selected option's icon, label and an optional `detail` suffix (falling back to `placeholder`, then the localized select label). `value` / `defaultValue` with `onSelect(option)` and its alias `onValueChange(option)` pick a model; `onManage` adds a divider and a footer row named by `manageLabel`; `open` / `defaultOpen` / `onOpenChange`, `placement` (default `top-end`, opening upward) and `container` pass through to the dropdown. Selected check, keyboard navigation, Escape, outside-click close and trigger focus return all come from `SoDropdown`.
- **`SoSessionStatus`** — one horizontal `role="group"` bar: `environment`, `workspace` and `branch` in order, each with an optional custom icon (`environmentIcon`, `workspaceIcon`, `branchIcon`); environment and branch fall back to the `monitor` and `gitBranch` icon slots. `percent` appends a `SoProgress` with a formatted value (`progressLabel` sets its accessible name). `role` and `aria-label` can be overridden on the root.
- Copy and accessible names come from the locale set: `chatInputLabel`, `chatPlaceholder`, `chatAttachments`, `chatSend`, `chatVoice`, `chatMic`, `chatStop`, `chatStopGeneration`, `chatAttach`, `chatAccess`, `attachmentUploading`, `attachmentFailed`, `removeAttachment` (`{name}`), `modelSelect`, `modelManage`, `sessionStatus` and `sessionUsage`.

### Workspace layout and the sash

`SoWorktable` is the three-region workspace shell — a `header` bar, an `aside` rail and a `main` pane — laid out with CSS Grid (`grid-template-areas`). Turn `resizable` on and the aside's right edge grows a VS Code-style sash:

```tsx
import { SoWorktable } from 'soforge-design';

<SoWorktable
  resizable
  defaultAsideWidth={220}
  minAsideWidth={180}
  maxAsideWidth={420}
  onAsideWidthChange={(width) => console.log(width)}
  header={<b>Asset library</b>}
  aside={<nav>{/* … */}</nav>}
  main={<SoTable columns={columns} data={rows} rowKey="id" />}
  style={{ height: 420 }}
/>;
```

- **Slots** — `header` / `aside` / `main` each render their own region node, and they are the only content entry points: `children` is omitted from the props, because a bare child has no unambiguous region in a component that owns a layout. An absent slot renders no node and adds a `--no-header` / `--no-aside` modifier so the template degrades instead of leaving an empty area; below 480px the grid stacks into one column and the sash hides. The rail is a vertical scroll box only: it clips on the x axis, so content wider than the column never raises a bottom scrollbar. The `main` region node is a `<div>`, not a `<main>` — this shell is meant to sit *inside* a page's main landmark, and a component that emits a second nested `<main>` is invalid markup that no lint step here catches. If you want the landmark, wrap your slot content in it yourself.
- **Width** — the aside width is a single custom property on the root, `--so-worktable-aside-width`, which is the same value the grid reads and the sash writes. `asideWidth` / `defaultAsideWidth` / `onAsideWidthChange` follow the library's controlled / uncontrolled pattern, so a controlled width only moves when the caller accepts it — and a caller-supplied `asideWidth` is never clamped, because controlled means literal. `defaultAsideWidth` *is* clamped, since that number is the component's own choice of starting value. `minAsideWidth` (default `180`) and `maxAsideWidth` (default `480`) bound it, and the upper bound is additionally capped by whatever room the root has left after keeping 200px for `main`: the grid `gap` comes off that room too, because the floor is what `main` actually measures, not what its column was assigned. That room is read through `ResizeObserver` (on the root and on the `main` pane, because the writers of `--so-space-gap` sit above the component — an ancestor `.so-space--small` / `.so-space--large` tier, a numeric `size` on an ancestor `SoSpace`, or the host's own stylesheet — and they move `main`'s width without moving the root's; all six presets write 8px, so a theme swap is not one of the writers), and where the host has no `ResizeObserver` the bound is simply `maxAsideWidth`. A container that shrinks takes the width back without waiting for the next interaction: the fresh ceiling re-clamps an uncontrolled width inside the same observation. Bounds move it the same way — a tightened `maxAsideWidth` or a raised `minAsideWidth` re-clamps on that commit, which the observer cannot carry because a bound change moves no layout and delivers no entry. Either writer leaves `aria-valuenow` back inside `aria-valuemin` / `aria-valuemax` once the component has settled, and `main` keeps its 200px floor — except where an explicit `minAsideWidth` asks for more room than the container can give, in which case the caller's bound wins and the floor does not hold. Whether the browser paints the out-of-range value for one frame first is not something this library claims either way. A *controlled* `asideWidth` is exempt from both paths — never clamped, never reclaimed, and neither reclaim fires `onAsideWidthChange`, because the value belongs to the caller.
- **`resizable`** (default `false`) — renders the sash as a `role="separator"` (`aria-orientation="vertical"`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow`, `tabIndex={0}`) that is a sibling of the rail and absolutely positioned against the aside's grid area, rather than a grid column or a child of the rail. Switching it on therefore changes no grid definition, switching it off leaves no separator in the DOM, and the rail never gains a scrollbar from the sash overhanging its edge. Pointer drags are captured and throttled to one committed width per animation frame, with the final value flushed on release; double-click resets to `defaultAsideWidth`. Pressing the sash focuses it, so `←` / `→` (8px), `Shift` (32px) and `Home` / `End` (the bounds) are reachable straight after a mouse drag. Its accessible name comes from `worktableResize`. The hit band is 8px centred on the boundary column and widens to `--so-touch-target` (44px) under `(pointer: coarse)` or below 640px, symmetrically, so the visible 1px line stays on the boundary either way.
- **Parts** — `root` `header` `aside` `main` `resizer`, through `classNames` / `styles` like every other component. `root` is the `<section>` that `className` / `style` also land on: library classes first, then `className`, then `classNames.root`, and the width property is written after `styles.root` so a drag cannot be overridden by accident.

### Value callbacks

One naming rule per kind of change, with an accepted alias so the common React spelling keeps working. Both names may be passed; whichever you use, the handler fires once per change:

| Primary | Alias | Components |
| --- | --- | --- |
| `onValueChange(value)` | `onChange` | `SoInput` `SoTextarea` `SoSelect` `SoDatePicker` `SoTabs` `SoSegmented` `SoMobileNav` `SoPagination` `SoCollapse` `SoCheckboxGroup` `SoRadioGroup` `SoChatComposer` |
| `onSelect(item)` | `onValueChange` | `SoMenu` `SoDropdown` `SoModelPicker` |
| `onCheckedChange(checked)` | `onChange` | `SoCheckbox` `SoSwitch` `SoRadio` |
| `onVisibleChange(visible)` | `onOpenChange` | `SoTag` |
| `onOpenChange(open: boolean)` | — | every floating layer: `SoModal` `SoDrawer` `SoTooltip` `SoPopconfirm` `SoSelect` `SoDatePicker` `SoDropdown` `SoModelPicker` |
| `onOpenChange(openKeys: string[])` | — | `SoMenu` — the currently open submenu keys, not an open flag |

Two names stay as they are, because they are not a component-level value: `SoTable.rowSelection.onChange(keys, rows)` and `SoTable.expandable.onExpandedRowsChange(keys)` live inside a nested config object that models a checkbox group. Renaming them would be breaking, so they are documented here instead.

`SoCard` is the one component whose handler is gated by a prop: `onClick` (with the `role="button"`, `tabIndex` and Enter / Space activation that come with it) only exists on the type when you write `interactive`. A plain card rejects `onClick` at compile time rather than accepting it and ignoring it.

### Data props

`SoSteps` and `SoTimeline` items take an optional `key`. `SoTimeline` requires one; `SoSteps` falls back to the array index when it is missing, which reuses the wrong `<li>` as soon as a step is inserted or removed in the middle — pass a stable `key` for a dynamic trail.

`SoTable` names its rows and its column fields with one word each, and takes the antd-shaped spelling as an accepted alias:

| Canonical | Alias | When both are passed |
| --- | --- | --- |
| `SoTableProps.data` | `dataSource` | `data` wins and `dataSource` is not read — rows never concatenate |
| `SoTableColumn.key` | `dataIndex` | `key` wins — a column reads exactly one field, never two |

Pass one or the other — and pass one. `data` / `dataSource` and `key` / `dataIndex` are required as an alternative pair: `SoTableProps` and `SoTableColumn` are unions over the two spellings, so a table with neither row source, or a column with neither field name, is a compile error rather than a silent empty render. `key` / `dataIndex` is also the sort identity: it is the string that comes back in `sortKey` and `onSortChange(key, order)`. `dataIndex` is a flat field name, not a path — nested values belong in `render` (or in a flattened row model). An empty array still renders the empty state (`data={[]}`), because the guarantee is a name, not a row.

### Styling parts (`classNames` / `styles`)

Six high-frequency components take a per-part override pair, so a targeted change does not need
`!important` or a fork:

```tsx
<SoSelect
  classNames={{ trigger: 'rounded-none', option: 'py-1' }}
  styles={{ menu: { maxHeight: 420 } }}
/>
```

| Component | Parts |
| --- | --- |
| `SoButton` | `root` `content` `spinner` |
| `SoInput` | `root` `control` `input` `prefix` `suffix` `clear` `passwordToggle` `count` `error` |
| `SoSelect` | `root` `control` `trigger` `value` `caret` `clear` `error` `menu` `search` `searchInput` `option` `optionBody` `optionLabel` `optionDescription` `optionCheck` `empty` |
| `SoTable` | `root` `scroll` `table` `header` `headerCell` `body` `row` `cell` `expandedRow` `expandedCell` `expand` `sort` `empty` `loading` |
| `SoModal` | `overlay` `root` `header` `title` `description` `body` `footer` `close` |
| `SoWorktable` | `root` `header` `aside` `main` `resizer` |

Part keys are the BEM element names already in the markup — `optionBody` renders as
`so-option__body`, `scroll` as `so-table__scroll`. `root` is the node `className` and `style` land
on, so the two channels never fight over the same attribute.

Merge rules, in one place:

- **Classes**: library classes first, then `className`, then `classNames[part]`. Under equal
  specificity the later declaration wins, so your class beats the library's by position.
- **Inline styles**: `styles[part]` is written *after* the library's own inline value, so it
  overrides. Runtime-derived geometry (`position` / `top` / `left` from floating-ui) is written
  before it, which means you can override it deliberately but not by accident.
- Parts you do not name are untouched — and an unstyled component emits no `style` attribute, so
  server-rendered HTML stays byte-identical when you pass nothing.

Structure that used to live in component `style` attributes is in `styles.css` instead: the select
control's `position: relative`, the clear button's placement, the option body's flex column, the
menu's `max-width`, and the date picker's month grid and time row. Those are now overridable with a
selector of normal specificity:

```css
/* plain CSS, no Tailwind, no !important */
.so-select__clear {
  right: 12px;
}
.so-select__trigger--clear {
  padding-right: 30px;
}
```

For same-family utility conflicts (`flex-col` against a library `flex-row`), position alone is not
enough — the two set the same property. Inject a merger once at startup and every component uses it:

```ts
import { setClassMerger } from 'soforge-design';
import { twMerge } from 'tailwind-merge';
import clsx from 'clsx';

setClassMerger((...values) => twMerge(clsx(values)));
```

The default is a plain space join, so nothing changes until you opt in, and the merger receives the
values in library order. `unstyled` and per-part CSS-variable injection (`vars`) are deliberately not
part of this release: their semantics have to be defined once, across all components, together.

### Overlay mounting and stacking

Every floating layer — `SoModal` `SoDrawer` `SoDropdown` `SoSelect` `SoDatePicker` `SoPopconfirm`
`SoTooltip` — takes the same three props:

| Prop | Default | Effect |
| --- | --- | --- |
| `container` | `document.body` | Mount target: an element, or a function returning one (evaluated at mount). A function returning nothing falls back to `body`. |
| `lockScroll` | `true` | Whether opening the layer locks `body` scrolling. Ref-counted: the lock lifts when the last layer that locked closes, and the host's own `overflow` / `padding-right` are restored, not cleared. |
| `zIndex` | — | Inline override for that layer; when set, it opts out of the shared stacking sequence. |

Stacking has one source. `styles.css` computes the value —
`z-index: calc(var(--so-z-modal) + var(--so-overlay-step, 0))` — and the JS side only publishes the
ordinal (`--so-overlay-step: 1`, `2`, …) in open order. Setting `--so-z-modal` to `2000` therefore
moves every overlay with it; the number `80` no longer exists a second time in `src/overlay.ts`.

`container` is where you point a layer when it must inherit a scoped theme, or when an ancestor has
`transform` / `filter` — under those, a `position: fixed` backdrop is anchored to that ancestor
instead of the viewport, and mounting inside it is what makes the overlay and its trigger agree.

Still hardcoded to `document.body`: `SoMenu`'s submenu portal (it renders recursively, so a
`container` prop would need to be threaded through every level).

### Placement

`SoTooltip`, `SoDropdown`, `SoPopconfirm` and `SoModelPicker` share one vocabulary, `SoPlacementInput`: the twelve
canonical sides, plus the eight antd-style corner aliases.

| Canonical | Accepted alias (same placement) |
| --- | --- |
| `top-start` / `top-end` | `topLeft` / `topRight` |
| `bottom-start` / `bottom-end` | `bottomLeft` / `bottomRight` |
| `left-start` / `left-end` | `leftTop` / `leftBottom` |
| `right-start` / `right-end` | `rightTop` / `rightBottom` |

Aliases are normalized before they reach floating-ui; `resolvePlacement` is exported if you need the
same table. The alias lives here and nowhere else in the API — no `placement` prop is declared as
`Placement` from `@floating-ui/react`, so a dependency upgrade cannot change our published types.

### Icons

Every glyph the library draws comes from one registry of **30 named slots**. The default
implementation is lucide (`lucide-react` stays a dependency — replacing icons is opt-in and never
removes it), and a slot can be swapped without touching the component that renders it.

```tsx
import { SoIconProvider, setIconRegistry } from 'soforge-design';
import { Close, Check } from 'lucide-react';

setIconRegistry({ close: Close });              // whole app, including message.error()
// or scope it to a subtree:
<SoIconProvider icons={{ close: Close, check: Check }}>
  <App />
</SoIconProvider>
```

Resolution order is `SoIconProvider` (subtree, merged key by key so nesting overrides only what you
write) → the global registry → the lucide default. Only the keys you pass are overridden.
`setIconRegistry(null)` clears the global table.

An injected component receives `SoIconProps`: `size`, `strokeWidth`, `color`, `className`, `style`,
`role`, `aria-hidden`, `aria-label`. Any icon set whose component takes `size` and `aria-hidden`
drops in. `useIcon(name)` returns the component currently winning for that slot, `resolveIcon(name)`
does the same without context (for rendering outside React), and `SO_ICON_NAMES` lists the slots.

| Slot | Default | Rendered by |
| --- | --- | --- |
| `close` | `X` | modal, drawer, alert, tag, input clear, select clear, attachment card remove, message dismiss |
| `check` | `Check` | select / dropdown selected row, model picker selected row, completed step |
| `chevronDown` | `ChevronDown` | select / date-picker trigger arrow, model picker trigger arrow |
| `chevronLeft` / `chevronRight` | `ChevronLeft` / `ChevronRight` | pagination, date-picker month nav, breadcrumb separator, collapse toggle, submenu arrow, expandable table row |
| `arrowUp` / `arrowDown` / `chevronsUpDown` | `ArrowUp` / `ArrowDown` / `ChevronsUpDown` | table sort indicator (asc / desc / unsorted); `arrowUp` is also the composer send action |
| `audioLines` | `AudioLines` | composer action while a recording is live (hold-to-talk in `voiceMode="hold"`, stop-recording in the toggle form) |
| `mic` | `Mic` | composer microphone toggle (`voiceMode="toggle"`, the default) |
| `paperclip` | `Paperclip` | composer attach entry, attachment card file fallback |
| `stop` | `Square` | composer busy action (stop generating) |
| `calendar` | `CalendarDays` | date-picker trigger |
| `search` | `Search` | select search field, `SoEmpty preset="search"` |
| `filter` | `FilterX` | `SoEmpty preset="filter"` |
| `eye` / `eyeOff` | `Eye` / `EyeOff` | input password visibility toggle |
| `gitBranch` | `GitBranch` | session status branch icon |
| `info` / `circleCheck` / `circleCheckBig` / `circleX` / `triangleAlert` | `Info` / `CircleCheck` / `CircleCheckBig` / `CircleX` / `TriangleAlert` | alert and message status icons (`circleCheck` is the alert / result tick, `circleCheckBig` the message one — the library shipped two weights before slots existed, and defaults were not changed) |
| `monitor` | `Monitor` | session status environment icon |
| `settings` | `Settings` | model picker "Manage models" row |
| `circleAlert` / `inbox` / `fileQuestion` / `serverCrash` / `shieldX` | `CircleAlert` / `Inbox` / `FileQuestion` / `ServerCrash` / `ShieldX` | empty-state presets, result 403 / 404 / 500 |

Slot names are public API: renaming or removing one is a breaking change, adding one is not. In
0.4 the same table moves into `SoConfigProvider` as an `icons` prop — a new read path over the
identical names, so code written against `setIconRegistry` / `SoIconProvider` keeps working.

### Naming the library chooses

The prop vocabulary is deliberately narrow. These are the words, so there is nothing to guess:

| Concept | Vocabulary | Not accepted |
| --- | --- | --- |
| size | `small` `default` `large` — across all 14 `So*Size` types (`SoModalSize` adds `fullscreen`, `SoAvatarSize` also takes a number, `SoBadgeSize` stops at `small` / `default`, `SoDrawerSize` is `default` / `large`) | `sm` `md` `lg` `x` `medium` |
| rows / column field | `data` / `key` | — (`dataSource` / `dataIndex` accepted as aliases) |
| sortability | `sortable` (a boolean affordance) | `sorter` |
| semantic tone | `SoSemanticTone` — `default` `primary` `success` `warning` `danger` `info` | `error`, except the published `SoAlert.type="error"` |
| overlay state | `open` / `defaultOpen` / `onOpenChange(next)` | `visible` / `defaultVisible` / `onClose` on the overlays (`SoModal`, `SoDrawer`, `SoDropdown`, `SoModelPicker`, `SoTooltip`, `SoPopconfirm` accept none of them). `SoTag` is the one component still on the `visible` spelling; 0.4.0 converges it onto `open` (G1-3 in `scripts/deprecations.mjs`, migrated by `scripts/codemod.mjs`) |
| value change | `onValueChange` / `onCheckedChange` / `onSelect` | — (`onChange` accepted as the alias of the first two, `onValueChange` as the alias of `onSelect`) |

A live consumer type-check guessed five spellings for this API. Two are now accepted aliases (the table above); three are deliberately refused, and each refusal is locked by a compile-time assertion in `src/naming-vocabulary.test.tsx` so the type cannot drift away from this page:

- **`size="md"`** — rejected. `sm` / `md` / `lg` would be a second vocabulary for the same axis, and `md` maps to `default`, not to a new step. One vocabulary, spelled out.
- **`sorter`** — rejected, because it is not a naming difference. antd's `sorter` is a comparator the table runs for you; `SoTable` never compares rows. Aliasing `sorter: true` to `sortable` would compile and then quietly not sort, which is worse than a type error. You own the comparison:

  ```tsx
  const [sort, setSort] = useState<{ key: string | null; order: 'asc' | 'desc' | null }>({ key: null, order: null });
  const sorted = useMemo(() => sortRows(assets, sort), [assets, sort]);   // your comparator

  <SoTable columns={columns} data={sorted} rowKey="id" sortKey={sort.key} sortOrder={sort.order}
    onSortChange={(key, order) => setSort({ key, order })} />
  ```

- **`onClose`** — rejected. `onOpenChange(false)` already is the close channel on `SoModal` and `SoDrawer` (it fires for `Escape`, backdrop, close icon and the cancel button alike), and the two components' `onCancel` mean different things: the modal's fires only from the footer button, the drawer's on every close path. One `onClose` name could not cover both without changing what `onCancel` already publishes, so the type error stays the honest answer.

The full decision record, including the test names and the injected-defect evidence behind each line, is `docs/RELEASE-GAPS.md` §9 (Round 2). Read that section's evidence column as history: it cites pre-rename paths (`UiButton.tsx`, `UiTable.tsx`, `UiModal.tsx`, `UiDrawer.tsx`), and §10 froze §0–§9 against rewriting when the `Ui` → `So` rename landed, so those file:line anchors no longer resolve — the same `line` numbers moved, and re-deriving them here would only rot again. The live locks are the tests it names: `src/naming-vocabulary.test.tsx` (size vocabulary) and `src/overlay-close-channel.test.tsx` (the `onCancel` asymmetry behind the `onClose` rejection).

## Forms and form libraries

Our controls report changes in **value** terms (`onValueChange(value)`, `onCheckedChange(checked)`); form libraries hand you **event**-shaped handlers. Three seams bridge that, and none of them adds a dependency.

**`onBlur` is a real blur, once per editing session.** A floating control ends an edit on two paths that often happen back to back — the panel closes (`Escape`, click-away, picking an option) and the trigger loses focus. `SoSelect` and `SoDatePicker` fire `onBlur` exactly once per session, whichever path arrives first, so `isTouched` cannot flip twice inside one edit. Controls whose props already forward DOM attributes (`SoInput` `SoTextarea` `SoSegmented` `SoCheckboxGroup` `SoRadioGroup` `SoSwitch` …) take the native `onBlur` as-is.

**`useSoField` adapts one field.** It takes the object a form library produced — `register(name)` or a `Controller`'s `field` — and returns props a value control accepts:

```tsx
import { useForm } from 'react-hook-form';
import { SoSelect, SoDatePicker, useSoField } from 'soforge-design';
import type { SoSelectValue } from 'soforge-design';

const { register } = useForm<{ scene: SoSelectValue; day: number | null }>();
const scene = useSoField<SoSelectValue>(register('scene'));
const day = useSoField<number | null>(register('day'));

<SoSelect options={options} {...scene} />
<SoDatePicker {...day} valueType="timestamp" />
```

Parameterise the hook with the control's own value type (`SoSelectValue`, `SoSegmentedValue`, `SoCheckboxValue[]`, …) — the adapter's `onChange` is `(value: TValue) => void`, and a narrower `TValue` is the one thing the compiler will refuse to spread.

The adapter wraps our value into the `{ target: { name, value } }` shape the library reads, turns the blur into the `type: 'blur'` event its touched logic looks for, and routes the library's `ref` to the control's `rootRef` — so nothing is silently dropped. `SoFieldSource` is a structural minimum (name / onChange / onBlur / optional value and ref), which is why the package does not depend on any form library. Wiring a `Controller` by hand is equally supported: pass `value`, `onValueChange` / `onCheckedChange`, `onBlur` and `rootRef={field.ref}`.

**`rootRef` is the node the library registers.** All 45 components take `rootRef`, and it always receives the component's outermost element in the document flow. Nine of them are also `forwardRef`, and that `ref` keeps its original target — the focusable element (`SoInput` → the `<input>`, `SoChatComposer` → the `<textarea>`, `SoSelect` / `SoDatePicker` → the trigger button; `SoButton` / `SoSwitch` are the case where root and control are the same node). For a `FormData` submit the wrapper is what matters, because that is where the hidden input sits. For focus management, pass `ref` instead of `rootRef` where the component accepts a `ref` at all. Eight components put a **focusable native field** behind them — `SoChatComposer` (`<textarea>`), `SoInput` (`<input>`), `SoTextarea` (`<textarea>`), `SoCheckbox` and `SoCheckboxGroup` (`input[type=checkbox]`), `SoRadio` and `SoRadioGroup` (`input[type=radio]`), and `SoSelect` (the `<input>` inside its searchable panel — without `searchable` its focusable element is the trigger button) — but only six of those eight take a `ref`: the two group components are plain functions with no forwarded ref, so on them the field has to be reached from the `rootRef` node. The count above is the field census, not the `forwardRef` census; the two sets are different and neither one is the other. The other 37 render no focusable field, and three of them are worth naming because the old list got them wrong: `SoSwitch` and `SoButton` are `<button>`s with no native input behind them, and `SoDatePicker` renders only the hidden registration `input[type=hidden]` — on those three `ref` (where it exists) targets a button, not a field. `SoPagination` is that shape too since its `showSizeChanger` became a `SoSelect`: the hidden registration input plus a combobox trigger, and no `ref` of its own, so the size changer is reached from the `rootRef` node. `src/root-ref.test.tsx` recomputes both lists from isolated renders (`FIELD-CENSUS`), because a component whose field arrives with a portal or a child is easy to over- or under-count.

One shape difference to know: a checkbox-family value is published as `checked`, while `value` on those props is the native input value (a string). So bind them as `checked={field.value}` rather than spreading the field object; spreading is what the value controls (`SoInput` `SoTextarea` `SoSelect` `SoDatePicker` `SoSegmented` `SoCheckboxGroup` `SoRadioGroup`) take. `SoTooltip` and `SoPopconfirm` are the two components whose `rootRef` is the trigger — the trigger is their only element in the flow, their panel lives in a portal.

**`valueType` decides what a date is.** `SoDatePicker` defaults to `valueType="timestamp"` (epoch milliseconds, unchanged from 0.2.x). `"string"` exchanges `YYYY-MM-DD` / `YYYY-MM-DD HH:mm` / `YYYY-MM` by `mode`, `"date"` exchanges a `Date`. It only reshapes the boundary — the panel computes internally on timestamps, and `min` / `max` stay timestamps.

Every prop interface now extends `Omit<HTMLAttributes<root element>, the keys we occupy>`, including the four that used to be closed (`SoSelect` `SoDatePicker` `SoPopconfirm` `SoTooltip`): `style`, `data-*` and native handlers land on the root — or, for the two panel-only components, on the panel node. `id` stays occupied on `SoSelect` / `SoDatePicker` (it is the trigger the label points at) and on `SoTooltip` / `SoPopconfirm` (the panel's id backs `aria-describedby` / `aria-controls`).

## Accessibility

What "a11y-aware" means here, concretely:

- Composite widgets follow the ARIA authoring patterns they implement: radiogroup / tablist / menu / combobox with roving tabindex, arrow + Home / End navigation that skips disabled entries, `Escape` to dismiss, and focus returned to the trigger on close.
- Keyboard-highlighted entries are scrolled into view, and overlay panels trap focus while they are open.
- Semantic ink is asserted at build time to clear WCAG AA 4.5:1 — `--so-color-success`, `--so-color-warning`, `--so-color-danger`, `--so-color-info` and `--so-color-primary`, each against all four hosting surfaces plain and under the 10 / 12 / 14 % tint its own component mixes (`src/contrast.test.ts`). All five bundled palettes are in that census, and so are the custom-theme shapes the resolver is documented to produce; the 24 % pressed tint is held at the 3:1 non-text bar. The library cannot gate colors you invent: `createTheme` validates a color's *format*, derives `--so-color-on-primary` and the ramp, and stops there. Run the same pairs against `resolveThemeVars()` in your own build — `contrastRatio` and `readableTextColor` are exported for exactly that.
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

`defineLocale` merges a partial set over `zhCN`, so a translation only lists what it overrides, and unknown keys fail at compile time. Counted copy interpolates `{name}` braces (`selectRow`, `expandRow`, `perPage`, `unreadCount`, `monthCell`, `removeAttachment`). Props that already take text (`SoModal.confirmText`, `SoTable.emptyText`, `SoTag.closeAriaLabel`, …) still win over the locale; `aria-label` passed as a prop overrides the component's own name, and `lang` is left to the host application.

`enUS` ships as the second complete set (80 keys, the same key set and the same `{placeholder}` braces as `zhCN`), so an English product is one provider away:

```tsx
import { enUS, LocaleProvider, SoDatePicker, SoPagination } from 'soforge-design';

<LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>
  <SoPagination total={120} />
  <SoDatePicker value={Date.now()} format={{ dateStyle: 'medium' }} weekStartsOn={0} />
</LocaleProvider>;
```

Two date props read the locale rather than a format table: `format` is `Intl.DateTimeFormatOptions` applied to the trigger's display text (the panel's `data-date` attributes, the `valueType: "string"` output and the `min` / `max` comparison stay `YYYY-MM-DD`), and `weekStartsOn` (`0` – `6`, default `1`) rotates the header row and the leading blanks. `format` uses the provider's `locale` tag, and an options object `Intl` rejects falls back to the built-in format instead of blanking the trigger.

### Deprecations and codemods

Renames are announced before they are applied, and the announcement is a table rather than prose: `scripts/deprecations.mjs` is the single source of truth for what is deprecated, what `@deprecated` markers exist in `src`, and what the `### Deprecated` section of `CHANGELOG.md` lists — `scripts/codemod.test.mjs` fails when the three disagree. `node scripts/codemod.mjs --list` prints it.

```bash
node scripts/codemod.mjs --only=G1-3-tag-on-visible-change --write src   # the one rename safe to apply today
node scripts/codemod.mjs src playground                                   # preview every announced rename
```

The tool rewrites JSX attribute names inside the named component's opening tag, and keys of object literals inside an inline `items={[ … ]}`. Anything it cannot decide mechanically — a tag carrying both the old and the new name, a `{...props}` spread, a variable passed to `items`, a nested object's key — is reported as *needs review* and left untouched. Three ledger tiers decide what happens next: `announced` means the replacement name already ships, so `--write` applies it (today that is `onVisibleChange` → `onOpenChange` only); `announced-prerelease` means the rename is decided but the new name is not published yet (`visible` / `defaultVisible`, and the three item `title` renames) — a preview lists those sites marked *prerelease*, and `--write` refuses them with exit 1, because rewriting to an unpublished prop drops `open` onto the `<span>` through the attribute spread and leaves a closable tag that never closes; `blocked` rows (the `title` / `label` pairs on `SoCollapseItem` and `SoTimelineItem`) are neither applied nor previewed — refusing by name keeps the tool from picking a winner between two live fields, which is an API decision. `--list` prints the tiers, a preview summary names whatever it excluded, and `scripts/codemod.test.mjs` recomputes every tier from the interfaces themselves, so a rule cannot claim `announced` before its replacement exists.

## Cascade layers, Tailwind, and host styles

Both stylesheets ship inside `@layer`. `soforge-design/tokens.css` is entirely `@layer so-tokens`; `soforge-design/styles.css` puts its page-level `html[data-so-theme]` resets in `@layer so-base` and everything else — the component rules (508 at the 0.3.0 CSSOM reading quoted below), the `@keyframes`, the three `@media` blocks — in `@layer so-components`. Each file opens with the order statement `@layer so-tokens, so-base, so-components;`, before its `@import`. The statement is load-bearing: a layer's rank is fixed the first time the cascade graph meets its name, so without it the ranking belongs to whichever file happens to parse first. Measured in a real browser against competing overrides, the same source resolves to `rgb(1, 1, 1)` without the statement and `rgb(2, 2, 2)` with it (`D:/tmp/layer/probe/rank-lab-a.html`, `rank-lab-b.html`).

The reason to layer a library is that your CSS should not have to out-specify it. An unlayered declaration beats a layered one at any specificity, so `.so-button--primary { color: … }` (0,1,0) now wins against our compound `.so-button.so-button--primary.so-button--default` (0,2,0), and `body { margin: 24px }` wins against `html[data-so-theme] body { margin: 0 }` (0,2,1). Both legs were read on a host page declaring exactly those rules; the numbers are in `CHANGELOG.md` → *Breaking changes*. The repository's own suite cannot see any of this: jsdom 25.0.1 does not parse `@layer` (it reports `Could not parse CSS stylesheet` and returns a null sheet), so `src/style-props.test.tsx` strips the wrapper lines before handing the stylesheet to jsdom, and `src/css-layer-support.test.ts` checks the layering structurally instead.

Two consequences are not free, which is why the wrapping is a breaking change rather than a cleanup. `!important` reverses inside a layer: the library's two remaining `!important` declarations (`animation: none` / `transition: none` in the reduced-motion block) now beat your *unlayered* `!important`. And any `@layer` you already declare stops automatically losing to the library and starts ranking against `so-tokens` < `so-base` < `so-components`.

**The reduced-motion collapse keeps, and has exactly one exit.** It is 26 selectors and two properties — `animation` and `transition`, the single `@media (prefers-reduced-motion: reduce)` block at the tail of `src/styles/styles.css` — and the library's still-state is not negotiable from a host stylesheet. To override it you have to win the `!important` pass, where layers run *earliest-first*. Nine host legs against the shipped `dist/styles.css`, each read twice (with and without `--force-prefers-reduced-motion`, Chrome headless, drivers and JSON in `D:/tmp/docs-final/`): unlayered normal (`rm-e1.html`), unlayered `!important` (`rm-e2.html`), your own layer ranked *after* `so-components` (`rm-e3.html`), your rule written *into* `@layer so-components` at doubled specificity (`rm-e5.html`) or at the library's own (0,1,0) (`rm-e6.html`), that same same-layer rule with the host sheet inserted *before* the library `<link>` (e7), and an unlayered `!important` in that earlier position too (e8) — all of them stay `animation: none / 0s`. A rule wrapped in `@media (prefers-reduced-motion: no-preference)` is not a suppressed win, it never matches in that state (probe: a co-located `outline` stays `none`). One leg moves:

```css
/* your own entry stylesheet, and this statement must be the first one the page reads */
@layer lvfirst, so-tokens, so-base, so-components;
@layer lvfirst { .so-spinner { animation: my-spin 9s linear infinite !important; } }
```

That one computes `animation-name: lvspin` / `animation-duration: 9s` with reduce forced (`rm-e4/reduced`). Every leg reads `lvspin / 9s` with reduce off — the control leg that says the lab was live rather than unstyled (`rm-exit-readings-4legs.json`, `rm-exit-readings-http-12456.json`, `rm-exit-readings-http-78.json`, `rm-exit-readings-http-9.json`).

**Tailwind v4 (and anything else that uses native layers).** Names from every stylesheet merge into one sequence in first-encounter order, so the *load order of two files* decides whether your utilities outrank our components — read with a Tailwind-shaped pair of sheets (`D:/tmp/layer/probe/tailwind-lab.html`, `?order=`):

- Tailwind parsed first → `so-components` is appended after `utilities` and wins: the contested element computes `rgb(1, 1, 1)` with `padding: 20px`.
- SoForge parsed first → `utilities` lands last and wins: `rgb(3, 3, 3)` with `padding: 4px`.

It is not only the utility layer. When our sheet parses first, *every* name in your statement — `theme`, `base`, `components`, `utilities` — is appended behind `so-components`, so **preflight overrides component styling too**, not just your utilities: linking `dist/styles.css` and then a Tailwind-shaped `@layer theme, base, components, utilities;` with `@layer base { *, *::before, *::after { padding: 0; margin: 0 } }` takes `.so-table__cell` from `16px / 12px` to `0px / 0px` and `.so-button` from `16px / 0px` to `0px / 0px`; the merged statement below, inserted ahead of the library link, gives both back (`D:/tmp/docs-final/preflight-readings.json`, legs `plain` / `preflight` / `combined`).

One statement removes the ambiguity, and it holds in either load order (both legs then read `rgb(3, 3, 3)` / `4px`): declare the merged ranking yourself, utility layer last.

```css
/* your own entry stylesheet — the sheet that first mentions these names wins the ranking */
@layer theme, base, so-tokens, so-base, so-components, components, utilities;
```

A later `@layer` statement cannot re-rank a name that already has a rank — it only appends new ones — which is why the package's own statement costs you nothing once yours is the first one the browser reads.

**Do not put a `@layer { … }` block above the `@import` of our stylesheet.** This one loses the whole sheet, not one property. An `@layer` *statement* is legal before `@import`; an `@layer` *block* is a style rule, and a style rule before `@import` makes the import positionally invalid. Both engines drop it, and neither stops your build:

```css
@layer host-base { html { font-family: HostSerif, serif; } }  /* any rule here, layered or not */
@import 'soforge-design/styles.css';                          /* ← discarded */
```

Measured two ways. In a browser (`file://`, Chrome) the page renders with no library styling at all: `.so-table__cell` computes `1px / 1px` — the UA baseline, which the same markup with zero stylesheets also reads `1px / 1px` — and `--so-color-primary` is empty; swapping the two lines reads `16px / 12px` and `#f0a030` (`D:/tmp/docs-final/import-order-readings.json`, control `import-none.html`). Under Vite the emitted CSS asset collapses to **84 B** (the acceptance bar measured 108 B on its own host sheet; the figure is whatever your rules leave behind), and `vite build` is not silent — it prints `[vite:css][postcss] @import must precede all other statements (besides @charset or empty @layer)` — but it **exits 0** (`vite build()` resolves, `error: null`; the acceptance bar's CLI leg records rc=0), so a pipeline gated on the exit code ships an unstyled site (`D:/tmp/docs-final/vite-legs.txt`, `vite-legs.json`). Note the exemption inside that message: an *empty* `@layer` is tolerated, a block is not, which is exactly the distinction the package's own entry sheet relies on.

Load the library one of the two ways that cannot hit it, both measured (at 0.3.0) to emit the full 81,443 B layered asset with `@layer so-tokens, so-base, so-components;` intact:

```html
<link rel="stylesheet" href="/node_modules/soforge-design/dist/styles.css" />
```

```ts
// your JS entry module — the @import never appears in a host stylesheet at all
import 'soforge-design/styles.css';
```

**Tailwind v3, preflight, or any unlayered host CSS.** Nothing to do — unlayered beats layered, so your rules take precedence without `!important` and without matching our specificity. Overrides you wrote with `!important` purely to beat the library can drop the flag. If you instead want the *old* outcome, where our compound selectors beat your single-class ones, keep your rule unlayered only where you mean it and give the rest a layer ranked after `so-components`.

**Replacing the resets only.** `so-base` exists to be replaced: it holds exactly the five `html[data-so-theme]` blocks (root typography, the `body` margin/background pair, the `box-sizing` triple, and the two `:where()` form-control inherits) and no component rule. The CSSOM count at 0.3.0 was `so-tokens: 5`, `so-base: 5`, `so-components: 508` — read in Chrome off `dist/tokens.css` + `dist/styles.css` by walking `document.styleSheets` (`docs/API-ERGONOMICS-GAPS.md` §9.5; jsdom cannot parse `@layer`, so no test in this repository produces these three numbers). Do not use those three numbers to check a bundler's output: a Tailwind v4 pipeline rewrites the artifact, it drops every `@layer` order statement (the string `so-tokens, so-base, so-components;` hits **0** times in its four output legs) and splits each `color-mix()` into an `@supports` pair, which moves the same walk to `38 / 5 / 576`. That re-count is the acceptance bar's reading (`docs/test-report-0.3.0.md`); this tree has no Tailwind dependency, so it is registered as quoted-and-not-reproduced. `soforge-design/tokens.css` alone (`@layer so-tokens`) stays the option for self-drawn components, which is what the *Package entry points* table below describes.

## Package entry points

| Subpath | Contents |
| --- | --- |
| `soforge-design` | ES module with all components, hooks and types |
| `soforge-design/components/button` (one per component module, 44 component modules in total) | a single component module — its own `.js`, `.d.ts` and CSS-free runtime, so importing one widget does not pull the other 43 component modules |
| `soforge-design/styles.css` | `@import` of the tokens + all component styles, layered: `so-base` for the page resets, `so-components` for every `.so-*` rule — load it with a `<link>` or a JS-side `import`, not from behind a host `@layer { … }` block (see *Cascade layers, Tailwind, and host styles*) |
| `soforge-design/tokens.css` | the `--so-*` tokens and theme blocks only, in `@layer so-tokens`, for self-drawn components, native or Tailwind hybrids |
| `soforge-design/tokens` | `PRESET_TOKENS` as a JS object (every preset's `--so-*` map per mode), without any component module |

Shipped as ESM only (`"type": "module"`, no `main`/`module` fields — resolution goes through `exports`). `react` and `react-dom` are peer dependencies (`>=18.2.0 <20`); `@floating-ui/react` and `lucide-react` are the only runtime dependencies.

Modules are emitted one per source file (`preserveModules`), `sideEffects` declares only CSS, and the barrel is a re-export rather than a copy: `npm run bundle:check` bundles a `SoButton`-only entry with esbuild and with rollup and fails past a 12,000 B minified budget or if any declared `./components/*` subpath does not resolve, and `pack:check` fails if `dist/index.js` grows past 10% of the shipped JS bytes. Reproduced on esbuild 0.25.12 / vite 6.4.6 / rollup 4.70.2 on **both** engines the CI matrix runs — node
v24.21.0 and node v18.20.8 — which print the identical table (this convergence is recent: until 2026-12-13
the gate had only ever been read on a single engine, and the Node 18 leg of CI is what found it). `import
{ SoButton } from "soforge-design/components/button"` bundles to **1,141 B** (esbuild) / **1,837 B** (rollup). Both "before" legs are one flag or one artifact away and are reproducible: the same sources with `preserveModules: false` read **62,946 B** / **102,469 B**, and the published `v0.2.0` tarball (`npm view soforge-design@0.2.0 dist`, sha1 `971f4a76…`, a single 205,420 B module) reads **56,581 B** / **90,196 B** — through the barrel only, because that release exported no `./components/*` subpath. Source maps ship without inlined sources (`sourcemapExcludeSources`): that one flag is worth 322,555 B — the 51 maps carry 464,664 B with `sourcesContent` and 142,109 B without, both legs read on 2026-12-12 in a scratch copy of this tree (979,488 B vs 656,933 B unpacked, 159 entries either way) — and the live `pack:check` prints the current unpacked size and entry count, both of which move with edits to this file, so re-run the gate rather than trusting them.

## Browser and React support

The stylesheets lean on `color-mix()` (58 declarations: 40 in the component stylesheet, 18 in `tokens.css`) and `:where()` (4), so the baseline is the evergreen set those landed in: **Chrome / Edge 111+, Safari 16.2+, Firefox 113+** (also recorded as `browserslist` in `package.json`). There is no `@supports` fallback (0 occurrences): below that baseline, tinted surfaces and brand-tinted shadows lose the declaration that uses them — layout, spacing and typography stay intact, and every non-mixed token still applies.

**`@layer` sets a hard floor at Chrome / Edge 99, Safari 15.4, Firefox 97.** Both stylesheets are wrapped in cascade layers (see *Cascade layers, Tailwind, and host styles*), and an engine that has no `@layer` discards the whole block: the component stylesheet is one `@layer so-components`, so below that floor the page renders unstyled rather than partially styled — layout, spacing and typography included. Versions below the floor are **not supported**. The floor is a gate, not a sentence: `src/css-layer-support.test.ts` compares every browserslist lower bound against it and fails if the config drifts below, and fails the same way if a baseline engine disappears from the config. `browserslist` itself stays above the floor because `color-mix()` is the stricter dependency.

The peer range covers React 18.2 through 19. `scripts/verify-peer.mjs` builds the tarball, installs it in a throwaway project pinned to `react@18.2.0` + `@types/react@^18.2` + `react-hook-form@7.93.0`, and type-checks five real usages (Button with a ref, `SoTable` with an `interface` row model, controlled `SoSelect`, the public type imports with a `data-*` passthrough, and the react-hook-form recipe above against the library's own published types). Run it with `node scripts/verify-peer.mjs`; the repository's own suite runs on React 19.

## SSR

`ThemeProvider` and the components guard every `window` / `document` access, so a server render will not throw, and the DOM attributes are applied on the client without hydration mismatches. Floating panels — `SoModal`, `SoDrawer`, `SoSelect`, `SoDropdown`, `SoModelPicker`, `SoTooltip`, `SoMessageHost` — portal into `document.body`, so on the server they contribute an empty string and appear after mount; assert "renders without throwing" rather than panel content.

Because the attributes land on the client, a server response carries no palette unless you put one there yourself. `getPresetVars` and `resolveThemeVars` are the DOM-free escape hatches: they return the same `--so-*` map `tokens.css` would apply, so you can hand it to `style` and have the first byte of HTML already themed (React emits `--*` keys verbatim, no cast).

```tsx
import { renderToString } from 'react-dom/server';
import { createTheme, getPresetVars, resolveThemeVars, SoButton, ThemeProvider } from 'soforge-design';

const vars = getPresetVars('nexus', 'light'); // 52 keys, DOM-free
const custom = resolveThemeVars(
  createTheme({ name: 'brand-blue', extends: 'nexus', colors: { primary: '#0066ff' } })
);

const html = renderToString(
  <html lang="zh-CN" style={vars}>
    <body>
      <ThemeProvider theme="nexus">
        <SoButton>下载</SoButton>
      </ThemeProvider>
    </body>
  </html>
);
// → <html lang="zh-CN" style="--so-color-primary:#005b66;--so-color-primary-light:color-mix(…
//   …<button type="button" class="so-button so-button--primary so-button--default" …>下载</button>
```

`getPresetVars` throws on an unknown preset name (custom themes have no baked-in token set — pass the
`createTheme` definition to `resolveThemeVars` instead, as above: it derives the ramp from `colors`, and
`mode` defaults to the preset's own). Serve `dist/styles.css` as usual; the inline map only has to cover
the time before it loads.

## Development

```bash
npm install
npm run dev            # component playground (Vite)
npm test               # vitest + testing-library
npm run typecheck
npm run typecheck:playground   # playground/tsconfig.json — the example app is not in the root program
npm run gen:tokens     # regenerate src/preset-tokens.ts after editing src/styles/tokens.css
npm run build          # dist/: one module per source file, plus the barrel, declarations and both stylesheets
npm run bundle:check   # bundle a SoButton-only import with esbuild and rollup against the size budget
npm run pack:check     # assert the npm tarball contents, export contract and advertised counts
npm run verify:peer    # type-check the tarball against React 18.2 types
```

`npm run pack:check` refuses to pass on a dirty working tree, because `npm publish` ships the files on disk rather than the committed revision. Commit first, or set `ALLOW_DIRTY=1` while iterating; add `--skip-registry` to skip the "is this version already published" probe when offline. It also stops when the dependencies are not installed — the export contract imports `dist/index.js`, which needs `react` on the resolution path.

Never publish with `npm publish --ignore-scripts`. It skips `prepublishOnly` — typecheck, playground typecheck, tests, build, `bundle:check` and `pack:check` — and packs whatever `dist/` already holds on disk, so a stale or unbuilt `dist/` ships as if it had passed every gate.

## License

MIT
