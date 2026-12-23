import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  FocusEvent,
  ForwardedRef,
  ReactNode,
  Ref,
  RefCallback
} from 'react';

/**
 * 语义色的公开名：`tone` 系组件（Tag/Timeline/Badge/Progress…）都从这条轴上取子集，
 * 于是「危险色」在组件之间是同一个字面量（P1-5）。`SoAlert` 的历史名 `error` 属既有契约，
 * 不在此轴上（见 README 的例外说明）。
 */
export type SoSemanticTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

/**
 * 值控件的失焦出口。写成 `(event?) => void` 有两个理由：
 * ①真实 blur 带原生事件，而「面板关闭」是库自己判定「用户已经离开这个字段」，没有事件对象；
 * ②表单库交下来的 `field.onBlur`（react-hook-form 的是 `() => void`）与调用方自己写的
 *   `(event) => …` 都能直接传入，不需要包装。
 */
export type SoBlurHandler = (event?: FocusEvent<HTMLElement>) => void;


/** 类名合并函数的注入点：入参按「库内类在前、消费者类在后」原序交回。 */
export type SoClassMerger = (...values: Array<string | false | null | undefined>) => string;

function joinClassValues(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
}

/**
 * G0-3：默认仍是朴素 join（不注入时产物与改前一字不差），但同族冲突的消解权可以交给宿主。
 * 为什么库里不内置 tailwind-merge：那等于把一个原子 CSS 框架的「互斥族」表编进组件库，对不用
 * Tailwind 的人是纯负担。库能做的是把顺序定死——`className` 与 `classNames[part]` 永远排在
 * `cx()` 最后——于是同特异性下消费者胜；要 `flex-col` 覆盖 `flex-row` 这类真正的同族互斥，
 * 宿主注入一次即可：`setClassMerger((...values) => twMerge(clsx(values)))`。
 * 全局可变状态，与图标注册表同形；0.4 把它收进 `SoConfigProvider` 时改名即纯增量。
 */
let classMerger: SoClassMerger = joinClassValues;

export function setClassMerger(merger?: SoClassMerger | null): void {
  classMerger = merger ?? joinClassValues;
}

export function cx(...values: Array<string | false | null | undefined>) {
  return classMerger(...values);
}

/**
 * Joins element ids for `aria-describedby`/`aria-labelledby` without duplicating them:
 * a component's own ids and the ids a consumer passed both describe the same control, so
 * the merged list keeps every relation alive instead of letting one overwrite the other.
 */
export function mergeIds(...values: Array<string | undefined>) {
  return (
    Array.from(new Set(values.filter((value): value is string => Boolean(value)))).join(' ') ||
    undefined
  );
}

/**
 * Keeps a local handle on a node while honouring the ref a consumer forwarded, which is
 * what lets the form controls expose their DOM element and still focus it internally.
 */
export function useForkRef<T>(forwarded?: ForwardedRef<T> | null) {
  const local = useRef<T | null>(null);
  const setNode = useCallback<RefCallback<T>>(
    (node) => {
      local.current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) (forwarded as { current: T | null }).current = node;
    },
    [forwarded]
  );
  return [setNode, local] as const;
}

/**
 * 把同一个节点依次交给多个 ref。用在「根节点恰好就是 `forwardRef` 交出去的那个元素」的组件上
 * （`SoButton` / `SoSwitch` 的根就是那个 `<button>`），这样 `ref` 与 `rootRef` 并存而不必二选一；
 * 根与可聚焦元素分开的组件（`SoInput` 等）两处各写各的，用不到它。
 */
export function useMergedRef<T extends Element>(
  ...refs: Array<Ref<T> | null | undefined>
) {
  return useCallback<RefCallback<T>>(
    (node) => {
      for (const ref of refs) {
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: T | null }).current = node;
      }
    },
    // 每个组件传进来的 ref 个数是固定的，与 useChangeAlias 同一口径：arity 稳定，deps 才稳定。
    refs
  );
}

/**
 * Value changes are published under two names: `onValueChange` is the primary prop and
 * `onChange` the familiar alias, so both call styles reach the same handler.
 */
export function useChangeAlias<T>(
  ...handlers: Array<((value: T) => void) | undefined>
): (value: T) => void {
  return useCallback(
    (value: T) => {
      for (const handler of handlers) handler?.(value);
    },
    // Each component passes a fixed number of handlers, so the arity of this list is stable.
    handlers
  );
}

/**
 * `rootRef`（§3 G0-2 的过渡形态）：把**根 DOM 节点**交给调用方，用于「点外面关闭」「滚动定位」
 * 这类只看容器的逻辑，而不动已有 `ref` 的落点。库里有 9 个组件（SoButton / SoChatComposer /
 * SoCheckbox / SoDatePicker / SoInput / SoRadio / SoSelect / SoSwitch / SoTextarea）的 `ref`
 * 指的是内部可聚焦元素，改它的语义是 breaking，所以 0.x 用这个新增 prop 并存，1.0 再把根节点
 * 语义合并回 `ref`（§6 的 1.0.0 行）。
 *
 * 这 9 个也一律带上 `rootRef`：只有「每个组件都有根节点出口」才谈得上一个统一的适配层
 * （`useSoField` 的产物要能 spread 到任何值控件上），否则缺出口的那几个会在 spread 时报
 * TS2322 —— 报错比静默丢弃好，但调用方就被迫按组件分两种写法。
 */
export interface SoRootRefProps<T extends Element = HTMLElement> {
  rootRef?: Ref<T>;
}

/**
 * 一次「交互会话」只通知一次失焦的闸门。浮层类控件（Select / DatePicker）的会话结束有两个
 * 入口——面板关闭与真实的 focusout——它们常常连着发生（Esc 关面板后 Tab 走焦点），逐条转发会让
 * 表单库在同一次编辑里收到两次 touched，所以这里按会话去重；`beginBlurSession`（面板重开、
 * 触发器重获焦点）重新放行。
 */
export function useBlurGate(onBlur?: SoBlurHandler) {
  const notifiedRef = useRef(false);

  const beginBlurSession = useCallback(() => {
    notifiedRef.current = false;
  }, []);

  const emitBlur = useCallback(
    (event?: FocusEvent<HTMLElement>) => {
      if (notifiedRef.current) return;
      notifiedRef.current = true;
      onBlur?.(event);
    },
    [onBlur]
  );

  return { beginBlurSession, emitBlur };
}

interface ControlledStateOptions<T> {
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
}

/** Marker for "no request is waiting on the consumer". `undefined` is a legal value. */
const NO_PENDING = Symbol('soforge-design:no-pending');

export function useControllableState<T>({
  value,
  defaultValue,
  onChange
}: ControlledStateOptions<T>) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const controlled = value !== undefined;
  const currentValue = controlled ? value : uncontrolledValue;
  const valueRef = useRef(currentValue);
  /**
   * The last value we published plus the displayed value it was requested against. A repeat
   * of that request is the same request still in flight, not a new change.
   */
  const pendingRef = useRef<{ display: T; value: T } | typeof NO_PENDING>(NO_PENDING);

  valueRef.current = currentValue;

  const setValue = useCallback(
    (nextValue: T | ((previousValue: T) => T)) => {
      const previousValue = valueRef.current;
      const resolvedValue =
        typeof nextValue === 'function'
          ? (nextValue as (previousValue: T) => T)(previousValue)
          : nextValue;

      if (Object.is(previousValue, resolvedValue)) return;

      // P2-1: the `Object.is` guard above reads two different things depending on the branch.
      // Uncontrolled writes the new value into `valueRef` synchronously, so it deduplicates
      // against the last *request*; controlled lets the ref follow the prop, so a parent that
      // has not applied the value yet made every repeat look like a fresh change (three
      // requests in one handler = three notifications, where uncontrolled gave one). This
      // clause makes the two branches agree: a repeat of a request we already published from
      // the same displayed value is the same transition, not a new one.
      //
      // The marker is task-scoped on purpose. `queueMicrotask` below clears it before the next
      // user gesture runs, so a consumer that has not moved the prop still hears about every
      // independent close/open request — the behaviour SoModal/SoDrawer rely on when Esc and an
      // overlay click both have to report. Only bursts inside a single task collapse.
      if (
        pendingRef.current !== NO_PENDING &&
        Object.is(pendingRef.current.value, resolvedValue) &&
        Object.is(pendingRef.current.display, previousValue)
      ) {
        return;
      }

      const pending = { display: previousValue, value: resolvedValue };
      pendingRef.current = pending;
      queueMicrotask(() => {
        if (pendingRef.current === pending) pendingRef.current = NO_PENDING;
      });

      if (!controlled) {
        // 只有非受控才把新值留在 ref 里：受控时值归调用方所有，ref 必须跟着 prop 走。
        // 否则调用方不更新 prop 时，「再次请求同一个值」（如浮层重复请求关闭）会被当成
        // 无变化而吞掉回调。
        valueRef.current = resolvedValue;
        setUncontrolledValue(resolvedValue);
      }
      onChange?.(resolvedValue);
    },
    [controlled, onChange]
  );

  return [currentValue, setValue] as const;
}

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

export function range(start: number, end: number) {
  return Array.from({ length: Math.max(end - start + 1, 0) }, (_, index) => start + index);
}

/**
 * Portal 的挂载目标（§3 G0-4）：节点、求值函数，或空值回落 `document.body`。
 * 函数形态给的是「等到真要挂载时才读容器」，宿主容器可能还没挂上时也能正确工作。
 */
export type SoPortalContainer = HTMLElement | null | undefined | (() => HTMLElement | null | undefined);

function resolvePortalContainer(container?: SoPortalContainer) {
  const target = typeof container === 'function' ? container() : container;
  return target ?? document.body;
}

/**
 * 浮层挂载。写死 `document.body` 是改前唯一的形态，宿主把应用挂在有 `overflow: hidden` 或
 * `transform`（`position: fixed` 的包含块会被 transform 改掉）的容器里时，浮层要么被裁切要么
 * 定位错乱，只能 `!important` 或 fork——`container` 就是那个出口。
 */
export function Portal({
  children,
  container
}: {
  children: ReactNode;
  container?: SoPortalContainer;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, resolvePortalContainer(container));
}

/**
 * 键盘移动焦点后把目标项滚进最近的可滚动祖先。
 * `scrollIntoView` 在 jsdom 里不存在，因此调用前先取函数再判空。
 */
export function scrollIntoViewIfNeeded(element: Element | null | undefined) {
  const scroll = element?.scrollIntoView;
  if (typeof scroll === 'function') scroll.call(element, { block: 'nearest' });
}
