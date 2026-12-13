import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoDatePicker } from './index.js';

/**
 * G0-1 建议③：`valueType` 只改受控值的进出形态，日历内部仍按 epoch 毫秒计算。
 * 这几条断言同时钉住两件事——默认口径没变（0.2.x 的行为），以及字符串形态与面板显示
 * 用的是同一套 `YYYY-MM-DD[ HH:mm]`（因此 `value → 显示 → onChange → value` 能闭合）。
 */
const local = (year: number, month: number, day: number, hours = 0, minutes = 0) =>
  new Date(year, month - 1, day, hours, minutes).getTime();

function openCalendar() {
  fireEvent.click(screen.getByRole('combobox'));
  return screen.getByRole('dialog');
}

describe('SoDatePicker value shape', () => {
  it('still emits epoch milliseconds when valueType is omitted', () => {
    const onValueChange = vi.fn();
    render(
      <SoDatePicker value={local(2026, 11, 26)} onValueChange={onValueChange} />
    );
    openCalendar();
    fireEvent.click(screen.getByRole('button', { name: '2026-11-27' }));
    expect(onValueChange).toHaveBeenCalledWith(local(2026, 11, 27));
  });

  it('reads and writes YYYY-MM-DD under valueType="string"', () => {
    const onValueChange = vi.fn();
    render(
      <SoDatePicker
        valueType="string"
        value="2026-11-26"
        onValueChange={onValueChange}
      />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11-26');

    const calendar = openCalendar();
    // 解析必须走本地时区：按 UTC 解析 `2026-11-26` 会让东八区把选中日落到 25 号。
    expect(
      calendar.querySelector('.so-date-picker__day--selected')?.textContent
    ).toBe('26');
    fireEvent.click(screen.getByRole('button', { name: '2026-11-27' }));
    expect(onValueChange).toHaveBeenCalledWith('2026-11-27');
  });

  it('keeps the time part of a datetime string', () => {
    const onValueChange = vi.fn();
    render(
      <SoDatePicker
        mode="datetime"
        valueType="string"
        value="2026-11-26 09:30"
        onValueChange={onValueChange}
      />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11-26 09:30');
    openCalendar();
    fireEvent.click(screen.getByRole('button', { name: '2026-11-27' }));
    expect(onValueChange).toHaveBeenCalledWith('2026-11-27 09:30');
  });

  it('shortens the string to YYYY-MM under month mode', () => {
    const onValueChange = vi.fn();
    render(
      <SoDatePicker
        mode="month"
        valueType="string"
        value="2026-11"
        onValueChange={onValueChange}
      />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11');
    const calendar = openCalendar();
    fireEvent.click(calendar.querySelector<HTMLButtonElement>('[data-month="11"]')!);
    expect(onValueChange).toHaveBeenCalledWith('2026-12');
  });

  it('reads and writes Date under valueType="date"', () => {
    const onValueChange = vi.fn();
    render(
      <SoDatePicker
        valueType="date"
        value={new Date(2026, 10, 26)}
        onValueChange={onValueChange}
      />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11-26');
    openCalendar();
    fireEvent.click(screen.getByRole('button', { name: '2026-11-27' }));
    const emitted = onValueChange.mock.calls[0][0];
    expect(emitted).toBeInstanceOf(Date);
    expect((emitted as Date).getTime()).toBe(local(2026, 11, 27));
  });

  it('falls back to the placeholder for a string it cannot parse', () => {
    render(<SoDatePicker valueType="string" value="2026-13-45" placeholder="选一个日子" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('选一个日子');
  });

  it('seeds uncontrolled state from a string defaultValue', () => {
    render(<SoDatePicker valueType="string" defaultValue="2026-11-26" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11-26');
  });
});
