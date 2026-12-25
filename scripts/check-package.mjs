import { execSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const skipRegistry = process.argv.includes('--skip-registry');
/**
 * Ceiling rule: quote a size only together with the release it was measured on. `README.md`,
 * `CHANGELOG.md` and `package.json` are all packed, so a working-tree figure goes stale on the next
 * doc edit — an unversioned number here would be false by the release commit. `npm view
 * soforge-design dist.unpackedSize` (no version) follows `latest`, which is a published artifact and
 * not this checkout either; always name the version you read. This file is the one place a number is
 * exempt from that trap: it is **not** in the package (`files` is `["dist","CHANGELOG.md"]`, and npm
 * always adds README / package.json / LICENSE), so writing a reading here cannot move that reading —
 * the same sentence inside the shipped `CHANGELOG.md` would.
 *
 *   v0.2.0 — published 2026-12-11, tag v0.2.0 / commit 0db77b4, read from the registry artifact:
 *   unpacked 785,854 B, compressed 168,580 B, 55 entries, sha1 971f4a76ec551159abe768438fa7041899719f31.
 *   `dist/index.js.map` is 394,853 B = 50.2% of that total; `CHANGELOG.md` is 23,588 B (first release
 *   to ship a changelog, so its own size is inside the figure it documents).
 *   0.2.1 — candidate, measured 2026-12-12 in an UNCOMMITTED working tree (`latest` is still 0.2.0,
 *   nothing published): unpacked 799,333 B, compressed 173,591 B, sha1
 *   4d1f4034fd6768f3b4cc1eb7ae96f55e641a9af1, same 55 entries. The delta against v0.2.0 is fully
 *   attributed and has no residual: +104 B `package.json` (two script lines), +1,597 B `README.md`,
 *   +11,778 B `CHANGELOG.md`, and +0 B from `dist/` — all 51 `dist/**` files are sha256-identical to
 *   the published 0.2.0 tarball, which is the packaging form of "no runtime change in 0.2.1".
 *
 * 900_000 is the v0.2.0 reading plus ~15% headroom (900,000 / 785,854 = 1.145, i.e. that payload sits
 * at 87.3% of the limit, 114,146 B spare), so a change that ships new bytes needs a stated reason
 * instead of sliding under an unmotivated round number. The 0.2.1 candidate sits at 88.8% (900,000 /
 * 799,333 = 1.126, 100,667 B spare). Re-measure at the release commit rather than editing this ceiling
 * to make a check pass. It moved once, at 0.4.0, and it moved on a green leg with a stated reason
 * rather than to clear a failure: `README.md`, `CHANGELOG.md` and `package.json` are packed, so a
 * release whose documentation grew is a release whose payload grew with no change to what the library
 * ships. Readings: 778,620 B at v0.3.1 (121,380 B spare under 900_000) → 875,745 B with this batch's
 * dist and docs (24,255 B = 2.7% of that ceiling) → 880,954 B once this release's own changelog section
 * landed. rc=0 at 875,745 B against 900_000 was recorded before the constant moved and rc=0 at
 * 880,954 B against 1_000_000 after it. A ceiling with 19,046 B left would not have survived one more
 * documentation-only release; the widening does not touch the conclusion below: map and bundle
 * ≈ 73% of the payload, and the slimming lever is `vite.config.ts`'s `sourcemap`, not this
 * number.
 *
 *   2026-12-12 addendum, measured in the SAME uncommitted working tree after 批次二 (G0-3/G0-4/G1-6/G1-13):
 *   unpacked 921,241 B, 59 entries (+4), i.e. the ceiling then in force (900_000) was exceeded and the
 *   check is RED by design — it is left red for the release decision, not silently raised. The
 *   +121,908 B against the
 *   0.2.1 candidate figure above is attributed per file (diff of `npm pack --dry-run --json` against the
 *   tarball kept at D:/tmp/soforge-design-0.2.1.tgz): +57,429 `dist/index.js.map`, +19,581
 *   `dist/index.js`, +12,899 `README.md`, +12,617 from the four new declaration files
 *   (`dist/icon-registry.d.ts`, `dist/style-props.d.ts`, `dist/use-so-field.d.ts`, `dist/placement.d.ts`),
 *   +3,465 `dist/utils.d.ts` and the rest spread over the per-component `.d.ts` files (+2,280 SoDatePicker,
 *   +1,590 SoSelect …) plus +1,623 `dist/styles.css`. These numbers are as perishable as the tree:
 *   `README.md` is packed, so any later doc edit moves them — re-measure at the release commit instead
 *   of trusting them. NOTE the candidate line above is only comparable in total: it was measured with
 *   `dist/**` still identical to v0.2.0, so this delta also contains 批次一 (`rootRef` ×39, `useSoField`,
 *   `valueType`), whose source was never built into a measured tarball. Map + bundle are 73% of the
 *   payload, so the ceiling question is a "what ships in `dist`" question, not a doc question — that
 *   belongs with 批次三's packaging items.
 *
 *   2026-12-12 addendum 2 (批次三, G0-6): the red above is resolved by making the payload smaller, NOT by
 *   moving this ceiling or dropping an assertion. Two levers, each read in a scratch copy of this tree by
 *   flipping that one flag, rebuilding and re-packing (`npm run build && npm pack --dry-run --json`). The
 *   fix round, same day, struck out the unsourced `v0.2.0` baseline pair (62,600 B / 102,730 B).
 *     · `rollupOptions.output.sourcemapExcludeSources: true` — the 51 `.map` files carry no
 *       `sourcesContent`: 464,664 B inline → 142,109 B without, so the payload moves 979,488 B → 656,933 B
 *       (159 entries either way). The gap is exactly that 322,555 B map delta, which is the check that
 *       nothing but `sourcesContent` moved. The inline form is over that 900_000 ceiling, so the lever is
 *       load-bearing, not cosmetic.
 *     · `preserveModules`: splits `dist/index.js` into src-shaped modules. It costs bytes rather than
 *       saving them — 1 JS module of 227,847 B becomes 51 totalling 243,319 B (+15,472 B of per-module
 *       `import`/`export` glue), payload 638,020 B → 656,933 B, entries 59 → 159 because each module now
 *       ships a `.js`/`.js.map`/`.d.ts` triple — and buys tree-shakability: 1,141 B (esbuild) / 1,837 B
 *       (rollup) for a SoButton-only import, against 62,946 / 102,469 B with the flag off, and 56,581 /
 *       90,196 B on the published `v0.2.0` tarball, which exported no `./components/*` subpath at all.
 *   0.3.0 reading (2026-12-13, at the 0.3.0 release commit): unpacked 735,275 B in 159 entries = 81.7% of
 *   the then-ceiling 900,000 B (164,725 B spare) — it moves with every edit to `README.md`/`CHANGELOG.md`,
 *   both of which ship.
 *
 *   0.3.1 reading (2026-12-23, at the 0.3.1 release commit): unpacked 778,620 B in 168 entries = 86.5% of
 *   the then-ceiling 900,000 B (121,380 B spare; 43 components, 71 runtime exports, 42 component
 *   subpaths). Re-measure at each release commit rather than quoting this figure later.
 *
 *   0.4.0 reading (2026-12-25, at the 0.4.0 release commit): unpacked 880,954 B in 174 entries = 88.1% of
 *   the 1,000,000 B ceiling set here (119,046 B spare; against the ceiling this release replaced, the
 *   same payload is 97.9% / 19,046 B spare). 45 components, 73 runtime exports, 44 component subpaths,
 *   `dist/index.js` 4,188 B of 279,968 B shipped JS. Re-measure at each release commit rather than
 *   quoting this figure later.
 */
const UNPACKED_LIMIT = 1_000_000;

function git(command) {
  return execSync(`git ${command}`, { cwd: root, encoding: 'utf8' }).trim();
}

// Fail closed before anything else: the export contract below loads dist/index.js, which
// resolves react/react-dom from node_modules. In a fresh checkout that import throws
// ERR_MODULE_NOT_FOUND from deep inside, and a reader cannot tell "not installed" from
// "broken package". Never downgrade this to a skip: an unchecked publish is worse.
if (!existsSync(resolve(root, 'node_modules')) || !existsSync(resolve(root, 'node_modules/react/package.json'))) {
  throw new Error(
    'dependencies are not installed — run `npm install` first. ' +
      'scripts/check-package.mjs imports dist/index.js to audit the runtime exports, which needs react on the resolution path.'
  );
}

if (process.env.ALLOW_DIRTY === '1') {
  console.log('ALLOW_DIRTY=1: skipping the working-tree cleanliness gate.');
} else {
  const dirty = git('status --porcelain');
  if (dirty) {
    throw new Error(
      `working tree is not clean — publish ships what is here, not what is committed:\n${dirty}\n` +
        'Commit the release revision, or set ALLOW_DIRTY=1 to opt out.'
    );
  }
}

const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const output = execSync('npm pack --dry-run --json', {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe']
});
const [packed] = JSON.parse(output);
const files = new Set(packed.files.map((file) => file.path));

for (const target of [
  'dist/index.js',
  'dist/index.d.ts',
  'dist/styles.css',
  'dist/tokens.css',
  'package.json'
]) {
  if (!files.has(target)) throw new Error(`npm package is missing ${target}`);
}

for (const [subpath, target] of Object.entries(manifest.exports)) {
  if (subpath === './package.json') continue;
  const exportTarget = typeof target === 'string' ? target : target.import ?? target.default;
  const relativeTarget = exportTarget.replace(/^\.\//, '');
  if (!files.has(relativeTarget)) {
    throw new Error(`export ${subpath} points outside the npm package: ${exportTarget}`);
  }
}

for (const file of files) {
  if (
    file.startsWith('src/') ||
    file.startsWith('playground/') ||
    file.startsWith('node_modules/') ||
    file.endsWith('.test.tsx') ||
    file.endsWith('.test.ts')
  ) {
    throw new Error(`npm package contains development-only file ${file}`);
  }
}

for (const target of Object.values(manifest.exports)) {
  const exportTarget = typeof target === 'string' ? target : target.import ?? target.default;
  if (!existsSync(resolve(root, exportTarget))) {
    throw new Error(`export target does not exist: ${exportTarget}`);
  }
}

if (packed.unpackedSize > UNPACKED_LIMIT) {
  throw new Error(
    `unpacked size ${packed.unpackedSize} B exceeds the ${UNPACKED_LIMIT} B ceiling`
  );
}

/**
 * G0-6 的结构面。字节的「摇得动」由 scripts/check-tree-shaking.mjs 真去 bundle 一遍来证（那条要跑两个
 * bundler，不塞进 pack:check，否则 prepublishOnly 与 CI 各付一次时间）；这里守的是它的两个前提，因为它们
 * 一旦破了，那条探针会从「量到瘦身」变成「量到一坨」而自己不吭声：
 *   ① 可达性：`dist/components/*.js` 的每一个模块都要有对应的 `./components/<kebab>` 导出。少一条，
 *      新增的组件就只能从 barrel 进（`ERR_PACKAGE_PATH_NOT_EXPORTED` 的反方向）。
 *   ② 产物形态：barrel 必须是「再导出」，不是重新糊成一坨。`dist/index.js` 现在 3,776 B / 全部 51 个
 *      dist `.js` 的 243,319 B = 1.55%；同一份源码把 `preserveModules` 关掉，2026-12-12 实测出的是 1 个
 *      227,847 B 的 `dist/index.js`（比值 100%），所以 10% 的线有 6 倍余量又一定拦得住回退。
 */
const kebab = (file) =>
  basename(file, '.js')
    .replace(/^So/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
const moduleFiles = packed.files
  .filter((file) => file.path.startsWith('dist/') && file.path.endsWith('.js'))
  .map((file) => file.path);
const componentFiles = moduleFiles.filter((path) => path.startsWith('dist/components/'));
const componentSubpaths = Object.keys(manifest.exports).filter((key) => key.startsWith('./components/'));
const expectedSubpaths = new Set(componentFiles.map((path) => `./components/${kebab(path)}`));

const notExported = [...expectedSubpaths].filter((key) => !componentSubpaths.includes(key));
if (notExported.length > 0) {
  throw new Error(
    `component modules with no ./components/* export: ${notExported.join(', ')} — consumers must import them through the barrel`
  );
}
const dangling = componentSubpaths.filter((key) => !expectedSubpaths.has(key));
if (dangling.length > 0) {
  throw new Error(`./components/* exports with no shipped module: ${dangling.join(', ')}`);
}

const sizeOf = (path) => statSync(resolve(root, path)).size;
const distJsBytes = moduleFiles.reduce((sum, path) => sum + sizeOf(path), 0);
const barrelBytes = sizeOf('dist/index.js');
if (barrelBytes * 10 > distJsBytes) {
  throw new Error(
    `dist/index.js is ${barrelBytes} B of ${distJsBytes} B shipped JS — the build collapsed back into a single bundle, ` +
      'so a one-component import drags every module. Keep rollupOptions.output.preserveModules on.'
  );
}

/**
 * package.json 的 `sideEffects` 只声明 CSS，等于对消费者承诺：不在 import 图上的 JS 模块可以被任意丢弃。
 * 它成立的前提是
 * 产物里没有「模块求值时就动外部世界」的顶层语句——有，bundler 摇掉它消费者不会报错，只会行为消失。
 * 所以这里按顶层（column 0）扫发布的 51 个 `.js`：写全局、注册监听、测媒体、顶层调用一律算。
 * 声明式语句（`import`/`export`/`var x = {}`/`function`）不在此列，它们正是本库产物的全部顶层形态。
 */
const TOP_LEVEL_EFFECTS = [
  [/^(?:globalThis|window|document|self|navigator)\s*[.[]/, 'touches a global'],
  [/\baddEventListener\s*\(/, 'registers a listener'],
  [/\b(?:matchMedia|getComputedStyle|createPortal|querySelector)\s*\(/, 'touches the DOM'],
  [/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\s*\(/, 'runs a call at module evaluation']
];
for (const path of moduleFiles) {
  const lines = readFileSync(resolve(root, path), 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line === '' || /^\s/.test(line) || line.startsWith('//') || line.startsWith('/*')) continue;
    const hit = TOP_LEVEL_EFFECTS.find(([re]) => re.test(line));
    if (hit) {
      throw new Error(
        `sideEffects: ${path}:${i + 1} has a top-level effect (${hit[1]}): ${line.slice(0, 80)} — ` +
          'either keep the module pure or add it to the sideEffects list in package.json'
      );
    }
  }
}

const module = await import(pathToFileURL(resolve(root, 'dist/index.js')).href);
const runtimeExports = [
  'LocaleProvider',
  'MessageProvider',
  'PRESET_THEMES',
  'SO_ICON_NAMES',
  'ThemeProvider',
  'SoAlert',
  'SoAttachmentCard',
  'SoAvatar',
  'SoBadge',
  'SoBreadcrumb',
  'SoButton',
  'SoCard',
  'SoChatComposer',
  'SoCheckbox',
  'SoCheckboxGroup',
  'SoCollapse',
  'SoDatePicker',
  'SoDescriptions',
  'SoDivider',
  'SoDrawer',
  'SoDropdown',
  'SoEmpty',
  'SoField',
  'SoIconProvider',
  'SoInput',
  'SoMenu',
  'SoMessageHost',
  'SoMobileNav',
  'SoModal',
  'SoModelPicker',
  'SoPagination',
  'SoPopconfirm',
  'SoProgress',
  'SoRadio',
  'SoRadioGroup',
  'SoResult',
  'SoSegmented',
  'SoSelect',
  'SoSessionStatus',
  'SoSkeleton',
  'SoSpace',
  'SoSpin',
  'SoSteps',
  'SoSwitch',
  'SoTable',
  'SoTabs',
  'SoTag',
  'SoTextarea',
  'SoTimeline',
  'SoTooltip',
  'SoWorktable',
  'contrastRatio',
  'createTheme',
  'defineLocale',
  'enUS',
  'formatString',
  'getPresetVars',
  'isColor',
  'message',
  'mixColors',
  'parseColor',
  'readableTextColor',
  'resolveIcon',
  'resolvePlacement',
  'resolveThemeVars',
  'setClassMerger',
  'setIconRegistry',
  'useIcon',
  'useLocale',
  'useMessage',
  'useSoField',
  'useTheme',
  'zhCN'
];
const actualExports = Object.keys(module);
for (const name of runtimeExports) {
  if (!(name in module)) throw new Error(`runtime entry does not export ${name}`);
}
const unregistered = actualExports.filter((name) => !runtimeExports.includes(name));
if (unregistered.length > 0) {
  throw new Error(
    `runtime exports missing from the contract list in scripts/check-package.mjs: ${unregistered.join(', ')}`
  );
}

// The advertised component count must equal the `So*` exports of the built bundle.
// `*Provider` symbols are excluded: they publish context, not a rendered component — the count in
// README/package.json has always meant the widgets a consumer puts on screen (`ThemeProvider` and
// `MessageProvider` never matched `So*`, so `SoIconProvider` is the first case where the rule had
// to say so out loud).
const componentCount = actualExports.filter(
  (name) => /^So[A-Z]/.test(name) && !name.endsWith('Provider')
).length;
const claims = [
  ['package.json description', manifest.description],
  ['README.md', readFileSync(resolve(root, 'README.md'), 'utf8')]
];
for (const [source, text] of claims) {
  const counts = [...text.matchAll(/(\d+)\s+(?:a11y-aware|accessible)\s+components/gi)].map(
    (match) => Number(match[1])
  );
  if (counts.length === 0) {
    throw new Error(`${source} does not state an "N accessible components" count`);
  }
  for (const count of counts) {
    if (count !== componentCount) {
      throw new Error(
        `${source} claims ${count} accessible components, but the bundle exports ${componentCount} So* symbols`
      );
    }
  }
}

if (!skipRegistry) {
  const spec = `${manifest.name}@${manifest.version}`;
  try {
    const published = execSync(`npm view ${spec} version`, {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();
    throw new Error(`${spec} already exists on the registry (${published}) — bump the version`);
  } catch (error) {
    const detail = `${error.stderr ?? ''}${error.message ?? ''}`;
    if (/E404|not found|npm err! code 'conflict'/i.test(detail)) {
      console.log(`Registry check: ${spec} is not published yet.`);
    } else {
      throw new Error(
        `registry check failed for ${spec} (offline?). Re-run with --skip-registry.\n${detail}`
      );
    }
  }
}

console.log(
  `Package check passed: ${packed.filename}, ${packed.files.length} files, ` +
    `${packed.unpackedSize} B unpacked, ${componentCount} components, ${actualExports.length} runtime exports, ` +
    `${componentSubpaths.length} component subpaths exported (barrel ${barrelBytes} B of ${distJsBytes} B shipped JS).`
);
