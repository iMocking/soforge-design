import { Children } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';
import type { UiSemanticTone } from '../utils.js';
import { formatString, useLocale } from '../locale.js';

export type UiBadgeTone = UiSemanticTone;
export type UiBadgeSize = 'small' | 'default';

/** 属性透传到外层包裹 `span`；徽标本体是内层的 `span[role="status"]`。 */
export interface UiBadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  children?: ReactNode;
  count?: number;
  dot?: boolean;
  max?: number;
  showZero?: boolean;
  tone?: UiBadgeTone;
  size?: UiBadgeSize;
  offset?: [number, number];
  standalone?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function UiBadge({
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
  ...rest
}: UiBadgeProps) {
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
        '--ui-badge-offset-x': `${offset[0]}px`,
        '--ui-badge-offset-y': `${offset[1]}px`
      } as CSSProperties)
    : rest.style;
  const accessibleLabel =
    ariaLabel ??
    (dot && normalizedCount === 0
      ? strings.unreadMessages
      : formatString(strings.unreadCount, { count: normalizedCount }));

  return (
    <span
      {...rest}
      className={cx('ui-badge-wrapper', className)}
      style={badgeStyle}
    >
      {hasChildren && (
        <span className="ui-badge-wrapper__content">{children}</span>
      )}
      {visible && (
        <span
          className={cx(
            'ui-badge',
            `ui-badge--${tone}`,
            `ui-badge--${size}`,
            dot && 'ui-badge--dot',
            isStandalone && 'ui-badge--standalone'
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

export default UiBadge;
