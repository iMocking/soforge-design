import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const skipRegistry = process.argv.includes('--skip-registry');
/**
 * Known cost: `dist/index.js.map` alone is half of the unpacked size — measured 394,849 B of
 * 785,850 B = 50.2% at the 0.2.0 candidate (that candidate ships `CHANGELOG.md` in `files`, so
 * the total includes the changelog itself: 23,588 B of it). The ceiling is that reading plus
 * ~15% headroom (900,000 / 785,850 = 1.145), so a change that ships new bytes without a stated
 * reason trips it instead of sliding under an unmotivated round number.
 */
const UNPACKED_LIMIT = 900_000;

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

const module = await import(pathToFileURL(resolve(root, 'dist/index.js')).href);
const runtimeExports = [
  'LocaleProvider',
  'MessageProvider',
  'PRESET_THEMES',
  'ThemeProvider',
  'SoAlert',
  'SoAvatar',
  'SoBadge',
  'SoBreadcrumb',
  'SoButton',
  'SoCard',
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
  'SoInput',
  'SoMenu',
  'SoMessageHost',
  'SoMobileNav',
  'SoModal',
  'SoPagination',
  'SoPopconfirm',
  'SoProgress',
  'SoRadio',
  'SoRadioGroup',
  'SoResult',
  'SoSegmented',
  'SoSelect',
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
  'contrastRatio',
  'createTheme',
  'defineLocale',
  'formatString',
  'getPresetVars',
  'isColor',
  'message',
  'mixColors',
  'parseColor',
  'readableTextColor',
  'resolveThemeVars',
  'useLocale',
  'useMessage',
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
const componentCount = actualExports.filter((name) => /^So[A-Z]/.test(name)).length;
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
    `${packed.unpackedSize} B unpacked, ${componentCount} components, ${actualExports.length} runtime exports.`
);
