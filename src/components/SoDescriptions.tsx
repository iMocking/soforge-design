import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { clamp, cx, type SoRootRefProps } from '../utils.js';

export type SoDescriptionsSize = 'small' | 'default' | 'large';
export type SoDescriptionsLayout = 'horizontal' | 'vertical';

export interface SoDescriptionItem {
  key: string;
  label: ReactNode;
  children: ReactNode;
  span?: number;
}

/** 属性透传到根 `div`（`style` 与列数变量合并）。`children` / `title` 被占用：条目由 `items` 渲染。 */
export interface SoDescriptionsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'>,
  SoRootRefProps<HTMLDivElement> {
  items: readonly SoDescriptionItem[];
  columns?: number;
  bordered?: boolean;
  size?: SoDescriptionsSize;
  layout?: SoDescriptionsLayout;
  title?: ReactNode;
  extra?: ReactNode;
  className?: string;
}

function hasContent(value: ReactNode) {
  return value !== undefined && value !== null && value !== false && value !== '';
}

export function SoDescriptions({
  items,
  columns = 3,
  bordered = false,
  size = 'default',
  layout = 'horizontal',
  title,
  extra,
  className,
  rootRef,
  ...rest
}: SoDescriptionsProps) {
  const normalizedColumns = Number.isNaN(columns) ? 3 : Math.floor(columns);
  const columnCount = clamp(normalizedColumns, 1, 4);
  const showHeader = hasContent(title) || hasContent(extra);
  const rootStyle = {
    ...rest.style,
    '--so-descriptions-columns': columnCount
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx(
        'so-descriptions',
        bordered && 'so-descriptions--bordered',
        `so-descriptions--${size}`,
        layout === 'vertical' && 'so-descriptions--vertical',
        className
      )}
      style={rootStyle}
    >
      {showHeader ? (
        <div className="so-descriptions__header">
          {hasContent(title) ? <div className="so-descriptions__title">{title}</div> : null}
          {hasContent(extra) ? <div className="so-descriptions__extra">{extra}</div> : null}
        </div>
      ) : null}
      <dl className="so-descriptions__list">
        {items.map((item) => {
          const normalizedSpan = item.span === undefined || Number.isNaN(item.span) ? 1 : Math.floor(item.span);
          const itemSpan = clamp(normalizedSpan, 1, columnCount);
          const itemStyle = { '--so-description-span': itemSpan } as CSSProperties;

          return (
            <div key={item.key} className="so-descriptions__item" style={itemStyle}>
              <dt className="so-descriptions__label">{item.label}</dt>
              <dd className="so-descriptions__content">{item.children}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export default SoDescriptions;
