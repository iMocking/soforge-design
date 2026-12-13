import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

function emitStyleAssets(): Plugin {
  return {
    name: 'emit-style-assets',
    generateBundle() {
      for (const file of ['styles.css', 'tokens.css']) {
        this.emitFile({
          type: 'asset',
          fileName: file,
          source: readFileSync(
            fileURLToPath(new URL(`./src/styles/${file}`, import.meta.url)),
            'utf8'
          )
        });
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), emitStyleAssets()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // G0-6：map 继续发，但不再内嵌 `sourcesContent`。同一模块形态下的 A/B（2026-12-12 修复轮，在
    // /d/tmp/fix1/pmoff 这份只翻一个 flag 的副本上跑 `npm run build && npm pack --dry-run --json`）：
    // 内嵌 979,488 B / map 51 个文件 464,664 B → 关掉 656,933 B / 142,109 B，两边差值同为 322,555 B
    // （只有 sourcesContent 动了），而 900,000 B 上限在内嵌那一侧是过不去的——它才是尺寸门真正的那一刀。
    // 本树现读 688,689 B（`pack:check`）；README/CHANGELOG 入包，动文档就要重测，最新一次记在 check-package。
    // 代价：消费者点进栈帧只能看到 `src/components/SoButton.tsx:NN` 这个位置，源码文本要从仓库取。
    sourcemap: true,
    minify: false,
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: 'index',
      cssFileName: 'styles'
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react', '@floating-ui/react'],
      output: {
        // G0-6：逐模块出文件，让 `soforge-design/components/button` 这类子路径有对应的物理文件，
        // 也让只 import 一个组件的消费者在 bundler 侧少背一层 barrel。`dist/index.js` 仍是
        // barrel（入口本身按源码路径落盘，preserveModules 不改名）。
        preserveModules: true,
        preserveModulesRoot: 'src',
        // Vite 在 lib 模式把 entryFileNames 钉成 `index`，preserveModules 下会让 51 个模块
        // 全塌成 `dist/index2.js…index51.js`（实测）。`[name]` 在 preserveModules 下带目录，
        // 于是产物回到 `dist/components/SoButton.js` 这种与 src 同形的路径——子路径导出要的就是它。
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        // preserveModules 与 inlineDynamicImports 互斥；Vite 在 lib 单入口下会默认开内联，
        // 这里显式关掉（src 里没有动态 import，关掉无行为差）。
        inlineDynamicImports: false,
        sourcemapExcludeSources: true
      }
    }
  }
});
