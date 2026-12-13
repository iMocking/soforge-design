import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { useLocale } from '../locale.js';

export interface SoBreadcrumbItem {
  key: string;
  title: ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  disabled?: boolean;
}

/** 属性透传到根 `nav`。`children` 被占用：条目由 `items` 渲染。 */
export interface SoBreadcrumbProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
  SoRootRefProps<HTMLElement> {
  items: readonly SoBreadcrumbItem[];
  separator?: ReactNode;
  maxItems?: number;
  ariaLabel?: string;
  className?: string;
}

interface BreadcrumbEntry {
  key: string;
  item?: SoBreadcrumbItem;
  ellipsis?: boolean;
}

export function SoBreadcrumb({
  items,
  separator,
  maxItems,
  ariaLabel,
  className,
  rootRef,
  ...rest
}: SoBreadcrumbProps) {
  const { strings } = useLocale();
  const ChevronRight = useIcon('chevronRight');
  // 默认分隔符必须在组件内构造：模块级常量拿不到注入的图标（G1-13）。
  const separatorNode = separator ?? <ChevronRight size={16} aria-hidden="true" />;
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

  const renderItem = (item: SoBreadcrumbItem, current: boolean) => {
    const currentClassName = current ? 'so-breadcrumb__current' : undefined;
    const currentAria = current ? ('page' as const) : undefined;

    if (item.disabled) {
      return (
        <span
          className={cx('so-breadcrumb__link', currentClassName)}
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
          className={cx('so-breadcrumb__link', currentClassName)}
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
          className={cx('so-breadcrumb__link', currentClassName)}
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
      ref={rootRef}
      {...rest}
      className={cx('so-breadcrumb', className)}
      aria-label={ariaLabel ?? rest['aria-label'] ?? strings.breadcrumb}
    >
      <ol className="so-breadcrumb__list">
        {entries.map((entry, index) => (
          <li key={entry.key} className="so-breadcrumb__item">
            {entry.ellipsis ? (
              <span className="so-breadcrumb__ellipsis">…</span>
            ) : entry.item ? (
              renderItem(entry.item, entry.item.key === currentKey)
            ) : null}
            {index < entries.length - 1 ? (
              <span className="so-breadcrumb__separator" aria-hidden="true">
                {separatorNode}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default SoBreadcrumb;
