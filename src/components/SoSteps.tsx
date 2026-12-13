import type { HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';

export interface SoStepItem {
  title: ReactNode;
  description?: ReactNode;
  /**
   * 稳定标识（G2-4）。缺省时回落数组下标：在列表中间插入或删改步骤时，下标会把已有 `<li>`
   * 复用到另一个步骤上（DOM 节点与内部状态错位）。给一个与内容同寿命的 `key` 即可避免。
   */
  key?: string | number;
}

export type SoStepStatus = 'complete' | 'current' | 'pending';

/** 属性透传到根 `ol`。`children` 被占用：步骤由 `items` 渲染。 */
export interface SoStepsProps extends Omit<HTMLAttributes<HTMLOListElement>, 'children'>,
  SoRootRefProps<HTMLOListElement> {
  items: SoStepItem[];
  current?: number;
  className?: string;
}

export function SoSteps({ items, current = 1, className, rootRef, ...rest }: SoStepsProps) {
  const Check = useIcon('check');
  return (
    <ol ref={rootRef} {...rest} className={cx('so-steps', className)}>
      {items.map((item, index) => {
        const step = index + 1;
        const status: SoStepStatus = step < current ? 'complete' : step === current ? 'current' : 'pending';

        return (
          <li
            key={item.key ?? index}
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
