import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';

export type SoButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type SoButtonSize = 'small' | 'default' | 'large';

export interface SoButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: SoButtonVariant;
  /**
   * One size vocabulary library-wide: `small | default | large`. The `sm` / `md` / `lg`
   * spelling is deliberately not accepted — a second parallel vocabulary is worse than one.
   */
  size?: SoButtonSize;
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  icon?: ReactNode;
}

export const SoButton = forwardRef<HTMLButtonElement, SoButtonProps>(function SoButton({
  variant = 'primary',
  size = 'default',
  type = 'button',
  loading = false,
  disabled = false,
  block = false,
  leftIcon,
  rightIcon,
  icon,
  className,
  children,
  ...rest
}, ref) {
  const isDisabled = disabled || loading;
  const leadingIcon = leftIcon !== undefined ? leftIcon : icon;

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={cx(
        'so-button',
        `so-button--${variant}`,
        `so-button--${size}`,
        loading && 'so-button--loading',
        block && 'so-button--block',
        className
      )}
      disabled={isDisabled}
      aria-busy={loading || undefined}
    >
      <span className="so-button__content">
        {loading ? <span className="so-spinner so-button__spinner" aria-hidden="true" /> : leadingIcon}
        {children}
        {rightIcon}
      </span>
    </button>
  );
});

export default SoButton;
