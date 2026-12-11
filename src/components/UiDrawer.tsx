import { useId, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { X } from 'lucide-react';
import { useOverlayLifecycle } from '../overlay.js';
import { cx, mergeIds, Portal, useControllableState } from '../utils.js';
import { useLocale } from '../locale.js';

export type UiDrawerSize = 'default' | 'large';

/**
 * `title` 是面板标题（ReactNode），与原生 `title` 提示属性同名不同义，因此 `Omit` 掉；
 * 其余容器属性（`id`/`data-*`/`aria-*`/原生事件）透传到面板节点。
 */
export interface UiDrawerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  open?: boolean;
  /** Initial state for uncontrolled use; pair with `onOpenChange`. */
  defaultOpen?: boolean;
  onOpenChange?: (next: boolean) => void;
  title?: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  size?: UiDrawerSize;
  closeOnEsc?: boolean;
  closeOnBackdrop?: boolean;
  showClose?: boolean;
  onCancel?: () => void;
  className?: string;
}

export function UiDrawer({
  open,
  defaultOpen = false,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'default',
  closeOnEsc = true,
  closeOnBackdrop = true,
  showClose = true,
  onCancel,
  className,
  onKeyDown,
  'aria-describedby': ariaDescribedBy,
  ...rest
}: UiDrawerProps) {
  const id = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const { strings } = useLocale();
  const [isOpen, setIsOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  const requestClose = () => {
    onCancel?.();
    setIsOpen(false);
  };
  const { mounted, expanded, zIndex, handleKeyDown, handleTransitionEnd } = useOverlayLifecycle(
    isOpen,
    panelRef,
    { closeOnEsc, onEscape: requestClose, exitProperties: ['transform'] }
  );

  if (!mounted) return null;

  const showHeader = title !== undefined && title !== null;
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  return (
    <Portal>
      <div
        className="ui-drawer-overlay"
        role="presentation"
        data-state={expanded ? 'open' : 'closed'}
        aria-hidden={isOpen ? undefined : true}
        style={zIndex > 0 ? { zIndex } : undefined}
        onClick={(event) => {
          if (event.target === event.currentTarget && closeOnBackdrop) requestClose();
        }}
      >
        <div
          {...rest}
          ref={panelRef}
          className={cx('ui-drawer', size === 'large' && 'ui-drawer--large', className)}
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
            <header className="ui-drawer__header">
              <div>
                {showHeader && (
                  <h2 id={titleId} className="ui-drawer__title">
                    {title}
                  </h2>
                )}
                {description !== undefined && description !== null && (
                  <p id={descriptionId} className="ui-drawer__description">
                    {description}
                  </p>
                )}
              </div>
              {showClose && (
                <button
                  type="button"
                  className="ui-icon-button ui-drawer__close"
                  aria-label={strings.closeDrawer}
                  onClick={requestClose}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </header>
          )}

          <div className="ui-drawer__body">{children}</div>

          {footer !== undefined && footer !== null && (
            <footer className="ui-drawer__footer">{footer}</footer>
          )}
        </div>
      </div>
    </Portal>
  );
}
