import { Check } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';

export interface SoStepItem {
  title: ReactNode;
  description?: ReactNode;
}

export type SoStepStatus = 'complete' | 'current' | 'pending';

/** 属性透传到根 `ol`。`children` 被占用：步骤由 `items` 渲染。 */
export interface SoStepsProps extends Omit<HTMLAttributes<HTMLOListElement>, 'children'> {
  items: SoStepItem[];
  current?: number;
  className?: string;
}

export function SoSteps({ items, current = 1, className, ...rest }: SoStepsProps) {
  return (
    <ol {...rest} className={cx('so-steps', className)}>
      {items.map((item, index) => {
        const step = index + 1;
        const status: SoStepStatus = step < current ? 'complete' : step === current ? 'current' : 'pending';

        return (
          <li
            key={index}
            className="so-step"
            data-status={status}
            aria-current={status === 'current' ? 'step' : undefined}
          >
            <span className="so-step__index" aria-hidden="true">
              {status === 'complete' ? <Check size={14} strokeWidth={2.5} /> : step}
            </span>
            <span className="so-step__content">
              <span className="so-step__title">{item.title}</span>
              {item.description !== undefined && item.description !== null && (
                <span className="so-step__description">{item.description}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default SoSteps;
