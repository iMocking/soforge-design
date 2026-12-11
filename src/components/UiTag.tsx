import { X } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState } from '../utils.js';
import type { UiSemanticTone } from '../utils.js';
import { useLocale } from '../locale.js';

export type UiTagTone = UiSemanticTone;
export type UiTagSize = 'small' | 'default' | 'large';

export interface UiTagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: UiTagTone;
  size?: UiTagSize;
  mono?: boolean;
  dot?: boolean;
  icon?: ReactNode;
  bordered?: boolean;
  disabled?: boolean;
  closable?: boolean;
  /** 缺省取 locale 的 `closeTag`（内置 zh-CN 为「关闭标签」）。 */
  closeAriaLabel?: string;
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  /** Alias of `onVisibleChange`; both fire once per change. */
  onOpenChange?: (visible: boolean) => void;
  onClose?: () => void;
}

export function UiTag({
  tone = 'default',
  size = 'default',
  mono = false,
  dot = false,
  icon,
  bordered = false,
  disabled = false,
  closable = false,
  closeAriaLabel,
  visible,
  defaultVisible = true,
  onVisibleChange,
  onOpenChange,
  onClose,
  children,
  className,
  ...rest
}: UiTagProps) {
  const { strings } = useLocale();
  const handleVisibleChange = useChangeAlias<boolean>(onVisibleChange, onOpenChange);
  const [isVisible, setIsVisible] = useControllableState<boolean>({
    value: visible,
    defaultValue: defaultVisible,
    onChange: handleVisibleChange
  });

  if (!isVisible) return null;

  const resolvedCloseAriaLabel = closeAriaLabel ?? strings.closeTag;

  return (
    <span
      {...rest}
      className={cx(
        'ui-tag',
        `ui-tag--${tone}`,
        `ui-tag--${size}`,
        mono && 'ui-tag--mono',
        bordered && 'ui-tag--bordered',
        disabled && 'ui-tag--disabled',
        className
      )}
      aria-disabled={disabled || undefined}
    >
      {icon != null && <span className="ui-tag__icon" aria-hidden="true">{icon}</span>}
      {dot && <span className="ui-tag__dot" aria-hidden="true" />}
      {children}
      {closable && (
        <button
          type="button"
          className="ui-tag__close"
          aria-label={resolvedCloseAriaLabel}
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            if (disabled) return;
            setIsVisible(false);
            onClose?.();
          }}
        >
          <X size={12} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export default UiTag;
