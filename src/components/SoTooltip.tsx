import {
  autoUpdate,
  flip,
  offset,
  shift,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions
} from '@floating-ui/react';
import {
  Children,
  cloneElement,
  useCallback,
  useEffect,
  useId
} from 'react';
import type {
  HTMLAttributes,
  HTMLProps,
  ReactElement,
  ReactNode,
  Ref
} from 'react';
import { resolvePlacement, type SoPlacementInput } from '../placement.js';
import { type SoContainerProps } from '../overlay.js';
import { cx, Portal, useControllableState, type SoRootRefProps } from '../utils.js';

/**
 * G1-6：这一度是 `= Placement`（第三方类型直接写进公开 `.d.ts`）。现在指向库自建的
 * `SoPlacementInput`，取值集合不变（12 个规范值），另接受 8 个 AntD 风格别名。
 */
export type SoTooltipPlacement = SoPlacementInput;

/**
 * 本组件没有自己的根元素（触发器是 `children`），所以只开放落到气泡面板上的那一类：
 * `className` 与面板自身的定位/显隐样式合并；G1-2 之后其余容器属性透传到面板节点，
 * 触发器节点本身走 `rootRef`。面板 `id` 已被触发器的 `aria-describedby` 占用，因此 `Omit`；
 * `title` 在原生元素上是浏览器提示，与本组件的气泡内容冲突，一并 `Omit`。
 */
export interface SoTooltipProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'content' | 'id' | 'title'>,
    SoRootRefProps<Element>,
    SoContainerProps {
  content: ReactNode;
  placement?: SoTooltipPlacement;
  /** Hover 打开的延时（毫秒）；受控 `open` 时跳过延时。 */
  delay?: number;
  disabled?: boolean;
  /** Controlled panel state; pair with `onOpenChange`. */
  open?: boolean;
  /** Initial panel state for uncontrolled use. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactElement;
}

type TooltipChild = ReactElement<HTMLProps<Element>> & {
  ref?: Ref<Element>;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

function joinIds(...values: Array<string | undefined>) {
  return values.filter(Boolean).join(' ') || undefined;
}

export function SoTooltip({
  content,
  placement = 'top',
  delay = 120,
  disabled = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  style,
  container,
  rootRef,
  children,
  ...rest
}: SoTooltipProps) {
  const child = Children.only(children) as TooltipChild;
  const childProps = child.props;
  const childRef = child.ref;
  const tooltipId = useId();
  const isControlled = openProp !== undefined;
  const [open, setOpen] = useControllableState<boolean>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  // 受控 `open` 时跳过延时：调用方已经决定了显隐时机，hover 延时只会拖慢它
  const openDelay = isControlled ? 0 : Math.max(0, Number.isFinite(delay) ? delay : 0);

  const { refs, context, x, y, strategy } = useFloating({
    open,
    onOpenChange: setOpen,
    // 别名（`topLeft` 等）在进入 floating-ui 前归一，库内只存在 `top-start` 一套表示。
    placement: resolvePlacement(placement),
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip(), shift({ padding: 8 })]
  });
  const hover = useHover(context, {
    enabled: !disabled,
    delay: { open: openDelay, close: 0 },
    move: false
  });
  const focus = useFocus(context, { enabled: !disabled, visibleOnly: false });
  const dismiss = useDismiss(context, { enabled: !disabled });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    dismiss
  ]);
  const setReference = refs.setReference;
  const mergedRef = useCallback(
    (node: Element | null) => {
      assignRef(childRef, node);
      // rootRef 交的是触发器节点：本组件在文档流里只有这一个元素，面板是 Portal 内的浮层。
      assignRef(rootRef, node);
      setReference(node);
    },
    [childRef, rootRef, setReference]
  );

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  const referenceProps = getReferenceProps({
    ...childProps,
    'aria-describedby': joinIds(
      childProps['aria-describedby'],
      open && !disabled ? tooltipId : undefined
    )
  }) as HTMLProps<Element>;
  // 透传属性交给 getFloatingProps：它会组合而不是覆盖 floating-ui 自己的事件处理。
  const floatingProps = getFloatingProps(rest) as HTMLProps<HTMLDivElement>;

  return (
    <>
      {cloneElement(child, { ...referenceProps, ref: mergedRef })}
      {open && !disabled && (
        <Portal container={container}>
          <div
            {...floatingProps}
            ref={refs.setFloating}
            id={tooltipId}
            role="tooltip"
            className={cx('so-tooltip', className)}
            style={{ ...style, position: strategy, top: y ?? 0, left: x ?? 0 }}
          >
            {content}
          </div>
        </Portal>
      )}
    </>
  );
}
