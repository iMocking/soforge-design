import { useId, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { useOverlayLifecycle, overlayStyle, type SoOverlayProps } from '../overlay.js';
import { partStyle, type SoStyleProps } from '../style-props.js';
import {
  cx,
  mergeIds,
  Portal,
  useControllableState,
  useForkRef,
  type SoRootRefProps
} from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { useLocale } from '../locale.js';
import { SoButton } from './SoButton.js';

export type SoModalSize = 'small' | 'default' | 'large' | 'fullscreen';

/**
 * G0-3 部件名。`root` 是面板（`role="dialog"`），`overlay` 是它外面那层铺满视口的遮罩——
 * 两者分开，是因为盖住页面的是遮罩、要改圆角和内边距的是面板。
 */
export type SoModalPart =
  | 'overlay'
  | 'root'
  | 'header'
  | 'title'
  | 'description'
  | 'body'
  | 'footer'
  | 'close';

/**
 * 容器属性透传到面板节点（`role="dialog"`）。`title` 在本组件里是面板标题（ReactNode），
 * 与原生 `title` 提示同名不同义，因此 `Omit` 掉；`children` 沿用 `HTMLAttributes` 的可选声明。
 */
export interface SoModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>,
  SoRootRefProps<HTMLDivElement>,
  SoOverlayProps,
  SoStyleProps<SoModalPart> {
  open?: boolean;
  /** Initial state for uncontrolled use; pair with `onOpenChange`. */
  defaultOpen?: boolean;
  /**
   * The close channel: fires with `false` for every way the panel can go away — cancel button,
   * `Escape`, backdrop click, close icon. There is no `onClose`; it would name a subset of this.
   */
  onOpenChange?: (next: boolean) => void;
  title?: ReactNode;
  description?: ReactNode;
  size?: SoModalSize;
  footer?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  showFooter?: boolean;
  confirmLoading?: boolean;
  confirmDisabled?: boolean;
  closeOnEsc?: boolean;
  closeOnBackdrop?: boolean;
  showClose?: boolean;
  onConfirm?: () => void | Promise<void>;
  /**
   * P1-6：`onConfirm` 抛错或拒绝时的出口。按钮的 `onClick` 不会等待这个 Promise，
   * 没有 `catch` 就会留下未处理的 rejection，所以这里兜住并转成回调。
   */
  onConfirmError?: (error: unknown) => void;
  /** Cancel *action* — footer button only. The close notification is `onOpenChange(false)`. */
  onCancel?: () => void;
  className?: string;
}

export function SoModal({
  open,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  size = 'default',
  children,
  footer,
  confirmText,
  cancelText,
  showFooter = true,
  confirmLoading = false,
  confirmDisabled = false,
  closeOnEsc = true,
  closeOnBackdrop = true,
  showClose = true,
  onConfirm,
  onConfirmError,
  onCancel,
  className,
  classNames,
  style,
  styles,
  onKeyDown,
  container,
  lockScroll = true,
  zIndex,
  'aria-describedby': ariaDescribedBy,
  rootRef,
  ...rest
}: SoModalProps) {
  const X = useIcon('close');
  const id = useId();
  // 面板就是本组件的根 DOM 节点，所以 rootRef 与焦点陷阱共用的内部 ref 在此合并（G0-2）。
  const [setPanelRef, panelRef] = useForkRef<HTMLDivElement>(rootRef);
  const [confirming, setConfirming] = useState(false);
  const confirmingRef = useRef(false);
  const { strings } = useLocale();
  const [isOpen, setIsOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  const requestClose = () => setIsOpen(false);
  const { mounted, expanded, step, handleKeyDown, handleTransitionEnd } = useOverlayLifecycle(
    isOpen,
    panelRef,
    { closeOnEsc, onEscape: requestClose, exitProperties: ['opacity', 'transform'], lockScroll }
  );

  if (!mounted) return null;

  const loading = confirmLoading || confirming;
  const hasCustomFooter = footer !== undefined && footer !== null;
  const showHeader = title !== undefined && title !== null;
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const resolvedConfirmText = confirmText ?? strings.confirm;
  const resolvedCancelText = cancelText ?? strings.cancel;

  const handleConfirm = async () => {
    if (!onConfirm || confirmingRef.current || confirmLoading || confirmDisabled) return;

    confirmingRef.current = true;
    try {
      const result = onConfirm();
      if (result) {
        setConfirming(true);
        await result;
      }
    } catch (error) {
      onConfirmError?.(error);
    } finally {
      confirmingRef.current = false;
      setConfirming(false);
    }
  };

  const handleCancel = () => {
    onCancel?.();
    requestClose();
  };

  return (
    <Portal container={container}>
      <div
        className={cx('so-modal-overlay', classNames?.overlay)}
        role="presentation"
        data-state={expanded ? 'open' : 'closed'}
        aria-hidden={isOpen ? undefined : true}
        style={partStyle(overlayStyle(step, zIndex), styles?.overlay)}
        onClick={(event) => {
          if (event.target === event.currentTarget && closeOnBackdrop) requestClose();
        }}
      >
        <div
          {...rest}
          ref={setPanelRef}
          className={cx(
            'so-modal',
            size !== 'default' && `so-modal--${size}`,
            className,
            classNames?.root
          )}
          style={partStyle(style, styles?.root)}
          role="dialog"
          aria-modal="true"
          aria-labelledby={showHeader ? titleId : undefined}
          aria-describedby={
            description !== undefined && description !== null
              ? mergeIds(descriptionId, ariaDescribedBy)
              : ariaDescribedBy
          }
          tabIndex={-1}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (!event.defaultPrevented) handleKeyDown(event);
          }}
          onTransitionEnd={handleTransitionEnd}
        >
          {(showHeader || (description !== undefined && description !== null) || showClose) && (
            <header className={cx('so-modal__header', classNames?.header)} style={styles?.header}>
              <div>
                {showHeader && (
                  <h2 id={titleId} className={cx('so-modal__title', classNames?.title)} style={styles?.title}>
                    {title}
                  </h2>
                )}
                {description !== undefined && description !== null && (
                  <p
                    id={descriptionId}
                    className={cx('so-modal__description', classNames?.description)}
                    style={styles?.description}
                  >
                    {description}
                  </p>
                )}
              </div>
              {showClose && (
                <button
                  type="button"
                  className={cx('so-icon-button', 'so-modal__close', classNames?.close)}
                  style={styles?.close}
                  aria-label={strings.closeModal}
                  onClick={requestClose}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </header>
          )}

          <div className={cx('so-modal__body', classNames?.body)} style={styles?.body}>
            {children}
          </div>

          {(showFooter || hasCustomFooter) && (
            <footer className={cx('so-modal__footer', classNames?.footer)} style={styles?.footer}>
              {hasCustomFooter ? (
                footer
              ) : (
                <>
                  <SoButton variant="secondary" size="small" onClick={handleCancel}>
                    {resolvedCancelText}
                  </SoButton>
                  <SoButton
                    variant="primary"
                    size="small"
                    disabled={confirmDisabled}
                    loading={loading}
                    onClick={handleConfirm}
                  >
                    {resolvedConfirmText}
                  </SoButton>
                </>
              )}
            </footer>
          )}
        </div>
      </div>
    </Portal>
  );
}
