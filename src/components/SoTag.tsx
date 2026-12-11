import { X } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState } from '../utils.js';
import type { SoSemanticTone } from '../utils.js';
import { useLocale } from '../locale.js';

export type SoTagTone = SoSemanticTone;
export type SoTagSize = 'small' | 'default' | 'large';

export interface SoTagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: SoTagTone;
  size?: SoTagSize;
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

export function SoTag({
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
}: SoTagProps) {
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
        'so-tag',
        `so-tag--${tone}`,
        `so-tag--${size}`,
        mono && 'so-tag--mono',
        bordered && 'so-tag--bordered',
        disabled && 'so-tag--disabled',
        className
      )}
      aria-disabled={disabled || undefined}
    >
      {icon != null && <span className="so-tag__icon" aria-hidden="true">{icon}</span>}
      {dot && <span className="so-tag__dot" aria-hidden="true" />}
      {children}
      {closable && (
        <button
          type="button"
          className="so-tag__close"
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

export default SoTag;
