import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { clamp, cx, range, useChangeAlias, useControllableState } from '../utils.js';
import { formatString, useLocale } from '../locale.js';

export interface UiPaginationValue {
  page: number;
  pageSize: number;
}

export type UiPaginationRange = [number, number];

/** 属性透传到根 `nav`；`onChange` 是原生事件，本组件用 `onValueChange` 的别名 `onChange` 承担值变更。 */
export interface UiPaginationProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  total: number;
  currentPage?: number;
  defaultPage?: number;
  pageSize?: number;
  defaultPageSize?: number;
  pageSizeOptions?: readonly number[];
  visiblePages?: number;
  showSizeChanger?: boolean;
  showTotal?: (total: number, range: UiPaginationRange) => ReactNode;
  align?: 'left' | 'center' | 'right';
  onValueChange?: (value: UiPaginationValue) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: UiPaginationValue) => void;
  onCurrentPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
}

type PageItem = number | 'left' | 'right';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

function positiveInteger(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? Math.max(1, Math.trunc(value)) : fallback;
}

function pageItems(totalPages: number, currentPage: number, visiblePages: number) {
  const visible = Math.max(3, positiveInteger(visiblePages, 5));
  if (totalPages <= visible + 2) return range(1, totalPages);

  const items: PageItem[] = [1];
  const middleCount = visible - 2;
  let start = Math.max(2, currentPage - Math.floor(visible / 2));
  let end = Math.min(totalPages - 1, start + middleCount - 1);

  if (end - start < middleCount - 1) {
    start = Math.max(2, end - middleCount + 1);
  }

  if (start > 2) items.push('left');
  items.push(...range(start, end));
  if (end < totalPages - 1) items.push('right');
  items.push(totalPages);
  return items;
}

export function UiPagination({
  total,
  currentPage,
  defaultPage = 1,
  pageSize,
  defaultPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  visiblePages = 5,
  showSizeChanger = true,
  showTotal,
  align = 'left',
  onValueChange,
  onChange,
  onCurrentPageChange,
  onPageSizeChange,
  className,
  ...rest
}: UiPaginationProps) {
  const { strings } = useLocale();
  const handleValueChange = useChangeAlias<UiPaginationValue>(onValueChange, onChange);
  const [pageValue, setPageValue] = useControllableState<number>({
    value: currentPage,
    defaultValue: defaultPage,
    onChange: onCurrentPageChange
  });
  const [pageSizeValue, setPageSizeValue] = useControllableState<number>({
    value: pageSize,
    defaultValue: defaultPageSize,
    onChange: onPageSizeChange
  });

  const normalizedTotal = Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0;
  const normalizedPageSize = positiveInteger(pageSizeValue, 1);
  const totalPages = Math.max(1, Math.ceil(normalizedTotal / normalizedPageSize));
  const activePage = clamp(positiveInteger(pageValue, 1), 1, totalPages);
  const items = pageItems(totalPages, activePage, visiblePages);
  const sizeOptions = useMemo(
    () =>
      [...new Set([...pageSizeOptions, normalizedPageSize])]
        .filter((size) => Number.isFinite(size) && size > 0)
        .map((size) => Math.max(1, Math.trunc(size)))
        .sort((left, right) => left - right),
    [normalizedPageSize, pageSizeOptions]
  );
  const rangeValue: UiPaginationRange =
    normalizedTotal === 0
      ? [0, 0]
      : [(activePage - 1) * normalizedPageSize + 1, Math.min(activePage * normalizedPageSize, normalizedTotal)];

  function goToPage(nextPage: number) {
    const next = clamp(positiveInteger(nextPage, 1), 1, totalPages);
    if (next === activePage) return;
    setPageValue(next);
    handleValueChange({ page: next, pageSize: normalizedPageSize });
  }

  function changePageSize(nextPageSize: number) {
    const next = positiveInteger(nextPageSize, normalizedPageSize);
    if (next === normalizedPageSize) return;
    setPageValue(1);
    setPageSizeValue(next);
    handleValueChange({ page: 1, pageSize: next });
  }

  return (
    <nav
      className={cx(
        'ui-pagination',
        align !== 'left' && `ui-pagination--${align}`,
        className
      )}
      {...rest}
      role="navigation"
      aria-label={strings.pagination}
    >
      <ul className="ui-pagination__list">
        <li>
          <button
            type="button"
            className="ui-pagination__item"
            aria-label={strings.previousPage}
            disabled={activePage <= 1}
            onClick={() => goToPage(activePage - 1)}
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>
        </li>
        {items.map((item) =>
          typeof item === 'number' ? (
            <li key={item}>
              <button
                type="button"
                className={cx(
                  'ui-pagination__item',
                  item === activePage && 'ui-pagination__item--active'
                )}
                aria-current={item === activePage ? 'page' : undefined}
                onClick={() => goToPage(item)}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} className="ui-pagination__ellipsis" aria-hidden="true">
              …
            </li>
          )
        )}
        <li>
          <button
            type="button"
            className="ui-pagination__item"
            aria-label={strings.nextPage}
            disabled={activePage >= totalPages}
            onClick={() => goToPage(activePage + 1)}
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </li>
      </ul>
      {showSizeChanger && (
        <div className="ui-pagination__size">
          <label className="ui-control ui-control--small">
            <select
              className="ui-control__input"
              aria-label={strings.pageSize}
              value={normalizedPageSize}
              onChange={(event) => changePageSize(Number(event.currentTarget.value))}
            >
              {sizeOptions.map((size) => (
                <option key={size} value={size}>
                  {formatString(strings.perPage, { size })}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {showTotal && (
        <span className="ui-pagination__total">
          {showTotal(normalizedTotal, rangeValue)}
        </span>
      )}
    </nav>
  );
}
