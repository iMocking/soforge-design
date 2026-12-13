import { Children } from 'react';
import type { HTMLAttributes } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';

export interface SoDividerProps extends HTMLAttributes<HTMLDivElement>,
  SoRootRefProps<HTMLDivElement> {
  type?: 'horizontal' | 'vertical';
  orientation?: 'left' | 'center' | 'right';
  dashed?: boolean;
  plain?: boolean;
  children?: HTMLAttributes<HTMLDivElement>['children'];
}

export function SoDivider({
  type = 'horizontal',
  orientation = 'center',
  dashed = false,
  plain = false,
  children,
  className,
  rootRef,
  ...rest
}: SoDividerProps) {
  const hasText = type === 'horizontal' && Children.toArray(children).length > 0;

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx(
        'so-divider',
        `so-divider--${type}`,
        dashed && 'so-divider--dashed',
        plain && 'so-divider--plain',
        className
      )}
      role="separator"
      aria-orientation={type}
    >
      {hasText && (
        <span className="so-divider__text" data-orientation={orientation}>
          {children}
        </span>
      )}
    </div>
  );
}

export default SoDivider;
