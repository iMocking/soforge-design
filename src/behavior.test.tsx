import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UiPagination, UiSelect, UiTable, UiTabs } from './index.js';
import { zhCN } from './locale.js';

/**
 * P1-18（docs/RELEASE-GAPS.md）点名的 5 条「高风险实现路径 0 断言」：
 * Tabs 方向键跳过禁用项、Select 面板 Escape 收回焦点、Select 过滤空态、
 * Pagination 空数据集边界、Table 排序键切换。断言全部用 `zhCN` 常量拼，不硬编码文案。
 */
describe('high-risk behaviour paths', () => {
  it('moves tab selection with arrow keys without ever landing on a disabled tab', () => {
    const onValueChange = vi.fn();
    render(
      <UiTabs
        items={[
          { key: 'overview', title: '概览' },
          { key: 'metrics', title: '指标', disabled: true },
          { key: 'logs', title: '日志' },
          { key: 'alerts', title: '告警', disabled: true },
          { key: 'settings', title: '设置' }
        ]}
        defaultValue="overview"
        onValueChange={onValueChange}
      />
    );

    const overview = screen.getByRole('tab', { name: '概览' });
    const metrics = screen.getByRole('tab', { name: '指标' });
    const logs = screen.getByRole('tab', { name: '日志' });
    const alerts = screen.getByRole('tab', { name: '告警' });
    const settings = screen.getByRole('tab', { name: '设置' });

    expect(metrics).toBeDisabled();
    expect(metrics).toHaveAttribute('tabindex', '-1');
    expect(overview).toHaveAttribute('aria-selected', 'true');
    expect(overview).toHaveAttribute('tabindex', '0');

    overview.focus();
    fireEvent.keyDown(overview, { key: 'ArrowRight' });
    // a single ArrowRight jumps over `metrics`: focus and aria-selected land on the same tab
    expect(logs).toHaveFocus();
    expect(logs).toHaveAttribute('aria-selected', 'true');
    expect(overview).toHaveAttribute('aria-selected', 'false');
    expect(metrics).toHaveAttribute('aria-selected', 'false');
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenLastCalledWith('logs');

    fireEvent.keyDown(logs, { key: 'ArrowRight' });
    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute('aria-selected', 'true');
    expect(alerts).toHaveAttribute('aria-selected', 'false');

    fireEvent.keyDown(settings, { key: 'ArrowRight' });
    expect(overview).toHaveFocus();
    expect(overview).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(overview, { key: 'ArrowLeft' });
    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(settings, { key: 'Home' });
    expect(overview).toHaveFocus();
    fireEvent.keyDown(overview, { key: 'End' });
    expect(settings).toHaveFocus();
    expect(settings).toHaveAttribute('aria-selected', 'true');
    // the roving tabindex follows the selection, disabled tabs stay out of the tab order
    expect(settings).toHaveAttribute('tabindex', '0');
    expect(overview).toHaveAttribute('tabindex', '-1');
    expect(metrics).toHaveAttribute('tabindex', '-1');
    expect(alerts).toHaveAttribute('tabindex', '-1');
  });

  it('closes the open select panel on Escape and hands focus back to the combobox trigger', async () => {
    const onOpenChange = vi.fn();
    render(
      <UiSelect
        searchable
        onOpenChange={onOpenChange}
        options={[
          { label: '轨道站', value: 'station' },
          { label: '货运舱', value: 'bay' }
        ]}
      />
    );

    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    await screen.findByRole('listbox');
    const search = screen.getByLabelText(zhCN.searchOptions);
    // focus is inside the panel before Escape, so a missing restore would be caught
    expect(search).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.keyDown(search, { key: 'Escape' });

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('renders the localised no-match status when the searchable filter matches nothing', () => {
    render(
      <UiSelect
        searchable
        options={[
          { label: '轨道站', value: 'station', description: '近地轨道' },
          { label: '货运舱', value: 'bay' }
        ]}
      />
    );

    fireEvent.click(screen.getByRole('combobox'));
    const search = screen.getByLabelText(zhCN.searchOptions);
    fireEvent.change(search, { target: { value: '深空' } });

    expect(screen.queryAllByRole('option')).toHaveLength(0);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(zhCN.noMatch);
    expect(status).toHaveClass('ui-option');
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-activedescendant');

    // clearing the query brings the options back and drops the status node
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('disables both arrows and keeps pagination inert for an empty data set', () => {
    const onValueChange = vi.fn();
    const onCurrentPageChange = vi.fn();
    render(
      <UiPagination
        total={0}
        showTotal={(total, range) => `${total}:${range[0]}-${range[1]}`}
        onValueChange={onValueChange}
        onCurrentPageChange={onCurrentPageChange}
      />
    );

    const previous = screen.getByRole('button', { name: zhCN.previousPage });
    const next = screen.getByRole('button', { name: zhCN.nextPage });
    expect(previous).toBeDisabled();
    expect(next).toBeDisabled();

    // 审计口径是「不渲染任何页码项」，实测 `UiPagination.tsx:87` 的
    // `Math.max(1, ceil(0 / pageSize))` 把空态钳成 1 页，因此当前只渲染第 1 页这一个页码项。
    // 若实现改为空态不渲染页码，下面的 toHaveLength(1) 需同步改成 toHaveLength(0)。
    const pageButtons = screen
      .getAllByRole('button')
      .filter((button) => button.classList.contains('ui-pagination__item'))
      .filter((button) => button.textContent?.trim() !== '');
    expect(pageButtons).toHaveLength(1);
    expect(pageButtons[0]).toHaveTextContent('1');
    expect(pageButtons[0]).toHaveClass('ui-pagination__item--active');
    expect(pageButtons[0]).toHaveAttribute('aria-current', 'page');

    // the empty range is reported as [0, 0] instead of a phantom first record
    expect(screen.getByText('0:0-0')).toBeInTheDocument();

    fireEvent.click(previous);
    fireEvent.click(next);
    fireEvent.click(pageButtons[0]);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onCurrentPageChange).not.toHaveBeenCalled();
  });

  it('restarts ascending when sorting switches to another column', () => {
    const onSortChange = vi.fn();
    render(
      <UiTable
        columns={[
          { key: 'name', title: '名称', sortable: true },
          { key: 'status', title: '状态', sortable: true }
        ]}
        data={[{ name: '轨道站', status: '运行中' }]}
        rowKey="name"
        onSortChange={onSortChange}
      />
    );

    const nameButton = screen.getByRole('button', { name: '名称' });
    const statusButton = screen.getByRole('button', { name: '状态' });
    fireEvent.click(nameButton);
    fireEvent.click(nameButton);
    expect(nameButton.closest('th')).toHaveAttribute('aria-sort', 'descending');

    fireEvent.click(statusButton);
    // switching columns must restart at asc (and not continue the cycle to null/desc)
    expect(onSortChange).toHaveBeenLastCalledWith('status', 'asc');
    expect(onSortChange.mock.calls).toEqual([
      ['name', 'asc'],
      ['name', 'desc'],
      ['status', 'asc']
    ]);

    expect(statusButton.closest('th')).toHaveAttribute('aria-sort', 'ascending');
    expect(nameButton.closest('th')).toHaveAttribute('aria-sort', 'none');
    expect(statusButton).toHaveAttribute('data-active', 'true');
    expect(nameButton).toHaveAttribute('data-active', 'false');
  });
});
