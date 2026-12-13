// G0-6 产物形态门。它测的是「发布后的包在真实消费者手里是什么样」，所以先摆一份
// node_modules/soforge-design 的副本（cp，不用 symlink：Windows 上除 junction 外的符号链接要额外权限），
// 仓库里的 src 在这一步完全不参与。
//
// 沙箱刻意放在 `node_modules/.soforge-tree-shake` 而不是 `os.tmpdir()`：包的 peer
// （`lucide-react`、`@floating-ui/react`）要从上层的仓库 `node_modules` 解析得到，放进 tmp 就得把
// 整个 lucide 图标树 cp 一遍（0.468 有几千个文件）。放在 node_modules 里，Node/esbuild/vite 向上查找
// 天然命中，探针看到的仍是「装好 peer 的消费者」。
//
// 已修（2026-12-12 本轮，D:/tmp/layer/self-reference-fix.txt 记修复前后读数）：早先沙箱里没有
// package.json，入口最近的 package.json 是仓库自己那份（`"name": "soforge-design"` + `exports` 指向
// `./dist`），于是三条入口 bundle 的是 `../../dist/…`，cp 出来的镜像根本没参与 —— 读数仍然描述同一份
// dist（同源同次 build），但**不能 graft 到别的 dist 上取基线**：2026-12-12 先前两次「对 v0.2.0 树重跑
// 探针」拿到的 1,141 B 就是这么来的（读数相同 ≠ 基线相同）。现在沙箱写一份改名后的 package.json 打断
// self-reference，镜像才是真正被 bundle 的那一份。仓库外等价沙箱：D:/tmp/fix1/d6-shape-baseline.mjs。
//
//   ① 只 import 一个组件：esbuild 与 vite/rollup 各自的 min 字节必须 ≤ BUDGET；
//   ② `soforge-design/components/button` 这类子路径必须被 Node 自己的 exports 解析器解开（不是我们
//      手拼路径），且深路径 import 的产物要 ≤ barrel import 的产物，否则逐模块导出没有意义。
import { createRequire } from 'node:module';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const req = createRequire(resolve(root, 'package.json'));
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const esbuild = req('esbuild');
// Vite 的 `build` 不能只按 ESM 具名导出取。Node 18 上 `require.resolve('vite')` 会落到 CJS 入口
// （那条 "The CJS build of Vite's Node API is deprecated" 警告就是信号），而动态 import 一个 CJS 模块时
// 具名导出要靠 cjs-module-lexer 静态检出；检不出来就只剩 `default`，解构得到 undefined。CI run
// 49060591684 的 Node 18 腿正是这样断的：三条 vite 腿 `no output` + `viteBuild is not a function`，
// 后面的 Package check / Peer contract 整条被 skipped。取用面收成「具名优先、default 兜底」，
// 拿不到就带着 node 版本直接 FAIL —— 引擎差异可以是红，不能是「没有读数」。
const viteNamespace = await import(pathToFileURL(req.resolve('vite')).href);
const viteBuild = viteNamespace.build ?? viteNamespace.default?.build;
if (typeof viteBuild !== 'function') {
  console.error(
    `FAIL: tree-shaking gate\n  vite build API is ${typeof viteBuild} on node ${process.version}` +
      ` (resolved: ${req.resolve('vite')}) — namespace keys: ${Object.keys(viteNamespace).join(', ') || '(none)'}`
  );
  process.exit(1);
}

/**
 * SoButton-only 的 min 字节上限。两条「改前」腿都在 2026-12-12 用仓库外沙箱重测（同一入口、同一外部集，
 * esbuild 0.25.12 / vite 6.4.6 + rollup 4.70.2 / node v24.21.0；为什么必须在仓库外见文件头缺陷段）：
 *   · 同一份源码把 `preserveModules` 关掉（1 个 227,847 B 模块）→ esbuild 62,946 B / rollup 102,469 B；
 *   · 已发布的 `v0.2.0` tarball（sha1 971f4a76…，1 个 205,420 B 模块，`exports` 里没有 `./components/*`）
 *     → esbuild 56,581 B / rollup 90,196 B，且深路径那条入口在两处都直接 bundle 失败。
 * 当前读数是 1,141 B / 1,837 B。CHANGELOG 早先写的 62,600 B / 102,730 B 无测量件可查（批次三 留在
 * D:/tmp 的 bundle 证据只有 preserveModules 开着的三份 b3-bundle-*.txt），形状与上面的关旗腿吻合，
 * 但复算不出，故本段只保留能复算的读数。
 * 12,000 是「一个组件 + 它真正用到的 utils/theme 运行时」的量级，不是随手取的整数。
 */
const BUDGET = 12_000;
const EXTERNALS = ['react', 'react-dom', 'react/jsx-runtime'];

function versionOf(pkg) {
  return JSON.parse(readFileSync(req.resolve(`${pkg}/package.json`), 'utf8')).version;
}

// bundler 的报错第一行才可读，剩下的都是它自己的调用栈。
function firstLine(message) {
  return String(message).split(/\r?\n/).find((line) => line.trim() !== '') ?? 'unknown error';
}

function mirrorPackage(target) {
  copyFileSync(resolve(root, 'package.json'), join(target, 'package.json'));
  const walk = (from, to) => {
    mkdirSync(to, { recursive: true });
    for (const entry of readdirSync(from, { withFileTypes: true })) {
      const src = join(from, entry.name);
      const dst = join(to, entry.name);
      if (entry.isDirectory()) walk(src, dst);
      else copyFileSync(src, dst);
    }
  };
  walk(resolve(root, 'dist'), join(target, 'dist'));
}

if (!existsSync(resolve(root, 'dist', 'index.js'))) {
  console.error(
    'FAIL: tree-shaking gate\n  dist/index.js is missing — this gate bundles the published shape, so run `npm run build` first.'
  );
  process.exit(1);
}

const sandbox = join(root, 'node_modules', '.soforge-tree-shake');
rmSync(sandbox, { recursive: true, force: true });
mkdirSync(sandbox, { recursive: true });
// 沙箱自己要有一份 package.json，且 **名字必须不同于被测包**。缺了它，入口往上找到的最近
// package.json 就是仓库根那一份（"name": "soforge-design" + exports → ./dist），Node 的 package
// self-reference 会把 'soforge-design' 直接解到仓库自己的 dist，cp 出来的镜像根本不参与 bundle。
// 2026-12-12 登记为缺陷，本轮经批准打断：下面这块 + 文件头那段就是修复。
writeFileSync(
  join(sandbox, 'package.json'),
  `${JSON.stringify({ name: 'soforge-tree-shake-sandbox', private: true }, null, 2)}\n`,
  'utf8'
);
const problems = [];

try {
  mkdirSync(join(sandbox, 'node_modules', manifest.name), { recursive: true });
  mirrorPackage(join(sandbox, 'node_modules', manifest.name));

  const probes = {
    barrel: "import { SoButton } from 'soforge-design';\nglobalThis.x = SoButton;\n",
    subpath: "import { SoButton } from 'soforge-design/components/button';\nglobalThis.x = SoButton;\n",
    all: "import * as SF from 'soforge-design';\nglobalThis.x = SF;\n"
  };
  for (const [name, code] of Object.entries(probes)) {
    writeFileSync(join(sandbox, `${name}.js`), code, 'utf8');
  }

  // 六行都先占位，失败的那条也要出现在表里，否则读数的人会以为探针少跑了一格。
  const report = {};
  for (const bundler of ['esbuild', 'vite']) {
    for (const name of Object.keys(probes)) report[`${bundler}.${name}`] = null;
  }
  for (const name of Object.keys(probes)) {
    try {
      const out = await esbuild.build({
        entryPoints: [join(sandbox, `${name}.js`)],
        bundle: true,
        format: 'esm',
        minify: true,
        write: false,
        external: EXTERNALS,
        target: 'es2022'
      });
      report[`esbuild.${name}`] = out.outputFiles[0].text.length;
    } catch (error) {
      // 解析不了本身就是结论（多半是 exports 少了一条），别让它以 esbuild 的堆栈出场。
      problems.push(`esbuild.${name} did not bundle: ${firstLine(error.message)}`);
    }
  }

  for (const name of Object.keys(probes)) {
    rmSync(join(sandbox, 'out'), { recursive: true, force: true });
    try {
      await viteBuild({
        root: sandbox,
        logLevel: 'error',
        configFile: false,
        build: {
          outDir: 'out',
          emptyOutDir: true,
          minify: true,
          sourcemap: false,
          lib: { entry: join(sandbox, `${name}.js`), formats: ['es'], fileName: () => 'chunk.js' },
          rollupOptions: { external: EXTERNALS }
        }
      });
      const file = join(sandbox, 'out', 'chunk.js');
      if (!existsSync(file)) throw new Error('no output file');
      report[`vite.${name}`] = statSync(file).size;
    } catch (error) {
      problems.push(`vite.${name} did not bundle: ${firstLine(error.message)}`);
    }
  }

  console.log(`node ${process.version}` +
    ` / esbuild ${versionOf('esbuild')}` +
    ` / vite ${versionOf('vite')}` +
    ` / rollup ${versionOf('rollup')}`);
  for (const [key, bytes] of Object.entries(report)) {
    console.log(`  ${key.padEnd(17)} ${bytes === null ? 'no output' : `${bytes} B`}`);
  }

  // 六格都必须有字节数。「没有产物」本身是结论，不能只靠上面那圈 catch 传出来——将来谁把
  // catch 改了口径，这一条仍然拦得住（2026-12-13 Node 18 腿的教训：no output 一度只差没人钉）。
  for (const [key, bytes] of Object.entries(report)) {
    if (bytes === null) problems.push(`${key} produced no artifact on node ${process.version}`);
  }

  for (const [key, bytes] of Object.entries(report)) {
    if (bytes === null) continue;
    if (!key.endsWith('.barrel') && !key.endsWith('.subpath')) continue;
    if (bytes > BUDGET) {
      problems.push(`${key} = ${bytes} B exceeds the ${BUDGET} B single-component budget`);
    }
  }

  // ② 子路径可达：用 Node 的解析器，不用我们自己的字符串拼接
  const subpaths = Object.keys(manifest.exports).filter((key) => key.startsWith('./components/'));
  if (subpaths.length === 0) problems.push('package.json advertises no ./components/* subpaths');
  const entryParent = pathToFileURL(join(sandbox, 'entry.js')).href;
  for (const subpath of subpaths) {
    const specifier = `${manifest.name}${subpath.slice(1)}`;
    let url;
    try {
      url = import.meta.resolve(specifier, entryParent);
    } catch (error) {
      problems.push(`${subpath} → ${error.code ?? error.message}`);
      continue;
    }
    const onDisk = fileURLToPath(url);
    if (!existsSync(onDisk) || statSync(onDisk).size === 0) {
      problems.push(`${subpath} → ${onDisk} is missing or empty`);
    }
  }
  if (problems.length === 0) {
    console.log(`  subpaths          ${subpaths.length}/${subpaths.length} resolve through Node's exports resolver`);
  }

  // 深路径不该比 barrel 更贵：若更贵，说明逐模块导出没有真正切断依赖图
  for (const bundler of ['esbuild', 'vite']) {
    const barrel = report[`${bundler}.barrel`];
    const deep = report[`${bundler}.subpath`];
    if (barrel === null || deep === null) continue;
    if (deep > barrel) {
      problems.push(`${bundler}: subpath import (${deep} B) is larger than barrel import (${barrel} B)`);
    }
  }
} finally {
  rmSync(sandbox, { recursive: true, force: true });
}

if (problems.length > 0) {
  console.error(`\nFAIL: tree-shaking gate\n  ${problems.join('\n  ')}`);
  console.error(
    'The published shape no longer keeps a single-component import small. See docs/API-ERGONOMICS-GAPS.md §3 G0-6.'
  );
  process.exit(1);
}
console.log(`Tree-shaking check passed (single-component budget ${BUDGET} B).`);
