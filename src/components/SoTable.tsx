import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, ChevronsUpDown, Inbox } from 'lucide-react';
import { useId, useState } from 'react';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';
import { cx, useControllableState } from '../utils.js';
import { formatString, useLocale } from '../locale.js';
import type { SoLocaleStrings } from '../locale.js';
import { SoCheckbox } from './SoCheckbox.js';

export type SoTableSortOrder = 'asc' | 'desc' | null;
export type SoTableColumnAlign = 'left' | 'center' | 'right';
export type SoTableSize = 'small' | 'default' | 'large';

/**
 * The field a column reads, spelled either by its canonical name or by the antd alias. At
 * least one must be given — that is a compile-time guarantee, not a runtime fallback. The
 * second member hides `key` (`key?: never`) so a `column.key !== undefined` test narrows to
 * a member whose `dataIndex` is required, which keeps the resolved field a plain `string`.
 * Internal: the published name is `SoTableColumn`.
 */
type ColumnField = { key: string; dataIndex?: string } | { key?: never; dataIndex: string };

/**
 * The rows a table renders, spelled either by their canonical name or by the alias. At least
 * one must be given. `data` stays canonical: when both are passed it wins and `dataSource` is
 * never read (`rows` below). Internal: the published name is `SoTableProps`.
 */
type RowsSource<T extends object> =
  | { data: readonly T[]; dataSource?: readonly T[] }
  | { data?: never; dataSource: readonly T[] };

export type SoTableColumn<T extends object = Record<string, unknown>> = {
  title: ReactNode;
  width?: number | string;
  minWidth?: number | string;
  align?: SoTableColumnAlign;
  ellipsis?: boolean;
  sortable?: boolean;
  render?: (value: unknown, row: T, index: number) => ReactNode;
} & ColumnField;

export interface SoTableRowSelection<T extends object = Record<string, unknown>> {
  selectedRowKeys?: Key[];
  defaultSelectedRowKeys?: Key[];
  onChange?: (keys: Key[], rows: T[]) => void;
  getCheckboxProps?: (row: T) => { disabled?: boolean };
}

export interface SoTableExpandable<T extends object = Record<string, unknown>> {
  expandedRowKeys?: Key[];
  defaultExpandedRowKeys?: Key[];
  onExpand?: (expanded: boolean, row: T) => void;
  onExpandedRowsChange?: (keys: Key[]) => void;
  expandedRowRender: (row: T) => ReactNode;
  rowExpandable?: (row: T) => boolean;
}

/** 属性透传到根 `div.so-table`。`children` 被占用：表内容由 `columns` 与 `data`（别名 `dataSource`）渲染。 */
export type SoTableProps<T extends object = Record<string, unknown>> =
  Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
    columns: readonly SoTableColumn<T>[];
    rowKey: string | ((row: T) => Key);
    loading?: boolean;
    emptyText?: ReactNode;
    emptyContent?: ReactNode;
    size?: SoTableSize;
    striped?: boolean;
    hover?: boolean;
    bordered?: boolean;
    stickyHeader?: boolean;
    maxHeight?: number | string;
    minWidth?: number | string;
    sortKey?: string | null;
    sortOrder?: SoTableSortOrder;
    onSortChange?: (key: string | null, order: SoTableSortOrder) => void;
    rowSelection?: SoTableRowSelection<T>;
    expandable?: SoTableExpandable<T>;
    onRowClick?: (row: T, index: number) => void;
    className?: string;
  } & RowsSource<T>;

function toCssSize(value: number | string | undefined) {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

/**
 * The column's field name: `key` is canonical and `dataIndex` the familiar alias, so an
 * antd-shaped column definition resolves to the same field. Unlike the callback aliases
 * (`useChangeAlias` in `src/utils.ts` fans every handler out), a name can only carry one
 * field, so the canonical prop wins when both are present. `ColumnField` makes passing
 * neither a compile error, which is why the result is a `string` and not `string | undefined`.
 */
function fieldOf(column: ColumnField): string {
  if (column.key !== undefined) return column.key;
  return column.dataIndex;
}

/** Rows for an untyped (JavaScript) caller that passed neither name: the empty state, not a throw. */
const NO_ROWS: readonly never[] = [];

function headerStyle<T extends object>(
  column: SoTableColumn<T>,
  stickyHeader: boolean
): CSSProperties {
  return {
    width: toCssSize(column.width),
    minWidth: toCssSize(column.minWidth),
    position: stickyHeader ? 'sticky' : 'static',
    top: stickyHeader ? 0 : undefined
  };
}

function utilityHeaderStyle(stickyHeader: boolean): CSSProperties {
  return {
    width: '44px',
    minWidth: '44px',
    position: stickyHeader ? 'sticky' : 'static',
    top: stickyHeader ? 0 : undefined
  };
}

function cellStyle<T extends object>(
  column: SoTableColumn<T>
): CSSProperties {
  return {
    width: toCssSize(column.width),
    minWidth: toCssSize(column.minWidth)
  };
}

function scrollStyle(maxHeight: number | string | undefined): CSSProperties {
  const size = toCssSize(maxHeight);
  return {
    maxHeight: size,
    '--so-table-max-height': size
  } as CSSProperties;
}

function tableStyle(minWidth: number | string | undefined): CSSProperties {
  const size = toCssSize(minWidth);
  return {
    minWidth: size,
    '--so-table-min-width': size
  } as CSSProperties;
}

function rowKeyOf<T extends object>(
  row: T,
  index: number,
  rowKey: string | ((row: T) => Key)
): Key {
  const value =
    typeof rowKey === 'function' ? rowKey(row) : (row as Record<string, unknown>)[rowKey];
  return value === null || value === undefined ? `row-${index}` : String(value);
}

function formatCell(value: unknown, strings: SoLocaleStrings) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? strings.yes : strings.no;
  return String(value);
}

export function SoTable<T extends object>({
  columns,
  data,
  dataSource,
  rowKey,
  loading = false,
  emptyText,
  emptyContent,
  size = 'default',
  striped = false,
  hover = true,
  bordered = false,
  stickyHeader = true,
  maxHeight,
  minWidth,
  sortKey,
  sortOrder,
  onSortChange,
  rowSelection,
  expandable,
  onRowClick,
  className,
  ...rest
}: SoTableProps<T>) {
  const { strings } = useLocale();
  const instanceId = useId();
  const rows: readonly T[] = data ?? dataSource ?? NO_ROWS;
  const [internalSortKey, setInternalSortKey] = useState<string | null>(null);
  const [internalSortOrder, setInternalSortOrder] = useState<SoTableSortOrder>(null);
  const currentSortKey = sortKey !== undefined ? sortKey : internalSortKey;
  const currentSortOrder = sortOrder !== undefined ? sortOrder : internalSortOrder;
  const [selectedRowKeys, setSelectedRowKeys] = useControllableState<Key[]>({
    value: rowSelection?.selectedRowKeys,
    defaultValue: rowSelection?.defaultSelectedRowKeys ?? [],
    onChange: (keys) => {
      const selected = new Set(keys.map(String));
      rowSelection?.onChange?.(keys, rows.filter((row, index) => selected.has(String(rowKeyOf(row, index, rowKey)))));
    }
  });
  const [expandedRowKeys, setExpandedRowKeys] = useControllableState<Key[]>({
    value: expandable?.expandedRowKeys,
    defaultValue: expandable?.defaultExpandedRowKeys ?? [],
    onChange: expandable?.onExpandedRowsChange
  });
  const selectedKeys = new Set(selectedRowKeys.map(String));
  const expandedKeys = new Set(expandedRowKeys.map(String));
  const selectionEnabled = rowSelection !== undefined;
  const expansionEnabled = expandable !== undefined;
  const totalColumns = columns.length + Number(selectionEnabled) + Number(expansionEnabled);
  const selectableEntries = selectionEnabled
    ? rows
        .map((row, index) => ({ row, key: String(rowKeyOf(row, index, rowKey)) }))
        .filter(({ row }) => rowSelection?.getCheckboxProps?.(row)?.disabled !== true)
    : [];
  const allSelected =
    selectableEntries.length > 0 &&
    selectableEntries.every(({ key }) => selectedKeys.has(key));
  const partiallySelected =
    !allSelected &&
    selectableEntries.some(({ key }) => selectedKeys.has(key));

  function toggleSort(column: SoTableColumn<T>) {
    const field = fieldOf(column);
    // `!field` is unreachable for typed callers (`ColumnField` requires one name); it keeps an
    // untyped JavaScript caller from advertising a sort control that would report no field name.
    if (!column.sortable || !field) return;

    let nextKey: string | null = field;
    let nextOrder: SoTableSortOrder = 'asc';

    if (currentSortKey === field) {
      if (currentSortOrder === 'asc') nextOrder = 'desc';
      else if (currentSortOrder === 'desc') {
        nextKey = null;
        nextOrder = null;
      }
    }

    setInternalSortKey(nextKey);
    setInternalSortOrder(nextOrder);
    onSortChange?.(nextKey, nextOrder);
  }

  function toggleRowSelection(row: T, index: number) {
    if (!rowSelection || rowSelection.getCheckboxProps?.(row)?.disabled === true) return;
    const key = String(rowKeyOf(row, index, rowKey));
    const next = new Set(selectedKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedRowKeys(Array.from(next));
  }

  function toggleAllSelection() {
    if (!rowSelection || selectableEntries.length === 0) return;
    const next = new Set(selectedKeys);
    for (const { key } of selectableEntries) {
      if (allSelected) next.delete(key);
      else next.add(key);
    }
    setSelectedRowKeys(Array.from(next));
  }

  function toggleRowExpansion(row: T, index: number) {
    if (!expandable || expandable.rowExpandable?.(row) === false) return;
    const key = String(rowKeyOf(row, index, rowKey));
    const next = new Set(expandedKeys);
    const willExpand = !next.has(key);
    if (willExpand) next.add(key);
    else next.delete(key);
    expandable.onExpand?.(willExpand, row);
    setExpandedRowKeys(Array.from(next));
  }

  return (
    <div
      {...rest}
      className={cx(
        'so-table',
        size !== 'default' && `so-table--${size}`,
        striped && 'so-table--striped',
        hover && 'so-table--hover',
        bordered && 'so-table--bordered',
        className
      )}
      aria-busy={loading}
    >
      <div className="so-table__scroll" style={scrollStyle(maxHeight)}>
        <table className="so-table__table" style={tableStyle(minWidth)}>
          <thead className="so-table__header">
            <tr>
              {selectionEnabled && (
                <th
                  className="so-table__header-cell so-table__header-cell--utility"
                  style={utilityHeaderStyle(stickyHeader)}
                  scope="col"
                  data-align="center"
                >
                  <SoCheckbox
                    checked={allSelected}
                    indeterminate={partiallySelected}
                    disabled={selectableEntries.length === 0}
                    aria-label={strings.selectAll}
                    onCheckedChange={toggleAllSelection}
                  />
                </th>
              )}
              {expansionEnabled && (
                <th
                  className="so-table__header-cell so-table__header-cell--utility"
                  style={utilityHeaderStyle(stickyHeader)}
                  scope="col"
                  data-align="center"
                >
                  <span className="so-sr-only">{strings.expand}</span>
                </th>
              )}
              {columns.map((column, columnIndex) => {
                const field = fieldOf(column);
                const canSort = column.sortable === true && Boolean(field);
                const active = canSort && currentSortKey === field && currentSortOrder !== null;
                const ariaSort = !canSort
                  ? undefined
                  : currentSortKey !== field || currentSortOrder === null
                    ? 'none'
                    : currentSortOrder === 'asc'
                      ? 'ascending'
                      : 'descending';

                return (
                  <th
                    key={`column-${columnIndex}`}
                    className="so-table__header-cell"
                    style={headerStyle(column, stickyHeader)}
                    data-align={column.align}
                    aria-sort={ariaSort}
                    scope="col"
                  >
                    {canSort ? (
                      <button
                        type="button"
                        className="so-table__sort"
                        data-active={active}
                        onClick={() => toggleSort(column)}
                      >
                        <span>{column.title}</span>
                        {currentSortKey === field && currentSortOrder === 'asc' ? (
                          <ArrowUp size={12} aria-hidden="true" />
                        ) : currentSortKey === field && currentSortOrder === 'desc' ? (
                          <ArrowDown size={12} aria-hidden="true" />
                        ) : (
                          <ChevronsUpDown size={12} aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      column.title
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="so-table__body">
            {rows.map((row, index) => {
              const key = rowKeyOf(row, index, rowKey);
              const keyValue = String(key);
              const selected = selectedKeys.has(keyValue);
              const canExpand = expandable?.rowExpandable?.(row) !== false;
              const expanded = expansionEnabled && canExpand && expandedKeys.has(keyValue);
              const expandButtonId = `${instanceId}-expand-${index}`;
              const expandedPanelId = `${instanceId}-expanded-${index}`;
              const selectionDisabled = rowSelection?.getCheckboxProps?.(row)?.disabled === true;

              return (
                <TableRows
                  key={keyValue}
                  row={row}
                  index={index}
                  columns={columns}
                  rowKey={rowKey}
                  selected={selected}
                  selectionEnabled={selectionEnabled}
                  selectionDisabled={selectionDisabled}
                  expansionEnabled={expansionEnabled}
                  canExpand={canExpand}
                  expanded={expanded}
                  expandButtonId={expandButtonId}
                  expandedPanelId={expandedPanelId}
                  expandedRowRender={expandable?.expandedRowRender}
                  totalColumns={totalColumns}
                  onRowClick={onRowClick}
                  onToggleSelection={() => toggleRowSelection(row, index)}
                  onToggleExpansion={() => toggleRowExpansion(row, index)}
                />
              );
            })}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={Math.max(1, totalColumns)}>
                  {emptyContent !== undefined ? emptyContent : (
                    <div className="so-table__empty">
                      <Inbox size={20} aria-hidden="true" />
                      <span>{emptyText ?? strings.emptyData}</span>
                    </div>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {loading && (
        <div className="so-table__loading" role="status" aria-live="polite">
          <span className="so-spinner" aria-hidden="true" />
          <span>{strings.loading}</span>
        </div>
      )}
    </div>
  );
}

interface TableRowsProps<T extends object> {
  row: T;
  index: number;
  columns: readonly SoTableColumn<T>[];
  rowKey: string | ((row: T) => Key);
  selected: boolean;
  selectionEnabled: boolean;
  selectionDisabled: boolean;
  expansionEnabled: boolean;
  canExpand: boolean;
  expanded: boolean;
  expandButtonId: string;
  expandedPanelId: string;
  expandedRowRender?: (row: T) => ReactNode;
  totalColumns: number;
  onRowClick?: (row: T, index: number) => void;
  onToggleSelection: () => void;
  onToggleExpansion: () => void;
}

function TableRows<T extends object>({
  row,
  index,
  columns,
  selected,
  selectionEnabled,
  selectionDisabled,
  expansionEnabled,
  canExpand,
  expanded,
  expandButtonId,
  expandedPanelId,
  expandedRowRender,
  totalColumns,
  onRowClick,
  onToggleSelection,
  onToggleExpansion
}: TableRowsProps<T>) {
  const { strings } = useLocale();
  return (
    <>
      <tr
        className={cx('so-table__row', selected && 'so-table__row--selected', expanded && 'so-table__row--expanded')}
        data-selected={selected || undefined}
        tabIndex={onRowClick ? 0 : undefined}
        onClick={onRowClick ? () => onRowClick(row, index) : undefined}
        onKeyDown={
          onRowClick
            ? (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onRowClick(row, index);
              }
            : undefined
        }
      >
        {selectionEnabled && (
          <td
            className="so-table__cell so-table__cell--utility"
            data-align="center"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <SoCheckbox
              checked={selected}
              disabled={selectionDisabled}
              aria-label={formatString(strings.selectRow, { index: index + 1 })}
              onCheckedChange={onToggleSelection}
            />
          </td>
        )}
        {expansionEnabled && (
          <td
            className="so-table__cell so-table__cell--utility"
            data-align="center"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            {canExpand ? (
              <button
                type="button"
                id={expandButtonId}
                className="so-table__expand"
                aria-label={formatString(
                  expanded ? strings.collapseRow : strings.expandRow,
                  { index: index + 1 }
                )}
                aria-expanded={expanded}
                aria-controls={expanded ? expandedPanelId : undefined}
                onClick={onToggleExpansion}
              >
                {expanded ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
              </button>
            ) : (
              <span className="so-table__expand-placeholder" aria-hidden="true" />
            )}
          </td>
        )}
        {columns.map((column, columnIndex) => {
          const field = fieldOf(column);
          const value = (row as Record<string, unknown>)[field];
          const content = column.render
            ? column.render(value, row, index)
            : formatCell(value, strings);

          return (
            <td
              key={`column-${columnIndex}`}
              className={cx(
                'so-table__cell',
                column.ellipsis && 'so-table__cell--ellipsis'
              )}
              style={cellStyle(column)}
              data-align={column.align}
              title={!column.render && typeof content === 'string' ? content : undefined}
            >
              {content}
            </td>
          );
        })}
      </tr>
      {expanded && expandedRowRender && (
        <tr className="so-table__expanded-row">
          <td className="so-table__expanded-cell" colSpan={totalColumns}>
            <div id={expandedPanelId} role="region" aria-labelledby={expandButtonId}>
              {expandedRowRender(row)}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
