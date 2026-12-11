import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/react';
import type { Placement } from '@floating-ui/react';
import { CircleAlert } from 'lucide-react';
import { cloneElement, useCallback, useEffect, useId, useRef, useState } from 'react';
import type {
  AriaAttributes,
  HTMLProps,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
  Ref
} from 'react';
import { cx, mergeIds, Portal, useControllableState } from '../utils.js';
import { useLocale } from '../locale.js';
import { SoButton } from './SoButton.js';

export type SoPopconfirmPlacement = Placement;

/**
 * 本组件没有自己的根元素（触发器是 `children`，面板走 Portal），因此只开
 * `AriaAttributes` 的一小口子，落到面板（`role="dialog"`）上：`aria-label` 给无可见标题的
 * 面板命名，`aria-labelledby`/`aria-describedby` 与内部 id 合并而不是替换。
 */
export interface SoPopconfirmProps
  extends Pick<AriaAttributes, 'aria-label' | 'aria-describedby' | 'aria-labelledby'> {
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
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy
}: SoPopconfirmProps) {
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
    placement,
    strategy: 'fixed',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate
  });
  const setReference = refs.setReference;
  const mergedRef = useCallback(
    (element: Element | null) => {
      triggerRef.current = element;
      assignRef(childRef, element);
      setReference(element);
    },
    [childRef, setReference]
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
        <Portal>
          <div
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
            style={floatingStyles}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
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
