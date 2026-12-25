import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx, useMergedRef, type SoRootRefProps } from '../utils.js';
import { partStyle, type SoStyleProps } from '../style-props.js';

export type SoButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type SoButtonSize = 'small' | 'default' | 'large';

/** G0-3 部件名，逐个对应渲染出来的节点：`root` 是 `<button>`，`content` 是居中的 `<span>`。 */
export type SoButtonPart = 'root' | 'content' | 'spinner';

/**
 * 根节点就是 `ref` 交出去的那个 `<button>`，因此 `rootRef` 是同义出口：它存在的理由是让只认
 * `rootRef` 的适配层（`useSoField`）能原样 spread 到全库 45 个组件上，而不是逼调用方分情况改名。
 */
export interface SoButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    SoRootRefProps<HTMLButtonElement>,
    SoStyleProps<SoButtonPart> {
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
  classNames,
  style,
  styles,
  children,
  rootRef,
  ...rest
}, ref) {
  const setNodeRef = useMergedRef<HTMLButtonElement>(ref, rootRef);
  const isDisabled = disabled || loading;
  const leadingIcon = leftIcon !== undefined ? leftIcon : icon;

  return (
    <button
      {...rest}
      ref={setNodeRef}
      type={type}
      className={cx(
        'so-button',
        `so-button--${variant}`,
        `so-button--${size}`,
        loading && 'so-button--loading',
        block && 'so-button--block',
        className,
        classNames?.root
      )}
      style={partStyle(style, styles?.root)}
      disabled={isDisabled}
      aria-busy={loading || undefined}
    >
      <span className={cx('so-button__content', classNames?.content)} style={styles?.content}>
        {loading ? (
          <span
            className={cx('so-spinner', 'so-button__spinner', classNames?.spinner)}
            style={styles?.spinner}
            aria-hidden="true"
          />
        ) : (
          leadingIcon
        )}
        {children}
        {rightIcon}
      </span>
    </button>
  );
});

export default SoButton;
