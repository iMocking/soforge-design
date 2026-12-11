import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * P1-4 的守卫：公开类型一旦在模块里声明，就必须从 `src/index.ts` 再导出，否则下游写不出
 * 类型完备的受控用法，而 `npm run typecheck` 看不见这个缺口（没有任何地方 import 它）。
 * 双向断言：漏导出（声明了没进 barrel）与空导出（barrel 里有、声明已删）都会红。
 */

/** src 下所有声明公开 API 的模块：排除 barrel、测试与样式目录。 */
function sourceModules(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(resolve(process.cwd(), dir), { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== 'styles') found.push(...sourceModules(path));
    } else if (/\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') && entry.name !== 'index.ts') {
      found.push(path);
    }
  }
  return found.sort();
}

function declaredTypes(): Map<string, string> {
  const names = new Map<string, string>();
  for (const file of sourceModules('src')) {
    const text = readFileSync(resolve(process.cwd(), file), 'utf8');
    for (const match of text.matchAll(/^export (?:interface|type) ([A-Za-z0-9_]+)/gm)) {
      names.set(match[1], file);
    }
  }
  return names;
}

/** barrel 里的 `export type { … } from` 名单，允许换行书写。 */
function barrelTypes(): Set<string> {
  const text = readFileSync(resolve(process.cwd(), 'src/index.ts'), 'utf8');
  const names = new Set<string>();
  for (const block of text.matchAll(/export type \{([\s\S]*?)\} from/g)) {
    for (const entry of block[1].split(',')) {
      const name = entry.trim();
      if (name) names.add(name);
    }
  }
  return names;
}

describe('public type surface', () => {
  const declared = declaredTypes();
  const exported = barrelTypes();

  it('re-exports every type declared in src', () => {
    const missing = [...declared.keys()].filter((name) => !exported.has(name));
    expect(missing).toEqual([]);
  });

  it('exports no type that src stops declaring', () => {
    const stale = [...exported].filter((name) => !declared.has(name));
    expect(stale).toEqual([]);
  });

  it('keeps the P1-4 restorations and the P1-2 host props exported', () => {
    const restored = [
      'SoCheckboxValue',
      'SoCheckboxGroupOrientation',
      'SoCheckboxGroupOption',
      'SoCheckboxOption',
      'SoDropdownPlacement',
      'SoInputSize',
      'SoPaginationRange',
      'SoStepStatus',
      'SoTextareaSize',
      'SoTextareaResize',
      'SoMessageHostProps'
    ];
    expect(restored.filter((name) => !exported.has(name))).toEqual([]);
  });

  it('ships no aliased type re-export that the census would miss', () => {
    const text = readFileSync(resolve(process.cwd(), 'src/index.ts'), 'utf8');
    expect([...text.matchAll(/export type \{[\s\S]*?\} from/g)].filter((b) => /\bas\b/.test(b[0]))).toEqual(
      []
    );
  });
});
