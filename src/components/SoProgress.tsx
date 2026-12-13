import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { clamp, cx, mergeIds, type SoRootRefProps } from '../utils.js';
import type { SoSemanticTone } from '../utils.js';

/** 进度条没有 primary/info 两条色带，因此只取语义轴的子集 */
export type SoProgressTone = Extract<SoSemanticTone, 'default' | 'success' | 'warning' | 'danger'>;

/** 属性透传到根 `div[role="progressbar"]`。`children` 被占用：内容走 `label`。 */
export interface SoProgressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
  SoRootRefProps<HTMLDivElement> {
  percent?: number;
  tone?: SoProgressTone;
  showValue?: boolean;
  label?: ReactNode;
  className?: string;
}

export function SoProgress({
  percent,
  tone = 'default',
  showValue = false,
  label,
  className,
  rootRef,
  ...rest
}: SoProgressProps) {
  const labelId = useId();
  const indeterminate = percent === undefined;
  const value = indeterminate ? 0 : clamp(Number.isNaN(percent) ? 0 : percent, 0, 100);

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx(
        'so-progress',
        indeterminate && 'so-progress--indeterminate',
        tone !== 'default' && `so-progress--${tone}`,
        className
      )}
      role="progressbar"
      aria-labelledby={
        label != null ? mergeIds(labelId, rest['aria-labelledby']) : rest['aria-labelledby']
      }
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : value}
    >
      {label != null && <span id={labelId} className="so-progress__label">{label}</span>}
      <div className="so-progress__track">
        <div
          className="so-progress__bar"
          style={indeterminate ? undefined : { width: `${value}%` }}
        />
      </div>
      {showValue && (
        <span className="so-progress__value">
          {indeterminate ? '…' : `${value}%`}
        </span>
      )}
    </div>
  );
}
