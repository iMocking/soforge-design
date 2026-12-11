import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ForwardedRef, ReactNode, RefCallback } from 'react';

/**
 * 语义色的公开名：`tone` 系组件（Tag/Timeline/Badge/Progress…）都从这条轴上取子集，
 * 于是「危险色」在组件之间是同一个字面量（P1-5）。`UiAlert` 的历史名 `error` 属既有契约，
 * 不在此轴上（见 README 的例外说明）。
 */
export type UiSemanticTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(' ');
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

interface ControlledStateOptions<T> {
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
}

export function useControllableState<T>({
  value,
  defaultValue,
  onChange
}: ControlledStateOptions<T>) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const controlled = value !== undefined;
  const currentValue = controlled ? value : uncontrolledValue;
  const valueRef = useRef(currentValue);

  valueRef.current = currentValue;

  const setValue = useCallback(
    (nextValue: T | ((previousValue: T) => T)) => {
      const previousValue = valueRef.current;
      const resolvedValue =
        typeof nextValue === 'function'
          ? (nextValue as (previousValue: T) => T)(previousValue)
          : nextValue;

      if (Object.is(previousValue, resolvedValue)) return;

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

export function Portal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

/**
 * 键盘移动焦点后把目标项滚进最近的可滚动祖先。
 * `scrollIntoView` 在 jsdom 里不存在，因此调用前先取函数再判空。
 */
export function scrollIntoViewIfNeeded(element: Element | null | undefined) {
  const scroll = element?.scrollIntoView;
  if (typeof scroll === 'function') scroll.call(element, { block: 'nearest' });
}
