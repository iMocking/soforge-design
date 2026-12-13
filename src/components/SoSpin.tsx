import type { HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';

/**
 * 属性透传到根 `div`。三种形态共用一个根：独立模式（无 `children` 且 `spinning`）、包裹模式
 * （有 `children`）、覆盖模式（`overlay`）。`rootRef` 在三者上都落在这个根 `div`；唯一的例外是
 * 「独立模式且 `spinning === false`」，那条分支返回 `null`，没有节点可挂。
 */
export interface SoSpinProps extends HTMLAttributes<HTMLDivElement>,
  SoRootRefProps<HTMLDivElement> {
  spinning?: boolean;
  overlay?: boolean;
  label?: ReactNode;
  children?: ReactNode;
  className?: string;
}

function SpinContent({ label }: { label?: ReactNode }) {
  return (
    <div className="so-spin" role="status" aria-live="polite">
      <div>
        <div className="so-spinner" aria-hidden="true" />
        {label != null && <div className="so-spin__text">{label}</div>}
      </div>
    </div>
  );
}

export function SoSpin({
  spinning = true,
  overlay = false,
  label,
  children,
  className,
  rootRef,
  ...rest
}: SoSpinProps) {
  const hasChildren = children !== undefined && children !== null;
  const overlayMode = overlay || hasChildren;

  if (overlayMode) {
    return (
      <div
        ref={rootRef}
        {...rest}
        className={cx(
          'so-spin',
          'so-spin--overlay',
          !hasChildren && 'so-spin--standalone',
          className
        )}
        aria-busy={spinning}
      >
        {children}
        {spinning && (
          <div className="so-spin__overlay">
            <SpinContent label={label} />
          </div>
        )}
      </div>
    );
  }

  if (!spinning) return null;

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx('so-spin', 'so-spin--standalone', className)}
      aria-busy="true"
    >
      <SpinContent label={label} />
    </div>
  );
}
