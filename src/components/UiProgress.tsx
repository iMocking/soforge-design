import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { clamp, cx, mergeIds } from '../utils.js';
import type { UiSemanticTone } from '../utils.js';

/** 进度条没有 primary/info 两条色带，因此只取语义轴的子集 */
export type UiProgressTone = Extract<UiSemanticTone, 'default' | 'success' | 'warning' | 'danger'>;

/** 属性透传到根 `div[role="progressbar"]`。`children` 被占用：内容走 `label`。 */
export interface UiProgressProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  percent?: number;
  tone?: UiProgressTone;
  showValue?: boolean;
  label?: ReactNode;
  className?: string;
}

export function UiProgress({
  percent,
  tone = 'default',
  showValue = false,
  label,
  className,
  ...rest
}: UiProgressProps) {
  const labelId = useId();
  const indeterminate = percent === undefined;
  const value = indeterminate ? 0 : clamp(Number.isNaN(percent) ? 0 : percent, 0, 100);

  return (
    <div
      {...rest}
      className={cx(
        'ui-progress',
        indeterminate && 'ui-progress--indeterminate',
        tone !== 'default' && `ui-progress--${tone}`,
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
      {label != null && <span id={labelId} className="ui-progress__label">{label}</span>}
      <div className="ui-progress__track">
        <div
          className="ui-progress__bar"
          style={indeterminate ? undefined : { width: `${value}%` }}
        />
      </div>
      {showValue && (
        <span className="ui-progress__value">
          {indeterminate ? '…' : `${value}%`}
        </span>
      )}
    </div>
  );
}
