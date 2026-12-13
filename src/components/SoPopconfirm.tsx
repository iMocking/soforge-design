import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/react';
import { cloneElement, useCallback, useEffect, useId, useRef, useState } from 'react';
import type {
  HTMLAttributes,
  HTMLProps,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref
} from 'react';
import { cx, mergeIds, Portal, useControllableState, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { resolvePlacement, type SoPlacementInput } from '../placement.js';
import { type SoContainerProps } from '../overlay.js';
import { useLocale } from '../locale.js';
import { SoButton } from './SoButton.js';

/** G1-6：原 `= Placement`（第三方类型外泄），现指向库自建的 `SoPlacementInput`。 */
export type SoPopconfirmPlacement = SoPlacementInput;

/**
 * 本组件没有自己的根元素（触发器是 `children`，面板是 Portal 内的浮层），因此容器属性透传到
 * 面板节点（`role="dialog"`）：`className`/`style` 与面板自身的类名和定位样式合并，`aria-label`
 * 给无可见标题的面板命名，`aria-labelledby`/`aria-describedby` 与内部 id 合并而不是替换。
 * `title` 在本组件里是面板标题（ReactNode），与原生 `title` 提示同名不同义；`children` 必须是
 * 单元素触发器；面板 `id` 已被触发器的 `aria-controls` 占用 —— 三者 `Omit`。
 * 触发器节点本身走 `rootRef`。
 */
export interface SoPopconfirmProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'id' | 'title'>,
    SoRootRefProps<Element>,
    SoContainerProps {
  children: ReactElement;
  title: ReactNode;
  description?: ReactNode;
  okText?: string;
  cancelText?: string;
  okVariant?: 'primary' | 'danger';
  placement?: SoPopconfirmPlacement;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onConfirm?: () => void | Promise<void>;
  onConfirmError?: (error: unknown) => void;
  onCancel?: () => void;
  className?: string;
}

type PopconfirmChild = ReactElement<HTMLProps<Element>> & {
  ref?: Ref<Element>;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

export function SoPopconfirm({
  children,
  title,
  description,
  okText,
  cancelText,
  okVariant = 'primary',
  placement = 'top',
  disabled = false,
  open,
  defaultOpen = false,
  onOpenChange,
  onConfirm,
  onConfirmError,
  onCancel,
  className,
  style,
  container,
  onKeyDown,
  rootRef,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: SoPopconfirmProps) {
  const CircleAlert = useIcon('circleAlert');
  const child = children as PopconfirmChild;
  const childProps = child.props;
  const childRef = (
    (childProps as HTMLProps<Element> & { ref?: Ref<Element> }).ref ??
    Object.getOwnPropertyDescriptor(child, 'ref')?.value
  ) as Ref<Element> | undefined;
  const id = useId();
  const { strings } = useLocale();
  const resolvedOkText = okText ?? strings.confirm;
  const resolvedCancelText = cancelText ?? strings.cancel;
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const triggerRef = useRef<Element | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const confirmingRef = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [currentOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  const childDisabled =
    childProps.disabled === true ||
    childProps['aria-disabled'] === true ||
    childProps['aria-disabled'] === 'true';
  const isDisabled = disabled || childDisabled;
  const resolvedOpen = currentOpen && !disabled && !childDisabled;
  const { refs, floatingStyles } = useFloating({
    open: resolvedOpen,
    onOpenChange: setOpen,
    placement: resolvePlacement(placement),
    strategy: 'fixed',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate
  });
  const setReference = refs.setReference;
  const mergedRef = useCallback(
    (element: Element | null) => {
      triggerRef.current = element;
      assignRef(childRef, element);
      // rootRef 交的是触发器节点：本组件在文档流里只有这一个元素，面板是 Portal 内的浮层。
      assignRef(rootRef, element);
      setReference(element);
    },
    [childRef, rootRef, setReference]
  );

  useEffect(() => {
    if (disabled && currentOpen) setOpen(false);
  }, [currentOpen, disabled, setOpen]);

  useEffect(() => {
    if (!resolvedOpen) return;
    cancelRef.current?.focus();
    return () => {
      const trigger = triggerRef.current;
      if (trigger?.isConnected) (trigger as HTMLElement).focus();
    };
  }, [resolvedOpen]);

  useEffect(() => {
    if (!resolvedOpen) return;

    function handleOutsidePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || popupRef.current?.contains(target)) return;
      setOpen(false);
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [resolvedOpen, setOpen]);

  function handleClick(event: MouseEvent<Element>) {
    childProps.onClick?.(event);
    if (event.defaultPrevented) return;
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    setOpen(!currentOpen);
  }

  function handleKeyDown(event: KeyboardEvent<Element>) {
    childProps.onKeyDown?.(event);
    if (event.defaultPrevented || !resolvedOpen || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
  }

  async function handleConfirm() {
    if (!onConfirm || confirmingRef.current) return;
    confirmingRef.current = true;
    setConfirming(true);

    try {
      const result = onConfirm();
      if (result) await result;
    } catch (error) {
      confirmingRef.current = false;
      setConfirming(false);
      setOpen(false);
      onConfirmError?.(error);
      return;
    }

    confirmingRef.current = false;
    setConfirming(false);
    setOpen(false);
  }

  function handleCancel() {
    setOpen(false);
    onCancel?.();
  }

  const nativeDisabledProps =
    typeof child.type === 'string' && child.type === 'button'
      ? { disabled: isDisabled }
      : 'disabled' in childProps
        ? { disabled: isDisabled }
        : {};

  return (
    <>
      {cloneElement(child, {
        ...childProps,
        ...nativeDisabledProps,
        ref: mergedRef,
        onClick: handleClick,
        onKeyDown: handleKeyDown,
        'aria-haspopup': 'dialog',
        'aria-expanded': resolvedOpen,
        'aria-controls': resolvedOpen ? id : undefined,
        'aria-disabled': isDisabled || undefined
      })}
      {resolvedOpen && (
        <Portal container={container}>
          <div
            {...rest}
            ref={(element) => {
              popupRef.current = element;
              refs.setFloating(element);
            }}
            id={id}
            className={cx('so-popconfirm', 'so-popover', className)}
            role="dialog"
            aria-modal={false}
            aria-label={ariaLabel}
            aria-labelledby={mergeIds(titleId, ariaLabelledBy)}
            aria-describedby={mergeIds(
              description !== undefined && description !== null ? descriptionId : undefined,
              ariaDescribedBy
            )}
            style={{ ...style, ...floatingStyles }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (event.defaultPrevented || event.key !== 'Escape') return;
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            }}
          >
            <div className="so-popconfirm__warning" aria-hidden="true">
              <CircleAlert size={18} />
            </div>
            <div className="so-popconfirm__content">
              <h2 id={titleId} className="so-popconfirm__title">
                {title}
              </h2>
              {description !== undefined && description !== null && (
                <p id={descriptionId} className="so-popconfirm__description">
                  {description}
                </p>
              )}
              <footer className="so-popconfirm__footer">
                <SoButton
                  ref={cancelRef}
                  variant="secondary"
                  size="small"
                  disabled={confirming}
                  onClick={handleCancel}
                >
                  {resolvedCancelText}
                </SoButton>
                <SoButton
                  variant={okVariant}
                  size="small"
                  loading={confirming}
                  onClick={handleConfirm}
                >
                  {resolvedOkText}
                </SoButton>
              </footer>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}

export default SoPopconfirm;
