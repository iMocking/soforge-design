import { Children } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import type { SoSemanticTone } from '../utils.js';
import { formatString, useLocale } from '../locale.js';

export type SoBadgeTone = SoSemanticTone;
export type SoBadgeSize = 'small' | 'default';

/** 属性透传到外层包裹 `span`；徽标本体是内层的 `span[role="status"]`。 */
export interface SoBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
  SoRootRefProps<HTMLSpanElement> {
  children?: ReactNode;
  count?: number;
  dot?: boolean;
  max?: number;
  showZero?: boolean;
  tone?: SoBadgeTone;
  size?: SoBadgeSize;
  offset?: [number, number];
  standalone?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function SoBadge({
  children,
  count = 0,
  dot = false,
  max = 99,
  showZero = false,
  tone = 'default',
  size = 'default',
  offset,
  standalone = false,
  ariaLabel,
  className,
  rootRef,
  ...rest
}: SoBadgeProps) {
  const { strings } = useLocale();
  const normalizedCount = Number.isFinite(count) ? Math.max(0, count) : 0;
  const displayCount =
    normalizedCount > max ? `${max}+` : String(normalizedCount);
  const hasChildren = Children.toArray(children).length > 0;
  const isStandalone = standalone || !hasChildren;
  const visible = dot || normalizedCount > 0 || showZero;
  const badgeStyle: CSSProperties | undefined = offset
    ? ({
        ...rest.style,
        '--so-badge-offset-x': `${offset[0]}px`,
        '--so-badge-offset-y': `${offset[1]}px`
      } as CSSProperties)
    : rest.style;
  const accessibleLabel =
    ariaLabel ??
    (dot && normalizedCount === 0
      ? strings.unreadMessages
      : formatString(strings.unreadCount, { count: normalizedCount }));

  return (
    <span
      ref={rootRef}
      {...rest}
      className={cx('so-badge-wrapper', className)}
      style={badgeStyle}
    >
      {hasChildren && (
        <span className="so-badge-wrapper__content">{children}</span>
      )}
      {visible && (
        <span
          className={cx(
            'so-badge',
            `so-badge--${tone}`,
            `so-badge--${size}`,
            dot && 'so-badge--dot',
            isStandalone && 'so-badge--standalone'
          )}
          style={badgeStyle}
          role="status"
          aria-label={accessibleLabel}
          aria-atomic="true"
        >
          {!dot && displayCount}
        </span>
      )}
    </span>
  );
}

export default SoBadge;
