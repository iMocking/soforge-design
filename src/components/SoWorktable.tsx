import { useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  PointerEvent,
  ReactNode
} from 'react';
import { useLocale } from '../locale.js';
import { partStyle, type SoStyleProps } from '../style-props.js';
import { cx, useControllableState, useMergedRef, clamp as clampValue, type SoRootRefProps } from '../utils.js';

/**
 * G0-3 部件名，逐个对应渲染出来的节点：`root` 是根 `section`，`header` / `aside` / `main` 是三个
 * 区域，`resizer` 是 sash（只在 `resizable` 下存在）。根节点同时是 `className` / `style` 的落点，
 * 与其余五个声明了 part 键的组件同一口径：合并顺序库类 → `className` → `classNames.root`，
 * 行内样式 `style` → `styles.root` → 组件自己那条宽度属性（见 `SoButton.tsx:61-70`）。
 */
export type SoWorktablePart = 'root' | 'header' | 'aside' | 'main' | 'resizer';

/**
 * 容器属性透传到根 `section`。`children` 被 `Omit` 掉：内容只有 `header` / `aside` / `main`
 * 三个入口，把子节点塞进一个自带区域的排版组件里，落点是有歧义的，所以让它编译不过，
 * 而不是静默丢在根节点上。`onChange` / `onInput` 一起 `Omit`（与 `SoTabs.tsx:14` 同一写法）：
 * 本组件的调宽回调叫 `onAsideWidthChange`，留着这两个同族陷阱只会让监听器静默挂到
 * `<section>` 上——那里没有 value，也永远不会 change。
 *
 * 泛参取 `HTMLElement`，不是 `HTMLDivElement`：根节点是 `<section>`，而 React 给它的类型正是
 * `HTMLAttributes<HTMLElement>` / `HTMLElement`（`SoMenu.tsx:44`、`SoBreadcrumb.tsx:19` 的 `<nav>`
 * 根节点同规）。写成 `HTMLDivElement` 就等于对外承诺了一个根节点给不出的节点类型。
 */
export interface SoWorktableProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange' | 'onInput'>,
    SoRootRefProps<HTMLElement>,
    SoStyleProps<SoWorktablePart> {
  header?: ReactNode;
  aside?: ReactNode;
  main?: ReactNode;
  /** 开启 sash：鼠标按住拖动 + 键盘调宽。默认 `false`，此时 DOM 里没有 `role="separator"`。 */
  resizable?: boolean;
  /**
   * 受控侧栏宽度（px），组件不钳：钳了就和库内其余受控值打架（`SoTabs.tsx:41-45` 与
   * `utils.ts:166-231` 都是「调用方给什么就渲染什么」）。
   */
  asideWidth?: number;
  /** 非受控初值，落库前按 `minAsideWidth` / 上界钳过（钳的是组件自己挑的初值，不是调用方的现值）。 */
  defaultAsideWidth?: number;
  onAsideWidthChange?: (width: number) => void;
  minAsideWidth?: number;
  maxAsideWidth?: number;
}

/** 宽度只有一个入点：根节点的这条自定义属性，排版与 sash 读写的是同一个值。 */
const WIDTH_VAR = '--so-worktable-aside-width';
const DEFAULT_ASIDE_WIDTH = 260;
const DEFAULT_MIN_ASIDE_WIDTH = 180;
const DEFAULT_MAX_ASIDE_WIDTH = 480;
/** 键盘步进：方向键 8px，Shift 加速到 32px。 */
const ASIDE_STEP = 8;
const ASIDE_SHIFT_STEP = 32;
/**
 * 拖动上界要让给 `main` 的地板，量的是 main **实际拿到**的宽度，所以根节点宽度还要减掉
 * 那条 grid `gap`。`--so-space-gap` 只能现读、不能当常量：基准 8px，六份 preset（三套皮肤 ×
 * 明暗两模式）与 `tokens.css` 写的都是 8px，所以换皮肤不是它的写者；真正的写者是祖先上的
 * `.so-space--small` / `.so-space--large` 档位类（4 / 16px）、祖先 `SoSpace` 的数字 `size`
 * （它把这条变量内联写在自己节点上），以及宿主自己的样式。
 */
const MAIN_FLOOR = 200;

/**
 * 三区域排版：CSS grid 的 `grid-template-areas`，缺哪个区域就不渲染哪个节点、模板同步降级
 * （见 styles.css 的 `--no-header` / `--no-aside`）。开启 `resizable` 时模板一字不改——sash 是
 * 根节点上按 `aside` 那条 grid area 定位的绝对定位元素，既不占独立列、也不在侧栏的滚动盒里，
 * 所以关掉它不需要另一套 grid 定义，开着它侧栏也不会多出一条横向滚动条。
 *
 * `main` 槽渲染 `<div>` 而不是 `<main>`：文档级 main 地标归调用方所有，而这个组件通常正好嵌在
 * 页面的 main 里面（本库 playground 就是那样用的），一个组件同时给出两个 `<main>` 后代是不合法的
 * 嵌套，且 React 的 `validateDOMNesting` 与门禁都管不到 landmark。要那个地标就在 slot 内容里自己包。
 */
export function SoWorktable({
  header,
  aside,
  main,
  resizable = false,
  asideWidth,
  defaultAsideWidth = DEFAULT_ASIDE_WIDTH,
  onAsideWidthChange,
  minAsideWidth = DEFAULT_MIN_ASIDE_WIDTH,
  maxAsideWidth = DEFAULT_MAX_ASIDE_WIDTH,
  className,
  classNames,
  style,
  styles,
  rootRef,
  ...rest
}: SoWorktableProps) {
  const { strings } = useLocale();
  const nodeRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const setRoot = useMergedRef<HTMLElement>(nodeRef, rootRef);
  // 只有「正在拖动」需要进 DOM（根节点的 data-resizing 关掉选中、点亮 sash），所以它是 state。
  const [dragging, setDragging] = useState(false);
  /**
   * 容器给侧栏留出的上界（`root.clientWidth - gap - MAIN_FLOOR`），没量到之前是 `null`。
   * 它是 state 而不是 render 期的一次 `clientWidth` 读数：后者每帧强制回流，而且只在调用它的那
   * 一瞬间成立（SSR 与首帧都是 0），写进 `aria-valuemax` 就成了一句会过期的断言。
   */
  const [asideCeiling, setAsideCeiling] = useState<number | null>(null);
  const [width, setWidth] = useControllableState<number>({
    value: asideWidth,
    defaultValue: clampAside(defaultAsideWidth),
    onChange: onAsideWidthChange
  });
  /**
   * 拖动的一次性会话数据。放在 ref 里而不是 state：`pointermove` 每帧只提交一个宽度值，
   * 其余状态（是否正在拖动）才需要进 DOM。
   */
  const dragRef = useRef<{ resizer: HTMLElement; startX: number; startWidth: number; pointerId: number | undefined } | null>(null);
  const pendingRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  /**
   * `measure` 的最新一份。observer 只建一次（依赖是 `resizable` / `hasMain`），回调若直接闭包捕获
   * 挂载那一版的 `measure`，此后 `minAsideWidth` / `maxAsideWidth` 的变化就都进不了上界计算。每次
   * render 重新赋值、回调只调 `measureRef.current()`；把 props 塞进依赖数组也能修，但那样每次
   * render 都要重建 observer。赋值留在 render 期而不是 effect：passive effect 可能晚于一次观测
   * 投递，那个窗口里会调到过期的一版。
   */
  const measureRef = useRef<() => void>(() => {});
  const hasHeader = header != null;
  const hasAside = aside != null;
  const hasMain = main != null;

  /**
   * 量一次容器到底能给侧栏多少，并把已提交的非受控宽度当场收到新上界里。`clientWidth` 为 0 说明
   * 节点还没挂载或被藏起来了，那个读数没有意义，直接丢掉（宁可留在上一条，也不要退回「容器只有
   * 0px」）。回收必须紧跟量到的那一刻：只写 `asideCeiling` 的话 `upperBound()` 要等下一次交互才
   * 生效，容器收窄之后就会留下 `aria-valuenow > aria-valuemax`、`main` 被压到地板以下。受控宽度
   * 归调用方（README 的「受控不钳」契约），所以这里连 `onAsideWidthChange` 都不发。
   */
  function measure() {
    const node = nodeRef.current;
    if (!node || node.clientWidth <= 0) return;
    const gap = Number.parseFloat(getComputedStyle(node).columnGap) || 0;
    const ceiling = node.clientWidth - gap - MAIN_FLOOR;
    setAsideCeiling(ceiling);
    if (asideWidth === undefined) setWidth((prev) => clampAside(prev, ceiling));
  }
  measureRef.current = measure;

  /**
   * 只在 sash 存在时量：`observe()` 会立刻投递一次当前尺寸，所以首帧之后 `aria-valuemax`
   * 就是真上界，不需要等第一次交互才自纠。`main` 也要 observe——改 `gap` 的是祖先的
   * `.so-space--small` / `.so-space--large` 档位、`SoSpace` 的数字 `size`（或宿主自己的样式），
   * 它动的是 main 实得的宽度、不动根节点宽度，只盯根节点的话那条上界就会一直过期。
   * 宿主没有 `ResizeObserver`（jsdom、服务端渲染、老引擎）就走守卫：`asideCeiling` 留 `null`，
   * 上界退回 `maxAsideWidth`。
   */
  useEffect(() => {
    const node = nodeRef.current;
    if (!resizable || !node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measureRef.current());
    observer.observe(node);
    if (mainRef.current) observer.observe(mainRef.current);
    return () => observer.disconnect();
  }, [resizable, hasMain]);

  /**
   * 上界由两个约束取小的那个：消费者的 `maxAsideWidth`，以及「给 main 留出含 gap 的 MAIN_FLOOR」
   * 后根节点还能给出的宽度。没量过时只剩前者。纯函数，不读盘；`ceiling` 入参是给 `measure()`
   * 用的——它刚量到的那个数还没进 state。
   */
  function upperBound(ceiling?: number) {
    return Math.max(
      minAsideWidth,
      Math.min(maxAsideWidth, ceiling ?? asideCeiling ?? maxAsideWidth)
    );
  }

  /** 复用库内的 `clamp`；取整以后宽度、`aria-valuenow` 与回调出去的是同一个数。 */
  function clampAside(next: number, ceiling?: number) {
    return Math.round(clampValue(next, minAsideWidth, upperBound(ceiling)));
  }

  /**
   * 回收的第二个写者：边界自己改档。容器没动时布局没变，`ResizeObserver` 一次都不会投递，
   * 只靠 `measure()` 那条路径就会留下 `aria-valuenow` 越出 `aria-valuemin` / `aria-valuemax`
   * 的现值（下一次拖拽或按键即自愈，所以不是排版损害，而是 ARIA 值契约的缺陷）。这条只跟
   * 边界走。它每次挂载都执行一次也不会循环、也不会多发回调：`clampAside` 出来的数与现值相同
   * 时，`useControllableState` 里的 `Object.is` 早退（`utils.ts` 中 `setValue` 的第一条判断）连
   * `onChange` 都不进。受控宽度与 `measure()` 同规豁免。
   */
  useEffect(() => {
    if (asideWidth === undefined) setWidth((prev) => clampAside(prev));
  }, [minAsideWidth, maxAsideWidth]);

  /** 把 rAF 里等着的宽度交出去。`pointerup` 也走它，收尾值就不会留在没跑的帧里。 */
  function commit() {
    const pending = pendingRef.current;
    if (frameRef.current !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(frameRef.current);
    }
    frameRef.current = null;
    pendingRef.current = null;
    if (pending !== null) setWidth(pending);
  }

  function queue(next: number) {
    pendingRef.current = next;
    if (frameRef.current !== null) return;
    if (typeof requestAnimationFrame !== 'function') {
      commit();
      return;
    }
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      commit();
    });
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    // 只认主键：右键 / 中键按在 sash 上不应该开始一次调宽。
    if (event.button !== 0) return;
    const resizer = event.currentTarget;
    event.preventDefault();
    dragRef.current = {
      resizer,
      startX: event.clientX,
      startWidth: width,
      pointerId: event.pointerId
    };
    if (event.pointerId !== undefined && typeof resizer.setPointerCapture === 'function') {
      // 非活动 `pointerId`、或宿主自己把这条实现成会抛的（`setPointerCapture` 在 id 不匹配时
      // 按规范抛 `NotFoundError`）。捕获只是「在 sash 外松手也收得住尾」的便利项，它失败不该
      // 让整次起手作废——下面两句 `focus()` / `setDragging(true)` 才是拖拽成立的前提。
      try {
        resizer.setPointerCapture(event.pointerId);
      } catch {
        // 吞掉：捕获没成，收尾就交给 `[dragging]` 那条 effect 的 window 监听（N-6）。
      }
    }
    // `preventDefault()` 会连带的焦点转移一起挡掉（浏览器把它当作 mousedown 的默认动作），
    // 而 sash 的键盘路径正要求它拿到焦点，所以这里显式走焦。
    resizer.focus();
    setDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    queue(clampAside(drag.startWidth + (event.clientX - drag.startX)));
  }

  function endDrag() {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    commit();
    setDragging(false);
    if (drag.pointerId !== undefined && typeof drag.resizer.releasePointerCapture === 'function') {
      drag.resizer.releasePointerCapture(drag.pointerId);
    }
  }

  /**
   * 松手不一定落得回 sash 上。`setPointerCapture` 缺失或没成功的环境（jsdom、部分嵌入式浏览器）
   * 里，在 sash 外松手的 `pointerup` 根本不经过它，于是 `dragging` 粘住：根节点一直挂着
   * `data-resizing`、选词一直被关。拖动期间往 `window` 上补一对监听，收尾仍走同一个 `endDrag`
   * （它自己有 `dragRef` 空判，sash 自己那条 `onPointerUp` 之后再来一次是空操作）。
   * cleanup 顺手作废没跑的帧：卸载路径不该把一个待提交的宽度漏在已经消失的节点上。
   */
  useEffect(() => {
    if (!dragging) return;
    const finish = () => endDrag();
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (frameRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = null;
      pendingRef.current = null;
    };
  }, [dragging]);

  /**
   * 卸载兜底。同一个任务里「起手 + 排队 + 卸载」时，`dragging` 还留在 false 那一版，上面那条
   * `[dragging]` effect 从未安装、它的 cleanup 也就从未跑，排在 rAF 里的 commit 会落在已经
   * 消失的节点上（并多发一次 `onAsideWidthChange`）。这条只跟卸载走，deps 为空；它不动「收尾值
   * 必须交出去」那条既有行为——那条要的是帧跑完，与卸载无关。
   */
  useEffect(
    () => () => {
      if (frameRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameRef.current);
      }
      frameRef.current = null;
      pendingRef.current = null;
    },
    []
  );

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const step = event.shiftKey ? ASIDE_SHIFT_STEP : ASIDE_STEP;
    let next: number;
    if (event.key === 'ArrowLeft') next = clampAside(width - step);
    else if (event.key === 'ArrowRight') next = clampAside(width + step);
    else if (event.key === 'Home') next = clampAside(minAsideWidth);
    else if (event.key === 'End') next = clampAside(upperBound());
    else return;
    event.preventDefault();
    setWidth(next);
  }

  // 根节点的注入面是三条叠加：`style` → `styles.root` → 组件自己那条宽度属性（最后写，所以
  // 消费者盖不掉；其余声明照旧生效）。
  const rootStyle = partStyle(
    partStyle(style, styles?.root),
    hasAside ? ({ [WIDTH_VAR]: `${width}px` } as CSSProperties) : undefined
  );

  return (
    <section
      {...rest}
      ref={setRoot}
      className={cx(
        'so-worktable',
        !hasAside && 'so-worktable--no-aside',
        !hasHeader && 'so-worktable--no-header',
        className,
        classNames?.root
      )}
      style={rootStyle}
      data-resizing={dragging ? '' : undefined}
    >
      {hasHeader && (
        <header className={cx('so-worktable__header', classNames?.header)} style={styles?.header}>
          {header}
        </header>
      )}
      {hasAside && (
        <aside className={cx('so-worktable__aside', classNames?.aside)} style={styles?.aside}>
          {aside}
        </aside>
      )}
      {/* sash 是根节点的子节点、不是侧栏的：侧栏是滚动盒，把 sash 放进去既会在底部撑出横向滚动条，
          又会让它随侧栏一起滚走。定位交给 styles.css 里那条 `grid-area: aside`。 */}
      {hasAside && resizable && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={strings.worktableResize}
          aria-valuemin={minAsideWidth}
          aria-valuemax={upperBound()}
          aria-valuenow={width}
          tabIndex={0}
          className={cx('so-worktable__resizer', classNames?.resizer)}
          style={styles?.resizer}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          /* capture 生效时，在 sash 外松手会以 lostpointercapture 的形式回到它身上；这一条与上面
             的 window 监听是一对，分别覆盖「捕获成功」与「捕获没成功」两种收尾。 */
          onLostPointerCapture={endDrag}
          onKeyDown={handleKeyDown}
          onDoubleClick={() => setWidth(clampAside(defaultAsideWidth))}
        />
      )}
      {hasMain && (
        <div
          ref={mainRef}
          className={cx('so-worktable__main', classNames?.main)}
          style={styles?.main}
        >
          {main}
        </div>
      )}
    </section>
  );
}
