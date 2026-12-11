import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoTable } from './index.js';

interface AssetRow {
  id: string;
  name: string;
  amount: number;
}

const rows: AssetRow[] = [
  { id: 'a-1', name: 'edge', amount: 12 },
  { id: 'a-2', name: 'core', amount: 7 }
];

const columns = [
  { key: 'name', title: '名称' },
  { key: 'amount', title: '金额' }
];

/**
 * Round 2 的数据名别名：`dataSource` 是 `data` 的别名、`dataIndex` 是 `key` 的别名（消费者按
 * antd 的直觉写这两个名字，0.1.0 的 `tsc` 直接拒了四条）。回调别名（`onChange` / `onValueChange`，
 * `useChangeAlias`）是同一次变更广播给两个名字，数据名只能有一个取值，所以这里的规则是
 * 「主名赢」：同传时 `data` / `key` 生效、别名不生效，且别名不叠加数据、不重复触发。
 */
describe('table data aliases', () => {
  it('renders the same rows through the dataSource alias', () => {
    render(<SoTable columns={columns} dataSource={rows} rowKey="id" />);

    expect(screen.getByRole('columnheader', { name: '名称' })).toBeInTheDocument();
    expect(screen.getByText('edge')).toBeInTheDocument();
    expect(screen.getByText('core')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3);
  });

  it('keeps the canonical data prop in charge when both names are passed', () => {
    render(<SoTable columns={columns} data={[rows[0]]} dataSource={rows} rowKey="id" />);

    // 主名单方面生效，别名既不追加也不覆盖：两行都渲染出来就是「数据被叠了」。
    expect(screen.getByText('edge')).toBeInTheDocument();
    expect(screen.queryByText('core')).not.toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('reads the cell value through the dataIndex alias', () => {
    render(
      <SoTable
        columns={[{ title: '名称', dataIndex: 'name' }]}
        data={rows}
        rowKey="id"
      />
    );

    expect(screen.getByText('edge')).toBeInTheDocument();
    expect(screen.getByText('core')).toBeInTheDocument();
  });

  it('hands the aliased field value to render', () => {
    const renderCell = vi.fn((value: unknown) => `#${String(value)}`);
    render(
      <SoTable
        columns={[{ title: '名称', dataIndex: 'name', render: renderCell }]}
        data={rows}
        rowKey="id"
      />
    );

    expect(screen.getByText('#edge')).toBeInTheDocument();
    expect(renderCell).toHaveBeenCalledTimes(2);
    expect(renderCell.mock.calls[0][0]).toBe('edge');
  });

  it('keeps the canonical column key in charge when both names disagree', () => {
    render(
      <SoTable
        columns={[{ key: 'name', dataIndex: 'amount', title: '名称' }]}
        data={rows}
        rowKey="id"
      />
    );

    expect(screen.getByText('edge')).toBeInTheDocument();
    expect(screen.queryByText('12')).not.toBeInTheDocument();
  });

  it('reports the aliased field name once per sort click', () => {
    const onSortChange = vi.fn();
    render(
      <SoTable
        columns={[{ title: '名称', dataIndex: 'name', sortable: true }]}
        dataSource={rows}
        rowKey="id"
        onSortChange={onSortChange}
      />
    );

    const sortButton = screen.getByRole('button', { name: '名称' });
    fireEvent.click(sortButton);
    expect(onSortChange).toHaveBeenCalledTimes(1);
    expect(onSortChange).toHaveBeenCalledWith('name', 'asc');
    expect(sortButton.closest('th')).toHaveAttribute('aria-sort', 'ascending');

    fireEvent.click(sortButton);
    expect(onSortChange).toHaveBeenCalledTimes(2);
    expect(onSortChange).toHaveBeenLastCalledWith('name', 'desc');
  });

  it('matches a controlled sortKey against the aliased field name', () => {
    render(
      <SoTable
        columns={[{ title: '名称', dataIndex: 'name', sortable: true }]}
        dataSource={rows}
        rowKey="id"
        sortKey="name"
        sortOrder="desc"
      />
    );

    expect(screen.getByRole('columnheader', { name: '名称' })).toHaveAttribute(
      'aria-sort',
      'descending'
    );
  });

  // 0.2.0 之后「一个字段名都不给」是编译错误（`SoTableColumn` = 具名 ∪ 别名两成员），未类型化的
  // JavaScript 消费者仍会走到这里，所以保留为「故意传错」用例：指令本身即门，名字若被放回可选就变 TS2578。
  it('does not offer a sort control for a column without any field name', () => {
    // @ts-expect-error a column must name its field through `key` or `dataIndex`
    render(<SoTable columns={[{ title: '名称', sortable: true }]} dataSource={rows} rowKey="id" />);

    expect(screen.queryByRole('button', { name: '名称' })).toBeNull();
    expect(screen.getByRole('columnheader', { name: '名称' })).not.toHaveAttribute('aria-sort');
  });

  it('reports selected rows sourced from the aliased dataSource once per click', () => {
    const onChange = vi.fn();
    render(
      <SoTable
        columns={columns}
        dataSource={rows}
        rowKey="id"
        rowSelection={{ onChange }}
      />
    );

    fireEvent.click(screen.getByRole('checkbox', { name: '选择第 1 行' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(['a-1'], [rows[0]]);
  });

  // 同上：`SoTableProps` 要求 `data` 与 `dataSource` 至少给一个，这里故意两个都不给，
  // 只为钉住无类型消费者拿到的运行时行为（空态而非抛错）。
  it('renders the empty state when neither data nor dataSource is passed', () => {
    // @ts-expect-error rows must arrive through `data` or its alias `dataSource`
    render(<SoTable<AssetRow> columns={columns} rowKey="id" />);

    expect(screen.getByText('暂无数据')).toBeInTheDocument();
    // header row + the single empty-state row; no data rows in between
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('keeps the aliased prop off the host DOM node', () => {
    const { container } = render(<SoTable columns={columns} dataSource={rows} rowKey="id" />);
    const table = container.querySelector<HTMLElement>('.so-table');

    expect(table).not.toBeNull();
    expect(table?.hasAttribute('datasource')).toBe(false);
  });
});
