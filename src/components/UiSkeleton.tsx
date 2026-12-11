import type { CSSProperties, HTMLAttributes } from 'react';
import { cx, range } from '../utils.js';

/** 属性透传到根 `div`（`style` 与圆形尺寸变量合并）。骨架自身 `aria-hidden`，`children` 被占用。 */
export interface UiSkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  lines?: number;
  width?: number | string;
  height?: number | string;
  circle?: boolean;
  animated?: boolean;
  className?: string;
}

function toCssSize(value: number | string | undefined) {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

export function UiSkeleton({
  lines,
  width,
  height = 10,
  circle = false,
  animated = true,
  className,
  ...rest
}: UiSkeletonProps) {
  const requestedLines = lines ?? (circle ? 1 : 3);
  const lineCount = Number.isFinite(requestedLines) ? Math.max(0, Math.trunc(requestedLines)) : 0;
  const lineStyle: CSSProperties = circle
    ? { animation: animated ? undefined : 'none' }
    : {
        width: toCssSize(width),
        height: toCssSize(height),
        animation: animated ? undefined : 'none'
      };
  const rootStyle =
    circle && width !== undefined
      ? ({ ...rest.style, '--ui-skeleton-size': toCssSize(width) } as CSSProperties)
      : rest.style;

  return (
    <div
      {...rest}
      className={cx('ui-skeleton', circle && 'ui-skeleton--circle', className)}
      style={rootStyle}
      aria-hidden="true"
    >
      {range(0, lineCount - 1).map((line) => (
        <div key={line} className="ui-skeleton__line" style={lineStyle} />
      ))}
    </div>
  );
}
