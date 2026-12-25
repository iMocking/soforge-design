/**
 * G0-3 的产物层普查（修 D-1）：`classNames` / `styles` 的**每一个声明键**都必须真的落到 DOM 上。
 *
 * 为什么不能只靠 `src/style-props.test.tsx`：那份套件锁的是「接口声明了哪些键 + 少数几根的落地」，
 * 验收棒的变异注入 M5（把 `classNames` 的 part 后缀丢掉）跑完全绿 ⇒ 声明锁不构成落点锁。本文件把
 * 判据换成两件事：
 *  · **键集来自源码本身**（读 `src/components/*.tsx` 里的 `export type So<X>Part` 联合），所以新加一个
 *    part 键而忘记接线，会直接落到下面的用例里；手写键清单做不到这一点。
 *  · **每键一个唯一颜色**（不是全局同一个色），于是「把 A 键的行内样式抹到 B 节点上」也会红，
 *    而不只是「完全没抹」才红。
 *
 * 反向注入红证：`D:/tmp/fix1/d1-counterfactual.txt`（把 `styles?.empty` 撤掉 → 本文件红）。
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { SoButton, SoInput, SoModal, SoSelect, SoTable, SoWorktable } from './index.js';

// vitest 会把 `import.meta.url` 变成非 file: URL，仓库既有套件（public-types / icon-registry）都用 cwd 定位。
const root = resolve(process.cwd());
const componentDir = join(root, 'src', 'components');

/** 从组件源码里取声明的 part 键，键序即声明序。联合是跨行写法，所以按 `;` 截断。 */
function declaredKeys(component: string): string[] {
  const text = readFileSync(join(componentDir, `${component}.tsx`), 'utf8').replace(/\r/g, '');
  const match = text.match(new RegExp(`export type ${component}Part\\s*=\\s*([\\s\\S]*?);`));
  if (!match) throw new Error(`${component}Part union not found in src/components/${component}.tsx`);
  return [...match[1].matchAll(/'([A-Za-z0-9_]+)'/g)].map((found) => found[1]);
}

const components = readdirSync(componentDir)
  .filter((file) => /^So\w+\.tsx$/.test(file))
  .filter((file) => readFileSync(join(componentDir, file), 'utf8').includes('Part ='))
  .map((file) => file.replace(/\.tsx$/, ''))
  .sort();

/** 每个 (component,key) 一个唯一颜色，避免「颜色命中了别的节点」被当成通过。 */
function uniqueColor(component: string, key: string) {
  const index = declaredKeys(component).indexOf(key);
  if (index === -1) throw new Error(`${component}.${key} is not a declared part key`);
  return `rgb(${1 + (index % 5)}, ${1 + Math.floor(index / 5)}, 90)`;
}
const marker = (component: string, key: string) => `zz-${component}-${key}`;
const classMap = (component: string, keys: string[]) =>
  Object.fromEntries(keys.map((key) => [key, marker(component, key)]));
const styleMap = (component: string, keys: string[]) =>
  Object.fromEntries(keys.map((key) => [key, { color: uniqueColor(component, key) }]));

type Miss = { axis: 'class' | 'style'; part: string; key: string };
const misses: Miss[] = [];
const probed = new Map<string, Set<string>>();
/** 与验收棒 `out/parts-dom.json` 同形的逐键读数；测试自己不写文件（CI 在 Linux 上跑）。 */
const rows: Array<{
  part: string;
  key: string;
  classFound: boolean;
  styleFound: boolean;
  tag: string;
  baseClass: string;
  dom: string;
}> = [];

/**
 * 一个场景：注入该场景覆盖的键，渲染，可选地做一步交互（打开面板 / 输入过滤词），然后逐键查落点。
 * 查 DOM 用 `document`，因为浮层与菜单挂在 `document.body` 的 Portal 上。
 */
function probe(
  component: string,
  keys: string[],
  ui: () => ReactElement,
  after?: () => void
) {
  const view = render(ui());
  if (after) after();
  for (const key of keys) {
    const node = document.querySelector(`.${marker(component, key)}`) as HTMLElement | null;
    const classFound = Boolean(node);
    const styleFound = Boolean(node && node.style.color === uniqueColor(component, key));
    rows.push({
      part: component,
      key,
      classFound,
      styleFound,
      tag: node?.tagName ?? '',
      baseClass: node ? Array.from(node.classList).filter((c) => !c.startsWith('zz-')).join(' ') : '',
      dom: node && !styleFound ? node.outerHTML.slice(0, 200) : ''
    });
    if (!node) {
      misses.push({ axis: 'class', part: component, key });
      continue;
    }
    if (!styleFound) {
      misses.push({ axis: 'style', part: component, key });
    }
    if (!probed.has(component)) probed.set(component, new Set());
    probed.get(component)!.add(key);
  }
  view.unmount();
  // Portal 残留会污染下一个场景的同名键，所以按类名摘掉。
  for (const node of Array.from(
    document.querySelectorAll('.so-modal-overlay, .so-drawer-overlay, .so-select__menu, .so-popover')
  )) {
    node.remove();
  }
}

const inject = (component: string, keys: string[]) => ({
  classNames: classMap(component, keys) as never,
  styles: styleMap(component, keys) as never
});

const declaredTotal = components.reduce((sum, c) => sum + declaredKeys(c).length, 0);

describe('declared part keys are enumerated from source', () => {
  it('finds the six components that declare part keys and their key counts', () => {
    expect(components).toEqual(['SoButton', 'SoInput', 'SoModal', 'SoSelect', 'SoTable', 'SoWorktable']);
    expect(Object.fromEntries(components.map((c) => [c, declaredKeys(c).length]))).toEqual({
      SoButton: 3,
      SoInput: 9,
      SoModal: 8,
      SoSelect: 16,
      SoTable: 14,
      SoWorktable: 5
    });
    expect(declaredTotal).toBe(55);
  });
});

describe('classNames and styles both reach the DOM for every declared part key', () => {
  it('SoButton (root/content need no state, spinner needs loading)', () => {
    const keys = ['root', 'content'];
    probe('SoButton', keys, () => <SoButton {...inject('SoButton', keys)}>go</SoButton>);
    probe(
      'SoButton',
      ['spinner'],
      () => <SoButton loading {...inject('SoButton', ['spinner'])}>go</SoButton>
    );
  });

  it('SoInput (8 keys in one render, passwordToggle needs type="password")', () => {
    const keys = ['root', 'control', 'input', 'prefix', 'suffix', 'clear', 'count', 'error'];
    probe(
      'SoInput',
      keys,
      () => (
        <SoInput
          value="abc"
          onChange={() => {}}
          clearable
          showCount
          maxLength={10}
          error="boom"
          prefix={<span>P</span>}
          suffix={<span>S</span>}
          {...inject('SoInput', keys)}
        />
      )
    );
    probe(
      'SoInput',
      ['passwordToggle'],
      () => (
        <SoInput type="password" value="secret" onChange={() => {}} {...inject('SoInput', ['passwordToggle'])} />
      )
    );
  });

  it('SoSelect (15 visible open, empty needs a non-matching query)', () => {
    const keys = [
      'root', 'control', 'trigger', 'value', 'caret', 'clear', 'error', 'menu', 'search',
      'searchInput', 'option', 'optionBody', 'optionLabel', 'optionDescription', 'optionCheck'
    ];
    probe(
      'SoSelect',
      keys,
      () => (
        <SoSelect
          value="a"
          clearable
          searchable
          invalid
          error="bad"
          defaultOpen
          options={[
            { label: 'Alpha', value: 'a', description: 'first' },
            { label: 'Beta', value: 'b', description: 'second' }
          ]}
          {...inject('SoSelect', keys)}
        />
      )
    );
    probe(
      'SoSelect',
      ['empty'],
      () => (
        <SoSelect searchable defaultOpen options={[{ label: 'Alpha', value: 'a' }]} {...inject('SoSelect', ['empty'])} />
      ),
      () => {
        const search = document.querySelector('.so-select__search input') as HTMLInputElement;
        expect(search).toBeTruthy();
        fireEvent.change(search, { target: { value: 'nothing-matches-this' } });
      }
    );
  });

  it('SoModal (8 keys, open with footer and description)', () => {
    const keys = ['overlay', 'root', 'header', 'title', 'description', 'body', 'footer', 'close'];
    probe(
      'SoModal',
      keys,
      () => (
        <SoModal open title="T" description="D" showFooter onOpenChange={() => {}} {...inject('SoModal', keys)}>
          body text
        </SoModal>
      )
    );
  });

  it('SoTable (12 keys with data, empty and loading need their own renders)', () => {
    const keys = [
      'root', 'scroll', 'table', 'header', 'headerCell', 'body', 'row', 'cell', 'expand',
      'expandedRow', 'expandedCell', 'sort'
    ];
    probe(
      'SoTable',
      keys,
      () => (
        <SoTable
          columns={[{ key: 'a', title: 'A', sortable: true }, { key: 'b', title: 'B' }]}
          rowKey="a"
          data={[{ a: 1, b: 2 }]}
          expandable={{ defaultExpandedRowKeys: [1], expandedRowRender: () => <span>extra</span> }}
          {...inject('SoTable', keys)}
        />
      )
    );
    probe(
      'SoTable',
      ['empty'],
      () => <SoTable columns={[{ key: 'a', title: 'A' }]} rowKey="a" data={[]} {...inject('SoTable', ['empty'])} />
    );
    probe(
      'SoTable',
      ['loading'],
      () => (
        <SoTable loading columns={[{ key: 'a', title: 'A' }]} rowKey="a" data={[{ a: 1 }]} {...inject('SoTable', ['loading'])} />
      )
    );
  });

  it('SoWorktable (5 keys; resizer only exists with resizable)', () => {
    const keys = ['root', 'header', 'aside', 'main', 'resizer'];
    probe(
      'SoWorktable',
      keys,
      () => <SoWorktable resizable header="顶" aside="侧" main="主" {...inject('SoWorktable', keys)} />
    );
  });

  it('census: no declared key is missing a class or a style landing', () => {
    // 覆盖率先算：漏跑一个键（新声明的键忘了加场景）必须红，而不是让 misses 保持空。
    const uncovered: string[] = [];
    for (const component of components) {
      const hit = probed.get(component) ?? new Set<string>();
      for (const key of declaredKeys(component)) if (!hit.has(key)) uncovered.push(`${component}.${key}`);
    }
    // eslint-disable-next-line no-console
    console.log(`PARTS-DOM ${JSON.stringify(rows)}`);
    // eslint-disable-next-line no-console
    console.log(`PARTS-MISS ${JSON.stringify({ uncovered, misses })}`);
    expect(uncovered).toEqual([]);
    expect([...probed.values()].reduce((n, set) => n + set.size, 0)).toBe(declaredTotal);
    expect(rows).toHaveLength(declaredTotal);
    expect(misses).toEqual([]);
  });
});
