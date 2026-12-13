import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 0.3.0 把两份样式表包进了 `@layer`。这不只是写法变化：不支持层叠层级的浏览器会把块内规则
 * 整条丢掉（Chrome < 99 / Safari < 15.4 / Firefox < 97 是「没有样式」，不是「样式退化」），
 * 而不分层的宿主 CSS 从现在起会盖过分层的库 CSS。所以支持基线必须由闸门钉住，而不是只写在
 * README 里。本文件同时钉住分段结果与 `!important` 的裁决结果。
 */

/** caniuse「CSS Cascade layers」的首个稳定版本，也是 README 支持声明的唯一口径。 */
const LAYER_BASELINE: Record<string, [number, number]> = {
  chrome: [99, 0],
  edge: [99, 0],
  safari: [15, 4],
  firefox: [97, 0]
};

const ORDER_STATEMENT = '@layer so-tokens, so-base, so-components;';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const compare = (a: [number, number], b: [number, number]) => a[0] - b[0] || a[1] - b[1];

/** 去掉块注释与空行，避免「注释里提到了被删掉的语句」把源码层计数污染成假绿/假红。 */
function codeLines(source: string) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function layerBlock(source: string, name: string) {
  const lines = source.split('\n');
  const open = lines.findIndex((line) => line.trim() === `@layer ${name} {`);
  const close = lines.findIndex((line) => line.trim() === `} /* end @layer ${name} */`);
  expect(open, `缺少 @layer ${name} 的开始行`).toBeGreaterThanOrEqual(0);
  expect(close, `缺少 @layer ${name} 的结束标记（成对标记是剥离与断言的前提）`).toBeGreaterThan(open);
  return lines.slice(open + 1, close).join('\n');
}

describe('@layer 支持基线（P0 破坏性变更守卫）', () => {
  it('browserslist 每个引擎的下界都达到 @layer 的首个稳定版本', () => {
    const queries = JSON.parse(read('package.json')).browserslist as string[];
    const parsed = queries.map((query) => {
      const m = /^([a-z]+)\s*>=\s*(\d+)(?:\.(\d+))?$/.exec(query.trim());
      expect(m, `browserslist 条目要写成 "<engine> >= <major>[.<minor>]"，实测：${query}`).not.toBeNull();
      return { query, engine: m![1], version: [Number(m![2]), Number(m![3] ?? 0)] as [number, number] };
    });

    const missing = Object.keys(LAYER_BASELINE).filter(
      (engine) => !parsed.some((entry) => entry.engine === engine)
    );
    expect(missing, '基线覆盖的引擎必须出现在 browserslist 里，否则守卫会空转').toEqual([]);

    const tooLow = parsed
      .filter((entry) => compare(entry.version, LAYER_BASELINE[entry.engine]) < 0)
      .map((entry) => `${entry.query} 低于 @layer 基线 ${LAYER_BASELINE[entry.engine].join('.')}`);
    expect(tooLow, '低于基线的浏览器会整块丢弃 @layer 内的样式').toEqual([]);
  });

  it('两份样式表都以同一条顺序声明打头，层开始与结束成对', () => {
    for (const source of ['src/styles/styles.css', 'src/styles/tokens.css']) {
      const text = read(source);
      const lines = text.split('\n').map((line) => line.trim());
      expect(lines.filter((line) => line === ORDER_STATEMENT).length, `${source} 顺序声明条数`).toBe(1);

      const orderAt = lines.indexOf(ORDER_STATEMENT);
      const firstBlock = lines.findIndex((line) => /^@layer [\w-]+ \{$/.test(line));
      const firstImport = lines.findIndex((line) => line.startsWith('@import'));
      expect(orderAt, `${source} 缺少顺序声明`).toBeGreaterThanOrEqual(0);
      expect(orderAt, `${source} 顺序声明必须早于层块`).toBeLessThan(firstBlock);
      if (firstImport >= 0) {
        expect(orderAt, `${source} 顺序声明必须早于 @import，否则名次会被首现顺序绑定`).toBeLessThan(firstImport);
      }
      expect(lines.filter((line) => /^@layer [\w-]+ \{$/.test(line)).length, `${source} 层开始行数`).toBe(
        lines.filter((line) => /^\} \/\* end @layer [\w-]+ \*\/$/.test(line)).length
      );
    }
  });

  it('分段落点：令牌在 so-tokens，reset 在 so-base，组件在 so-components', () => {
    const styles = read('src/styles/styles.css');
    const base = layerBlock(styles, 'so-base');
    const components = layerBlock(styles, 'so-components');
    const tokens = layerBlock(read('src/styles/tokens.css'), 'so-tokens');

    // 193 = 189 条 --so-* 令牌 + 4 条 color-scheme（postcss 实测口径一致）。
    // 188/184 → 193/189 on 2026-12-13：§9.9 在 5 个主题块各加 1 条派生令牌 --so-color-focus-on-accent。
    expect(codeLines(tokens).filter((line) => /^[a-z-]+:/.test(line)).length, 'so-tokens 里的声明数').toBe(193);
    expect(codeLines(tokens).filter((line) => line.startsWith('--so-')).length, '其中令牌数').toBe(189);
    for (const reset of [
      'html[data-so-theme] {',
      'html[data-so-theme] body {',
      'box-sizing: border-box;',
      ':where(html[data-so-theme]) :where(button, input, textarea, select) {'
    ]) {
      expect(base, `so-base 少了 reset：${reset}`).toContain(reset);
    }
    expect(base, '组件规则不得落进 so-base').not.toContain('.so-button');
    expect(components).toContain('.so-button {');
    expect(components).toContain('@keyframes so-spin');
    expect(components).toContain('@media (prefers-reduced-motion: reduce)');
    expect(base).not.toContain('@media');
  });

  it('库内 !important 只剩 prefers-reduced-motion 那两条', () => {
    const styles = codeLines(read('src/styles/styles.css'));
    const tokens = codeLines(read('src/styles/tokens.css'));
    const sites = styles.filter((line) => line.includes('!important'));
    expect(sites).toEqual(['animation: none !important;', 'transition: none !important;']);
    expect(tokens.filter((line) => line.includes('!important'))).toEqual([]);
    const mediaAt = styles.findIndex((line) => line.startsWith('@media (prefers-reduced-motion: reduce)'));
    expect(mediaAt, 'reduced-motion 块不见了').toBeGreaterThanOrEqual(0);
    expect(styles.lastIndexOf(sites[0]), 'animation 必须落在 reduced-motion 块内').toBeGreaterThan(mediaAt);
  });
});
