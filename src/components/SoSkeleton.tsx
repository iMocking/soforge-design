import type { CSSProperties, HTMLAttributes } from 'react';
import { cx, range, type SoRootRefProps } from '../utils.js';

/** 属性透传到根 `div`（`style` 与圆形尺寸变量合并）。骨架自身 `aria-hidden`，`children` 被占用。 */
export interface SoSkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
  SoRootRefProps<HTMLDivElement> {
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

export function SoSkeleton({
  lines,
  width,
  height = 10,
  circle = false,
  animated = true,
  className,
  rootRef,
  ...rest
}: SoSkeletonProps) {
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
      ? ({ ...rest.style, '--so-skeleton-size': toCssSize(width) } as CSSProperties)
      : rest.style;

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx('so-skeleton', circle && 'so-skeleton--circle', className)}
      style={rootStyle}
      aria-hidden="true"
    >
      {range(0, lineCount - 1).map((line) => (
        <div key={line} className="so-skeleton__line" style={lineStyle} />
      ))}
    </div>
  );
}
