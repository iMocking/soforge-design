import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';
import type { SoSemanticTone } from '../utils.js';
import { useLocale } from '../locale.js';

export type SoTagTone = SoSemanticTone;
export type SoTagSize = 'small' | 'default' | 'large';

export interface SoTagProps extends HTMLAttributes<HTMLSpanElement>,
  SoRootRefProps<HTMLSpanElement> {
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
  /** 受控显隐。G1-3 已公告它在 0.4.0 更名 `open`（台账 `scripts/deprecations.mjs`），本轮不改名。 */
  visible?: boolean;
  /** `visible` 的非受控初值，随主名一起收敛为 `defaultOpen`。 */
  defaultVisible?: boolean;
  /**
   * `onOpenChange` 的别名：两者每次变更各触发一次（`useChangeAlias(onVisibleChange, onOpenChange)`）。
   *
   * @deprecated G1-3-tag-on-visible-change 主名是 `onOpenChange`（0.2.x 起即可用，故本轮即可划线），
   * 本名 0.4.0 降为 alias、1.0.0 移除。迁移：`node scripts/codemod.mjs --only=G1-3-tag-on-visible-change --write <path>`。
   */
  onVisibleChange?: (visible: boolean) => void;
  /** 受控显隐变更的正名；与 `onVisibleChange` 同时给定时两者都调用。 */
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
  rootRef,
  ...rest
}: SoTagProps) {
  const X = useIcon('close');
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
      ref={rootRef}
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
