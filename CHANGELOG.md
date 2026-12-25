# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 0.4.0 — 2026-12-25

Mostly additive: one workspace-layout component (`SoWorktable`) and one attachment thumbnail
(`SoAttachmentCard`), the composer pushed to its feature-complete form (attachment row + file intake, a
built-in access-tier selector, a three-state send action), new locale keys, new icon slots and
playground coverage for all of it. The composer's changes are **not** additive and are named in *Changed*
and *Breaking changes* below: its `voice` interaction gains a default-flipped mode, its action button
changes its resting glyph, `.so-chat-composer__attachment*` is renamed with no compat layer,
`showAction={false}` stops covering the whole right side, and the attachment card's box, size prop and
byte field all move. No token is added or changed. This release **is** the `0.4.0` the batch was cut for,
and `0.4.0` is the lowest version it could be: the entries under *Breaking changes* below change shipped
behaviour or a published CSS contract, so none of them can ride a patch. It is **not**, however, the
rename release the 0.3.x notes pointed at — those five scheduled rows are still pending, and *Provenance*
below records what did and did not land here.

### Added

- `SoWorktable` — a three-region workspace shell (`header` / `aside` / `main`) laid out with CSS Grid
  `grid-template-areas`; an absent slot renders no node and adds a `--no-header` / `--no-aside` modifier,
  and the 480px breakpoint stacks the regions into one column. The `main` region renders as a `<div>`
  rather than a `<main>` — the shell is meant to sit inside a page's main landmark, and a component that
  emits a second nested one is invalid markup that nothing in this toolchain flags. Content goes through
  the three slots only: `children` is not part of the props, and neither are `onChange` / `onInput`,
  which would otherwise spread onto the `<section>` and never fire. The rail scrolls on the vertical
  axis only: it clips horizontally, so content wider than the column never raises a bottom scrollbar.
- The resizable sash, behind `resizable` (default `false`, and with it off the DOM contains no
  `role="separator"`). It is an absolutely positioned sibling of the rail, placed against the aside's grid
  area rather than taking a grid column or living inside the rail's scroll box — so enabling it leaves the
  template untouched, the rail gains no scrollbar from the overhanging hit strip, and the sash does not
  scroll away with the rail's content. Pointer drags are captured and throttled to one
  committed width per animation frame, with the pending value flushed on release; double-click resets to
  `defaultAsideWidth`; pressing the sash focuses it, and keyboard focus gives `←` / `→` 8px, `Shift` 32px
  and `Home` / `End` the bounds.
  The separator carries `aria-orientation="vertical"` and `aria-valuemin` / `aria-valuemax` /
  `aria-valuenow`. Its 8px hit band is centred on the boundary column and joins the shared
  `--so-touch-target` group under `(pointer: coarse)` / below 640px, so the visible 1px line stays put
  when the band widens.
- Width plumbing on the aside: `asideWidth` / `defaultAsideWidth` / `onAsideWidthChange` (the usual
  controlled / uncontrolled pair) and `minAsideWidth` (default `180`) / `maxAsideWidth` (default `480`).
  The resolved width is written once, as the `--so-worktable-aside-width` custom property on the root,
  which is the same value the grid reads and the separator reports. The upper bound is additionally capped
  by the room the root has left after keeping 200px for `main`, gap included — the floor is what `main`
  actually measures, not what its column was assigned — and that room comes from a `ResizeObserver` on
  the root and the `main` pane, because the writers of `--so-space-gap` sit above the component — an
  ancestor `.so-space--small` / `.so-space--large` tier, a numeric `size` on an ancestor `SoSpace`, or
  the host's own stylesheet — and they move `main`'s width without moving the root's (all six presets
  write 8px, so a theme swap is not one of the writers). The committed uncontrolled width is re-clamped
  whenever the bound moves, not only on the next interaction: a container that shrinks takes it back
  inside the same observation, and a tightened `maxAsideWidth` / raised `minAsideWidth` takes it back on
  that commit — a bound change moves no layout, so no `ResizeObserver` entry would ever arrive for it.
  Either writer leaves `aria-valuenow` back inside `aria-valuemin` / `aria-valuemax` once the component
  has settled (whether one frame is painted outside that range first is not claimed here). `main` keeps
  its floor except where an explicit `minAsideWidth` asks for more than the container can give — there
  the caller's bound wins. Hosts without `ResizeObserver` (and the server) fall back to
  `maxAsideWidth`. A caller-supplied `asideWidth` is exempt from both paths: never clamped, never
  reclaimed, and neither reclaim sends a notification; `defaultAsideWidth` is clamped.
- One locale key — `worktableResize`, the separator's accessible name (73 → 74), in both `zhCN` and
  `enUS` — and five style parts: `root` `header` `aside` `main` `resizer`.
- Package subpath `./components/worktable`, playground section *08 工作区排版与可拖动侧栏*, and
  `src/worktable.test.tsx`.
- `SoAttachmentCard` — the thumbnail the composer's attachment row draws, exported on its own so
  a message bubble or a file list can reuse it. The box defaults to **64×64** and is a consumer parameter:
  `mediaSize` takes one number for an equal-sided box or a `[width, height]` pair, reaches the stylesheet as
  `--so-attachment-card-w` / `--so-attachment-card-h`, and is written **only** when the value is usable
  — the default lives in the rule's `var(…, 64px)` fallback, so an overriding consumer class keeps working. `name` is required and becomes both the `title` and the
  image `alt`; `src` renders an `object-fit: cover` crop inside a clipped media box, `kind="file"` (or a
  missing `src`) falls back to a paperclip block showing the last extension (`≤4` characters, otherwise
  nothing) and the formatted `bytes`. A failed image load degrades to the same fallback instead of a torn
  icon. `status="uploading"` sets `aria-busy`, reuses `.so-spinner` and dims the media; `status="error"`
  swaps in the danger outline and an alert glyph. `onRemove` adds the top-right remove button inside the
  shared `--so-touch-target` band; `onPreview` turns the media into a real button and opens nothing — this
  release ships no zoom overlay, so the caller owns the lightbox. `children` replace the media area while
  the card keeps the name, the status line and the remove control. Takes `rootRef`, spreads the rest onto
  the root, and declares no `part` map (the row is styled through the twelve published class names).
- Composer file intake — `onAddFiles(files, origin)` is the single switch: with it set, the composer adds
  a paperclip button over a hidden `input[type=file]` (`accept`, `multiple` default `true`) and takes over
  paste, calling back with `origin: 'picker' | 'paste'` and preventing the default only when the clipboard
  really carried files. `attach` replaces the entry's icon and `attach={false}` removes the entry;
  `renderAttachment` takes over the whole row. `onPreviewAttachment(attachment)` is the composer-side
  passthrough to `SoAttachmentCard.onPreview`: pass it and the built-in card's media becomes a real button
  that reports which attachment was clicked (the zoom overlay stays the consumer's, and `renderAttachment`
  bypasses the slot because it owns the row). `SoChatComposerAttachment` gains optional `src`, `kind`,
  `bytes` and `status` — a pure addition, so 0.3.1 records still typecheck and render (`attachmentSize` on the
  composer passes the card box through to that row). The library never
  calls `URL.createObjectURL`; the caller passes `src`.
- Composer access-tier selector, built into `SoChatComposer` (no new component) — `accessOptions`
  (`SoChatComposerAccessOption[]`: `key` `label` `description` `icon` `danger` `divider`) renders a
  `SoDropdown` trigger in the leading slot. The library bakes in **no** tiers and guesses no default:
  `accessMode` / `defaultAccessMode` / `onAccessModeChange(key, option)` are the usual pair, and
  `accessPlaceholder` covers the unselected trigger. The trigger mirrors the selected tier's icon and label
  and publishes `data-access-mode={key}` (plus `data-access-tone="danger"`) so the choice is readable from
  the DOM and testable without matching copy. Tier differences ride on icon + text; the only new hue is
  the existing `danger` red, which that tier keeps **in the checked state** — `.so-dropdown__item[aria-checked='true']`
  is `(0,2,0)` and `.so-dropdown__item--danger` alone is `(0,1,0)`, so the selected row used to repaint the
  high-risk tier in the selected-primary ink (measured on the real page: `#f87171` absent, text, icon and
  check glyph all primary). The trigger also gained an `so-sr-only` run of the `chatAccess` label, so
  assistive tech hears "Access, auto-approve" instead of a bare tier name; it is not an `aria-label`, which
  would drop the visible text from the accessible name (WCAG 2.5.3). `readOnly` now disables the selector
  and its trigger as it already disabled the mic, the attach entry and the action.
- Composer action states and controllable recording — `busy` (with `onStop`) and `recording`
  (`recording` / `defaultRecording` / `onRecordingChange`) join the props. The action resolves in priority
  order `busy → stop glyph` / `recording → audio-wave glyph` / `otherwise → up arrow`: `busy && recording`
  shows stop, and `busy` never submits (`onSubmit` cannot fire from it, and a `busy` action without
  `onStop` renders disabled). `voiceMode` picks between `'toggle'` — an independent mic button carrying
  `aria-pressed` — and `'hold'`, the 0.3.1 shape. Recording is force-released when `voice` is off, when the
  composer is `disabled` / `readOnly` / `busy`, or once the box has content, and a mount in the off state
  sends no spurious `onRecordingChange(false)` / `onVoiceEnd` notification. `busy` belongs in that set: the
  mic is disabled by it either way, but without the gate a recording started before `busy` stayed lit under
  an action slot that can only call `onStop`, so `onRecordingChange(false)` / `onVoiceEnd` never fired and
  the recording came back when `busy` cleared.
- Seven locale keys — `chatMic`, `chatStop`, `chatStopGeneration`, `chatAttach`, `chatAccess`,
  `attachmentUploading`, `attachmentFailed` (74 → 81), in both `zhCN` and `enUS`. `removeAttachment` is
  unchanged; its user moved from the composer to the card. `chatStop` names stopping a **recording** and
  `chatStopGeneration` the **busy** control — one key carried both, so a screen reader read the same word
  for two different acts.
- Three icon slots — `mic` (`Mic`), `paperclip` (`Paperclip`), `stop` (`Square`) (27 → 30). `stop` is the
  "interrupt the running thing" duty and shares the send button's position, so the three action states are
  told apart by shape rather than by colour.
- Package subpath `./components/attachment-card`, the barrel exports (`SoAttachmentCard`,
  `SoAttachmentCardProps`, `SoChatComposerAccessOption`), `src/attachment-card.test.tsx`, and the playground
  sections that drive the new props.

### Changed

- **The composer action's resting glyph is now the up arrow.** 0.3.1 drew `audioLines` whenever an empty
  composer had `voice` on; the wave now appears only while a recording is live or a generation is running.
  Nothing about `onSubmit` changed.
- The attachment classes moved to the card, with no compatibility alias:

  | 0.3.1 (four names plus the row) | this release |
  | --- | --- |
  | `.so-chat-composer__attachment` | `.so-attachment-card` |
  | `.so-chat-composer__attachment-preview` | `.so-attachment-card__media`, and `.so-attachment-card__preview` when it is a button |
  | `.so-chat-composer__attachment-fallback` | `.so-attachment-card__fallback` — it now shows the extension (`__ext`) instead of the name's first letter |
  | `.so-chat-composer__attachment-remove` | `.so-attachment-card__remove` |
  | `.so-chat-composer__attachments` | unchanged: the composer keeps the row container and its `role="list"` |
  | — | new: `--uploading` / `--error` / `__img` / `__bytes` / `__spinner` / `__status` |

  The rename is carried through all three places that name selectors: the base rules, the
  `(pointer: coarse)` / `<640px` touch band, and the `prefers-reduced-motion` collapse.
- Three selectors joined the shared inner-focus group (`outline: 2px solid` at `outline-offset: -2px`):
  `.so-attachment-card__remove`, `.so-attachment-card__preview` and `.so-chat-composer__access-trigger`.
  They are additions to the existing group, so the count of `outline-offset` declarations in
  `src/styles/styles.css` stays 12. The `prefers-reduced-motion` collapse group went **24 → 26** named
  selectors, counted against the shipped baseline (`git show v0.3.1:src/styles/styles.css` = 24, and the
  commit this branch started from = 24, so the earlier "25 → 26" in this file was not reproducible): in
  went `.so-chat-composer__access-caret`, `.so-attachment-card__remove` and `.so-worktable__resizer::after`,
  out went `.so-chat-composer__attachment-remove`, which the rename above retired.
- The style-scope census moved 749 → 775 selectors (741 → 767 namespaced) with the new card block, the
  access / mic / file rules, the two renamed media blocks and the two checked-danger rules; the breakdown
  is recorded in `src/style-scope.test.ts`.
- **The pager's size changer is a `SoSelect`, not a native `<select>`.** The old markup was a
  `<label class="so-control so-control--small">` wrapping `select.so-control__input`, and the half that
  never matched the rest of the framework is the popup itself: the option list is drawn by the operating
  system, in system colours, and no rule in `src/styles/styles.css` reaches it. Using the library's own
  primitive makes the panel the shared `.so-popover.so-select__menu` — 4px radius, `0 12px 32px` at 28%
  black, 32px option rows, a check on the selected one (playground readings at `size="small"`). The trigger
  keeps the 30px that the pre-existing `.so-pagination__size .so-control` rule already gave the old control,
  which is what `.so-pagination__item` is; its label stays at the 12.5px control default rather than the
  items' 11px, so the changer reads as a control and not as a page number. Three consequences for
  consumers: `.so-pagination__size select` and `.so-pagination__size .so-control__input` match nothing
  now, `aria-label="每页条数"` lands on a `role="combobox"` `<button>` instead of a `<select>` (open it,
  then pick the `role="option"`), and the size changer is no longer a form field — which submits nothing
  new and nothing less, since the old `<select>` carried no `name` and neither does the hidden registration
  input `SoSelect` renders (measured `name=null`).

### Fixed

- **A table no longer swallows the mouse wheel.** `.so-table__scroll` shipped `overscroll-behavior:
  contain` (through 0.3.1), and `overflow: auto` makes that box a scroll container whether or not its
  content overflows — so at the default `maxHeight` (unset: nothing to scroll vertically) the wheel
  gesture was truncated *at the table* and never chained to the page. Hovering a table froze document
  scrolling. The declaration is gone; the box still scrolls itself first when it does overflow and hands
  the chain back at its edge — it was the only scroll-chain truncation in the stylesheet, and no other
  scroll surface carries one. Readings from headless Chrome driven by real CDP wheel events with the
  cursor held over the scroll box: two notches of `deltaY: 240` over an unbounded table moved
  `documentElement.scrollTop` 0 → 0 before the fix and 0 → 480 after; with `maxHeight: 260` the inner box
  consumes the same gesture either way (its own `scrollTop` 0 → 480) and the page only takes over once the
  body bottoms out; a horizontally overflowing table scrolls sideways to its own edge either way. In the
  playground with the real component, three notches moved the page 1136 → 1856, then 0 with the
  declaration forced back on via inline style, then 1136 → 1856 again once removed. Locked by
  `src/table-scroll-chain.test.ts`, which fails on `overscroll-behavior` in that rule, shorthand or
  `-x` / `-y` form.
- **The composer placeholder no longer promises a hold.** `zhCN` read 「长按鼠标说话 · / 查命令，@ 添加
  上下文」 and `enUS` "Hold to talk · / commands, @ context" while this release flipped the default to
  `voiceMode="toggle"` — the sentence described the opt-in shape and the composer took it unconditionally
  (`placeholder ?? strings.chatPlaceholder`). Each language was rewritten to its own current truth:
  「点麦克风说话 · / 查命令，@ 添加上下文」 and "Click the mic to talk · / commands, @ context".
  `chatVoice` ("Hold to talk") is untouched — it names the `voiceMode="hold"` action, where holding is
  still what happens.
- **`children` on `SoAttachmentCard` now win over `src`.** Four doc surfaces said the slot replaces the
  media area, but the image branch was tested first and `children ?? …` sat inside the fallback branch
  only, so a card given both rendered the crop and dropped the slot silently — which is exactly the shape
  the composer's built-in row uses (`src={attachment.src}` plus `attachment.preview`), leaving 0.3.1's
  `preview` with no exit whenever a `src` existed. Precedence is now children → image → extension block,
  and `src/attachment-card.test.tsx` locks the collision state (the old case covered only the no-`src`
  half).
- **The menu description row gets an AA-safe ink on the untinted popover.** `.so-option__description,
  .so-dropdown__description` painted 10px text in `--so-color-text-tertiary`, which on
  `--so-color-bg-popover` measures 3.552:1 on `ironcore:dark` (the default skin) — below the 4.5 text
  bar — against 4.616 (`ironcore:light`) / 5.317 (`nexus:dark`) / 4.969 (`nexus:light`) / 5.470
  (`daylight:light`). The rule now uses the existing `--so-color-text-secondary`: 4.788 / 6.401 /
  5.317 / 7.938 / 5.470 on those same five palettes, so no token definition moved; the two palettes
  where the two inks are already the same value (`nexus:dark` `#8888bb`, `daylight:light` `#5b6b7c`)
  read unchanged. Readings are browser `getComputedStyle` colours composited down the ancestor chain
  and scored with `(L1+0.05)/(L2+0.05)`. Two gates cover it: a muted-ink sweep at
  the untinted surface (`src/contrast.test.ts`, 5 palettes × 2 inks × 4 surfaces = 40 pairs) and a
  source lock on that rule. The muted inks are deliberately **not** folded into the existing
  `SEMANTIC_INKS` matrix — measured, that would add 18 sub-AA readings (lowest 3.817) because the matrix
  also sweeps the 10/12/14% same-hue tints that accent tags and buttons are designed around. Registered
  residual for 0.4.0: inside a **checked** row the carrier is that row's own 10% primary tint, where the
  same secondary ink measures 3.984 (`ironcore:dark`) and 4.308 (`nexus:dark`) — 2.956 / 4.308 before
  this change — and lifting it further means changing the selected-row tint, i.e. the accent-tint
  design the `SEMANTIC_INKS` matrix exists to sweep.
- **The attachment card's ✕ keeps the shared 44 px touch band, but grows it along the row.** In
  the `(pointer: coarse)` / `(max-width: 640px)` block its hit pad was `inset: -12px`, while
  `.so-tag__close::before` and `.so-control__clear::before` in the same block use `-14px`. The pad
  resolves against the button's 16 px *padding* box (20 px border box − 2 × 2 px border), so the ✕
  measured **40×40** against the other two controls' **44×44** — headless Chrome,
  `getComputedStyle(el, '::before')` at a 420 px viewport. It is now `-14px -28px -14px 0`: still
  **44×44** (`16 + 0 + 28` wide, `16 + 14 + 14` tall, both read back as `44px`), but the surplus goes
  right / up / down instead of over the thumbnail. Walking out from the glyph centre,
  `document.elementFromPoint` returns the button to 13 px right and 22.5 / 21.5 px up / down and drops
  it at 10.5 px left — the pad's left edge is the button's own box. The equilateral profile is
  unchanged on `.so-tag` and `.so-control__clear`; only this card moved.
  (`.so-control__clear` measures 50×50 because its own box is 22 px; the shared value is the pad, not
  one target size.)
  The direction *is* the fix: an equilateral `-14px` laid 26×26 = 676/3600 = **18.8%** of the 64×64
  thumbnail inside the delete hit area (169 cells of a 2 px `elementFromPoint` grid over the media
  box), and on a coarse pointer this ✕ is always visible — so the tap meant to open the preview
  deleted the attachment. The band now overlaps 12×26 = 312/3600 = **8.7%** (83 of the same 900 cells).
  The rest of that gap is registered, not hidden: any 44×44 pad that contains the 16 px padding box
  must overlap the media by at least the 12×12 = 144 px² the box itself sits on (4.00%), and the form
  that reaches it (`inset: -28px -28px 0 0`, measured 4.00% and 46/900) lifts the pad 16 px above the
  composer, where `elementFromPoint` still returns this card's delete button (probed 4 / 8 / 12 / 16 px
  above the composer's top edge) — it would eat the consumer's UI instead of the card's own. Two
  measured costs of the landed form: the attachment row is a scroll container so the pad counts toward
  `scrollWidth`, taking `scrollWidth − clientWidth` from +16 to **+30** px (452 px host, six cards;
  +14 where the row wraps), and on a wrapped row the neighbour hijack redistributes rather than shrinks
  — the card directly above goes 261 → 135 occupied cells while the diagonal one above-right goes
  72 → 198, total per card unchanged at **334 = 334**. Locked by the stylesheet text lock in
  `src/attachment-card.test.tsx`, the same assertion that used to pin `inset: -14px;`.
- **An invisible ✕ no longer swallows the click that meant to preview.** In fine-pointer mode the same
  button is hidden with `opacity: 0`, which is visual only: its 20×20 box stayed in the hit test while
  it overhung the thumbnail's top-right corner by 14×14 on every skin (196/3600 = 5.44% of the media box at the 2 px default border), and the
  `__preview` rule underneath it asks for `cursor: zoom-in`. On desktop, clicking the picture deleted
  the attachment — irreversibly, with no confirmation step. Every visibility state now pairs with a
  hit-testing state: `pointer-events: none` beside `opacity: 0` in the base rule, and
  `pointer-events: auto` in the `:hover` / `:focus-within` group and in the coarse block that makes
  the ✕ permanent (an always-shown button that stays unhittable is the opposite failure). Measured at a
  1280 px viewport, fine pointer, the same 900-cell grid over the thumbnail: **0 of 900** points resolve
  to the delete button after the fix, 46 of 900 (5.11%) with the declaration removed. `pointer-events`
  does not affect focusability, so `Tab` still reaches the button — real key press,
  `document.activeElement` is the ✕ and its computed `outline-width` reads 2 px — and the shared
  focus-carrier group was not split. Locked by
  `src/attachment-card.test.tsx`「pairs the ✕ visibility with hit-testing in both pointer regimes
  (text lock)」, which goes red on any one of the three pairings.

### Breaking changes

- **`voice` now defaults to `voiceMode="toggle"`.** An upgrade that relied on "hold the send button to
  talk" gets a separate mic button and an up-arrow send button instead; pass `voiceMode="hold"` to keep
  the 0.3.1 interaction and its `.so-chat-composer__action--active` state byte-for-byte.
- The `.so-chat-composer__attachment*` selectors are gone (table above) and the 44px preview became a
  **64×64** card whose box is a prop. `SoChatComposerProps` only gained fields, and
  `SoChatComposerAttachment` only gained optional ones, so no call site stops compiling — the
  breakage is visual and CSS-side. There is **no tooling channel for it**: the codemod script covers
  `jsx-prop` and `item-field` rewrites only, not class names, and it is not in the published package
  (`files` is `["dist","CHANGELOG.md"]`), so migrating a stylesheet is a manual search for the old
  prefix. The same channel-less rename covers the card's own byte field:
  `SoAttachmentCardProps.size` and `SoChatComposerAttachment.size` are now `bytes`, and the class
  that shows it went from `.so-attachment-card__size` to `.so-attachment-card__bytes` — once the
  card box became a prop, `size` was carrying two axes at once. Both names are unpublished (`v0.3.1`
  has no such component), so the breakage lands only on call sites written against `main` between
  `v0.3.1` and `v0.4.0`, and no alias is kept.
- `showAction={false}` hides the action button only; the independent mic is a separate control now, so a
  caller that used `showAction` to own the entire right side keeps `trailing` but must also pass
  `voice={false}` (or `voiceMode="hold"`) to suppress the mic.

### Provenance and tracking state (0.4.0)

- **The rename release that was scheduled here did not land.** The 0.3.0 and 0.3.1 notes named `0.4.0`
  as the version where `scripts/deprecations.mjs`'s five `announced-prerelease` rows would finally get
  their replacement names: `SoTagProps.visible` → `open`, `SoTagProps.defaultVisible` → `defaultOpen`,
  and `title` → `label` on `SoTabItem` / `SoStepItem` / `SoBreadcrumbItem`. None of the five is in this
  release — `src/components/SoTag.tsx` still declares `visible` (`:23`) and `defaultVisible` (`:25`), and
  `git diff v0.3.1 -- scripts/deprecations.mjs scripts/codemod.mjs` is empty. The channel is what stops
  them being pulled forward: `scripts/codemod.test.mjs` requires an `announced` row's `to` to already be
  a member of the interface, so a rename cannot be applied before its replacement name ships. This
  batch's breaking content is the composer and the attachment card; the schedule moves with the release
  rather than being quietly declared satisfied.
- **`scripts/check-package.mjs`: `UNPACKED_LIMIT` moved from `900_000` to `1_000_000`, with the reason.
  The gate measures the *unpacked* tarball, and the packed surface is `dist/**` plus `CHANGELOG.md` (npm
  always adds `README.md` and `package.json`), so documentation growth moves the reading without any
  change to what the library ships. At `v0.3.1` the unpacked payload was 778,620 B in 168 entries —
  121,380 B of spare room under the old ceiling. Measured on the tree this release ships, immediately
  before this section was written, it is 875,745 B in 174 entries: 24,255 B spare, 2.7% of the ceiling
  that was in force, i.e. the next documentation-only edit to a packed file would have failed the gate
  on its own. The constant was raised against a **green** leg, not a red one — `ALLOW_DIRTY=1 npm run
  pack:check` passed at 875,745 B while the ceiling still read `900_000`, and the same leg passes after
  the move with the same bytes. Nothing about that conclusion changed either: the map and bundle share,
  not the docs, are the bulk of the payload, so real slimming is `vite.config.ts`'s `sourcemap`, not a
  larger ceiling. The release-commit reading (bytes, entries, headroom, component / export / subpath
  counts) lives in that script's comment block, which is deliberately outside the package — the numbers
  in this bullet are the two readings that bracket the change, and neither is re-quoted later.
- **Concurrent refactor shipped under this release: the pagination size changer.**
  `src/components/SoPagination.tsx` swapped its native `<select>` `showSizeChanger` for the library's own
  `SoSelect` combobox, together with the two test faces the swap needed (`src/display.test.tsx`,
  `src/root-ref.test.tsx`). Those three files are **not** this batch's work — they landed in the same
  working tree while the attachment-card round was running, and the call was to ship them with 0.4.0
  rather than hold this release for a separate cut. *Changed* above describes the user-visible
  consequence: the page-size menu is a popover combobox now, `aria-label="每页条数"` sits on a
  `role="combobox"` `<button>` instead of a `<select>`, and the structural/CSS side is what moved. All
  three are committed inside the implementation commit `000a103` next to this batch's own faces, so every
  gate reading quoted in this section describes the combined tree.
- **The closing fix round (DEF-1 / DEF-2 / DEF-3) landed completely; the readings are in *Fixed*.** DEF-1
  kept the coarse 44×44 band and re-pointed its surplus along the row: 26×26 = 18.8% of the 64×64 media
  box became 12×26 = 8.67% (312 of the same 900 `elementFromPoint` cells). DEF-2 paired every ✕
  visibility state with a hit-testing state — `pointer-events: none` beside `opacity: 0`, `auto` in the
  `:hover` / `:focus-within` group and in the coarse block — because an invisible button that stays in
  the hit test deletes the attachment instead of opening the preview: 0 of 900 points over the thumbnail
  resolve to the delete button after the fix, 46 of 900 with the declaration removed. DEF-3 corrected a
  comment that had the wrong containing block: the pad resolves against the button's 16 px *padding* box,
  so the visible overhang is 4 px on a 2 px-border skin and 5 px on a 1 px-border skin, not the 6 px the
  comment claimed. The ≤5% form was measured and is registered as **blocked** in the same section — any
  44×44 band containing that box overlaps the media by at least 12×12 = 144 px² (4.00%), and the shape
  that reaches it escapes 16 px above the composer while staying hit-testable there. The geometric ledger
  is in the tree (`docs/test-report-attachment-0.4.0.md`); its 52 screenshots and the scripts that
  produced them are not (they stay in `D:/tmp/so-chat/r4/geom/`), so those readings are citable but not
  re-runnable from a clone — which is why the text locks in `src/attachment-card.test.tsx` are the part
  that travels.

## 0.3.1 — 2026-12-23

Additive release: three AI-session components (`SoChatComposer`, `SoModelPicker`, `SoSessionStatus`),
their icon slots, locale keys, subpath exports and playground section. No existing prop, class name or
token changes; `0.4.0` remains the target for the announced breaking renames.

### Added

- `SoChatComposer` — the AI conversation input card: an auto-growing textarea, attachment previews
  with remove buttons, and a toolbar whose left and right groups are `leading` / `trailing` slots
  around the built-in action. With `voice`, the primary action holds to talk while the composer is
  empty and morphs into send once text or an attachment exists; Enter submits (Shift+Enter adds a
  newline) and IME composition is ignored. Controlled/uncontrolled text via `value` / `defaultValue`
  / `onValueChange` (alias `onChange`), plus `onSubmit`, `submitOnEnter`, `showAction`, `disabled`
  and `readOnly`. `src/chat-composer.test.tsx`.
- `SoModelPicker` — a dropdown-backed model trigger and menu. Options take `icon`, `badge`, `meta`
  and `disabled`; the trigger shows the selected label with an optional `detail` suffix; `onManage`
  adds a divider and footer row; `value` / `defaultValue` / `onSelect` (alias `onValueChange`),
  `open` / `defaultOpen` / `onOpenChange`, `placement` (default `top-end`) and `container` pass
  through `SoDropdown`. `src/chat-composer.test.tsx`.
- `SoSessionStatus` — a one-line workspace status bar with `environment`, `workspace` and `branch`
  items (custom icons optional; `monitor` and `gitBranch` default where they apply) and an optional
  `percent` usage bar built on `SoProgress`. `src/session-status.test.tsx`.
- Four icon registry slots — `audioLines`, `gitBranch`, `monitor` and `settings` (23 → 27) — and
  ten locale keys — `chatInputLabel`, `chatPlaceholder`, `chatAttachments`, `chatSend`, `chatVoice`,
  `removeAttachment`, `modelSelect`, `modelManage`, `sessionStatus`, `sessionUsage` (63 → 73), in
  both `zhCN` and `enUS`.
- Package subpaths `./components/chat-composer`, `./components/model-picker` and
  `./components/session-status`, and playground section *05 AI 会话与工作区*.

## 0.3.0 — 2026-12-13

Interface-shape release: three batches of work off `docs/API-ERGONOMICS-GAPS.md` — 批次一 (G0-1 blur
exits, G0-2 `rootRef`, `valueType`), 批次二 (G0-3 style parts, G0-4 overlay mounting, G1-2 interface
widening, G1-6 placement, G1-13 icon registry, G2-4 `SoStepItem.key`) and 批次三 (G0-6 package shape,
G1-8 `enUS` + date formatting, G1-10 deprecation channel) and two CSS rounds — the cascade wrap (`@layer`
wrapping, G0-6 §3) and the focus-carrier swap (a 2px inner `outline` on every focusable surface, A′ decided
2026-12-13 and the all-inner correction B′ the same day; see *Breaking changes* and *Fixed*). **No prop is
removed and no prop is renamed in this release** — the JS interface is additive.
The *CSS* interface is not: the shipped stylesheets are now wrapped in `@layer`, which changes who wins a
cascade fight against unlayered host CSS, so *Breaking changes* below is a real section rather than a
placeholder. The renames 0.4.0 will perform are shipped here as *data*
(`scripts/deprecations.mjs`) plus a *tool* (`scripts/codemod.mjs`) — a breaking rename gets its migration
channel before it gets its diff. The release commit bumps `package.json` `version` `0.2.1` → `0.3.0`
(`npm version 0.3.0 --no-git-tag-version`); the annotated tag `v0.3.0` is pushed only after the publish is
confirmed against the registry, and `0.2.1` never appears in the published version list (see *Provenance*).

### Upgrade in three steps

Only three situations can require action from a consumer of this release. Each points at the README
section that carries the runnable snippet rather than restating it here.

1. **Your host CSS relied on `@layer` to outrank this library.** Everything the library ships is now
   layered (`so-tokens < so-base < so-components`), so *unlayered* host rules win at any specificity and
   rules you put in a layer ranked after ours lose. If you covered us by layer order, declare the order
   yourself at the top of your entry: `@layer hvhost, so-tokens, so-base, so-components;`
   (README: *Cascade layers and who wins*).
2. **You customised the focus ring.** `--so-focus-ring` has no consumer left in the library — it still
   ships in all four theme blocks, but changing it no longer changes anything. The live knobs are
   `--so-color-focus` and, for bands drawn over accent-filled surfaces, the new
   `--so-color-focus-on-accent`. The old `--so-focus-ring: none` trick is gone as a need: it used to
   disable a comma list that also carried the card hover shadow (README: *Focus indicators*).
3. **You set `colors.primary` to a custom value.** The resolver rewrites `--so-color-focus` from it, but
   it does not derive the accent-band colour, so a preset neutral band can collide with your primary.
   Set it by hand: `tokens: { '--so-color-focus-on-accent': /* … */ }` (registered as G-10 below).

### Added

**Forms (批次一)**

- `useSoField()` (`src/use-so-field.ts`) — binds a react-hook-form `register()` result or a
  `Controller` `field` to a control whose callback signature is `(value) => void` rather than an event.
  It re-emits `onBlur({ type: 'blur', target: { name, value } })` with the last value it handed back,
  because RHF's blur branch requires `event.type === 'blur'` at the top level and `register()` carries
  no `value`. Exported with `SoFieldSource` / `SoFieldBinding`.
- A real `onBlur` exit on `SoSelect` and `SoDatePicker` (the trigger blurs with the panel closed, and an
  open panel closing counts as exactly one blur). `src/blur-exit.test.tsx` locks those two plus the four
  controls whose interfaces already forwarded blur (`SoSegmented`, `SoCheckboxGroup`, `SoRadioGroup`,
  `SoTextarea`).
- `SoDatePicker.valueType` (`'date' | 'timestamp' | 'string'`) selects the value shape in and out;
  `min` / `max` keep comparing epoch milliseconds regardless. `src/date-value-type.test.tsx`.

**Escape hatches to the DOM (批次一, 批次二)**

- `rootRef` on every component — the outermost element in the document flow, alongside the eight
  `forwardRef` components whose `ref` keeps its original (focusable) target. `src/root-ref.test.tsx`
  renders the whole set; `SoRootRefProps` is exported for wrappers.
- `classNames` / `styles` part maps on `SoButton`, `SoInput`, `SoSelect`, `SoTable`, `SoModal`
  (`src/style-props.ts`: `SoPartMap`, `SoStyleProps`, `partStyle`; each component declares its own
  `So*Part` union, e.g. `SoSelectPart`). See *Styling parts* in `README.md`.
- `container`, `lockScroll` and `zIndex` on the overlays (`SoContainerProps` / `SoOverlayProps` in
  `src/overlay.ts`). Portal targets accept an element, a ref or a getter; body-scroll locking is counted
  and restores the `paddingRight` it wrote; an explicit `zIndex` wins over the stacking sequence.
  `src/overlay-injection.test.tsx`.

**Placement and icons (批次二)**

- `src/placement.ts` — the library's own `SoPlacement` union plus `SoPlacementAlias` (`topLeft` …) and
  `resolvePlacement()`, so `@floating-ui` types stop leaking through six component props. Locked by
  `src/placement.test.tsx`.
- `src/icon-registry.tsx` — `SoIconProvider` (subtree), `setIconRegistry` (global, for imperative
  entries like `message.error()` that render outside the tree), `useIcon` / `resolveIcon` and
  `SO_ICON_NAMES` (the slot list). Resolution order: provider > global table > lucide. With no registry
  installed the rendered SVGs are byte-for-byte the previous output — the table deliberately keeps both
  `circleCheck` and `circleCheckBig`, because lucide 0.468 maps the old `CheckCircle` name to the heavier
  `circle-check-big` glyph and collapsing them would change a default icon. SSR path covered by a new
  `src/ssr.test.tsx` case (see *Changed*).
- `SoStepItem.key` (G2-4), so a steps list can be keyed without an index.

**Language and dates (批次三, G1-8)**

- `enUS` — the full 63-key English string set, exported. It is key-for-key with `zhCN` including the
  `{placeholder}` braces, keeps the positional contracts (`weekdays` Monday-first, `months` indexed by
  `Date#getMonth()`), and contains no CJK glyph. `defineLocale`'s merge base stays `zhCN`, so a partial
  translation still falls back to Chinese — `src/locale-parity.test.tsx` asserts all of that, and that
  `SoPagination` / an open `SoDatePicker` render no Chinese under the provider.
- `SoDatePicker.format` (`Intl.DateTimeFormatOptions`) and `SoDatePicker.weekStartsOn`
  (`SoWeekStartsOn = 0 | 1 | … | 6`, default `1`). `format` affects the trigger's display text only:
  the `data-date` attributes, the `valueType: 'string'` output and the `min` / `max` comparison stay
  `YYYY-MM-DD`. An `Intl` rejection (e.g. `dateStyle` together with `year`) falls back to the built-in
  format instead of clearing the trigger. The locale tag for `Intl` comes from `LocaleProvider`.

**Package shape (批次三, G0-6)**

- 39 `soforge-design/components/<kebab>` subpaths and `soforge-design/tokens` (the DOM-free preset token
  map) in `exports`, so a single-component import no longer has to go through the barrel.
- `npm run bundle:check` (`scripts/check-tree-shaking.mjs`) — takes the built tree (no `src/` involved) and
  bundles three entry shapes (`.` barrel, one component subpath, `import *`) with **esbuild 0.25.12 and
  vite 6.4.6 / rollup 4.70.2**, and fails if the SoButton-only minified payload exceeds 12,000 B or if a
  declared `./components/*` subpath does not resolve. Reproduced readings (node v24.21.0): **1,141 B**
  esbuild / **1,837 B** rollup on this build; **62,946 B / 102,469 B** with `preserveModules: false`.
- `scripts/deprecations.mjs` + `scripts/codemod.mjs` + `scripts/codemod.test.mjs` — see *Deprecated*.

**Cascade layers (CSS round, G0-6 §3)**

- `src/css-layer-support.test.ts` — four tests, none of which is a prose check. ① an executable support
  guard: every browserslist engine's lower bound is compared against the `@layer` baseline
  (`chrome`/`edge` 99, `safari` 15.4, `firefox` 97), and every baseline engine must actually *appear* in
  the config, so deleting `safari 16.2` fails too; ② the order statement precedes both the `@import` and
  every `@layer` block in each sheet, and openers/closers pair up (1 statement + 1 block in `tokens.css`,
  1 statement + 2 blocks in `styles.css`); ③ segmentation is locked by content — `so-tokens` holds the 193
  declarations incl. 189 `--so-*` tokens (188/184 at the layer round; the all-inner round adds one derived
  token to each of the five theme blocks), `so-base` holds the five resets and must *not* contain
  `.so-button`, `so-components` must contain `.so-button {`, `@keyframes so-spin` and the reduced-motion
  block, and `so-base` must contain no `@media`; ④ the `!important` census is exactly the two
  reduced-motion declarations, in that order, after the media query opens.
- `src/style-props.test.tsx` gains the jsdom shim and 2 tests for it (see *Changed*): `stripLayerWrappers()`
  drops only the order statement and the wrapper lines before the sheet is handed to jsdom, and the tests
  assert the strip is declaration-neutral (`declLines(before) === declLines(after)`) and still yields
  `sheet.cssRules.length > 500` — i.e. jsdom parsed the stylesheet it was given.

**Pre-release fixes that widen a documented surface (B 桶, 2026-12-13)**

- `.so-dropdown__trigger` is a new documented class name: the library-owned `<span role="button">` a
  `SoDropdown` renders for string/array children now carries it, which is what lets the shared focus-carrier
  group reach that element. It is a hook for host styling as well as the carrier; the `childTrigger` branch
  (a single valid element) deliberately stays class-free from the library's side, so a host-supplied trigger
  keeps host-owned focus presentation.

### Changed

- **Build shape**: `preserveModules` (so each component ships as its own module) and
  `sourcemapExcludeSources` (maps no longer embed the original sources). Both legs below were read on
  2026-12-12 in a scratch copy of this tree, one flag flipped at a time, via `npm run build && npm pack
  --dry-run --json`: 979,488 B → 656,933 B unpacked, 159 entries either way, the 322,555 B gap being
  exactly the `sourcesContent` those 51 maps drop (464,664 → 142,109 B) — nothing else moved. The live
  `pack:check` read 657,569 B at that point (the layer round's number is at the end of this section).
  `preserveModules` costs rather than saves: one 227,847 B bundle becomes 51
  totalling 243,319 B, 638,020 B / 59 entries → 656,933 B / 159, and buys the tree-shaking pair under
  *Added*. `dist/index.js` is a re-export barrel: 3,776 B = 1.55% of 243,688 B, gated at 10%.
- **Overlay stacking**: the mask no longer gets an absolute inline `z-index`. `overlayStyle()` in
  `src/overlay.ts` writes `--so-overlay-step`, and `src/styles/styles.css:1824` computes
  `z-index: calc(var(--so-z-modal) + var(--so-overlay-step, 0))`, so the stacking base has one place to
  change (G2-3) instead of a JS constant welded into inline style. An explicit `zIndex` prop still
  writes inline `z-index` and wins.
- **Existing assertions repointed at the new shape** (three test files were modified, and each keeps
  guarding the same property):
  - `src/modal-lifecycle.test.tsx` read `overlay.style.zIndex` before/after close (old expectation:
    a non-empty absolute value such as `81`, reused during exit). It now reads
    `style.getPropertyValue('--so-overlay-step')` with the same two expectations — the layer does not
    drop out from under an animating overlay.
  - `src/ssr.test.tsx`: the surface count `covered.size` was `40`, now `41`, because `SoIconProvider`
    joined the smoke list — a context provider must render server-side too, and its injected glyph is
    asserted through `data-so-glyph` rather than an `<svg>`. The `So*`-exports-must-all-be-covered
    assertion is unchanged.
  - `src/style-scope.test.ts`: the stylesheet census moved `segments 648 → 655` and `namespaced 640 →
    647` (批次二 pulled 8 inline component styles into CSS: 7 new rules, 1 merged into an existing one);
    `themeGated 32`, `hostPainting 9` and `leaks 0` are unchanged, i.e. the new rules all landed inside
    the `so-` namespace.
- **What the layer round did to those checks.** No expectation was edited; one file gained a shim, and the
  line anchors above moved.
  - `src/style-scope.test.ts` is untouched and its reading is identical before and after the wrappers —
    `segments 655`, `namespaced 647`, `themeGated 32`, `hostPainting 9`, `leaks 0` — because its scanner
    walks braces and `[^{}]+` cannot cross one, so an at-rule wrapper is invisible to it. That is a claim
    about the checker, not a property of the CSS, so it was falsified the other way too: appending one
    unlayered host-pollution rule (`body { overflow-x: hidden }`) to `styles.css` turned 2 of its 7 tests
    red on `src/styles/styles.css line 3566: [body] body`, and removing it returned them to green
    (`D:/tmp/layer/gate-red.txt`). Leak detection still bites after layering.
  - `src/style-props.test.tsx` had to change: jsdom 25.0.1 does not parse `@layer` (it logs `Could not
    parse CSS stylesheet` and returns `styleSheets[0] === null`), which put 6 of its 22 tests red the
    moment the sheet was wrapped. The fix is `stripLayerWrappers()` — a line-level drop of the order
    statement and the wrapper open/close comments only — and the file now runs 24 tests: the original 22
    unchanged, plus 2 guards that the strip found exactly `1 / 2 / 2` wrapper lines and removed no
    declaration (`declLines` equal, `sheet.cssRules.length > 500` after jsdom parses the stripped text).
  - `src/interactions.test.tsx` is why nothing was re-indented: it asserts zero-indent, multi-line
    substrings verbatim, so the wrappers are separate inserted lines and a `diff` of `styles.css` against
    its pre-wrap self reports 0 deleted lines. `src/style-scope.test.ts:520`'s "3,549-line file" comment
    moved to 3,563 with it (same comment: `:527` and "3,573-line" after the focus round; after the all-inner
    round it sits at `:535` and reads "3,599-line file").
- **Every `styles.css:NNNN` anchor predating this round is stale by the insertion offsets**: +5 above the
  `@import`, +7 through the `so-base` body, +10 from the `@layer so-components` opener down to the utility
  column rules, +13 after them, +14 at the tail. `styles.css:1779` above is now `:1789`; in
  `docs/API-ERGONOMICS-GAPS.md`, `:2324` (a `gap: var(--so-space-gap, 8px)` consumer) is now `:2386`, of
  which 批次二 accounts for +52 and this round +10, and the `!important` sites `2373,2374,2417 + 3494,3495`
  are now the two reduced-motion declarations at `3559-3560`. GAPS §9.5 carries the mapping; the counts in
  §0–§8 stay as the plan-time readings §9's preamble says they should.
- **The focus round shifts `styles.css:NNNN` anchors again, by three offsets, and the shift depends on where
  the anchor sits in the file** (2026-12-13, `D:/tmp/focus-ring/anchor-map.mjs` builds the map from
  `git diff -U0`): `:1-101` unchanged, `:102-552` **+13** (the focus group's 2 lines became 15), `:553-1471`
  **+9** (the deleted `.so-select__trigger:focus-visible { outline: none }` gives 4 back), `:1472-3563`
  **+10**. Re-derived on the landed file: the `z-index: calc(…--so-overlay-step…)` rule `1789 → 1799`, the
  two reduced-motion `!important` declarations `3559-3560 → 3569-3570` (block `3547-3572`), the theme-gated
  `.so-button--primary` overrides `248-253 → 261-266` and `286-290 → 299-303`. Current-state prose in this
  file and in README was repointed; the dated GAPS §9.5–§9.7 entries and this file's own historical numbers
  were not, and GAPS §9.8 carries both maps (CSS anchors and this file's line numbers, which this round
  moves by +103 net: 1,104 → 1,207 lines. Point-name the defect in that sentence's first draft: it printed
  "+92 net: 1,104 → 1,196", a self-reading taken before the last two prose inserts; `git
  show HEAD:CHANGELOG.md | wc -l` is 1,104 and the landed file was 1,207.)
- **The all-inner round shifts every `styles.css:NNNN` anchor below the focus block by exactly +25**, so this
  file and README are repointed by one offset (2026-12-13; `diff -u` of the A′ copy against the landed file
  is a single hunk, `@@ -96,22 +96,47 @@`, because the widened carrier group, the (0,3,0) invalid pair and the
  10-segment accent-state rule are all inserted where the previous focus rules already lived). Re-derived
  on the landed file: the carrier group `91-102 → 91-112` (nine selectors → sixteen), the invalid rule
  `105-108 → 114-121`, the button push `112-115` **deleted**, `.so-textarea:focus-within` `500 → 525`,
  `.so-tag__close:focus-visible` `1206-1209 → 1231-1234`, `.so-table__row:focus-visible` `1415-1418 →
  1440-1443`, `.so-card--interactive:focus-visible` `1478-1482 → 1503-1507`, the overlay `z-index` rule
  `1799 → 1824`, `.so-table__expand:focus-visible` `2471-2474 → 2496-2499`, `.so-radio__native:focus-visible
  + .so-radio__control` `2565-2568 → 2590-2593`, `.so-segmented__option:focus-visible` `2646-2651 →
  2671-2676`, `.so-breadcrumb__link` `2734-2737 → 2759-2762`, `.so-timeline__button` `2966-2969 →
  2991-2994`, `.so-menu__trigger` `3084-3089 → 3109-3114`, `.so-collapse__trigger` `3273-3278 →
  3298-3303`, the two reduced-motion `!important` declarations `3569-3570 → 3594-3595` (block
  `3572-3597`), and inside `tokens.css` the four `--so-focus-ring` definitions `47/98/140/209 →
  52/105/148/219` (that file gains a derived token per theme block, so its offsets are not uniform: +5/+7/+8/+10).
- **A tool defect in `scripts/check-tree-shaking.mjs` was fixed, with authorisation.** The bundle sandbox
  had no `package.json` of its own, so the nearest manifest above the probe entry was the repository's
  (`"name": "soforge-design"` + `exports` → `./dist`) and Node's package self-reference resolved
  `'soforge-design'` straight into `../../dist` — the copied `node_modules/soforge-design` mirror never
  took part in the bundle. The readings were still honest for the tree under test (same bytes, same build),
  but they could not be re-pointed at another `dist` to take a baseline, which is what the two *before*
  legs in *Added* needed. The sandbox now writes
  `{"name":"soforge-tree-shake-sandbox","private":true}`. Counterfactual: mutate the mirror's
  `dist/utils.js` (`.filter(Boolean).join(" ")` → `join("")`) and rebuild — with the escape in place the
  bundle's byte count does not move, with the fix it does (`D:/tmp/layer/self-reference-fix.txt`).
  `npm run bundle:check` readings after the fix are unchanged: **1,141 B** esbuild on both single-component
  legs, **1,837 B** rollup, 39/39 subpaths resolving through Node's own exports resolver.
- `Select` / `DatePicker` / `Popconfirm` / `Tooltip` prop interfaces moved from
  `Pick<AriaAttributes, …>` to an `Omit<HTMLAttributes<…>, …>` intersection, so `data-*` / `aria-*`
  pass through on those four as they already did elsewhere (G1-2). Type widening only: no runtime
  behaviour and no name changed.
- `prepublishOnly` is `typecheck && typecheck:playground && test && build && bundle:check && pack:check`
  — `bundle:check` sits after `build` because it consumes `dist/`, and before `pack:check` because a
  payload regression is cheaper to read than a packaging regression. `.github/workflows/ci.yml` gained
  the matching `Tree-shaking budget` step.
- `scripts/check-package.mjs` (new assertions, none removed): every shipped `dist/components/*.js` must
  have a `./components/*` export and vice versa; the barrel must stay under 10% of shipped JS bytes; and
  no shipped JS module may carry a top-level effect (global write, listener, DOM touch, evaluation-time
  call) while `sideEffects` declares only CSS. `enUS` joined its runtime-export contract list.

### Deprecated

Eight renames are registered in `scripts/deprecations.mjs` — the single source of truth for the ledger,
the `@deprecated` markers and this section; `scripts/codemod.test.mjs` turns any drift between the three
into a red test. Six of them are **decided** and two are **blocked**, and the decided six split by whether
the *replacement* name already ships, because that is what makes a rename applicable:

| Ledger id | Scope | Old | New | Removal | `--write` today |
| --- | --- | --- | --- | --- | --- |
| `G1-3-tag-on-visible-change` | `SoTag` | `onVisibleChange` | `onOpenChange` | 1.0.0 | applies (`announced`) |
| `G1-3-tag-visible` | `SoTag` | `visible` | `open` | 1.0.0 | refuses, prerelease |
| `G1-3-tag-default-visible` | `SoTag` | `defaultVisible` | `defaultOpen` | 1.0.0 | refuses, prerelease |
| `G1-4-tab-item-title` | `SoTabItem` (`items`) | `title` | `label` | 1.0.0 | refuses, prerelease |
| `G1-4-step-item-title` | `SoStepItem` (`items`) | `title` | `label` | 1.0.0 | refuses, prerelease |
| `G1-4-breadcrumb-item-title` | `SoBreadcrumbItem` (`items`) | `title` | `label` | 1.0.0 | refuses, prerelease |

`announced-prerelease` is the tier this release adds (0.3.0 review: *the codemod ran ahead of the rename*).
`visible → open` is announced, but `SoTagProps` has no `open` yet, so applying that rewrite produces code
that keeps running and quietly stops working: `open` reaches the `<span>` through the attribute spread and
the visibility logic still reads `visible`, i.e. `<SoTag open={false}>` never closes. A preview reports
those sites (marked *prerelease*), `--write` refuses them and exits 1. Only `onVisibleChange` carries an
`@deprecated` tag — its replacement (`onOpenChange`) already ships as a working alias in `0.2.x`, so IDEs
strike it and the rewrite is safe; `src/components/SoTag.tsx` says so at the declaration, and
`src/codemod-prerelease-hazard.test.tsx` locks the hazard (spread `open` / `defaultOpen` stay inert, which
is the red that forces the ledger to be promoted in 0.4.0).

Two further rows are registered as `blocked`, not deprecated, because their interfaces already accept
**both** names and no precedence rule has been decided: `SoCollapseItem.title` / `.label` and
`SoTimelineItem.title` / `.label`. `scripts/codemod.mjs` refuses them by name
(`--only=G1-4-collapse-item-title` exits 1 rather than quietly rewriting one of the pair) — deciding who
wins is a product call, not a tool's.

Apply the rename that is safe today, and preview the rest:

```bash
node scripts/codemod.mjs --list
node scripts/codemod.mjs src playground                                  # preview every decided rename
node scripts/codemod.mjs --only=G1-3-tag-on-visible-change --write src   # apply the announced one
```

`--only=G1-3-tag-visible --write` — the command this section used to advertise — now exits 1 with
`status 'announced-prerelease' … 'open' is not published yet` and leaves the target byte-identical; a bare
`--write` applies the announced rules, prints a `HELD` line for every refused site, and exits 1 so a script
cannot read a partial migration as a finished one. Directory scans now skip `*.before.tsx` / `*.orig` /
`*~` backups, which the previous run rewrote and counted as consumer files.

The tool is deliberately narrow, and says so in its output: it rewrites JSX attribute names inside the
named component's opening tag, and object-literal keys inside an inline `items={[ … ]}` array. It skips
(and reports as *needs review*) a tag that carries both names, a tag with a `{...props}` spread, a
variable or `.map()` result passed to `items`, a nested object's key, and a shorthand key. Previewing it
over this repository reports **54** sites in 9 files (87 files scanned) — 4 `visible`, 3 `onVisibleChange`
and 47 item `title` keys (12 tab / 21 step / 14 breadcrumb) — with `defaultVisible` at 0 because nothing
here passes it, and 0 review lines because every `items` in this tree is an inline literal (the refusal
paths are exercised by fixtures in `scripts/codemod.test.mjs`). The preview also states what it left out:
`2 blocked rule(s) excluded — handle by hand`, plus the 5 prerelease ids whose replacement names are not
published. That scan is a preview only: this release never runs `--write` against its own sources.
Per-entry line numbers are exact under
`--only=<id>`; the aggregate pass re-reads the rewritten bytes, so its reported lines can drift by the
length of an earlier rename.

### Fixed

- **A `SoDropdown` trigger with string children painted the browser's outside-the-box focus ring.**
  *Symptom*: tabbing to `<SoDropdown>触发</SoDropdown>` showed a UA highlight ring outside the element, the
  one shape the all-inner ruling forbids. *Mechanism*: that branch renders a bare
  `<span role="button" tabIndex={0}>` with **no class name**, and every focus carrier in `src/styles/styles.css`
  matches by class — the carrier group simply never reached it, so no author declaration applied.
  *Fix*: the span gets `className="so-dropdown__trigger"` (`src/components/SoDropdown.tsx:281`) and
  `.so-dropdown__trigger:focus-visible` joins the **existing** carrier group (`styles.css:107`, inside the
  selector list at `:91-113`) instead of getting a copy of the declaration block — so the `outline-offset:`
  declaration census stays at 12, all `-2px`. *Counterfactuals*: deleting the selector turns
  `src/interactions.test.tsx:123`-style membership assertions red; deleting the class turns the component-side
  render gate red (`lib-owned trigger span carries no focus-carrier class: expected null not to be null`);
  writing a *separate* rule instead of joining the group turns the shared-declaration gate red
  (`expected [ Array(13) ] to have a length of 12 but got 13`); merging a library class into the
  `cloneElement` branch turns the host-boundary gate red. *Pixel leg* (real `Input.dispatchKeyEvent` Tab,
  never `el.focus()`, dpr 2, 6/6 modes): computed `solid 2px / -2px`, 1,040 new in-box pixels in the mode's
  `--so-color-focus`, **0 outside the box and 0 beyond it**, against `before` legs that read `auto 1px / 0px`
  with 108–578 pixels beyond the box in every mode (GAPS §9.10 表①, 192 screenshots in `D:/tmp/b-bucket/shots/`).
- **The invalid-state focus band was its own border colour, so focusing an invalid control changed only
  thickness.** *Symptom*: on `.so-control--invalid` / `.so-textarea--invalid`, the 2px inner band was
  indistinguishable from the control's 1px danger border — the A′-F1 shape (ratio exactly 1.00, 6/6 modes) the
  ruling rejected. *Mechanism*: `styles.css` overrode `outline-color: var(--so-color-danger)` on those two
  rules while the same element's resting `border-color` is that very token, and an inset band lands on the
  border's own pixels. *Fix*: those two rules now reuse the existing derived band
  `--so-color-focus-on-accent` — no third band-colour token and no existing token value changed. *Why this
  colour*: the obvious alternative (drop the override so the band falls back to `--so-color-focus`) measured
  only **1.02–1.96** against the control's own danger border in `g4-candidates.mjs` — different hue, near-equal
  luminance — i.e. it keeps the same defect. The chosen token reads band-vs-own-border **2.10–2.53**,
  band-vs-own-fill ≥ **2.05**, band-vs-page ≥ **3.39**, which passes the existing `BAND_ON_NEIGHBOUR = 2`
  yardstick; the light theme blocks define it as `#000000` (not white), so the "white band on a light input"
  worry that ranked this option second is inverted in this palette set. *Cost, stated*: while an invalid control
  is focused, its edge no longer reads danger — the error state stays carried by the danger border,
  `aria-invalid` and the message text. *Gates*: three independent layers — a spelling lock, a new
  **structural** assertion that a focus rule's `outline-color` token name must differ from the `border-color`
  token name of the same element (`src/contrast.test.ts:272`, `src/interactions.test.tsx:170-174`), and the
  numeric band; re-injecting `danger` turns the first two red. One existing assertion was rewritten for this
  (it pinned the defective spelling): `interactions.test.tsx:163` `toContain('outline-color: var(--so-color-danger);')`
  → `:167-168` `toContain('outline-color: var(--so-color-focus-on-accent);')` plus a `not.toContain('danger')`
  companion.

- **`npm run bundle:check` could not take a reading on Node 18, and CI is what found it.** The gate pulled
  Vite's `build` as a named export of a dynamic `import()` — `const { build: viteBuild } = await import(...)`.
  `require.resolve('vite')` lands on the ESM entry on Node 22+, but on Node 18 it lands on
  `node_modules/vite/index.cjs` (Vite's own "The CJS build of Vite's Node API is deprecated" warning is the
  signal), and a dynamic `import()` of a CJS module only exposes named exports that `cjs-module-lexer`
  detects statically — for this build it detects `default` and `defineConfig`, not `build`. So
  `viteBuild` was `undefined`, the three `vite.*` rows printed `no output`, the step failed with
  `viteBuild is not a function`, and everything after it (`Package check`, `Peer contract`) was **skipped**
  rather than executed. That is CI run `49060591684` on `19733cf`: the `node: 18` leg failed at step 10 of
  15, the `node: 22` leg green through step 12 (`Peer contract`). (Each job lists 15 rows once it has
  completed — the post-job rows are numbered 23–25; a step table read before completion shows 13.)
  `Typecheck playground` — the other step
  this release added — passed on both legs. Step tables: `D:/tmp/n18fix/steps.txt`. Since `engines.node`
  advertises `>=18`, the leg that broke was
  the supported floor — and no local run had ever seen it, because this machine is on Node 24.
- The gate now takes the namespace and falls back (`viteNamespace.build ?? viteNamespace.default?.build`),
  and if the call shape is *still* missing it fails before bundling, naming the engine and what it resolved:
  `vite build API is undefined on node v18.20.8 (resolved: …\vite\index.cjs) — namespace keys: default, defineConfig`.
  An engine difference may be red; it may not be "no reading". Two locks were added so a missing reading
  cannot pass: all six cells must carry a byte count (`vite.barrel produced no artifact on node v24.21.0`),
  independent of the `catch` that currently records it, and the header line prints `node <version>` first,
  because two engines' byte counts are only comparable if the engine is named. Both locks have red
  counterfactuals: delete the fallback and the gate fails on node@18 with that namespace-keys line
  (`D:/tmp/n18fix/counterfactual.txt`); keep the fallback but suppress the `statSync` reading, leaving every
  build successful, and the gate still fails on three `produced no artifact` lines
  (`D:/tmp/n18fix/counterfactual2.txt`). `engines.node` and the CI matrix were deliberately left alone — the
  matrix row was the only thing that had caught this.
- Nothing shipped moves. This is a `scripts/` defect with no runtime, type or CSS consequence, and the
  readings converge across engines: on node `v18.20.8` and node `v24.21.0` the gate prints the identical
  table — SoButton-only **1,141 B** (esbuild) / **1,837 B** (rollup) on both the barrel and the subpath leg,
  `esbuild.all` 154,546 B, `vite.all` 234,951 B, 39/39 subpaths through Node's own exports resolver, rc=0
  (`D:/tmp/n18fix/node18.log` vs `node24.log`; `diff` shows the node version line and Vite's CJS notice as
  the only differences). 〔Qualified 2026-12-13, release commit〕 Those two aggregate figures are the readings
  **of this gate-fix commit**, not of the shipped tree: the all-inner CSS round moved them to 154,780 /
  235,221 B (below) and the B 桶 fix to **154,813 / 235,302 B** (`shipped JS` 243,688 B). The per-component
  budget figures quoted above — 1,141 B / 1,837 B and 39/39 subpaths — are unchanged by both CSS rounds, and
  the two engines still print the identical table (`npx --yes node@18 scripts/check-tree-shaking.mjs` re-run
  on v18.20.8 at the release commit).
- **`.so-button--primary` painted no keyboard focus indicator in four of the six shipped theme modes.** The
  band was a `box-shadow` (`outline: none` + `box-shadow: var(--so-focus-ring)`), and two theme blocks write
  their own resting button shadow at higher specificity — `html[data-theme-style='ironcore'] .so-button--primary`
  (`styles.css:286-291`) and its `daylight` twin (`styles.css:324-328`) are (0,2,1) against the focus group's
  (0,2,0) — so the (0,2,0) `box-shadow` never applied. Measured on `ironcore:dark` before the change: idle and
  keyboard reads are byte-equal (`box-shadow: rgba(0, 0, 0, 0.45) 0px 2px 6px 0px, …`, `outline-style: none`),
  i.e. Tab to a primary button and nothing moves on screen
  (`D:/tmp/focus-ring/shots/base__ironcore-dark__button__kbd.png`). `nexus` carries no such override, which is
  why the hole was invisible on the default skin. After the carrier swap the property is `outline`, which those
  theme rules do not touch, and the band is inside the box: the same landing now reads
  `outline: solid 2px rgb(255, 255, 255)` at `outline-offset: -2px` in `ironcore:dark` — the accent-filled
  state recolours the band to `--so-color-focus-on-accent` instead of pushing it outward, so the button keeps
  a colour change rather than only a thickness change (measured inside-frame delta 1,499 px against the
  pre-swap 0 px, and 52 px for the intermediate same-colour band; `D:/tmp/focus-ring2/out/emph3.txt`).
  Sites with no indicator go 4 → 0 over the 37 inventory entries the Tab ring actually reaches (35 of them;
  the 2 non-landing entries are the `<input type="hidden">` value carriers inside `SoSelect` / `SoDatePicker`,
  which HTML makes unfocusable — their sibling triggers are both measured). Legs `before` / `prev` / `now`
  (`a699876` / the intermediate round / this tree) come from `D:/tmp/focus-ring2/probe3.mjs`, and
  `readings3/*.json` holds the per-landing computed-style transcripts. This is the one defect class the
  previous test suite could not see — see the replaced assertions in GAPS §9.8 and §9.9.
- **An accent-filled landing painted a focus band in its own fill colour, so keyboard focus moved only the
  stroke width** (acceptance finding A′-F1). `--so-color-focus` is byte-identical to `--so-color-primary` in
  every theme block, so a band drawn inside an accent surface had no colour neighbour to differ from: on
  `ironcore:dark` the primary button's inside-frame delta was 52 px of `rgb(240, 160, 48)` — the fill colour
  itself — and `checkbox-checked` moved 16 px. Each theme block now also ships a derived
  `--so-color-focus-on-accent` (`tokens.css:29 / :86 / :128 / :174 / :207`, carried into the generated
  `src/preset-tokens.ts`), and the ten accent-state selectors at `styles.css:129-138` read it
  (`:139`). The same button then paints `rgb(255, 255, 255)` with a 1,499 px inside-frame delta, and the
  band/page adjacency is 17.40 / 18.51 / 19.18 / 19.53 in the ink-on-ink themes and 3.39 in `nexus:dark`
  (worst emphasis landing per mode, `D:/tmp/focus-ring2/out/sum-now.txt`). `src/contrast.test.ts:230`
  gates the collapse three ways per preset — the derived token must differ from `--so-color-focus`, sit at
  ≥ 2:1 against it, and stay at ≥ 3:1 against `--so-color-bg-page`; injecting the collapse back goes red in
  both the authored sheet and the generated table (`D:/tmp/focus-ring2/inject3.mjs`, legs I-3a / I-3b).
- **`.so-textarea--invalid` lost the error-coloured band to a later shorthand** (acceptance finding A′-F2).
  `.so-textarea:focus-within` (`:525-528`) is the same (0,2,0) as the invalid rule and restates the `outline`
  shorthand, which resets `outline-color`; source order made it win, so all six modes read the focus colour
  instead of `--so-color-danger` on an invalid textarea. Both invalid paths are now compound-class (0,3,0)
  rules written separately (`styles.css:118-121`), which removes the dependence on source order, and
  `src/interactions.test.tsx` asserts the two paths independently rather than as one group. Measured:
  `control-invalid` and `textarea-invalid` both compute to the danger value in 6/6 modes (stroke/danger =
  1.00, i.e. an exact colour match — `D:/tmp/focus-ring2/out/tables-now.txt` 表③), and re-injecting the
  shorthand spelling on the textarea path alone turns that assertion red (leg I-2).

### Breaking changes

**The shipped stylesheets are now cascade layers.** `src/styles/tokens.css` is one
`@layer so-tokens` block; `src/styles/styles.css` splits into `@layer so-base` (the five page-level
resets gated on `html[data-so-theme]`, `styles.css:10-41`) and `@layer so-components` (every `.so-*`
rule, the `@keyframes`, the three `@media` blocks — 508 rules by CSSOM count). Both sheets open with
`@layer so-tokens, so-base, so-components;` **before** their `@import`, because a layer's rank is fixed
by the first time the cascade graph meets its name: without the statement the order belongs to whoever
imports first. Measured on a real page — `D:/tmp/layer/probe/rank-lab-a.html` (no order statement, the
`@import` alone) resolves a competing token override to `rgb(1, 1, 1)`, `rank-lab-b.html` (with it) to
`rgb(2, 2, 2)`.

The CSS diff itself is 14 inserted lines and 3 dropped `!important` flags: `styles.css` 3,549 → 3,563
lines / 71,253 → 72,343 B, `tokens.css` 205 → 211 lines / 8,671 → 9,040 B. No selector was rewritten, no
rule moved between blocks, nothing was re-indented, so `dist/styles.css` stays byte-identical to its
source (`md5 751fa84e…`) and line-wise comparable. The two stylesheets add 1,459 B to the tarball
(657,569 → 659,028 B unpacked); the current `pack:check` reading, at the end of this section, also carries
this file's own growth.

〔Addendum 2026-12-13, focus round〕 Those numbers are a pre-change snapshot of this same tree: the
focus-carrier round below re-measures `styles.css` to 3,573 lines / 73,123 B / `md5 910ad363…` (+13 −4
lines, +780 B, 12 hunks), while `tokens.css` stays at 211 lines / 9,040 B / `md5 c66b1f13…` — re-read, not
assumed. `dist/*.css` is still byte-identical to its source after a rebuild.

〔Addendum 2026-12-13, all-inner round〕 The paragraph above is a snapshot of the intermediate round, not of
this tree. The all-inner round measures `styles.css` at **3,598 lines / 75,117 B / `md5 2c86b717…`**
(+25 lines / +1,994 B over `910ad363…`; +35 lines / +2,774 B over the `a699876` baseline `751fa84e…`, all of
it inside one hunk `@@ -96,22 +96,47 @@`), `tokens.css` at **221 lines / 9,893 B / `md5 8d06efc3…`** (6 hunks,
+11 −1: five `--so-color-focus-on-accent` definitions plus their comments and one corrected anchor), and the
regenerated `src/preset-tokens.ts` at 330 lines / 15,862 B / `md5 b1d05c7b…` (6 modes × 52 tokens, from 51).
`dist/**` is rebuilt from these and stays byte-identical to its source. The last edit of the round is a
comment reword at `styles.css:125` (+28 B over an intermediate `75,089 B / 6d15b1c7…` read, which is what the
evidence legs were taken on): stripping every `/* … */` block and running the two files through
`diff` shows 60,309 stripped chars on both sides and one changed comment line, i.e. no declaration moved.

What a consumer actually feels — each leg measured in Chrome/150.0.7871.250 against a host page that
declares its own unlayered rules *after* the library (`D:/tmp/layer/readings/compare.md`, 6,966
computed-style paths over 3 themes × light/dark; jsdom cannot parse `@layer` at all, so it proves none
of this):

1. **Unlayered host CSS now beats library CSS at any specificity.** This is the point of the exercise,
   and it is a behaviour change. `html[data-so-theme] body { margin: 0 }` used to win on specificity
   (0,2,1) against a host's `body { margin: 24px }`; it now loses: `body` margin-top `0px → 24px` in all
   six variants, `font-family` `"HarmonyOS Sans SC", … → "Host Sans", Helvetica, sans-serif`, and
   `background` `rgb(26, 26, 26) → rgb(250, 250, 250)`. The compound-selector case is the clearest: a
   host rule written as `.so-button--primary { color: … }` (0,1,0) used to lose to the library's
   `.so-button.so-button--primary.so-button--default` (0,2,0) — in `ironcore/dark` the computed colour was
   `rgb(26, 26, 26)`, in `ironcore/light` `rgb(255, 255, 255)`; both now compute to the host's
   `rgb(9, 99, 9)`.
2. **Hosts that already use `@layer` change rank, in both directions.** Before, the library was unlayered,
   so it outranked *every* layered host rule. Now both sides are layered and only the declared order
   matters. If your own layers were established before the library's sheet loads, SoForge now outranks
   them.
3. **`!important` inverts inside a layer — and this one can bite.** Layered `!important` beats *unlayered*
   `!important`. The library keeps exactly two `!important` declarations, both deliberate, in
   `@media (prefers-reduced-motion: reduce)` (`styles.css:3594-3595`: `animation: none !important`,
   `transition: none !important`), across 21 selectors — so the affected surface is `animation` and
   `transition` and nothing else. A host that today defeats that collapse with its own `!important` no
   longer wins: measured with `--force-prefers-reduced-motion`, `.so-button--primary`
   `animation-duration` was `9s` before the wrap and is `0s` after. The collapse stays; what the round
   added is the measured exit, in *Migration* below and in README → *Cascade layers, Tailwind, and host
   styles* (`D:/tmp/docs-final/rm-exit-readings-4legs.json`, `rm-exit-readings-http-12456.json`,
   `rm-exit-readings-http-78.json`, `rm-exit-readings-http-9.json`).
4. **Three `!important` flags are gone** (`.so-table__header-cell--utility` / `.so-table__cell--utility`
   `padding-right`/`padding-left`, `.so-table__expanded-cell` `padding`). Two of them existed to outrank
   the size variants `.so-table--small`/`--large`, which share (0,2,0) — the compound class
   `.so-table__cell.so-table__cell--utility` now wins by source order instead; the third had no competitor
   at all. Host `!important` overrides on those paddings therefore keep working: measured
   `padding-left` stayed `3px` (utility cell) and `2px` (expanded row) before *and* after. Restoring the
   three flags as a counterfactual flips them to the library's own `8px` / `16px`
   (`D:/tmp/layer/readings/after-imp-ironcore-dark.json`), which is why they stay removed.
5. **Browser floor.** An engine without `@layer` discards the whole block, i.e. all component styling, so
   Chrome/Edge 99, Safari 15.4 and Firefox 97 become the declared support floor. `package.json`
   browserslist (chrome/edge ≥111, safari ≥16.2, firefox ≥113) is already above it;
   `src/css-layer-support.test.ts` now fails the build if the config ever drifts below it. See *Added*.

Migration:

- **You relied on `@layer` to outrank us** (your layers lost to the previously-unlayered library): either
  write the overriding rule unlayered, or name the library's layers in your own order statement and put
  yours last — `@layer so-tokens, so-base, so-components, my-overrides;` (or prepend the three names to an
  existing statement). Verified on both legs: an unlayered host rule wins over the layered library at any
  specificity (cases *a* and *i* of `D:/tmp/layer/probe/cascade-lab.html`, 11/11 read as the spec says),
  and a host `@layer` ranked after the library's three wins over both library layers (case *j*: the host's
  `rgb(131, 131, 131)` beats `so-components`' `rgb(14, 14, 14)` *and* `so-base`' `rgb(130, 130, 130)`). That ranking rule is for normal declarations only — under `!important` it inverts, which
  is what the reduced-motion bullet below walks through.
- **You use Tailwind v4, or any other layered framework**: the *load order of two files* decides the winner.
  Measured against a Tailwind-shaped pair of sheets: Tailwind parsed first → the contested element computes
  the library's `rgb(1, 1, 1)` / `padding: 20px` (our three layers got appended after `utilities`); this
  library first → the framework's `rgb(3, 3, 3)` / `4px`. One merged order statement makes it load-order
  independent (both legs then read `rgb(3, 3, 3)` / `4px`); the recipe and all four legs are in README →
  *Cascade layers, Tailwind, and host styles* (`D:/tmp/layer/probe/tailwind-lab.html`,
  `D:/tmp/layer/readings/tailwind-lab.json`).
- **You just want to keep overriding us**: do nothing — unlayered host rules now win for free, and with
  higher reliability than specificity games. `!important` is not needed on either side.
- **You own the reduced-motion behaviour**: the collapse is kept, by decision — a library's still-state is
  not something a host stylesheet should be able to switch off. Its one exit is narrower than the first
  bullet above, because the `!important` pass runs layers *earliest-first*: ranking your layer last is
  precisely what loses here. Nine legs read against the shipped `dist/styles.css`, each twice (with and
  without `--force-prefers-reduced-motion`, Chrome headless, `D:/tmp/docs-final/`): unlayered normal
  declaration, unlayered `!important`, a host layer ranked after `so-components`, a rule written *into*
  `@layer so-components` at doubled specificity (0,2,0), the same at the library's own (0,1,0), that
  same-layer rule re-run with the host sheet inserted *before* the library `<link>`, and a non-layered
  `!important` also inserted before it — every one of them stays `animation: none / 0s`. A declaration
  wrapped in `@media (prefers-reduced-motion: no-preference)` — which is what this bullet used to suggest —
  never matches in that state at all, which the same lab shows with a co-located `outline` probe
  (`outline-style` stays `none`, so it is not a suppressed win). The leg that moves is a layer ranked
  *first*, named by a statement the page reads before our own:

  ```css
  @layer lvfirst, so-tokens, so-base, so-components;
  @layer lvfirst { .so-spinner { animation: my-spin 9s linear infinite !important; } }
  ```

  It computes `animation-name: lvspin` / `animation-duration: 9s` under forced reduce. Readings:
  `rm-exit-readings-4legs.json` (e1–e4, `file://`), `rm-exit-readings-http-12456.json` (e1/e2/e4/e5/e6,
  plus the CSSOM layer lists over `http://127.0.0.1:5188`), `rm-exit-readings-http-78.json` (e7/e8, the
  host-sheet-before-library pair), `rm-exit-readings-http-9.json` (e9, the `no-preference` probe).
- **You use Tailwind's preflight and no order statement**: the load-order coin lands on the reset as well,
  not only on utilities — `@layer base` is appended behind `so-components` too, so preflight's
  `*, *::before, *::after { padding: 0; margin: 0 }` overrides component spacing. Measured:
  `.so-table__cell` `16px / 12px → 0px / 0px` and `.so-button` `16px / 0px → 0px / 0px`, both restored by the
  merged statement of the second bullet (`D:/tmp/docs-final/preflight-readings.json`, legs
  `plain` / `preflight` / `combined`).
- **You `@import` our sheet from a stylesheet that carries its own `@layer { … }` block**: the block is a
  style rule, and a style rule before `@import` invalidates it — so the library contributes *nothing*, which
  is a worse failure than a lost property. Vite emits 84 B of CSS on this leg (108 B on the acceptance bar's
  host sheet), prints `[vite:css][postcss] @import must precede all other statements (besides @charset or
  empty @layer)` and still finishes the build; a browser drops the import and renders the UA baseline. This
  is not caused by the wrapping, but the wrapping is what makes hosts write `@layer` blocks near an
  `@import`. Load via `<link>` or `import 'soforge-design/styles.css'` instead; measurements and both safe
  paths in README → *Cascade layers, Tailwind, and host styles* (`D:/tmp/docs-final/vite-legs.json`,
  `import-order-readings.json`).
- **You read the library's cascade position off sheet order** (e.g. a build step that appends
  `dist/styles.css` last to win): that lever is gone for the two reset rules and for every component rule;
  the reset half is exactly what `so-base` exists to be replaced by.

**Focus indicators changed carrier — `box-shadow` → an inner `outline` — and no band paints outside the
element box. `--so-focus-ring` now drives nothing.**
The twelve rules that painted focus used to read `outline: none; box-shadow: var(--so-focus-ring)`: the
nine-selector group at this file's `:91-102`, then `.so-textarea:focus-within`, `.so-tag__close`,
`.so-card--interactive`, `.so-table__expand`, `.so-radio__native:focus-visible + .so-radio__control`,
`.so-breadcrumb__link`, `.so-timeline__button` and the three `position: relative; z-index: 1` triggers
`.so-segmented__option`, `.so-menu__trigger`, `.so-collapse__trigger`. Every one of them, plus the
`.so-table__row:focus-visible` precedent, now paints a 2px `outline` **inside** its own border box
(`outline-offset: -2px`): the group is 16 selectors at `styles.css:91-112` — the original nine plus
`.so-control__clear`, `.so-date-picker__day`, `.so-option`, `.so-dropdown__item`, `.so-mobile-nav__item`,
`.so-table__sort` and `.so-tabs__panel`, which had no library carrier at all and showed the UA ring, a ring
that sits outside the border box while its computed `outline-offset` still reads `0px` — and the eleven
per-component carriers are `:525-528`, `:1231-1234`, `:1440-1443`, `:1503-1507`, `:2496-2499`, `:2590-2593`,
`:2671-2676`, `:2759-2762`, `:2991-2994`, `:3109-3114`, `:3298-3303`. Two later rules carry the colour
exceptions — invalid controls switch the band to `--so-color-danger` (`:114-121`, because the inner band sits
on the 2px border position and would otherwise hide the error edge), and accent-filled states switch it to
`--so-color-focus-on-accent` (`:123-140`, because a band in its own fill colour is only a thickness change) —
and the card keeps its elevation shadow on its own line (`:1506`). Two blocks are gone: the
`.so-select__trigger:focus-visible { outline: none }` rule (this file's pre-change `:549-551`), inert while
the carrier was `box-shadow` and a silent zero-indicator on the select trigger — 6/6 modes — once it was not,
and the intermediate round's `outline-offset: 2px` button push, revoked by adjudication: an outward band is
exactly the "extra frame around the control" this swap exists to remove. The negative readings are the point
of the round — 12 `outline-offset` declarations, **all `-2px`, 0 positive**; 0 `outline: none`; 0
`var(--so-focus-ring)` consumers; 0 separated two-stop rings of the `0 0 0 Npx` form; and 0 landings whose
computed `outline-style` is `auto` (9 in the pre-change tree), measured over 35 Tab landings × 6 theme modes
(`D:/tmp/focus-ring2/out/census.txt`).

1. **`--so-focus-ring` has no consumer left in the library.** 0 declarations read it (`src/styles/styles.css`
   and `dist/styles.css` alike) while all four definitions still ship in `tokens.css` (`:52`, `:105`, `:148`,
   `:219`). A host that overrode that token to recolour, tighten or switch off the ring now sees no effect at
   all; the live knobs are `--so-color-focus`, plus the new `--so-color-focus-on-accent` for accent-filled
   states and `--so-color-danger` for invalid ones. Side effect worth having: the card rule used to chain
   `box-shadow: var(--so-focus-ring), var(--so-shadow-card-hover)` in one comma list, so the most intuitive
   host spelling `--so-focus-ring: none` invalidated the *whole* declaration and dropped the hover elevation
   with it (`D:/tmp/focus-ring/readings/ringnone__*.json`), leaving `0 0 0 0 transparent` as the only safe
   spelling (`readings/ringclear__*.json`). That trap is gone with the carrier.
2. **The geometry moved everywhere, and the colour moved on exactly the two groups that needed it.** The old
   band was a page-coloured 2px gap plus a 2px ring drawn *outside* the control — the "extra frame around the
   field" — and it is gone: every carrier now uses `outline-offset: -2px`, and the 9 landings that had been
   showing a UA `outline-style: auto` ring outside their box now read `solid` / `-2px` like the rest. Default
   landings still take `--so-color-focus`, so README's contrast table is unchanged for them. What is new is
   that a host that overrides `colors.primary` does *not* move the accent-state band, because
   `src/theme-config.ts:156` derives `--so-color-focus` from the primary while `--so-color-focus-on-accent`
   keeps the preset's neutral — override that token (or `colors.focus` plus `tokens`) if the preset neutral
   collides with your own accent. Worst WCAG 2.4.11 adjacency among the 35 measured landings, read against
   the *rendered* neighbour rather than a token, is **3.00–3.39 on the page side in `nexus:dark`** (its accent
   is near-white, so the band was tuned to a mid-tone violet-grey) and **1.76–2.89 on the fill side** for
   gradient-filled buttons; the arithmetic ceiling for a single-colour inner band (`D:/tmp/focus-ring2/bound.mjs`)
   is 2.87 / 2.85 / 2.89 in `ironcore:dark`, `nexus:light` and `daylight`, so a band that clears 3:1 on *both*
   neighbours is not reachable there for any colour — those themes keep the ≥ 3:1 leg on the page side, which is
   where the ring is looked for, and accept a sub-3 step against their own fill. Pre-change legs measured the
   same way: 4 landings painted nothing at all (adjacency 1.00) and 25 carried a separated two-stop ring
   (`D:/tmp/focus-ring2/out/census.txt`, leg `before`, 25 two-stop rings and 9 `auto` rings per mode).
3. **Your own `box-shadow` on a control no longer competes with its focus state.** The hole in item *Fixed*
   was a specificity accident: any rule setting `box-shadow` on the focused element — the library's own theme
   blocks, or your `.so-control { box-shadow: … }` — erased the indicator. `outline` is a separate property,
   so a host that ships button/control shadows keeps focus visible for free.
4. **Restoring the old band costs one unlayered block, and no `!important`.** Per the layer round above, an
   unlayered host declaration outranks every layer at any specificity, so a host block restating the selector
   list with `{ outline: none; box-shadow: var(--so-focus-ring) }` — bare `.so-control:focus-within`, (0,1,0),
   no `html[…]` qualifier, no `!important` — brings the double ring back verbatim: measured on the
   intermediate landing, the host leg recomputes to `outline-style: none` with
   `box-shadow: rgb(26, 26, 26) 0px 0px 0px 2px, rgb(240, 160, 48) 0px 0px 0px 4px` in `ironcore:dark` and
   `rgb(255, 255, 255) 0px 0px 0px 2px, rgb(21, 94, 117) 0px 0px 0px 4px` in `daylight:light`, strings
   identical to the pre-change library's own output, card chain included
   (`D:/tmp/focus-ring/readings/libLandHost__*.json` vs `readings/base__*.json`). That leg was **not re-run** on
   this round's tree — the mechanism it depends on (unlayered beats layered) is untouched, and the carriers it
   overrides are the same declarations, now 16 selectors in the group instead of 9 — so treat the byte-for-byte
   string match as the intermediate round's reading. It also outranks the theme block that caused the button
   hole, so the restored band shows on a primary button too. The cost is the selector list: the old band lived
   in twelve places, and a host that wants the accent and invalid states restored has to restate those two
   groups (`styles.css:114-121`, `:123-140`) as well.
5. **`forced-colors` is still unaddressed and this round does not change that** — `@media (forced-colors:
   active)` remains 0 occurrences (`docs/RELEASE-GAPS.md` G2-1). Moving to `outline` neither fixes nor worsens
   it: a forced-colors pass discards `box-shadow` (the old design lost both rings) and paints `outline` in the
   system highlight colour, so the new carrier is the better starting point, but no leg of this round reads
   that mode.
6. **The shipped tests now gate the geometry, not the token name.** `src/interactions.test.tsx` used to assert
   that a rule did not contain `outline: 2px solid var(--ui-color-focus-ring)` / `--so-color-focus-ring`;
   neither name appears anywhere in `src/**`, so the loop was true before this change and true after it. The
   intermediate round replaced it with three carrier assertions; this round replaces those with one test,
   `keeps every focus band inside the element box` (`src/interactions.test.tsx:122`), whose six rounds each fail
   for their own reason: 12 `outline-offset` declarations and none of them positive (`:145-147`), no
   separated `0 0 0 Npx` ring and no `var(--so-focus-ring)` consumer while the four token definitions still
   ship (`:152-154`), both invalid paths recoloured independently and with higher specificity than the
   shorthand rule that ate them (`:159-169`), the ten accent segments plus five distinct derived-token
   definitions (`:171-191`), the seven previously-uncarried parts present in the carrier group (`:193-210`),
   and the hidden-native-host reading explained by `opacity: 0` / `clip-path: inset(50%)` / `outline: 0`
   instead of asserted as a tautology (`:212-219`). Four reverse injections turn that test red — a `+2px`
   offset, the textarea shorthand, a two-stop ring, and deleting `.so-tabs__panel` from the group — and two
   more turn `src/preset-tokens.test.ts` and `src/contrast.test.ts` red for the same-colour collapse (authored
   sheet vs generated table), all run against a copy of the tree and verified back to the same `md5` after
   each round (`D:/tmp/focus-ring2/inject3.mjs`, logs in `D:/tmp/focus-ring2/inject-out/`). The contrast gate
   is new: `keeps the accent-state focus band off its own fill and off the page background`
   (`src/contrast.test.ts:230`) reads the derived token out of `PRESET_TOKENS` per preset.
   `src/style-scope.test.ts` moves its selector census 658/650 → **673/665** (+15 segments: seven new group
   members, ten accent-state segments, minus the two in the revoked button-push rule),
   and `src/css-layer-support.test.ts` keeps its layer assertions on the new rules. Suite totals move
   36 files / 433 tests → **36 files / 435 tests** (one test per new gate).

The stylesheet diff for this round, against `a699876`: **12 hunks / +62 −27 lines** in
`src/styles/styles.css` (3,563 → 3,598 lines, 72,343 → 75,117 B, `md5 751fa84e…` → `2c86b717…`) and **6 hunks /
+11 −1** in `src/styles/tokens.css` (211 → 221 lines, 9,040 → 9,893 B, `md5 c66b1f13…` → `8d06efc3…`) — the
five `--so-color-focus-on-accent` definitions, their comments, and one stale anchor correction. That new token
is the whole token-side change: no existing token value moved, none was renamed or deleted, and
`--so-focus-ring` keeps its four definitions as the registered cleanup item. `src/preset-tokens.ts` is
regenerated, not hand-edited (`md5 536aec74…` → `b1d05c7b…`, 330 lines, 6 modes × 52 tokens), and
`dist/**` is byte-identical to source after `npm run build`. No hand-written `.ts` / `.tsx` runtime file
moves — but `src/preset-tokens.ts` *is* generated JS, and it ships, so the aggregate bundle figures move with
it: `bundle:check` keeps the single-component readings identical (SoButton-only **1,141 B** esbuild /
**1,837 B** rollup, 39/39 subpaths) while `esbuild.all` goes 154,546 → **154,780 B** and `vite.all`
234,951 → **235,221 B** (+234 / +270 B, the extra token in 6 presets). The only hand-edited JS-side files are
`src/*.test.*`, plus two pack-reading comments in `scripts/check-package.mjs:63-64` and `vite.config.ts:34` —
neither file ships, and both edits were digit-for-digit substitutions of equal width (16,193 B and 2,891 B
before and after).

The two behaviour-adjacent changes *Deprecated* already covered stay in place: overlay masks carry
`--so-overlay-step` instead of an inline absolute `z-index`, and the payload shape changed while the
public surface did not. The 0.4.0 renames remain scheduled behind the alias period.

### Known limitations and registered debt (0.3.0)

Every item carries a pointer and the reason it is booked rather than fixed here; none of them is a TODO.
G-4 and G-6 (the two that were fixable in the style/test layer) are **closed by this release** — see *Fixed*
and GAPS §9.10 — and the register keeps their slots so the numbering stays addressable.

- **G-1 / G-2 — arithmetic ceiling, not an implementation defect.** A single same-colour inner band cannot
  reach 3:1 against both its own fill and the page background: the bounds are `ironcore:dark` 2.87,
  `nexus:light` 2.85, `daylight` 2.89. This release puts the ≥3 side on the page background (all three read
  ≥ 13.2 there) and accepts 1.76–2.89 against the control's own fill. Reaching both needs a double band or a
  different accent scheme, which is a skin-identity change and therefore needs a product ruling
  (GAPS §9.9 表⑤/⑥).
- **G-3 — one side of `.so-switch` is unproven in pixels.** With `border-radius: 999px`, the capsule's
  left-edge midline reads no band colour in 6/6 modes, so three of the four perimeter sides are pixel-proven
  and the fourth rests on the declaration (GAPS §9.9).
- **G-5 — band equals the part's own focus border colour on five small targets.** `.so-control__clear`,
  `.so-tag__close`, `.so-table__sort`, `.so-mobile-nav__item`, `.so-icon-button` read 1.02–1.33 band-vs-border,
  but their resting border is grey and the state change includes a colour change, so the damage is smaller
  than G-4's was. Fixing it properly means a per-part band colour, i.e. the token-surface question (GAPS §9.9).
- **G-7 — forced-colors is unverified on a real OS.** `@media (forced-colors: active)` has 0 occurrences in
  `src/**`; what exists is CDP-emulated readings (stroke survives, colours get replaced by the system
  palette). Booked to the a11y round with the rest of the forced-colors work (GAPS §9.9 未取证).
- **G-8 — overlay landing points were measured on replicated markup.** `.so-option`, `.so-dropdown__item`,
  `.so-date-picker__day` were probed through a hand-built DOM, and the equivalence to the real mounted
  product is argued, not separately proven (GAPS §9.9).
- **G-9 — `daylight:dark` is a mapping of a light-only skin.** `src/preset-tokens.test.ts:144` asserts that,
  so the six probe legs are really **5 independent reading groups** (GAPS §9.9).
- **G-10 — a custom `colors.primary` does not drive the derived band.** The resolver rewrites
  `--so-color-focus` only, so a preset neutral band can collide with a custom primary; the workaround is
  `tokens: { '--so-color-focus-on-accent': … }` (see *Upgrade in three steps* 3). The real fix changes the
  token-derivation rule in `src/theme-config.ts:156`, which is JS interface surface and not this release.
- **G-12 — one pack delta is not itemisable.** The +16,354 B step from the previous round cannot be
  recomputed file by file (its additive reading is 416 B and the intermediate document is no longer on
  disk). The *current* state is recomputable per file with `npm pack --dry-run --json`; only the
  against-the-previous-round attribution is missing (GAPS §9.9).
- **U-9 — a dead token still ships.** `--so-focus-ring` has 0 consumers in the library yet keeps 4
  definitions in `src/styles/tokens.css` and 6 in `src/preset-tokens.ts`, because deleting it is a `Removed`
  entry that moves the token surface. Scheduled for the 0.4.0 cleanup round.
- **Verification gap — the inner-only shape has no independent acceptance report.** The delegated acceptance
  leg did not deliver: `docs/test-report-0.3.0.md` still ends with the A′-round section (`:614-793`) and no
  all-inner or B 桶 section was ever written, and a command-line process census confirms nothing of that leg
  is still running. Every inner-band figure in this release therefore comes from the implementation leg and
  from the maintainer's own re-reads (CSS census, gate re-runs, CDP pixel legs), **not** from third-party
  re-verification. Re-verification is booked for 0.4.0 together with G-7 and the dpr 1/3 re-tests.
- **Forensic boundaries that were not crossed.** Sub-pixel rounding at dpr 1 and 3 (all readings are pinned
  at dpr 2), DevTools `matchedStyles`-panel-level provenance, and real touch input (GAPS §9.9 未取证).

### Provenance and tracking state (0.3.0 target)

- **Version sequence, said out loud.** `0.2.1` is committed and pushed (`3d4737d`) but was **never
  published**, and its load-bearing payload claim (all `dist/**` files byte-equal to the published `v0.2.0`)
  was voided by the packaging changes after `19733cf`. The registry sequence is therefore `0.2.0 → 0.3.0`
  and `0.2.1` never appears in the version list. `package.json` deliberately stayed on `0.2.1` until this
  commit so that neither Breaking change below could ship under a patch number.
- **B 桶 fix round (2026-12-13, Round 8) and what is certified where.** The two pre-release style-layer fixes
  are commit `50106fa` (fast-forward push `cd7dd90..50106fa`, 6 paths: `src/styles/styles.css`,
  `src/components/SoDropdown.tsx`, `src/interactions.test.tsx`, `src/contrast.test.ts`,
  `src/style-scope.test.ts`, `docs/API-ERGONOMICS-GAPS.md`; +238 / −23). Its CI run `49100899926`
  (event=push) is `completed / success` on **both** matrix legs — jobs `151038538006` (`node: 22`) and
  `151038538225` (`node: 18`), 15 listed rows each, every step `success` including step 05
  `Generated tokens are in sync with tokens.css`, 08 `Test`, 10 `Tree-shaking budget`, 11 `Package check`,
  12 `Peer contract` — so the `>=18` floor is machine-checked for this content, which the implementation leg
  had left open. Fingerprints after this round: `src/styles/styles.css` **3,599 lines / 75,214 B /
  `md5 c7a0901432ba9ab59ce11db8300e709e`** (+1 selector line / +97 B over the all-inner round's
  `2c86b717…`), `src/styles/tokens.css` unchanged at `8d06efc31d0788778d76c358884e2b40` and
  `src/preset-tokens.ts` unchanged at `b1d05c7baae5416f1d443be6a20d6aae` (regeneration prints an empty diff —
  **this round moves no token**), suite totals 36 files / **437 tests** (435 + one gate per fixed item),
  selector census `673/665` → **`674/666`**, `bundle:check` still 1,141 B / 1,837 B with
  `esbuild.all` 154,780 → **154,813 B** and `vite.all` 235,221 → **235,302 B** (barrel share now 3,776 B of
  **243,688 B**), and the pack reading below re-measured after these doc edits. What this round does **not**
  add: no new token, no changed token value, no new `!important`, no `@layer` restructuring. The +1 line makes
  every `styles.css:NNNN` citation above it stale by 1 at and after `:107` — the full map, including the
  reduced-motion pair `3594-3595` → **`3595-3596`** (block `3573-3598`), is in GAPS §9.10, so the round-7
  mapping quoted above is a historical snapshot rather than a current pointer.
- Written against the uncommitted working tree on top of `a699876` (`0.2.1` is `3d4737d`, the Node-18 gate fix
  is `a699876`, both pushed; `version` still reads `0.2.1`).
  〔Corrected 2026-12-13, all-inner round〕 This bullet opened "written against the uncommitted working tree
  on top of `3d4737d` … `docs/API-ERGONOMICS-GAPS.md` is still **untracked** (`??`), as are 17 `src/*` files
  and 4 `scripts/*` files (re-counted 2026-12-12)" — that re-count was overtaken by the release commits and
  became a false current-state claim. Re-run: `git status --short | grep '^??'` prints exactly one line,
  `?? docs/DOCSITE-PLAN.md` (the doc-site plan, untracked by design, and the reason a default clean-tree
  `pack:check` still refuses to pass); `docs/API-ERGONOMICS-GAPS.md` and every new `src/*` / `scripts/*` file
  are tracked and modified here — 14 tracked paths carry a diff in this worktree, 13 of them written by these
  CSS rounds; the 14th is `docs/test-report-0.3.0.md` (+181 / −0), the acceptance bar's artifact, which this
  bar edited 0 lines of (shared-worktree attribution comes from the diff's own content, not from the author
  field). The CI consequence stands: a release commit that
  omits a new test file breaks `npm test`, and `scripts/check-package.mjs` fails on a shipped component that
  has no `./components/*` entry.
- Gate evidence stays outside the repository, per this batch's rule that the tree gains no evidence
  files: `D:/tmp/gate-red-batch3.txt` holds the four injected-red legs (`sideEffects` back to `true`, a
  top-level token-table import in `src/utils.ts`, a deleted `./components/*` export, a padded
  `dist/index.js`), each followed by its restoration to rc=0 and an md5 equality check. `D:/tmp/b3-*.json`
  holds one `npm pack --dry-run --json` per flipped flag.
- The layer round's evidence, also outside the tree (`D:/tmp/layer/`): `segments.md` is the segmentation
  plan this round worked from, `gate-red.txt` the injected-leak red proof, `self-reference-fix.txt` the
  sandbox counterfactual, `readings/compare.md` the 6,966-path computed-style diff with its change
  tally, `readings/cascade-lab.json` / `readings/tailwind-lab.json` / `rank-lab-*.json` the browser-side
  cascade labs, and `probe/` the sampling host (`probe.html`, `host.css`, the three labs) plus the
  drivers `headless-legs.mjs`, `compare-readings.mjs`, `twlab.mjs`, `bundle-probe.mjs`, `serve.mjs`.
  Nothing from that directory is required to build, test or ship the package.
- The documentation round's evidence, same rule (outside the tree, `D:/tmp/docs-final/`): `rm-exit-lab.html`
  plus the drivers `rm-exit-legs.mjs` / `rm-exit-legs-56.mjs` / `rm-exit-http.mjs` and their four JSON
  readings are the nine reduced-motion exit legs; `preflight-lab.html` / `preflight-legs.mjs` /
  `preflight-readings.json` the Tailwind-preflight coverage; `vite-legs.mjs` / `vite-legs.txt` /
  `vite-legs.json` the three `vite build()` cases behind the `@import`-placement warning;
  `host-misplaced.css` / `host-first.css` / `import-*.html` / `import-order-legs.mjs` /
  `import-none-leg.mjs` the browser-side control pair for the same trap; `before-src-scripts.md5` the
  101-file manifest that holds this round to documentation-only changes.
- The two focus rounds' evidence, same rule (outside the tree): `D:/tmp/focus-ring/` is the carrier round
  (`anchor-map.mjs`, the `readings/ringnone__*.json` host-override legs, `shots/base__*`), `D:/tmp/focus-ring2/`
  the all-inner round — `probe3.mjs` drives the three-leg pixel pass (6 modes × 35 landings, a real
  `Input.dispatchKeyEvent` Tab and a known-answer control run *before* sampling), `census3.mjs` /
  `tables3.mjs` / `emph3.mjs` / `emph6.mjs` / `fillprobe.mjs` / `bound.mjs` write `out/*.txt`, `readings3/`
  holds 20 JSON and `shots3/` 1,400 PNG (the first run is archived in `readings3-run1/` / `shots3-run1/`),
  `inject3.mjs` plus `inject-out/I-*.log` are the six red legs, and `pack1.log` … `pack3.log` / `bundle.log`
  / `peer.log` / `gen.log` / `codemod.log` are the gate re-runs. Nothing from those directories is required
  to build, test or ship the package — which also means the pixel proof behind the shipped focus band exists
  only on this machine and is not reproducible from the repository.
- **What this release was *not* verified with.** There is no pixel comparison behind the layer change and
  none is claimed: no visual-regression harness exists in this repository, the in-app browser's
  `take_screenshot` is a silent no-op while its panel is hidden (`NATIVE_BROWSER_VIEWPORT_UNAVAILABLE …
  visible=false, attached=false`, also after `activate()`), and the round's own agreement was to ship the
  documentation without adding a regression harness. The substitute is same-engine evidence: 6,966
  computed-style paths plus `getBoundingClientRect` geometry over 3 themes × light/dark
  (`D:/tmp/layer/readings/compare.md`), read twice — in-app browser and `--headless=new --dump-dom` — and
  the cascade labs above. Consequences: an unexpected *paint* difference (a rasterised glyph, a shadow, a
  gradient) would not have been caught by this round, and `file://` is not a usable substrate for
  query-driven variants (`tab.goto` strips the query, which silently invalidated 13 earlier readings until
  they were retaken over `http://127.0.0.1:5177`). `docs/test-report-0.3.0.md` is the acceptance bar's
  artifact and is not edited from here; this bullet is where the gap is registered.
- Publishing state, stated as measured rather than as a rule the tree does not have: nothing in this file
  gates a release — a non-empty `### Breaking changes` has never been a `pack:check` condition, and the
  gate chain is `prepublishOnly` plus CI. What blocked publishing at the time the paragraph below was
  written was that the revision was not committed: `version` still read `0.2.1`, the target is `0.3.0`,
  and `pack:check` refuses a dirty working tree unless `ALLOW_DIRTY=1` (which is how the reading below was
  taken). Commit, bump and tag are the user's call.
  〔Corrected 2026-12-13, this round〕 Two of those clauses are now history rather than state: the tree is
  committed and pushed to `origin/main`, and `HEAD` is therefore no longer `3d4737d`. Still
  true: `version` is `0.2.1`, nothing is tagged, and **nothing is published** — the registry answers `E404`
  for `soforge-design@0.2.1` and still serves `latest = 0.2.0`, so this `Breaking` CSS change has not been
  released under any number. `pack:check` again refuses a dirty tree while these docs are being edited.
  〔Corrected again 2026-12-13, after the gate fix landed〕 The release chain on the advertised floor is no
  longer an unproven claim: the fix is commit `a699876` (fast-forward push `19733cf..a699876`), and its run
  `49070469363` is `completed / success` on **both** matrix legs — jobs `150942608325` (`node: 18`) and
  `150942608598` (`node: 22`), 15 listed rows each, every one `success` including step 10 `Tree-shaking
  budget`, step 11 `Package check` and step 12 `Peer contract` on Node 18, which run `49060591684` had
  skipped. Read from the unauthenticated jobs endpoint (`D:/tmp/focus-ring/ci-a699876.txt`). What that
  certifies is the step list as of `a699876` — the two focus rounds below change `src/styles/**`, so no CI run
  behind them exists yet and only the release commit's own run can certify the current tree, and the untracked
  `docs/DOCSITE-PLAN.md` still makes the
  default (clean-tree) `pack:check` refuse to pass until it is committed or moved out of the repository.
- Gate readings, re-measured after the last byte-moving edit of this docs round (2026-12-13; Node v24.21.0, plus the v18.20.8 gate leg noted below / npm 11.19.0):

```bash
npx tsc --noEmit                                       # rc=0
npm run typecheck:playground                           # rc=0
npx vitest run                                         # 36 files / 437 tests passed
npm run build                                          # 51 dist JS modules; dist/*.css md5-equal to src
npm run bundle:check                                   # SoButton-only 1,141 B / 1,837 B; 39/39 subpaths
npx --yes node@18 scripts/check-tree-shaking.mjs       # same table, byte-for-byte, on v18.20.8 (see *Fixed*)
ALLOW_DIRTY=1 npm run pack:check -- --skip-registry    # 0.3.0.tgz: 735275 B unpacked, 159 files, 40 components, 68 exports
node scripts/verify-peer.mjs                           # verdict PASS (react 18.2.0 / @types/react 18.3.32)
npm run gen:tokens                                     # src/preset-tokens.ts unchanged (52 keys × 6 theme modes)
node scripts/codemod.mjs src playground                # preview: 54 sites, 0 files written
```

  The unpacked figure is this file's own problem: `README.md` and `CHANGELOG.md` ship, so the number
  above is the reading taken after the last edit to either — if you edit those docs, re-measure instead
  of trusting this line. `UNPACKED_LIMIT` is still `900_000`.

## 0.2.1

Patch release. **No runtime code changed**: `src/**` moves by one test title line (`git diff --numstat
src/` = `1 1`, `src/ssr.test.tsx`), so the 40 `So*` component values, the 59 runtime exports and the
declaration surface are `v0.2.0`'s, and `pack:check` still asserts them. What ships is the gate that was
missing around them — the example app now compiles under its own TypeScript project, and that project is
wired into both release paths — plus corrections where this repository's own status claims had gone
stale.

### Added

- `playground/tsconfig.json` — a standalone project for the example app: it `extends` the root config,
  overrides `types` to `["vite/client"]` and includes its own `src`. The root program's `include` stays
  at `src` plus the config files on purpose. Folding the playground into it would pull app-only ambient
  types into the library program: the root `types` list carries `vitest/globals`, so a stray top-level
  `describe` in a library file compiles, and `import.meta.env` / `import('./x.css')` in the app need
  `vite/client`, which the library program deliberately does not load.
- `npm run typecheck:playground` (`tsc --noEmit -p playground/tsconfig.json`). It existed as a script
  nobody called; it is now a gate on both paths:
  - `prepublishOnly` reads `npm run typecheck && npm run typecheck:playground && npm test && npm run build && npm run pack:check`
    — the new term sits right after the library typecheck, so a red example halts the chain before the
    slow `build` and `pack:check`.
  - `.github/workflows/ci.yml` gained a `Typecheck playground` step in the same position, after
    `Typecheck` and before `Test`.
- `role="group"` on the playground theme switch (`playground/src/main.tsx:156`). An `aria-label` on a
  bare `div` is ignored by screen readers, so the label `主题选择` never reached the accessibility tree.
  Dependencies were checked before the attribute went in: the class name `playground__theme-switch`
  occurs 10 times in code — once in `main.tsx` and 9 times in `playground/src/playground.css` — every
  one of them a `.playground__theme-switch …` class selector, with no element-type or `[role]` selector
  and no test citing the name, so the change is CSS-neutral and semantics-additive.

### Fixed

- `playground/src/main.tsx:125` — `useState(['notify'])` inferred `string[]`, which is not assignable to
  `SoCheckbox`'s `onValueChange: (value: SoCheckboxValue[]) => void` at the call site on `:276`
  (`TS2322`). It is annotated `useState<SoCheckboxValue[]>(['notify'])`, and the same statement replaces
  the `SoTheme` type import that `v0.2.0` carried but never referenced (under `noUnusedLocals` the new
  project reports that dead import as `TS6196`, and the gate cannot go green while it stays). Apart from
  the `role="group"` attribute listed under *Added*, no example code was refactored. The gate is what
  makes the class of error regress-proof: reverting the
  annotation makes `npm run typecheck:playground` exit 2 while `npm run typecheck` stays at rc=0 — the
  example is outside the root program — and the `&&` chain stops at that red instead of reaching
  `npm test`. Readings: `docs/RELEASE-GAPS.md` §13.3.
- `scripts/check-package.mjs` (comment only) — the `UNPACKED_LIMIT` rationale quoted `394,849 B` for
  `dist/index.js.map` and `785,850 B` for the total. Measured on the **published** `v0.2.0` artifact
  (downloaded from the registry, `tar -tzvf` entry sizes): `394,853 B` of `785,854 B`, 55 entries,
  168,580 B compressed, `sha1sum` `971f4a76ec551159abe768438fa7041899719f31`. `UNPACKED_LIMIT` itself
  stays `900_000` — no threshold was moved to make a check pass.
- `src/ssr.test.tsx:157` — the smoke test title still read "every exported `Ui*` component" after the
  0.2.0 rename. Title only; the filter is still `/^So[A-Z]/` and the expectation is still 40.
- `.github/workflows/ci.yml` STATUS header — it claimed the workflow had never been executed. Actions
  run `48884145483` disproves that: event `push`, head `0db77b4` (= tag `v0.2.0`), `conclusion=success`,
  45 s, both matrix jobs, 13/13 steps, 0 annotations. The header now cites that run **and** states what
  it does not cover: the run exercised the step list that existed before the `Typecheck playground`
  step, so neither that step nor the extended `prepublishOnly` chain has any run behind it. The next
  green CI is their verification; `48884145483` must not be quoted as evidence for them.

### Docs

- `README.md` gained a runnable SSR example: `getPresetVars('nexus', 'light')` (51 keys, DOM-free) as
  `<html style={…}>`, plus `createTheme` → `resolveThemeVars` for a custom palette. Verified by
  extracting the block and executing it against the built bundle — the output carries
  `--so-color-primary:#005b66` and `class="so-button so-button--primary so-button--default"`. No runtime
  API was added to support the example.
- `README.md` *Development* now lists `npm run typecheck:playground`, and the `--ignore-scripts` warning
  enumerates the whole chain ("typecheck, playground typecheck, tests, build and `pack:check`") instead
  of the four gates it listed before the wiring.
- `docs/RELEASE-GAPS.md` — the storage-key anchor is corrected to `src/theme.tsx:40` (it was cited as
  `:35`, which is the decision comment above the constant) and the census re-measured: 9 occurrences of
  `spaceforge-react-ui-theme` across `src`. **The key itself did not change** — `spaceforge-react-ui-theme`
  still ships, and the two-version migration debt (D-1) stays open. §12 (CI first run) and §13 (gate
  wiring) are appended; earlier sections keep their wording, with dated inline corrections where a
  reading had drifted.

### Provenance and tracking state (0.2.1)

- `package.json` `version` moves `0.2.0` → `0.2.1` on that one line. `latest` on the registry is still
  `0.2.0`; nothing was published or deprecated, and no commit, push or tag came out of this batch.
- This file was re-organised as part of the bump: the "Round 6" note that the wiring round had written
  *inside* the `0.2.0` section moved here (that work is not in the shipped `v0.2.0`), and the same
  section's tracking-state block gained a dated correction, because the paths it called untracked are
  tracked at `0db77b4`. No historical sentence was deleted, and the byte-attribution figures quoted for
  the published tarball are untouched.
- Gate readings, re-run after the bump on Node v24.21.0 / npm 11.19.0:

```bash
npm run typecheck                                  # rc=0
npm run typecheck:playground                       # rc=0
npx vitest run                                     # 22 files / 217 tests passed
ALLOW_DIRTY=1 npm run pack:check -- --skip-registry # 0.2.1.tgz: 799333 B unpacked, 55 files, 40 components, 59 exports
```

  `npm run build` and `npm run verify:peer` were deliberately not run in this round — a concurrent
  round owns `dist/`, and the peer gate consumes that build. `prepublishOnly` runs both, in order.
- Byte attribution for this revision: the version string is same-length (`0.2.0` → `0.2.1`), so the
  packed `package.json` stays 2,642 B, and `dist/index.js.map` is still 394,853 B — the bundle in this
  tree is `v0.2.0`'s, which is the packaging form of "no runtime change". `README.md` went 20,455 →
  20,582 B (+127). This file is the only other mover, and its own length is inside the total quoted
  above: 790,092 B (the working-tree reading at the end of the wiring round, `docs/RELEASE-GAPS.md` §13.6)
  + 127 B of README + this section = the figure in that block, written last and then re-measured. The
  compressed size and sha1 of *this* candidate are deliberately absent — same rule as *0.2.0*, because
  this file ships.
- `UNPACKED_LIMIT` is still `900_000` and was not adjusted; `pack:check` passes against it, and the
  headroom is not restated here because a ratio written into a packed file moves its own numerator. The
  `v0.2.0` anchor in `scripts/check-package.mjs` is untouched and stays true, because it quotes the
  registry artifact rather than this working tree — re-verified this round:
  `npm view soforge-design@0.2.0 dist.unpackedSize` = `785854`, `dist.shasum` =
  `971f4a76ec551159abe768438fa7041899719f31`.
- `playground/tsconfig.json` is **still untracked** (`??`). If the release commit leaves it out, the new
  CI step fails with `error TS5058: The specified path does not exist: playground/tsconfig.json`, and
  `prepublishOnly` fails identically before publishing. Commit it with the release.

## 0.2.0

Breaking release. The public identity prefix moves from `Ui` / `ui-` to `So` / `so-`
across every surface the library owns: component values, type names, CSS custom
properties, class names, keyframe names and the theme attribute. There are **no
`Ui*` compatibility aliases** and no deprecation window — the 0.1.0 names simply stop
existing. The change is byte-neutral (`Ui`→`So` is 2 characters, `ui-`→`so-` is 3), so
every rename below is a same-length substitution: an editor regex or `sed` migration
cannot corrupt offsets, sourcemaps or column numbers.

Items **1–6** are that move and nothing else. Item **7** is a separate change that does not carry
the prefix — `SoTable` rows and column fields become required as an alternative pair — and
`package.json`'s `files` starts shipping this changelog. Those two are the only reason the published
tarball is bigger than the rename alone; the byte attribution is in *Provenance and tracking state*.

### Breaking changes

**1. Component values (40)** — `scripts/check-package.mjs` asserts this exact list against
the built bundle, in both directions, so an un-migrated name fails the pack:

```text
UiAlert SoAlert
UiAvatar SoAvatar
UiBadge SoBadge
UiBreadcrumb SoBreadcrumb
UiButton SoButton
UiCard SoCard
UiCheckbox SoCheckbox
UiCheckboxGroup SoCheckboxGroup
UiCollapse SoCollapse
UiDatePicker SoDatePicker
UiDescriptions SoDescriptions
UiDivider SoDivider
UiDrawer SoDrawer
UiDropdown SoDropdown
UiEmpty SoEmpty
UiField SoField
UiInput SoInput
UiMenu SoMenu
UiMessageHost SoMessageHost
UiMobileNav SoMobileNav
UiModal SoModal
UiPagination SoPagination
UiPopconfirm SoPopconfirm
UiProgress SoProgress
UiRadio SoRadio
UiRadioGroup SoRadioGroup
UiResult SoResult
UiSegmented SoSegmented
UiSelect SoSelect
UiSkeleton SoSkeleton
UiSpace SoSpace
UiSpin SoSpin
UiSteps SoSteps
UiSwitch SoSwitch
UiTable SoTable
UiTabs SoTabs
UiTag SoTag
UiTextarea SoTextarea
UiTimeline SoTimeline
UiTooltip SoTooltip
```

**2. Exported types (116)** — every `export interface` / `export type` that
carried the prefix. `SoRadioGroupProps`-style compound names and `So*Props` aliases included:

```text
UiAlertProps SoAlertProps
UiAlertType SoAlertType
UiAvatarProps SoAvatarProps
UiAvatarShape SoAvatarShape
UiAvatarSize SoAvatarSize
UiAvatarStatus SoAvatarStatus
UiBadgeProps SoBadgeProps
UiBadgeSize SoBadgeSize
UiBadgeTone SoBadgeTone
UiBreadcrumbItem SoBreadcrumbItem
UiBreadcrumbProps SoBreadcrumbProps
UiButtonProps SoButtonProps
UiButtonSize SoButtonSize
UiButtonVariant SoButtonVariant
UiCardInteractiveProps SoCardInteractiveProps
UiCardProps SoCardProps
UiCardStaticProps SoCardStaticProps
UiCheckboxGroupOption SoCheckboxGroupOption
UiCheckboxGroupOrientation SoCheckboxGroupOrientation
UiCheckboxGroupProps SoCheckboxGroupProps
UiCheckboxOption SoCheckboxOption
UiCheckboxProps SoCheckboxProps
UiCheckboxValue SoCheckboxValue
UiCollapseItem SoCollapseItem
UiCollapseProps SoCollapseProps
UiDateMode SoDateMode
UiDatePickerProps SoDatePickerProps
UiDatePickerSize SoDatePickerSize
UiDescriptionItem SoDescriptionItem
UiDescriptionsLayout SoDescriptionsLayout
UiDescriptionsProps SoDescriptionsProps
UiDescriptionsSize SoDescriptionsSize
UiDividerProps SoDividerProps
UiDrawerProps SoDrawerProps
UiDrawerSize SoDrawerSize
UiDropdownItem SoDropdownItem
UiDropdownPlacement SoDropdownPlacement
UiDropdownProps SoDropdownProps
UiEmptyPreset SoEmptyPreset
UiEmptyProps SoEmptyProps
UiEmptySize SoEmptySize
UiFieldProps SoFieldProps
UiInputProps SoInputProps
UiInputSize SoInputSize
UiLocale SoLocale
UiLocaleStrings SoLocaleStrings
UiMenuItem SoMenuItem
UiMenuMode SoMenuMode
UiMenuProps SoMenuProps
UiMessageHostProps SoMessageHostProps
UiMessageItem SoMessageItem
UiMessageOptions SoMessageOptions
UiMessageType SoMessageType
UiMobileNavItem SoMobileNavItem
UiMobileNavProps SoMobileNavProps
UiModalProps SoModalProps
UiModalSize SoModalSize
UiPaginationProps SoPaginationProps
UiPaginationRange SoPaginationRange
UiPaginationValue SoPaginationValue
UiPopconfirmPlacement SoPopconfirmPlacement
UiPopconfirmProps SoPopconfirmProps
UiProgressProps SoProgressProps
UiProgressTone SoProgressTone
UiRadioGroupDirection SoRadioGroupDirection
UiRadioGroupProps SoRadioGroupProps
UiRadioOption SoRadioOption
UiRadioProps SoRadioProps
UiRadioValue SoRadioValue
UiRawTokens SoRawTokens
UiResultProps SoResultProps
UiResultStatus SoResultStatus
UiRgb SoRgb
UiSegmentedOption SoSegmentedOption
UiSegmentedProps SoSegmentedProps
UiSegmentedSize SoSegmentedSize
UiSegmentedValue SoSegmentedValue
UiSelectOption SoSelectOption
UiSelectProps SoSelectProps
UiSelectSize SoSelectSize
UiSelectValue SoSelectValue
UiSemanticTone SoSemanticTone
UiSkeletonProps SoSkeletonProps
UiSpaceProps SoSpaceProps
UiSpinProps SoSpinProps
UiStepItem SoStepItem
UiStepStatus SoStepStatus
UiStepsProps SoStepsProps
UiSwitchProps SoSwitchProps
UiTabItem SoTabItem
UiTableColumn SoTableColumn
UiTableColumnAlign SoTableColumnAlign
UiTableExpandable SoTableExpandable
UiTableProps SoTableProps
UiTableRowSelection SoTableRowSelection
UiTableSize SoTableSize
UiTableSortOrder SoTableSortOrder
UiTabsProps SoTabsProps
UiTagProps SoTagProps
UiTagSize SoTagSize
UiTagTone SoTagTone
UiTextareaProps SoTextareaProps
UiTextareaResize SoTextareaResize
UiTextareaSize SoTextareaSize
UiTheme SoTheme
UiThemeColors SoThemeColors
UiThemeDefinition SoThemeDefinition
UiThemeInput SoThemeInput
UiThemeMode SoThemeMode
UiThemeName SoThemeName
UiTimelineItem SoTimelineItem
UiTimelineMode SoTimelineMode
UiTimelineProps SoTimelineProps
UiTimelineTone SoTimelineTone
UiTooltipPlacement SoTooltipPlacement
UiTooltipProps SoTooltipProps
```

**3. Design tokens (59)** — every `--ui-*` custom property the shipped library writes or reads:
the `tokens.css` `:root` block (51), one token declared only in `styles.css`
(`--ui-avatar-size` → `--so-avatar-size`), and 7 that components only consume through `var()`
while a host or the component sets them inline (`--ui-badge-offset-x/-y`,
`--ui-description-span`, `--ui-descriptions-columns`, `--ui-skeleton-size`,
`--ui-table-max-height`, `--ui-table-min-width`). Custom themes address the same keys, so a host
`tokens: {}` override must be renamed too. Reproduce the set with:

```bash
grep -rhoE -- '--so-[a-z0-9-]+' dist | sort -u          # 59, and the same 59 from src/ (tests excluded)
```

```text
--ui-avatar-size --so-avatar-size
--ui-badge-offset-x --so-badge-offset-x
--ui-badge-offset-y --so-badge-offset-y
--ui-border-width-card --so-border-width-card
--ui-border-width-control --so-border-width-control
--ui-color-bg-elevated --so-color-bg-elevated
--ui-color-bg-input --so-color-bg-input
--ui-color-bg-muted --so-color-bg-muted
--ui-color-bg-page --so-color-bg-page
--ui-color-bg-popover --so-color-bg-popover
--ui-color-bg-surface --so-color-bg-surface
--ui-color-border --so-color-border
--ui-color-danger --so-color-danger
--ui-color-disabled-bg --so-color-disabled-bg
--ui-color-disabled-text --so-color-disabled-text
--ui-color-focus --so-color-focus
--ui-color-hover-overlay --so-color-hover-overlay
--ui-color-info --so-color-info
--ui-color-on-overlay --so-color-on-overlay
--ui-color-on-primary --so-color-on-primary
--ui-color-on-secondary --so-color-on-secondary
--ui-color-overlay --so-color-overlay
--ui-color-primary --so-color-primary
--ui-color-primary-active --so-color-primary-active
--ui-color-primary-hover --so-color-primary-hover
--ui-color-primary-light --so-color-primary-light
--ui-color-secondary --so-color-secondary
--ui-color-success --so-color-success
--ui-color-text --so-color-text
--ui-color-text-secondary --so-color-text-secondary
--ui-color-text-tertiary --so-color-text-tertiary
--ui-color-warning --so-color-warning
--ui-control-height --so-control-height
--ui-control-height-large --so-control-height-large
--ui-control-height-small --so-control-height-small
--ui-description-span --so-description-span
--ui-descriptions-columns --so-descriptions-columns
--ui-focus-ring --so-focus-ring
--ui-font-body --so-font-body
--ui-font-display --so-font-display
--ui-font-size --so-font-size
--ui-overlay-duration --so-overlay-duration
--ui-radius-card --so-radius-card
--ui-radius-control --so-radius-control
--ui-radius-dialog --so-radius-dialog
--ui-radius-small --so-radius-small
--ui-shadow-button --so-shadow-button
--ui-shadow-button-hover --so-shadow-button-hover
--ui-shadow-card --so-shadow-card
--ui-shadow-card-hover --so-shadow-card-hover
--ui-shadow-popover --so-shadow-popover
--ui-skeleton-size --so-skeleton-size
--ui-space-gap --so-space-gap
--ui-table-max-height --so-table-max-height
--ui-table-min-width --so-table-min-width
--ui-touch-target --so-touch-target
--ui-z-dropdown --so-z-dropdown
--ui-z-message --so-z-message
--ui-z-modal --so-z-modal
```

**4. Class names (349 distinct selectors, counted on the old spelling in
`src/styles/styles.css` and re-counted at 349 on the new one)** —
the rule is a prefix swap, so it is stated rather than enumerated; `SoButton` renders
`.so-button`, `.so-button__icon`, `.so-button--loading` etc. Enumerate the exact set with:

```bash
grep -oE '\.so-[a-z0-9_-]+' dist/styles.css | sort -u
```

**5. Theme attribute** — `data-ui-theme` → `data-so-theme`. `ThemeProvider` writes the new
attribute; `data-theme-style` and `data-theme-mode` are **unchanged** (they never carried
the prefix), so a stylesheet that matched `[data-ui-theme]` needs one edit while
`[data-theme-style]` selectors keep working.

**6. Keyframes (5)** — `ui-spin` → `so-spin`, `ui-button-sheen` → `so-button-sheen`, `ui-progress-indeterminate` → `so-progress-indeterminate`, `ui-skeleton` → `so-skeleton`, `ui-message-in` → `so-message-in`.

**7. `SoTable` rows and column fields are required as an alternative pair** — the only non-rename
change in this release, and the one that moves a runtime tolerance back into the type layer.
`SoTableProps<T>` and `SoTableColumn<T>` stop being interfaces with every name optional and become
aliases over an intersection that ends in a union (`RowsSource` / `ColumnField` in
`src/components/SoTable.tsx`):

```ts
type RowsSource<T> = { data: readonly T[]; dataSource?: readonly T[] }
                   | { data?: never; dataSource: readonly T[] };
type ColumnField = { key: string; dataIndex?: string } | { key?: never; dataIndex: string };
```

Passing neither name is now a compile error — `Property 'dataSource' is missing` (TS2322) for the
row source, the same shape for a column that gives neither `key` nor `dataIndex`. What that
restores and what it costs, measured rather than asserted:

- Against **0.1.0 as published** nothing legal stops compiling: `git show HEAD:src/components/UiTable.tsx`
  declares `key: string` and `data: readonly T[]` as required, and `HEAD:README.md` has no
  `dataSource` / `dataIndex` at all. The aliases are additive; a call site that typechecked on
  0.1.0 typechecks here, because the first union member is the 0.1.0 shape.
- Against the **unreleased 0.2.0 working tree** this is breaking: the earlier draft of this
  release made both names optional ("a table given neither name renders its empty state"), and that
  reading is what this changelog and the README said until 2026-12-12. It is withdrawn here.
- Because the two types are no longer interfaces, a consumer that *extends* them breaks with
  **TS2312** — `interface MyProps extends SoTableProps<Row>` and
  `interface MyColumn extends SoTableColumn<Row>` both now fail
  ("An interface can only extend an object type or intersection of object types with statically
  known members"), and declaration merging into them was never possible. Use
  `type MyProps = SoTableProps<Row> & { extra?: boolean }` instead.
- Precedence is unchanged and one-sided: with both spellings present `data` wins and `dataSource`
  is never read, `key` wins over `dataIndex`. `fieldOf` returns a `string`, so no `| undefined`
  reaches a call site; the empty-state path survives as `data={[]}`.
- JavaScript consumers who never run `tsc` keep the old tolerance: a nameless sortable column still
  renders no sort button and a table given neither name still renders the empty state. Those two
  routes are kept in `src/table-alias.test.tsx` as deliberate wrong-input cases carrying
  `@ts-expect-error`, and the positive direction is locked by two compile-time cases in
  `src/naming-vocabulary.test.tsx`. Loosening either member turns each directive into TS2578, which
  is the sensitivity proof: reverting `ColumnField` / `RowsSource` to all-optional produced
  `error TS2578: Unused '@ts-expect-error' directive` at `src/naming-vocabulary.test.tsx:50,56` and
  `src/table-alias.test.tsx:129,155`, plus `TS2322: Type 'string | undefined' is not assignable to
  type 'string'` at `src/components/SoTable.tsx:93`.
- The public surface is otherwise untouched: no name was added to express the union, so the count
  stays 116 exported types, 40 `So*` components and 59 runtime exports.

### Provenance and tracking state (0.2.0)

**The CI workflow is not a 0.1.0 artefact.** `.github/workflows/ci.yml` was authored after
0.1.0 was published, so the 0.1.0 entry above no longer lists it — that bullet moved here,
together with its caveat, which read: the workflow **has never been executed**.

**Corrected 2026-12-12 (post-release): that caveat is now false — the workflow HAS run.** GitHub
Actions run `48884145483`, event `push`, head `0db77b4599a7c9f07c282d27913a5b517ee2c60a` (the
release commit tagged `v0.2.0`), `conclusion=success`, `2026-12-11T21:56:47Z → 21:57:32Z` (45 s),
and it is the repository's only run (`total_count=1`). Both matrix jobs passed with 13/13 steps
green and 0 annotations: `typecheck / test / build / pack (18)` (job `150333289309`, 36 s) and
`(22)` (job `150333289905`, 41 s), covering Set up job → checkout → setup-node → **Install
(`npm ci`)** → Generated tokens are in sync with tokens.css → Typecheck → Test → Build → Package
check → Peer contract → posts. So the two claims retired below — the `node 18` / `node 22` matrix
and the `npm ci` install — were in fact observed green, on a runner. Raw readings and the command
used: `docs/RELEASE-GAPS.md` §12.1.

**〔Relocated 2026-12-12, 0.2.1 version-surface round〕** The paragraph that used to follow this one
carried a "Round 6" note about a `Typecheck playground` CI step and an extended `prepublishOnly` chain.
That work is **not part of the published `v0.2.0`** — it landed after run `48884145483` and, when that
note was written, had never been executed anywhere. It now lives in [*0.2.1*](#021) above, together with
the local sensitivity readings it cited, and nothing about the run itself changed in the move. The raw
ledger entry stays where it was: `docs/RELEASE-GAPS.md` §13.

It was authored in a checkout that
cannot run GitHub Actions, and no commit, push or tag was made from that work. The individual
commands it calls (`npm ci` excluded) were each run by hand on Node v24.21.0 and passed, but the
matrix it declares (`node 18`, `node 22`), the `npm ci` install, and the runner behaviour were
unverified claims about future CI, not evidence about this release. Treat the first green run as
the actual verification — that run is `48884145483`, recorded above; what remains hand-only is the
Node v24.21.0 chain, and what remains unobserved locally is Node 18 / 22 (this checkout installs
only Node 24, so the matrix rows are proven on a runner, not here).

Re-measured by hand on Node v24.21.0 / npm 11.19.0 for this release, after the `SoTable`
requirement and the `files` change:

```bash
npm run typecheck                                     # rc=0, no diagnostics
npx vitest run                                        # 22 files / 217 tests passed
npm run build                                         # vite bundle + declaration emit
ALLOW_DIRTY=1 npm run pack:check -- --skip-registry   # 55 files / 785854 B / 40 components / 59 runtime exports
npm run verify:peer                                   # verdict PASS, tsc exit 0, consumer usage clean
```

The tarball's compressed size and sha1 are **not** recorded here on purpose. This file is inside the
tarball now, so any figure written into it changes the artifact that figure describes; those two
readings are kept in `docs/RELEASE-GAPS.md` §11.6, in a file that is not packed. The unpacked total
above is different in kind: it is a sum of entry sizes, so it survives an edit to this file as long
as the edit does not change the file's length, and the digits below were picked that way and then
re-measured.

Unpacked bytes attribute cleanly, because `files` went from `["dist"]` to
`["dist", "CHANGELOG.md"]` and nothing else moved: `761,328 B` at the rename round → `762,082 B`
(+754 B, the `src/components/SoTable.tsx` union and its comments, which ride into
`dist/index.js.map` as `sourcesContent` and into `dist/components/SoTable.d.ts`) → `762,246 B`
(+164 B, the rewritten "Data props" paragraph in `README.md`, which npm ships unconditionally) →
`785,854 B` (+23,588 B for this file, the length at the revision these readings were taken — an edit
here moves its own figure — plus +20 B for the `files` entry text inside the packed
`package.json`). The entry-by-entry listing confirms it: one added row `CHANGELOG.md 23588` and
`package.json 2518 → 2538`; with `files` set back to `["dist"]` the same command reports 54 entries
and `762,246 B`. `UNPACKED_LIMIT` stays `900_000` (headroom 900,000 / 785,854 = 1.145).

Round 5 (2026-12-12) is exactly the kind of edit that warning describes: the CI correction above and
a new SSR snippet in `README.md` both add packed bytes, so a fresh `npm pack` of that working tree
reads higher than 785,854 B. No figure is written here for it — the reading lives in
`docs/RELEASE-GAPS.md` §12.8, a file that is not packed, and it is a 0.2.1-candidate number. Every
byte count above stays true of the published `v0.2.0` tarball, which the registry still serves:
`npm view soforge-design@0.2.0 dist.unpackedSize` = `785854`, `dist.shasum` =
`971f4a76ec551159abe768438fa7041899719f31`.

**Tracking state, so nobody reads a green gate as shipped.** These paths are still untracked
(`??`) in the 0.2.0 working tree and therefore do not exist in the published revision until
they are committed:

```bash
git ls-files --error-unmatch CHANGELOG.md            # error: pathspec ... did not match any file(s) known to git
git ls-files --error-unmatch .github/workflows/ci.yml # same error
git ls-files --error-unmatch docs/RENAME-SO-PLAN.md   # same error
git ls-files docs | head                             # docs/RELEASE-GAPS.md, docs/test-report.md  (2 files)
```

Consequences, all measured rather than assumed:

- `README.md:11` points here for the full old→new pairing, and `files` now carries this changelog
  into the tarball, so the link target ships with the package: `tar -tzf soforge-design-0.2.0.tgz`
  lists 55 entries whose top level is `package/CHANGELOG.md`, `package/LICENSE`,
  `package/package.json`, `package/README.md` and `package/dist/**` (CHANGELOG hits = 1). Two things
  are **not** closed by that: the repository page still needs `CHANGELOG.md` committed before the
  link resolves there, and how the registry renders a relative link in a README was not observed.
- The file is in the tarball while still being untracked, so `npm publish` from this working tree
  ships a changelog that does not exist in the published git revision. `scripts/check-package.mjs`
  cannot see that (its cleanliness gate is the one being skipped with `ALLOW_DIRTY=1`), so it is
  recorded here instead: commit `CHANGELOG.md` in the release commit.
- Until `ci.yml` is committed, the workflow cannot run at all — the "never executed" caveat
  above is, for now, guaranteed by the file not being in the repository.
- `docs/RELEASE-GAPS.md` §10 is the rename decision ledger and §11 is the ledger for the `SoTable`
  requirement plus this packaging change; both live in a tracked file, so the record survives even
  if this changelog is not committed.

**〔Corrected 2026-12-12, 0.2.1 version-surface round — re-measured, so read the block above as
history〕** "Still untracked" was true when it was written and is not true now: the release commit
`0db77b4` tracks `CHANGELOG.md`, `.github/workflows/ci.yml` and `docs/RENAME-SO-PLAN.md`
(`git ls-tree --name-only HEAD` lists `CHANGELOG.md`; `git ls-tree --name-only HEAD .github/workflows/`
lists `ci.yml`; `git ls-files docs` returns 3 files, not the 2 quoted above). So the consequence drawn
there — "never executed" guaranteed by the workflow being absent from the repository — is void twice
over: the file was in the revision that ran, and the run recorded above happened. The single `??` path
in today's tree is `playground/tsconfig.json`, and it is named as a release-commit requirement in
[*0.2.1*](#021).

### What did not change

- `scripts/check-package.mjs`'s 59-name runtime contract: 40 renamed component values plus
  the 19 unprefixed names (`ThemeProvider`, `createTheme`, `contrastRatio`, `zhCN`, …).
- `SoTableProps.dataSource` and `SoTableColumn.dataIndex` stay as documented aliases of
  `data` / `key`; they never carried the prefix. What changed is not the spelling but the
  requirement — see breaking item 7: one of each pair must now be given, and the two types are
  aliases instead of interfaces.
- The persisted theme key `spaceforge-react-ui-theme` (and its `-mode` sibling) keeps its **value**
  across 0.2.0, by decision D2 in `docs/RENAME-SO-PLAN.md` §8: it is browser state, so a new key
  would read as a first visit and reset every existing selection. That invariant is asserted, not
  promised — `src/theme.test.tsx` ("restores the retained key into data-so-theme and writes no
  other key") seeds the old key, expects the theme back on `data-so-theme`, and fails if a third
  key appears. What 0.2.0 did change here is only the surrounding naming: the local snapshot field
  `uiTheme` → `soTheme` in `src/theme.tsx`, and the constant's comment, which now records the
  decision and the leftover debt (`spaceforge-react` ≠ `soforge-design`, tracked as
  `docs/RELEASE-GAPS.md` §10 D-1). A future key change needs a read-once migration plus a test for
  the old key, which is the shape `docs/RENAME-SO-PLAN.md` §6.2 describes.
- `ui-monospace` — a CSS generic font-family keyword, not our namespace.
- `package.json` name, version string, `exports` subpaths, `peerDependencies`, scripts. The one
  manifest field this release edits is `files`: `["dist"]` → `["dist", "CHANGELOG.md"]`.

### Migration

```bash
# source, styles and markup: same-length swaps, safe to run with word boundaries
perl -pi -e 's/\bUi(?=[A-Z])/So/g; s/\bui-/so-/g' \
  $(git ls-files '*.ts' '*.tsx' '*.css' '*.html' '*.md')
```

The recipe handles items 1–6. Nothing in item 7 needs a rewrite in code that typechecked against
0.1.0, because 0.1.0 already required both names; it only rejects call sites written against the
draft wording of this release, and those get a name (`data={rows}` / `dataSource={rows}`, `key` or
`dataIndex` per column). A consumer interface that extended the two table types converts to an
intersection: `type MyProps = SoTableProps<Row> & { extra?: boolean }`.

`docs/RELEASE-GAPS.md`, `docs/test-report.md` and the 0.1.0 entry above keep the old names
on purpose: they record what 0.1.0 shipped and how it was measured, so their `Ui*`
spellings, byte counts and shasums are evidence, not leftovers.

## 0.1.0

First published release. `soforge-design@0.1.0` is on npm; this entry describes
what that published artifact actually contains, including the gaps that were
**not** closed.

### Shipped

- **Three theme presets × light/dark modes.** `nexus`, `daylight` and `ironcore`, each with a
  light and a dark mode, selected through `data-theme-style` / `data-theme-mode` on the
  `html[data-ui-theme]` root and exposed as the `PRESET_THEMES` table.
- **40 accessible components.** The `Ui*` exports (`UiButton` … `UiTooltip`). The count is
  machine-checked: `scripts/check-package.mjs` compares the number of `Ui*` runtime exports in
  the built bundle against the count claimed in `package.json`'s description and in `README.md`,
  and fails the pack if they disagree.
- **Design tokens and theming exports.** `dist/tokens.css` and `dist/styles.css` as subpath
  exports (`soforge-design/styles.css`, `soforge-design/tokens.css`), plus `createTheme`,
  `ThemeProvider`, `useTheme`, `resolveThemeVars`, `getPresetVars` and `custom-theme` support
  for host-defined overrides.
- **i18n.** `LocaleProvider`, `defineLocale`, `useLocale`, `formatString` and the bundled
  `zhCN` locale.
- **AA contrast gating.** `contrastRatio`, `isColor`, `parseColor`, `mixColors` and
  `readableTextColor`, with the shipped ramps checked to hold AA contrast (gaps that remain at
  the custom-theme level are recorded in `docs/RELEASE-GAPS.md` §7).
- **BLK-1 fix in `src/styles/styles.css`.** A `:root` selector indented inside
  `@media (pointer: coarse), (max-width: 640px)` rewrote the host page's root font size on any
  touch or narrow viewport. That block was rescope to `html[data-ui-theme] body`, and
  `src/style-scope.test.ts` now carries a brace-walking CSS census (line-anchored greps were the
  original false negative) covering both `src/styles/styles.css` and `dist/styles.css`.

### Known-unclosed verification gaps

These were **not** verified for 0.1.0. They are open, not disproved:

- **Real-device `(pointer: coarse)` behaviour.** The coarse-pointer rules were reviewed at the
  source level and exercised in synthetic CSS; no real touch device was measured.
- **Real-device `prefers-reduced-motion` flips.** Motion-gated rules are read at the source
  level only; no browser was observed toggling the preference.
- **axe + screen-reader matrix.** No axe run and no NVDA/VoiceOver/TalkBack session. Keyboard
  and ARIA behaviour are covered by unit tests in `src/*.test.tsx`; assistive-technology output
  is not covered at all.
- **React 18.2 runtime smoke.** `npm run verify:peer` compiles the packed `.d.ts` against
  `react@18.2.0` / `@types/react@^18.2` types and passes, but no React 18.2 *runtime* render was
  ever executed. The runtime suite runs on React 19.
- **Node 18 `require()` behaviour.** The package is ESM-first (`"type": "module"`, no CJS entry
  in `exports`). `engines.node` says `>=18`, but nothing has been installed or required on a
  Node 18 runtime.
