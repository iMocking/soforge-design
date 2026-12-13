#!/usr/bin/env node
/**
 * P1-17: does the *published* type surface really compile against React 18?
 *
 * package.json promises `react: ">=18.2.0 <20"` while the repo dev-installs React 19
 * types, so nothing in the normal check path ever resolves our .d.ts against 18.
 * This script builds a throwaway consumer in the OS temp dir:
 *
 *   1. `npm pack` the repo into the temp workspace (never `npm publish`);
 *   2. install react@18.2.0 / react-dom@18.2.0 + @types/react@^18.2 + @types/react-dom@^18.2
 *      + react-hook-form@7.93.0 (the form library we publish a coexistence recipe for);
 *   3. overlay freshly emitted declarations (into the temp dir — the repo's dist/ is
 *      untouched) because a checked-in dist/ may lag the working tree;
 *   4. typecheck five real usages with `tsc --noEmit`, then split diagnostics into
 *      "unique to @types/react@18" / "already red on the repo's React 19 types"
 *      (working-tree noise, subtracted via the declaration-emit baseline) /
 *      "consumer usage" / "third-party lib noise".
 *
 * Exit code is 0 only when the React-18-only and consumer-usage buckets are empty.
 *
 * Usage: node scripts/verify-peer.mjs [--keep] [--no-fresh-declarations]
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoPkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const keep = process.argv.includes('--keep');
const freshDeclarations = !process.argv.includes('--no-fresh-declarations');
const TSC = join(root, 'node_modules', 'typescript', 'bin', 'tsc');

function run(command, args, cwd, label) {
  process.stdout.write(`\n$ ${command} ${args.join(' ')}\n`);
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
    shell: command === NPM,
    maxBuffer: 64 * 1024 * 1024
  });
  if (result.error) throw new Error(`${label} failed to start: ${result.error.message}`);
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stdout.write(result.stderr);
  return result;
}

function newestSourceMtime(dir) {
  let newest = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) newest = Math.max(newest, newestSourceMtime(full));
    else if (/\.tsx?$/.test(entry.name)) newest = Math.max(newest, statSync(full).mtimeMs);
  }
  return newest;
}

const work = mkdtempSync(join(tmpdir(), 'soforge-peer-'));
const consumer = join(work, 'consumer');
const baseline = new Set();
let failed = false;

/** `some/path/SoAlert.d.ts(4,18): error TS2430: msg` -> `SoAlert|TS2430|msg` */
function diagnosticKey(line) {
  const match = /^(.*?)\((\d+),(\d+)\):\s*(error TS\d+):\s*(.*)$/.exec(line.trim());
  if (!match) return line.trim();
  const file = match[1].split(/[\\/]/).pop().split('.')[0];
  return `${file}|${match[4]}|${match[5]}`;
}

try {
  const pack = run(NPM, ['pack', '--pack-destination', work], root, 'npm pack');
  if (pack.status !== 0) throw new Error('npm pack failed');
  const tgz = readdirSync(work).find((file) => file.endsWith('.tgz'));
  if (!tgz) throw new Error('npm pack produced no tarball');
  process.stdout.write(`artifact: ${tgz}\n`);

  mkdirSync(join(consumer, 'src'), { recursive: true });
  writeFileSync(
    join(consumer, 'package.json'),
    JSON.stringify(
      {
        name: 'soforge-peer-consumer',
        private: true,
        version: '1.0.0',
        type: 'module',
        dependencies: { [repoPkg.name]: `file:../${tgz}` },
        devDependencies: {
          react: '18.2.0',
          'react-dom': '18.2.0',
          '@types/react': '^18.2.0',
          '@types/react-dom': '^18.2.0',
          // G0-1: the form-library contract is only real against the published types of
          // react-hook-form, so the consumer installs it too. Exact pin keeps the probe
          // reproducible; the library itself never takes on this dependency.
          'react-hook-form': '7.93.0',
          typescript: repoPkg.devDependencies.typescript
        }
      },
      null,
      2
    )
  );
  writeFileSync(
    join(consumer, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2020',
          lib: ['ES2020', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          // Off on purpose: skipLibCheck would hide exactly the P1-17 failure mode
          // (our .d.ts referencing a namespace @types/react@18 does not have).
          skipLibCheck: false,
          types: []
        },
        include: ['src']
      },
      null,
      2
    )
  );

  const install = run(NPM, ['install', '--no-audit', '--no-fund'], consumer, 'npm install');
  if (install.status !== 0) throw new Error('npm install failed while resolving the React 18 peer set');

  const installed = join(consumer, 'node_modules', repoPkg.name);
  const reactVersion = JSON.parse(readFileSync(join(consumer, 'node_modules', 'react', 'package.json'), 'utf8')).version;
  const typesVersion = JSON.parse(
    readFileSync(join(consumer, 'node_modules', '@types', 'react', 'package.json'), 'utf8')
  ).version;
  process.stdout.write(`resolved react=${reactVersion} @types/react=${typesVersion}\n`);

  if (freshDeclarations) {
    const declOut = join(work, 'decl');
    const emit = run(process.execPath, [TSC, '-p', 'tsconfig.build.json', '--emitDeclarationOnly', '--outDir', declOut], root, 'emit declarations');
    if (!existsSync(join(declOut, 'index.d.ts'))) throw new Error(`declaration emit produced nothing (tsc status ${emit.status})`);
    cpSync(declOut, join(installed, 'dist'), { recursive: true });
    const packed = join(installed, 'dist', 'index.d.ts');
    process.stdout.write(
      `overlaid fresh .d.ts (tsc status ${emit.status}; packed dist ${
        statSync(packed).mtimeMs < newestSourceMtime(join(root, 'src')) ? 'was stale for src' : 'matched src'
      })\n`
    );
    // The declaration emit *is* the repo's own typecheck of these files under React 19
    // types. Any TSxxxx it already reports is a working-tree error, not a React 18
    // incompatibility, so it must not decide this verdict.
    for (const line of `${emit.stdout ?? ''}${emit.stderr ?? ''}`.split('\n')) {
      if (/error TS\d+/.test(line)) baseline.add(diagnosticKey(line));
    }
    process.stdout.write(`baseline errors from the repo typecheck: ${baseline.size}\n`);
  }

  writeFileSync(
    join(consumer, 'src', 'button.tsx'),
    `import { useRef } from 'react';
import { SoButton } from '${repoPkg.name}';
import type { SoButtonProps } from '${repoPkg.name}';

export function SaveButton({ extra, ...rest }: SoButtonProps & { extra?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <SoButton
      {...rest}
      ref={ref}
      loading
      variant="danger"
      leftIcon={<span />}
      onClick={() => ref.current?.focus()}
    >
      {extra ?? '保存'}
    </SoButton>
  );
}
`
  );

  writeFileSync(
    join(consumer, 'src', 'table.tsx'),
    `import { SoTable } from '${repoPkg.name}';
import type { SoTableColumn } from '${repoPkg.name}';

interface AssetRow {
  id: string;
  name: string;
  amount: number;
  state: 'ok' | 'risk';
}

const columns: SoTableColumn<AssetRow>[] = [
  { key: 'name', title: '名称', sortable: true },
  { key: 'amount', title: '金额', align: 'right' },
  {
    key: 'state',
    title: '状态',
    render: (value, row, index) => (
      <span data-index={index}>
        {row.state}-{String(value)}
      </span>
    )
  }
];

const data: AssetRow[] = [{ id: 'a-1', name: 'edge', amount: 12, state: 'ok' }];

export function AssetTable() {
  return (
    <SoTable<AssetRow>
      columns={columns}
      data={data}
      rowKey="id"
      rowSelection={{
        selectedRowKeys: ['a-1'],
        onChange: (keys, rows) => keys.length + rows.length,
        getCheckboxProps: (row) => ({ disabled: row.state === 'risk' })
      }}
      onSortChange={(key, order) => [key, order]}
      onRowClick={(row) => row.id}
    />
  );
}
`
  );

  writeFileSync(
    join(consumer, 'src', 'select.tsx'),
    `import { useState } from 'react';
import { SoSelect } from '${repoPkg.name}';
import type { SoSelectOption, SoSelectValue } from '${repoPkg.name}';

const options: SoSelectOption[] = [
  { label: '在线', value: 'online' },
  { label: '离线', value: 'offline', disabled: true }
];

export function StatusSelect() {
  const [value, setValue] = useState<SoSelectValue>(null);
  return (
    <SoSelect
      aria-label="状态"
      options={options}
      value={value}
      onChange={(next) => setValue(next)}
      onOpenChange={(open) => setValue(open ? value : null)}
      clearable
      searchable
    />
  );
}
`
  );

  writeFileSync(
    join(consumer, 'src', 'public-types.tsx'),
    `import { SoMessageHost, SoModal, SoPagination } from '${repoPkg.name}';
import type {
  SoCheckboxGroupOption,
  SoDropdownPlacement,
  SoInputSize,
  SoMessageHostProps,
  SoPaginationRange,
  SoSemanticTone,
  SoStepStatus,
  SoTextareaResize
} from '${repoPkg.name}';

// P1-4: every restored public type must be importable from the published d.ts, and
// P1-2: a widened container must still accept native attributes (\`data-testid\`) that the
// library does not name as a prop. Both are compiled here against React 18 types.
const sizes: SoInputSize[] = ['small', 'default', 'large'];
const statuses: SoStepStatus[] = ['complete', 'current', 'pending'];
const tones: SoSemanticTone[] = ['primary', 'danger'];
const options: SoCheckboxGroupOption[] = [{ label: 'A', value: 'a' }];
const resize: SoTextareaResize = 'vertical';
const placement: SoDropdownPlacement = 'bottom-start';
const range: SoPaginationRange = [1, 5];
const hostProps: SoMessageHostProps = { id: 'host', style: { position: 'fixed' } };

export function TypeSurface() {
  return (
    <>
      <SoMessageHost {...hostProps} data-testid="host" />
      <SoModal open data-testid="modal" aria-labelledby="host" onOpenChange={() => {}}>
        panel
      </SoModal>
      <SoPagination
        total={40}
        showTotal={(total, next) => String(total) + ':' + String(next[0]) + '-' + String(next[1])}
        onValueChange={({ page, pageSize }) => page * pageSize}
        data-testid="pager"
      />
      {resize + placement + sizes.length + statuses.length + tones.length + options.length + range[0]}
    </>
  );
}
`
  );

  writeFileSync(
    join(consumer, 'src', 'rhf.tsx'),
    `import { Controller, useForm } from 'react-hook-form';
import { SoCheckbox, SoDatePicker, SoInput, SoSelect, SoSwitch, useSoField } from '${repoPkg.name}';
import type { SoSelectValue } from '${repoPkg.name}';

interface FormValues {
  name: string;
  scene: string | null;
  day: number | null;
  notify: boolean;
  agree: boolean;
}

const options = [{ label: '在线', value: 'online' }];

/**
 * G0-1: the react-hook-form coexistence recipe from the README has to compile against the
 * published .d.ts, not just against the in-repo source. \`register()\` yields the event-shaped
 * handlers, \`Controller\` yields the field object — both reach our value controls through
 * \`useSoField\`, whose \`rootRef\` is the G0-2 root-node exit. Spreading \`register()\` straight
 * onto a control is deliberately NOT asserted here: \`onChange\` is value-semantic library-wide,
 * so that spread stays a type error until the 0.4 naming pass (G1-3 / G1-4).
 */
export function AssetForm() {
  const { register, control } = useForm<FormValues>();
  const name = useSoField<string>(register('name'));
  const scene = useSoField<SoSelectValue>(register('scene'));
  const day = useSoField<number | null>(register('day'));

  return (
    <form>
      <SoInput {...name} data-testid="name" />
      <SoSelect options={options} {...scene} />
      <SoDatePicker {...day} valueType="timestamp" />
      <Controller
        control={control}
        name="agree"
        render={({ field }) => (
          <SoCheckbox
            label="同意"
            checked={field.value}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
          />
        )}
      />
      <Controller
        control={control}
        name="notify"
        render={({ field }) => (
          <SoSwitch
            label="告警"
            checked={field.value}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
          />
        )}
      />
      <Controller
        control={control}
        name="scene"
        render={({ field }) => (
          <SoSelect
            options={options}
            name={field.name}
            value={field.value}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
            rootRef={field.ref}
          />
        )}
      />
    </form>
  );
}
`
  );

  const check = run(
    process.execPath,
    [join(consumer, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit', '-p', 'tsconfig.json'],
    consumer,
    'consumer tsc --noEmit'
  );

  const lines = `${check.stdout ?? ''}${check.stderr ?? ''}`
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => /error TS\d+/.test(line));

  const ours = [];
  const shared = [];
  const usage = [];
  const thirdParty = [];
  for (const line of lines) {
    const file = line.slice(0, line.indexOf('('));
    if (file.includes(`node_modules${process.sep}${repoPkg.name}`) || file.includes(`node_modules/${repoPkg.name}`)) {
      if (baseline.has(diagnosticKey(line))) shared.push(line);
      else ours.push(line);
    } else if (file.startsWith('src')) usage.push(line);
    else thirdParty.push(line);
  }

  process.stdout.write('\n=============== React 18 peer type verdict ===============\n');
  process.stdout.write(`react=${reactVersion} @types/react=${typesVersion} typescript=${repoPkg.devDependencies.typescript}\n`);
  process.stdout.write(`our published types, unique to @types/react@18: ${ours.length === 0 ? 'clean' : `${ours.length} error(s)`}\n`);
  ours.slice(0, 25).forEach((line) => process.stdout.write(`  ${line}\n`));
  process.stdout.write(`also red under the repo's own React 19 types (working tree, not a peer gap): ${shared.length}\n`);
  shared.slice(0, 10).forEach((line) => process.stdout.write(`  ${line}\n`));
  process.stdout.write(`consumer usage: ${usage.length === 0 ? 'clean' : `${usage.length} error(s)`}\n`);
  usage.slice(0, 25).forEach((line) => process.stdout.write(`  ${line}\n`));
  process.stdout.write(`third-party lib noise: ${thirdParty.length}\n`);
  thirdParty.slice(0, 10).forEach((line) => process.stdout.write(`  ${line}\n`));
  process.stdout.write(`\nverdict: ${ours.length === 0 && usage.length === 0 ? 'PASS' : 'FAIL'} (tsc exit ${check.status})\n`);
  failed = ours.length > 0 || usage.length > 0;
} catch (error) {
  failed = true;
  process.stdout.write(`\nverify-peer aborted: ${error.message}\n`);
} finally {
  if (keep) process.stdout.write(`workspace kept at ${consumer}\n`);
  else rmSync(work, { recursive: true, force: true });
}

process.exit(failed ? 1 : 0);
