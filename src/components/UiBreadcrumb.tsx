import { ChevronRight } from 'lucide-react';
import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';

export interface UiBreadcrumbItem {
  key: string;
  title: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  disabled?: boolean;
}

/** 属性透传到根 `nav`。`children` 被占用：条目由 `items` 渲染。 */
export interface UiBreadcrumbProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  items: readonly UiBreadcrumbItem[];
  separator?: ReactNode;
  maxItems?: number;
  ariaLabel?: string;
  className?: string;
}

interface BreadcrumbEntry {
  key: string;
  item?: UiBreadcrumbItem;
  ellipsis?: boolean;
}

const defaultSeparator = <ChevronRight size={16} aria-hidden="true" />;

export function UiBreadcrumb({
  items,
  separator = defaultSeparator,
  maxItems,
  ariaLabel,
  className,
  ...rest
}: UiBreadcrumbProps) {
  const { strings } = useLocale();
  const currentKey = items[items.length - 1]?.key;
  const visibleLimit = maxItems === undefined ? items.length : Math.max(2, Math.floor(maxItems));
  const shouldCollapse = maxItems !== undefined && items.length > visibleLimit;
  const entries: BreadcrumbEntry[] = shouldCollapse
    ? [
        { key: `item:${items[0].key}`, item: items[0] },
        { key: 'ellipsis', ellipsis: true },
        ...items.slice(-Math.max(1, visibleLimit - 2)).map((item) => ({
          key: `item:${item.key}`,
          item
        }))
      ]
    : items.map((item) => ({ key: `item:${item.key}`, item }));

  const renderItem = (item: UiBreadcrumbItem, current: boolean) => {
    const currentClassName = current ? 'ui-breadcrumb__current' : undefined;
    const currentAria = current ? ('page' as const) : undefined;

    if (item.disabled) {
      return (
        <span
          className={cx('ui-breadcrumb__link', currentClassName)}
          aria-disabled="true"
          aria-current={currentAria}
        >
          {item.title}
        </span>
      );
    }

    if (item.href !== undefined) {
      return (
        <a
          className={cx('ui-breadcrumb__link', currentClassName)}
          href={item.href}
          target={item.target}
          rel={item.rel}
          aria-current={currentAria}
          onClick={item.onClick}
        >
          {item.title}
        </a>
      );
    }

    if (item.onClick) {
      return (
        <button
          type="button"
          className={cx('ui-breadcrumb__link', currentClassName)}
          aria-current={currentAria}
          onClick={item.onClick}
        >
          {item.title}
        </button>
      );
    }

    return (
      <span className={currentClassName} aria-current={currentAria}>
        {item.title}
      </span>
    );
  };

  return (
    <nav
      {...rest}
      className={cx('ui-breadcrumb', className)}
      aria-label={ariaLabel ?? rest['aria-label'] ?? strings.breadcrumb}
    >
      <ol className="ui-breadcrumb__list">
        {entries.map((entry, index) => (
          <li key={entry.key} className="ui-breadcrumb__item">
            {entry.ellipsis ? (
              <span className="ui-breadcrumb__ellipsis">…</span>
            ) : entry.item ? (
              renderItem(entry.item, entry.item.key === currentKey)
            ) : null}
            {index < entries.length - 1 ? (
              <span className="ui-breadcrumb__separator" aria-hidden="true">
                {separator}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default UiBreadcrumb;
