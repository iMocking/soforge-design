# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
