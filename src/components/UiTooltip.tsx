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
import type { Placement } from '@floating-ui/react';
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
import { cx, Portal, useControllableState } from '../utils.js';

export type UiTooltipPlacement = Placement;

/**
 * 本组件没有自己的根元素（触发器是 `children`），所以只开放落到气泡面板上的那一类：
 * `className` 与面板自身的定位/显隐样式合并，其余容器属性无处安放。
 */
export interface UiTooltipProps
  extends Pick<HTMLAttributes<HTMLDivElement>, 'className' | 'style'> {
  content: ReactNode;
  placement?: UiTooltipPlacement;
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

export function UiTooltip({
  content,
  placement = 'top',
  delay = 120,
  disabled = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
  style,
  children
}: UiTooltipProps) {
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
    placement,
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
      setReference(node);
    },
    [childRef, setReference]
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
  const floatingProps = getFloatingProps() as HTMLProps<HTMLDivElement>;

  return (
    <>
      {cloneElement(child, { ...referenceProps, ref: mergedRef })}
      {open && !disabled && (
        <Portal>
          <div
            {...floatingProps}
            ref={refs.setFloating}
            id={tooltipId}
            role="tooltip"
            className={cx('ui-tooltip', className)}
            style={{ ...style, position: strategy, top: y ?? 0, left: x ?? 0 }}
          >
            {content}
          </div>
        </Portal>
      )}
    </>
  );
}
