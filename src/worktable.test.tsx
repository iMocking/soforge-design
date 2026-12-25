/**
 * `SoWorktable` 的组件向套件：三区域排版、sash 的拖动/键盘/双击三条调宽路径，以及五个 part 键
 * 的注入落点。
 *
 * 断言的口径都取「把实现改坏就会红」：
 *  - 宽度只读根节点的那条自定义属性（排版与 ARIA 共用一个入点，读第二个地方就会锁不住同源）；
 *  - 拖动用 `new MouseEvent('pointerdown'…)` 携带 `clientX`（jsdom 无 PointerEvent 构造函数，
 *    见 `src/chat-composer.test.tsx:156` 同一形制）；`pointerId` 由用例挂到事件对象上，
 *    捕获的注入方向（哪个节点、哪个 id）单独一条锁；
 *  - 钳制下界与上界各跑一次，反向注入去掉 `Math.min` 上界时「钳制到 480」这条必须红；
 *  - 键盘四条路径（`ArrowRight` 连按两次）落五个绝对数（268 / 300 / 292 / 480 / 180），步进常量改成 0 立刻红；
 *  - sash 的父节点是根 `section` 而不是侧栏，样式表里锁住侧栏的 `overflow-x: hidden`、sash 的
 *    `grid-area: aside` 与 coarse 块的命中条宽度：把 sash 塞回侧栏的滚动盒会在侧栏底部撑出一条
 *    横向滚动条，并且让它随滚动跑掉；
 *  - 排版按「列轨数 == 区域串每行列数」逐条查（含 480px 块），并把宽度交给
 *    `grid-template-columns: var(--so-worktable-aside-width…)` 这件事本身锁住；
 *  - 上界走假件 ResizeObserver（jsdom 既无该 API、`clientWidth` 也恒为 0），于是「减掉 grid gap」
 *    这一项在 8px / 16px 两档读数下必须给出 352 / 344，少减 gap 就两档都红；这两档由用例直接喂
 *    `getComputedStyle`（真正的写者是 `.so-space--small` / `--large` 与 `SoSpace` 的数字 `size`，
 *    它们都在组件外面，套件里没有能改全局样式的入口）；
 *  - 回收有两个写者：容器收窄走观测回调（`aria-valuenow <= aria-valuemax` 当场成立），
 *    `minAsideWidth` / `maxAsideWidth` 改档走边界 effect——布局没动，`ResizeObserver` 不会投递；
 *    两条都对受控值豁免（不改显示宽度、不发回调），且边界已包含宽度时零回调；
 *  - `onChange` / `onInput` 的锁在类型层（`@ts-expect-error`），红的是 `npm run typecheck` 而不是本文件。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SoWorktableProps } from './index.js';
import { LocaleProvider, SoWorktable, enUS } from './index.js';

const root = (container: HTMLElement) => container.firstElementChild as HTMLElement;
const widthOf = (container: HTMLElement) =>
  root(container).style.getPropertyValue('--so-worktable-aside-width');
const separator = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[role=separator]');

/**
 * 只取「写在行首的那条基础规则」的规则体：媒体块里的降级版带缩进，天然被排除；出现次数断言为 1，
 * 免得样式表里多出一条同名顶层规则时，这条锁静默读到了别处。
 */
function readBaseRule(selector: string) {
  const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
  const anchor = `\n${selector} {`;
  expect(styles.split(anchor).length - 1, `${selector} base rule occurrences`).toBe(1);
  const start = styles.indexOf(anchor) + 1;
  return styles.slice(styles.indexOf('{', start) + 1, styles.indexOf('}', start));
}

/** 取某个顶层 `@media` 块内部的一条缩进规则（块以顶格的 `}` 收尾，本文件的排版始终如此）。 */
function readMediaRule(block: string, selector: string) {
  const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
  const header = styles.indexOf(block);
  expect(header, `${block} present`).toBeGreaterThan(-1);
  const after = styles.slice(header + block.length);
  const end = after.indexOf('\n}');
  expect(end, `${block} closes at line start`).toBeGreaterThan(-1);
  const body = after.slice(0, end);
  const anchor = `\n  ${selector} {`;
  expect(body.split(anchor).length - 1, `${selector} inside ${block}`).toBe(1);
  const at = body.indexOf(anchor);
  return body.slice(body.indexOf('{', at) + 1, body.indexOf('}', at));
}

/** 按顶层空格切值：`minmax(0, 1fr)` 里的逗号与括号不能当成轨的分隔。 */
function gridTracks(value: string) {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of value.trim()) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ' ' && depth === 0) {
      if (current) parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  if (current) parts.push(current);
  return parts;
}

/** 一条规则里的列轨数（`null` = 这条不声明、继承基准）与 `grid-template-areas` 每行的列数。 */
function gridShape(rule: string) {
  const columns = /grid-template-columns:([^;]*);/.exec(rule);
  const areas = /grid-template-areas:([^;]*);/.exec(rule);
  expect(areas, 'grid-template-areas present').not.toBeNull();
  return {
    tracks: columns ? gridTracks(columns[1]).length : null,
    rows: (areas![1].match(/'[^']*'/g) ?? []).map((row) => row.slice(1, -1).trim().split(/\s+/).length)
  };
}

/** 假件 ResizeObserver：只记下回调与 observe 目标，投递时机交给用例（真实浏览器 observe 即投一次）。 */
function stubResizeObserver() {
  const callbacks: Array<() => void> = [];
  const observed: string[] = [];
  let disconnected = 0;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        callbacks.push(callback);
      }
      observe(node: Element) {
        observed.push(node.classList?.[0] ?? node.tagName);
      }
      disconnect() {
        disconnected += 1;
      }
    }
  );
  return {
    fire: () => callbacks.forEach((callback) => callback()),
    observed: () => observed.slice(),
    disconnected: () => disconnected
  };
}

/** jsdom 不级联外部样式表，`columnGap` 读回来是空串，所以 gap 这一项由用例喂。 */
function stubColumnGap(columnGap: string) {
  const spy = vi
    .spyOn(window, 'getComputedStyle')
    .mockReturnValue({ columnGap } as CSSStyleDeclaration);
  return () => spy.mockRestore();
}

/** 把根节点的 `clientWidth` 钉住（jsdom 里它是原型上的常量 0）。 */
function setClientWidth(node: HTMLElement, clientWidth: number) {
  Object.defineProperty(node, 'clientWidth', { configurable: true, value: clientWidth });
}

/** jsdom has no PointerEvent constructor, so a MouseEvent carries `clientX` into the handler. */
function pointer(node: Element, type: string, clientX?: number, button = 0) {
  fireEvent(node, new MouseEvent(type, { bubbles: true, cancelable: true, clientX, button }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('slots and grid degradation', () => {
  it('renders each slot into its own BEM region node', () => {
    const { container } = render(<SoWorktable header="顶" aside="侧" main="主" />);
    const header = container.querySelector('header.so-worktable__header');
    const aside = container.querySelector('aside.so-worktable__aside');
    const main = container.querySelector('div.so-worktable__main');

    expect(header?.textContent).toBe('顶');
    expect(aside?.textContent).toBe('侧');
    expect(main?.textContent).toBe('主');
    expect(root(container).tagName).toBe('SECTION');
    expect(root(container).className).toBe('so-worktable');
  });

  it('renders no <main> landmark: the region node is a div, so a page main can hold it', () => {
    // 本组件的 main 槽常常正好落在文档的 <main> 里面（playground 就是那样用的），自己再发一个
    // `<main>` 就是非法的 landmark 后代嵌套；门禁没有 lint 这一道，所以锁在这里。
    const { container } = render(<SoWorktable header="顶" aside="侧" main="主" />);
    expect(container.querySelector('main')).toBeNull();
    expect(container.querySelector('.so-worktable__main')?.tagName).toBe('DIV');
  });

  it('renders no node for an absent slot', () => {
    const { container } = render(<SoWorktable main="主" />);
    expect(container.querySelector('header')).toBeNull();
    expect(container.querySelector('aside')).toBeNull();
    expect(container.querySelector('.so-worktable__main')?.textContent).toBe('主');
    expect(root(container)).toHaveClass('so-worktable--no-header', 'so-worktable--no-aside');
    // 没有侧栏就没有宽度可写：根节点不带那条属性。
    expect(widthOf(container)).toBe('');
  });

  it('renders no node for an absent main slot either, on the same terms as header and aside', () => {
    const { container } = render(<SoWorktable aside="侧" />);
    expect(container.querySelector('.so-worktable__main')).toBeNull();
    expect(container.querySelector('aside.so-worktable__aside')).not.toBeNull();
  });

  it('degrades the template when the header is missing, without dropping the aside width', () => {
    const { container } = render(<SoWorktable aside="侧" main="主" />);
    expect(root(container)).toHaveClass('so-worktable--no-header');
    expect(root(container)).not.toHaveClass('so-worktable--no-aside');
    expect(widthOf(container)).toBe('260px');
  });

  it('keeps the track count and the area columns in step, base and degraded alike', () => {
    // C-3：`--no-aside` 一度写 1 条列轨配 2 列区域名（多出来的列名靠浏览器丢弃），而 480px 块
    // 一直是单列写法，两处口径不一。这里按「区域串每行列数 == 生效列轨数」逐条查。
    expect(gridShape(readBaseRule('.so-worktable'))).toEqual({ tracks: 2, rows: [2, 2] });
    expect(gridShape(readBaseRule('.so-worktable--no-header'))).toEqual({ tracks: null, rows: [2] });
    expect(gridShape(readBaseRule('.so-worktable--no-aside'))).toEqual({ tracks: 1, rows: [1, 1] });
    expect(gridShape(readBaseRule('.so-worktable--no-header.so-worktable--no-aside'))).toEqual({
      tracks: 1,
      rows: [1]
    });
    // E-3：宽度确实交给 grid 消费，而不是只写进 ARIA —— 列轨读的就是那条自定义属性。
    expect(readBaseRule('.so-worktable')).toContain(
      'grid-template-columns: var(--so-worktable-aside-width'
    );
    // 窄屏块同样是单列堆叠，且行语义（header 自适应、内容行吃满）与基准对齐。
    expect(gridShape(readMediaRule('@media (max-width: 480px)', '.so-worktable'))).toEqual({
      tracks: 1,
      rows: [1, 1, 1]
    });
  });

  it('keeps the consumer className alongside the modifiers', () => {
    const { container } = render(<SoWorktable main="主" className="host-shell" />);
    expect(root(container).className).toBe('so-worktable so-worktable--no-aside so-worktable--no-header host-shell');
  });
});

describe('sash lives outside the rail scroll box', () => {
  it('parents the separator to the root section, not to the scrolling aside', () => {
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const sash = separator(container) as HTMLElement;
    const aside = container.querySelector('aside') as HTMLElement;

    expect(sash.parentElement).toBe(root(container));
    expect(aside.contains(sash)).toBe(false);
    // 区域节点仍是三个，sash 插在侧栏与主区之间：Tab 从侧栏走到 sash，再进主区。
    expect([...root(container).children].map((node) => node.className)).toEqual([
      'so-worktable__aside',
      'so-worktable__resizer',
      'so-worktable__main'
    ]);
  });

  it('clips the rail on the x axis so a wide child cannot raise a bottom scrollbar', () => {
    const asideRule = readBaseRule('.so-worktable__aside');
    expect(asideRule).toContain('overflow-x: hidden');
    expect(asideRule).toContain('overflow-y: auto');
  });

  it('positions the sash by the aside grid area, which is how it escapes the rail', () => {
    const resizerRule = readBaseRule('.so-worktable__resizer');
    expect(resizerRule).toContain('position: absolute');
    expect(resizerRule).toContain('grid-area: aside');
  });

  it('keeps the hit band centred on the boundary column, so widening it moves nothing else', () => {
    // `right` 是宽度的一半（8px → -4px），可见线走 50% 锚点：这两条一起成立，coarse 块才
    // 只需要换宽度、不需要再覆写 `::after` 的位置。
    const resizerRule = readBaseRule('.so-worktable__resizer');
    expect(resizerRule).toContain('right: -4px');
    expect(resizerRule).toContain('width: 8px');
    expect(readBaseRule('.so-worktable__resizer::after')).toContain('left: calc(50% - 1px)');
  });

  it('takes the shared touch target as its hit band on coarse pointers', () => {
    const coarse = readMediaRule(
      '@media (pointer: coarse), (max-width: 640px)',
      '.so-worktable__resizer'
    );
    expect(coarse).toContain('width: var(--so-touch-target)');
    expect(coarse).toContain('right: calc(var(--so-touch-target) / -2)');
  });
});

describe('container-measured ceiling', () => {
  it('falls back to maxAsideWidth when the host has no ResizeObserver (jsdom, SSR)', () => {
    // 守卫路径本身要有读数：`typeof ResizeObserver === 'undefined'` 时不许抛、也不许把
    // 一个量不到的容器当成上界。服务端渲染走的是同一条分支（见 ssr.test.tsx 那条 resizable 用例）。
    vi.stubGlobal('ResizeObserver', undefined);
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    expect(separator(container)).toHaveAttribute('aria-valuemax', '480');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '260');
  });

  it('observes the root and the main pane on mount, and disconnects on unmount', () => {
    const observer = stubResizeObserver();
    const { unmount } = render(<SoWorktable resizable aside="侧" main="主" />);
    expect(observer.observed()).toEqual(['so-worktable', 'so-worktable__main']);
    unmount();
    expect(observer.disconnected()).toBe(1);
  });

  it('observes nothing while resizable is off', () => {
    const observer = stubResizeObserver();
    render(<SoWorktable aside="侧" main="主" />);
    expect(observer.observed()).toEqual([]);
  });

  it('updates the ceiling from the observation, before any interaction', () => {
    // 验收登记的那条「首帧 aria-valuemax 回落成 480，交互后才自纠」：observe 会立刻投一次
    // 当前尺寸，所以这里只 fire()、不碰键盘也不拖动，就必须已经量到 560 - 8 - 200。
    // 每次 fire 都包在 act 里：观测回调落在 React 的事件系统之外，不刷新的话下面的断言
    // 会是「还没变」的假绿。
    const observer = stubResizeObserver();
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    expect(separator(container)).toHaveAttribute('aria-valuemax', '480');
    setClientWidth(root(container), 560);
    const restore = stubColumnGap('8px');
    act(() => observer.fire());
    restore();
    expect(separator(container)).toHaveAttribute('aria-valuemax', '352');
  });

  it('drops the grid gap out of the floor, and follows it when an ancestor changes it', () => {
    // MAIN_FLOOR 量的是 main 实得的宽度：容器 560 时上界是 352（gap 8px）而不是 360（漏算 gap）。
    // 少减 gap 的形制在两档 gap 下给出同一个数，所以第二条断言才是这一项的锁。
    const observer = stubResizeObserver();
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    setClientWidth(root(container), 560);
    let restore = stubColumnGap('8px');
    act(() => observer.fire());
    restore();
    expect(separator(container)).toHaveAttribute('aria-valuemax', '352');
    restore = stubColumnGap('16px');
    act(() => observer.fire());
    restore();
    expect(separator(container)).toHaveAttribute('aria-valuemax', '344');
    // 同一个上界在处理器里生效：End 贴的是 344，不是 `maxAsideWidth`。
    fireEvent.keyDown(separator(container) as HTMLElement, { key: 'End' });
    expect(widthOf(container)).toBe('344px');
  });

  it('ignores a measurement of an unmounted or hidden container instead of trusting 0', () => {
    // jsdom 的 `clientWidth` 恒为 0：真按 0 算，上界就成了 `max(180, min(480, -208)) = 180`，
    // 一次拖动都动不了。断言「act 之后仍然没变」，所以这条不是没刷新的假绿。
    const observer = stubResizeObserver();
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const restore = stubColumnGap('8px');
    act(() => observer.fire());
    restore();
    expect(separator(container)).toHaveAttribute('aria-valuemax', '480');
    fireEvent.keyDown(separator(container) as HTMLElement, { key: 'End' });
    expect(widthOf(container)).toBe('480px');
  });

  it('takes the width back when the container shrinks, with no further interaction', () => {
    // D-1：只写 ceiling 的话，`upperBound()` 要等下一次拖动/按键才生效，验收因此读到
    // `aria-valuemax=272` 配 `aria-valuenow=352`（main 被压到地板以下）。收窄之后必须当场回收。
    const observer = stubResizeObserver();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" defaultAsideWidth={480} />
    );
    const restore = stubColumnGap('8px');
    setClientWidth(root(container), 560);
    act(() => observer.fire());
    expect(separator(container)).toHaveAttribute('aria-valuemax', '352');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '352');
    expect(widthOf(container)).toBe('352px');

    setClientWidth(root(container), 480);
    act(() => observer.fire());
    restore();
    const sash = separator(container) as HTMLElement;
    expect(sash).toHaveAttribute('aria-valuemax', '272');
    expect(sash).toHaveAttribute('aria-valuenow', '272');
    expect(widthOf(container)).toBe('272px');
    expect(Number(sash.getAttribute('aria-valuenow'))).toBeLessThanOrEqual(
      Number(sash.getAttribute('aria-valuemax'))
    );
  });

  it('leaves a controlled width alone when the container shrinks, and stays quiet', () => {
    // 受控值归调用方（README 与 CHANGELOG 都写了「不钳」）：收窄只动 `aria-valuemax`，
    // 既不改显示的宽度，也不许借回收之名发出一次 `onAsideWidthChange`。
    const onAsideWidthChange = vi.fn();
    const observer = stubResizeObserver();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" asideWidth={400} onAsideWidthChange={onAsideWidthChange} />
    );
    const restore = stubColumnGap('8px');
    setClientWidth(root(container), 560);
    act(() => observer.fire());
    restore();
    expect(separator(container)).toHaveAttribute('aria-valuemax', '352');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '400');
    expect(widthOf(container)).toBe('400px');
    expect(onAsideWidthChange).not.toHaveBeenCalled();
  });

  it('recomputes the ceiling with the current bounds, not the mount render\'s', () => {
    // 观测回调走 `measureRef`：effect 依赖里没有 props，把 `measure` 闭包进回调的话，rerender
    // 换掉的边界就进不了回收。判别点选在「容器上界低于 `minAsideWidth`」那一档：旧闭包会把宽度
    // 压到 180（越出 `aria-valuemin`），现边界则该守住 400。这一步之后不再改 props，所以它
    // 只走观测路径，与下面 `bounds-only reclaim` 那条只走边界的路径分流。
    const observer = stubResizeObserver();
    const { container, rerender } = render(
      <SoWorktable resizable aside="侧" main="主" defaultAsideWidth={340} />
    );
    let restore = stubColumnGap('8px');
    setClientWidth(root(container), 900);
    act(() => observer.fire());
    restore();
    expect(separator(container)).toHaveAttribute('aria-valuemax', '480');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '340');

    rerender(
      <SoWorktable resizable aside="侧" main="主" defaultAsideWidth={340} minAsideWidth={400} />
    );
    expect(separator(container)).toHaveAttribute('aria-valuenow', '400');

    // 308 - 8 - 200 = 100：容器给的比 `minAsideWidth` 还少，这时必须仍是 `minAsideWidth` 说话。
    restore = stubColumnGap('8px');
    setClientWidth(root(container), 308);
    act(() => observer.fire());
    restore();
    expect(observer.observed()).toEqual(['so-worktable', 'so-worktable__main']);
    const sash = separator(container) as HTMLElement;
    expect(sash).toHaveAttribute('aria-valuemin', '400');
    expect(sash).toHaveAttribute('aria-valuemax', '400');
    expect(sash).toHaveAttribute('aria-valuenow', '400');
    expect(widthOf(container)).toBe('400px');
  });
});

describe('bounds-only reclaim', () => {
  // D-4：容器不动、只有 `minAsideWidth` / `maxAsideWidth` 改档时，布局没变，`ResizeObserver`
  // 一次都不会投递——回收必须另有一条只跟边界走的路径，否则现值会越出 ARIA 值域。
  it('pulls the width under a maxAsideWidth that tightened around it', () => {
    const onAsideWidthChange = vi.fn();
    const { container, rerender } = render(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        defaultAsideWidth={340}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    expect(separator(container)).toHaveAttribute('aria-valuenow', '340');

    rerender(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        defaultAsideWidth={340}
        maxAsideWidth={300}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    const sash = separator(container) as HTMLElement;
    expect(sash).toHaveAttribute('aria-valuemax', '300');
    expect(sash).toHaveAttribute('aria-valuenow', '300');
    expect(widthOf(container)).toBe('300px');
    expect(onAsideWidthChange.mock.calls).toEqual([[300]]);
  });

  it('lifts the width back over a minAsideWidth that rose past it', () => {
    const { container, rerender } = render(
      <SoWorktable resizable aside="侧" main="主" defaultAsideWidth={200} />
    );
    expect(separator(container)).toHaveAttribute('aria-valuenow', '200');

    rerender(
      <SoWorktable resizable aside="侧" main="主" defaultAsideWidth={200} minAsideWidth={400} />
    );
    const sash = separator(container) as HTMLElement;
    expect(sash).toHaveAttribute('aria-valuemin', '400');
    expect(sash).toHaveAttribute('aria-valuenow', '400');
    expect(widthOf(container)).toBe('400px');
  });

  it('says nothing when the new bounds already contain the width', () => {
    // 对照腿：边界确实改了（effect 真的跑了），但现值已在区间内，一个回调都不许发。
    const onAsideWidthChange = vi.fn();
    const { container, rerender } = render(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        defaultAsideWidth={300}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    expect(onAsideWidthChange).not.toHaveBeenCalled();

    rerender(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        defaultAsideWidth={300}
        maxAsideWidth={420}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    expect(separator(container)).toHaveAttribute('aria-valuemax', '420');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '300');
    expect(widthOf(container)).toBe('300px');
    expect(onAsideWidthChange).not.toHaveBeenCalled();
  });

  it('leaves a controlled width alone when only the bounds move', () => {
    // 受控豁免与 `measure()` 同规：边界改档既不改显示的宽度，也不借回收之名发回调。
    const onAsideWidthChange = vi.fn();
    const { container, rerender } = render(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        asideWidth={400}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    rerender(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        asideWidth={400}
        maxAsideWidth={300}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    const sash = separator(container) as HTMLElement;
    expect(sash).toHaveAttribute('aria-valuemax', '300');
    expect(sash).toHaveAttribute('aria-valuenow', '400');
    expect(widthOf(container)).toBe('400px');
    expect(onAsideWidthChange).not.toHaveBeenCalled();
  });
});

describe('width plumbing', () => {
  it('defaults to 260px on the root custom property', () => {
    const { container } = render(<SoWorktable aside="侧" main="主" />);
    expect(widthOf(container)).toBe('260px');
  });

  it('takes defaultAsideWidth as the uncontrolled initial value', () => {
    const { container } = render(<SoWorktable aside="侧" main="主" defaultAsideWidth={320} />);
    expect(widthOf(container)).toBe('320px');
  });

  it('follows a controlled asideWidth across rerenders', () => {
    const { container, rerender } = render(<SoWorktable aside="侧" main="主" asideWidth={210} />);
    expect(widthOf(container)).toBe('210px');
    rerender(<SoWorktable aside="侧" main="主" asideWidth={240} />);
    expect(widthOf(container)).toBe('240px');
  });

  it('merges the width into the consumer style instead of replacing it', () => {
    const { container } = render(
      <SoWorktable aside="侧" main="主" style={{ padding: '6px' }} defaultAsideWidth={300} />
    );
    expect(root(container).style.padding).toBe('6px');
    expect(widthOf(container)).toBe('300px');
  });

  it('clamps the uncontrolled initial width, and never a caller-supplied one', () => {
    // 受控值不钳是裁决（`SoTabs.tsx:41-45`：调用方给什么就渲染什么），非受控初值是组件自己
    // 挑的数，不钳就会带着一个 DOM 里根本达不到的宽度起步。两半都锁在这里，去掉任一边的
    // `clampAside` / 给受控值加上钳制都会红。
    const high = render(<SoWorktable aside="侧" main="主" defaultAsideWidth={900} />);
    expect(widthOf(high.container)).toBe('480px');
    const low = render(<SoWorktable aside="侧" main="主" defaultAsideWidth={40} />);
    expect(widthOf(low.container)).toBe('180px');
    const controlled = render(<SoWorktable aside="侧" main="主" asideWidth={900} />);
    expect(widthOf(controlled.container)).toBe('900px');
    expect(controlled.container.querySelector('[role=separator]')).toBeNull();
  });

  it('rounds once, so the property, the ARIA value and the callback agree', () => {
    // E-4：以前没人看取整。去掉 `Math.round` 之后，小数宽度会同时出现在自定义属性、
    // `aria-valuenow` 与回调参数里（三处同源但都不是整数），浏览器再按亚像素对齐一次。
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable
        resizable
        aside="侧"
        main="主"
        defaultAsideWidth={260.5}
        onAsideWidthChange={onAsideWidthChange}
      />
    );
    expect(widthOf(container)).toBe('261px');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '261');

    const node = separator(container) as HTMLElement;
    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 140);
    pointer(node, 'pointerup');
    expect(onAsideWidthChange.mock.calls).toEqual([[301]]);
    expect(widthOf(container)).toBe('301px');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '301');
  });
});

describe('sash presence and accessible name', () => {
  it('renders no separator while resizable is off (the default)', () => {
    const { container } = render(<SoWorktable aside="侧" main="主" />);
    expect(separator(container)).toBeNull();
  });

  it('exposes the separator with the full value contract', () => {
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container);
    expect(node).not.toBeNull();
    expect(node).toHaveAttribute('aria-orientation', 'vertical');
    expect(node).toHaveAttribute('aria-valuemin', '180');
    expect(node).toHaveAttribute('aria-valuemax', '480');
    expect(node).toHaveAttribute('aria-valuenow', '260');
    expect(node?.tabIndex).toBe(0);
    expect(node).toHaveAttribute('aria-label', '调整侧栏宽度');
  });

  it('reads the accessible name from the locale set', () => {
    const { container } = render(
      <LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>
        <SoWorktable resizable aside="Side" main="Main" />
      </LocaleProvider>
    );
    expect(separator(container)).toHaveAttribute('aria-label', 'Resize sidebar');
  });
});

describe('pointer drag', () => {
  it('applies the pointer delta as an integer width and reports once on release', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 140);
    expect(root(container)).toHaveAttribute('data-resizing', '');
    pointer(node, 'pointerup');

    expect(widthOf(container)).toBe('300px');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '300');
    expect(onAsideWidthChange).toHaveBeenCalledTimes(1);
    expect(onAsideWidthChange.mock.calls).toEqual([[300]]);
    expect(root(container)).not.toHaveAttribute('data-resizing');
  });

  it('focuses the separator on press, which is what keeps the keyboard path reachable', () => {
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;

    // `handlePointerDown` 里的 `preventDefault()` 会挡掉浏览器的默认走焦；漏掉显式 `focus()`
    // 时鼠标按住过 sash 之后，方向键就不再调宽（真实浏览器里实测到的回归）。
    pointer(node, 'pointerdown', 100);
    expect(document.activeElement).toBe(node);
    pointer(node, 'pointerup');
  });

  it('clamps to minAsideWidth at the lower bound', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 500);
    pointer(node, 'pointermove', 0);
    pointer(node, 'pointerup');

    expect(widthOf(container)).toBe('180px');
    expect(onAsideWidthChange.mock.calls).toEqual([[180]]);
  });

  it('clamps to maxAsideWidth at the upper bound', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" maxAsideWidth={320} onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 0);
    pointer(node, 'pointermove', 5000);
    pointer(node, 'pointerup');

    expect(widthOf(container)).toBe('320px');
    expect(separator(container)).toHaveAttribute('aria-valuemax', '320');
    expect(onAsideWidthChange.mock.calls).toEqual([[320]]);
  });

  it('ignores a non-primary button press', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100, 2);
    pointer(node, 'pointermove', 400);
    pointer(node, 'pointerup');

    expect(widthOf(container)).toBe('260px');
    expect(onAsideWidthChange).not.toHaveBeenCalled();
    expect(root(container)).not.toHaveAttribute('data-resizing');
  });

  it('throttles moves to one queued frame and flushes the latest value on release', () => {
    const frames = stubFrames();
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 120);
    pointer(node, 'pointermove', 140);
    // 两次 move 只排队一次提交，中间值不会写进 DOM。
    expect(frames.queued()).toBe(1);
    expect(widthOf(container)).toBe('260px');
    expect(onAsideWidthChange).not.toHaveBeenCalled();

    pointer(node, 'pointerup');
    expect(frames.queued()).toBe(0);
    expect(widthOf(container)).toBe('300px');
    expect(onAsideWidthChange).toHaveBeenCalledTimes(1);
  });

  it('lands the queued frame even when the pointer is never released', () => {
    const frames = stubFrames();
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 130);
    act(() => frames.run());

    expect(widthOf(container)).toBe('290px');
    expect(root(container)).toHaveAttribute('data-resizing', '');
  });

  it('ends the session on pointercancel and keeps the last width', () => {
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 160);
    pointer(node, 'pointercancel');

    expect(widthOf(container)).toBe('320px');
    expect(root(container)).not.toHaveAttribute('data-resizing');
  });

  it('ends the drag when the release lands outside the sash and capture never took', () => {
    // N-6：jsdom 的 div 上没有 `setPointerCapture`，组件的守卫因此跳过捕获——正好是「捕获不可用」
    // 那一档宿主。此时在 sash 外松手，`pointerup` 根本不经过 sash，只有 window 上那一对监听收得住；
    // 缺了它，根节点的 `data-resizing` 会一直挂着、`user-select` 一直被关。
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;
    expect(node.setPointerCapture).toBeUndefined();

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 140);
    expect(root(container)).toHaveAttribute('data-resizing', '');
    fireEvent(document.body, new MouseEvent('pointerup', { bubbles: true }));

    expect(root(container)).not.toHaveAttribute('data-resizing');
    // 漏在没跑的帧里的值也一并交出来。
    expect(widthOf(container)).toBe('300px');
  });

  it('ends the drag on lostpointercapture, without a pointerup at all', () => {
    // 捕获成功那一档的收尾：sash 拿到过 capture，在别处松手会以 lostpointercapture 回到它身上。
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 140);
    expect(root(container)).toHaveAttribute('data-resizing', '');
    fireEvent(node, new MouseEvent('lostpointercapture', { bubbles: true }));

    expect(root(container)).not.toHaveAttribute('data-resizing');
    expect(widthOf(container)).toBe('300px');
  });

  it('captures the pointer on the sash itself and releases the same id', () => {
    // E-1：捕获的注入方向以前没人看。把 `setPointerCapture` 叫到别的节点、或漏传 id，真机上就是
    // 「按住之后拖不动 / 松手不掉」。jsdom 的 MouseEvent 不带 `pointerId`，用例把它挂到事件对象上。
    const setPointerCapture = vi.fn();
    const releasePointerCapture = vi.fn();
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;
    Object.defineProperty(node, 'setPointerCapture', { configurable: true, value: setPointerCapture });
    Object.defineProperty(node, 'releasePointerCapture', { configurable: true, value: releasePointerCapture });

    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 100, button: 0 });
    Object.defineProperty(down, 'pointerId', { value: 7 });
    fireEvent(node, down);
    expect(setPointerCapture).toHaveBeenCalledTimes(1);
    expect(setPointerCapture).toHaveBeenCalledWith(7);

    fireEvent(node, new MouseEvent('pointerup', { bubbles: true }));
    expect(releasePointerCapture).toHaveBeenCalledTimes(1);
    expect(releasePointerCapture).toHaveBeenCalledWith(7);
  });

  it('drops a queued frame when the component unmounts mid-drag', () => {
    // N-6 的另一半：cleanup 作废没跑的帧并清掉待提交值。卸载之后再把帧放出来，
    // 漏了这一步就会往已经消失的节点上提交宽度，顺带多发一次 `onAsideWidthChange`。
    const frames = stubFrames();
    const onAsideWidthChange = vi.fn();
    const { container, unmount } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 140);
    expect(frames.queued()).toBe(1);
    unmount();
    act(() => frames.run());

    expect(onAsideWidthChange).not.toHaveBeenCalled();
  });

  it('starts the drag even when setPointerCapture throws', () => {
    // E-1：非活动 `pointerId` 让 `setPointerCapture` 按规范抛 `NotFoundError`（宿主自己实现也可能抛）。
    // 这一抛如果出在 `focus()` 与 `setDragging(true)` 之前，整次起手就没了：拖不动、也没焦。
    const setPointerCapture = vi.fn(() => {
      throw new DOMException('not an active pointer', 'NotFoundError');
    });
    const { container } = render(<SoWorktable resizable aside="侧" main="主" />);
    const node = separator(container) as HTMLElement;
    Object.defineProperty(node, 'setPointerCapture', { configurable: true, value: setPointerCapture });

    const down = new MouseEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      clientX: 100,
      button: 0
    });
    Object.defineProperty(down, 'pointerId', { value: 7 });
    fireEvent(node, down);

    expect(setPointerCapture).toHaveBeenCalledTimes(1);
    expect(root(container)).toHaveAttribute('data-resizing', '');
    expect(document.activeElement).toBe(node);
    pointer(node, 'pointermove', 140);
    pointer(node, 'pointerup');
    expect(widthOf(container)).toBe('300px');
  });

  it('never reports a width to a component that unmounted in the same task', () => {
    // E-2：起手、排队、卸载挤在同一个任务里时，`dragging` 那条 effect 还没来得及安装，它的
    // cleanup 也就不会跑——排在 rAF 里的 commit 会落在已经消失的组件上，宿主凭空收到一次回调。
    const frames = stubFrames();
    const onAsideWidthChange = vi.fn();
    const { unmount } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = document.querySelector('.so-worktable__resizer') as HTMLElement;

    act(() => {
      node.dispatchEvent(
        new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 100, button: 0 })
      );
      node.dispatchEvent(
        new MouseEvent('pointermove', { bubbles: true, cancelable: true, clientX: 140 })
      );
      unmount();
    });
    act(() => frames.run());

    expect(onAsideWidthChange).not.toHaveBeenCalled();
  });
});

describe('keyboard sizing', () => {
  it('steps by 8px and 32px with Shift, chaining off the committed value', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    const node = separator(container) as HTMLElement;

    expect(fireEvent.keyDown(node, { key: 'ArrowRight' })).toBe(false);
    expect(widthOf(container)).toBe('268px');
    expect(fireEvent.keyDown(node, { key: 'ArrowRight', shiftKey: true })).toBe(false);
    expect(widthOf(container)).toBe('300px');
    expect(fireEvent.keyDown(node, { key: 'ArrowLeft' })).toBe(false);
    expect(widthOf(container)).toBe('292px');
    expect(onAsideWidthChange.mock.calls).toEqual([[268], [300], [292]]);
  });

  it('jumps to the bounds on Home and End', () => {
    const { container } = render(<SoWorktable resizable aside="侧" main="主" defaultAsideWidth={300} />);
    const node = separator(container) as HTMLElement;

    fireEvent.keyDown(node, { key: 'End' });
    expect(widthOf(container)).toBe('480px');
    fireEvent.keyDown(node, { key: 'Home' });
    expect(widthOf(container)).toBe('180px');
  });

  it('leaves unrelated keys alone', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" onAsideWidthChange={onAsideWidthChange} />
    );
    expect(fireEvent.keyDown(separator(container) as HTMLElement, { key: 'a' })).toBe(true);
    expect(widthOf(container)).toBe('260px');
    expect(onAsideWidthChange).not.toHaveBeenCalled();
  });
});

describe('double click reset', () => {
  it('returns to defaultAsideWidth when the component owns the value', () => {
    const { container } = render(<SoWorktable resizable aside="侧" main="主" defaultAsideWidth={220} />);
    const node = separator(container) as HTMLElement;

    pointer(node, 'pointerdown', 100);
    pointer(node, 'pointermove', 300);
    pointer(node, 'pointerup');
    expect(widthOf(container)).toBe('420px');

    fireEvent.doubleClick(node);
    expect(widthOf(container)).toBe('220px');
  });

  it('only notifies while the value is controlled', () => {
    const onAsideWidthChange = vi.fn();
    const { container } = render(
      <SoWorktable resizable aside="侧" main="主" asideWidth={300} onAsideWidthChange={onAsideWidthChange} />
    );

    fireEvent.doubleClick(separator(container) as HTMLElement);
    expect(onAsideWidthChange).toHaveBeenCalledTimes(1);
    expect(onAsideWidthChange).toHaveBeenCalledWith(260);
    // 调用方没有接受新值，DOM 仍是它给的那条宽度。
    expect(widthOf(container)).toBe('300px');
    expect(separator(container)).toHaveAttribute('aria-valuenow', '300');
  });
});

describe('part keys reach their nodes', () => {
  it('injects classNames and styles per part, without bleeding across regions', () => {
    const { container } = render(
      <SoWorktable
        resizable
        header="顶"
        aside="侧"
        main="主"
        classNames={{ root: 'w-root', header: 'w-head', aside: 'w-side', main: 'w-body', resizer: 'w-sash' }}
        styles={{
          root: { color: 'rgb(5, 1, 90)' },
          header: { color: 'rgb(1, 1, 90)' },
          aside: { color: 'rgb(2, 1, 90)' },
          main: { color: 'rgb(3, 1, 90)' },
          resizer: { color: 'rgb(4, 1, 90)' }
        }}
      />
    );
    const header = container.querySelector('header') as HTMLElement;
    const aside = container.querySelector('aside') as HTMLElement;
    const main = container.querySelector('.so-worktable__main') as HTMLElement;
    const sash = separator(container) as HTMLElement;

    expect(root(container)).toHaveClass('so-worktable', 'w-root');
    expect(header).toHaveClass('so-worktable__header', 'w-head');
    expect(aside).toHaveClass('so-worktable__aside', 'w-side');
    expect(main).toHaveClass('so-worktable__main', 'w-body');
    expect(sash).toHaveClass('so-worktable__resizer', 'w-sash');
    expect(root(container).style.color).toBe('rgb(5, 1, 90)');
    expect(header.style.color).toBe('rgb(1, 1, 90)');
    expect(aside.style.color).toBe('rgb(2, 1, 90)');
    expect(main.style.color).toBe('rgb(3, 1, 90)');
    expect(sash.style.color).toBe('rgb(4, 1, 90)');
    expect(aside.style.color).not.toBe('rgb(1, 1, 90)');
    expect(header.style.color).not.toBe('rgb(5, 1, 90)');
  });

  it('lands the root part after className / style, and keeps the width property owned by the component', () => {
    // 合并顺序与其余五个带 `root` 键的组件同一口径：库类 → `className` → `classNames.root`；
    // 行内样式 `style` → `styles.root` → 组件那条宽度属性（最后写，消费者盖不掉）。
    const { container } = render(
      <SoWorktable
        main="主"
        aside="侧"
        className="host-shell"
        style={{ padding: '6px' }}
        classNames={{ root: 'w-root' }}
        styles={{ root: { color: 'rgb(9, 8, 7)' } }}
      />
    );
    expect(root(container).className).toBe(
      'so-worktable so-worktable--no-header host-shell w-root'
    );
    expect(root(container).style.padding).toBe('6px');
    expect(root(container).style.color).toBe('rgb(9, 8, 7)');
    expect(widthOf(container)).toBe('260px');
  });
});

describe('passthrough surface', () => {
  it('keeps onChange and onInput off the props', () => {
    // 锁在类型层：这两行本来就编译不过，`@ts-expect-error` 才成立。把 `Omit` 里的两项撤掉，
    // 指令就成了「多余的 ts-expect-error」，红的是 `npm run typecheck`（本文件全绿），
    // 所以 F-6 的注入靶按 typecheck 报，不按 vitest 报。
    // @ts-expect-error a layout container has no value to change
    const withOnChange: SoWorktableProps = { onChange: () => {} };
    // @ts-expect-error a section never fires an input event
    const withOnInput: SoWorktableProps = { onInput: () => {} };
    expect([withOnChange, withOnInput]).toHaveLength(2);
  });

  it('types the root ref as the node it actually hands out', () => {
    // N-5 的锁：根节点是 `<section>`，React 给它的类型是 `HTMLElement`，所以 `rootRef` 与容器
    // 属性的泛参都取 `HTMLElement`（`SoMenu.tsx:44` / `SoBreadcrumb.tsx:19` 的 `<nav>` 同规）。
    // 写成 `HTMLDivElement` 时这一行编译不过——`Ref<HTMLElement>` 收得下一个 section，
    // `Ref<HTMLDivElement>` 收不下。红的是 `npm run typecheck`，不是本文件（同 `onChange` 那两条）。
    const section: HTMLElement = document.createElement('section');
    const rootRef: NonNullable<SoWorktableProps['rootRef']> = { current: section };
    const attrs: SoWorktableProps = { id: 'shell', dir: 'ltr' };
    expect(rootRef.current).toBe(section);
    expect(attrs.id).toBe('shell');
  });
});

/** 把 rAF 换成可控队列，用来证「move 只排队、松手才落地」这条节流行为。 */
function stubFrames() {
  let nextId = 1;
  const frames = new Map<number, () => void>();
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    const id = nextId;
    nextId += 1;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
  return {
    queued: () => frames.size,
    run: () => {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((callback) => callback());
    }
  };
}
