import type { HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import type { SoSemanticTone } from '../utils.js';

export type SoTimelineTone = SoSemanticTone;
export type SoTimelineMode = 'left' | 'right' | 'alternate';

export interface SoTimelineItem {
  key: string;
  title?: ReactNode;
  label?: ReactNode;
  content?: ReactNode;
  tone?: SoTimelineTone;
  dot?: ReactNode;
  onClick?: () => void;
}

/** 属性透传到根 `ol`。`children` 被占用：条目由 `items` / `pending` 渲染。 */
export interface SoTimelineProps extends Omit<HTMLAttributes<HTMLOListElement>, 'children'>,
  SoRootRefProps<HTMLOListElement> {
  items: readonly SoTimelineItem[];
  mode?: SoTimelineMode;
  reverse?: boolean;
  pending?: ReactNode;
  className?: string;
}

function hasContent(value: ReactNode) {
  return value !== undefined && value !== null && value !== false && value !== '';
}

export function SoTimeline({
  items,
  mode = 'left',
  reverse = false,
  pending,
  className,
  rootRef,
  ...rest
}: SoTimelineProps) {
  const visibleItems = reverse ? [...items].reverse() : items;

  const renderContent = (item: SoTimelineItem) => {
    const content = (
      <>
        {hasContent(item.label) ? <span className="so-timeline__label">{item.label}</span> : null}
        {hasContent(item.title) ? <span className="so-timeline__title">{item.title}</span> : null}
        {hasContent(item.content) ? <span className="so-timeline__body">{item.content}</span> : null}
      </>
    );

    return item.onClick ? (
      <button type="button" className="so-timeline__button" onClick={item.onClick}>
        {content}
      </button>
    ) : (
      content
    );
  };

  return (
    <ol
      ref={rootRef}
      {...rest}
      className={cx('so-timeline', `so-timeline--${mode}`, reverse && 'so-timeline--reverse', className)}
    >
      {visibleItems.map((item) => (
        <li
          key={item.key}
          className={cx('so-timeline__item', `so-timeline__item--${item.tone ?? 'default'}`)}
        >
          <span className="so-timeline__dot" aria-hidden="true">
            {item.dot}
          </span>
          <div className="so-timeline__content">{renderContent(item)}</div>
        </li>
      ))}
      {pending !== undefined && pending !== null ? (
        <li className="so-timeline__item so-timeline__item--default so-timeline__item--pending">
          <span className="so-timeline__dot" aria-hidden="true" />
          <div className="so-timeline__content">
            <span className="so-timeline__body">{pending}</span>
          </div>
        </li>
      ) : null}
    </ol>
  );
}

export default SoTimeline;
