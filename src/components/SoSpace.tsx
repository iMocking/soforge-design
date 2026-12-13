import { Children, Fragment, isValidElement } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';

/** 属性透传到根 `div`；`style` 与对齐/间距变量合并（调用方覆盖）。 */
export interface SoSpaceProps extends HTMLAttributes<HTMLDivElement>,
  SoRootRefProps<HTMLDivElement> {
  direction?: 'horizontal' | 'vertical';
  size?: 'small' | 'default' | 'large' | number;
  align?: 'start' | 'center' | 'end' | 'baseline';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around';
  wrap?: boolean;
  block?: boolean;
  split?: ReactNode;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const ALIGN_ITEMS = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  baseline: 'baseline'
} as const;

const JUSTIFY_CONTENT = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
  around: 'space-around'
} as const;

const ITEM_STYLE: CSSProperties = {
  minWidth: 0,
  maxWidth: '100%',
  overflowWrap: 'anywhere'
};

export function SoSpace({
  direction = 'horizontal',
  size = 'default',
  align = 'center',
  justify = 'start',
  wrap = false,
  block = false,
  split,
  children,
  className,
  style,
  rootRef,
  ...rest
}: SoSpaceProps) {
  const items = Children.toArray(children);
  const hasSplit = Children.toArray(split).length > 0;
  const numericGapStyle =
    typeof size === 'number' && Number.isFinite(size)
      ? ({ '--so-space-gap': `${size}px` } as CSSProperties)
      : undefined;
  const rootStyle: CSSProperties = {
    alignItems: ALIGN_ITEMS[align],
    justifyContent: JUSTIFY_CONTENT[justify],
    ...numericGapStyle,
    ...style
  };

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx(
        'so-space',
        `so-space--${direction}`,
        typeof size === 'number' ? 'so-space--custom' : `so-space--${size}`,
        wrap && 'so-space--wrap',
        block && 'so-space--block',
        className
      )}
      style={rootStyle}
    >
      {items.map((child, index) => {
        const key = isValidElement(child) ? child.key : null;
        return (
          <Fragment key={key ?? index}>
            {index > 0 && hasSplit && (
              <div className="so-space__split" aria-hidden="true">
                {split}
              </div>
            )}
            <div className="so-space__item" style={ITEM_STYLE}>
              {child}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

export default SoSpace;
