import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { LocaleProvider, SoDatePicker, SoPagination, defineLocale, enUS, zhCN } from './index.js';
import type { SoLocaleStrings } from './index.js';

/**
 * G1-8 的两半共用一个前提：`enUS` 必须与 `zhCN` 逐键同形，而 `format` / `weekStartsOn` 只在被
 * 显式传入时改变输出。所以这里既有「键集与占位符对齐」的表面对账，也有「默认输出逐字节不变」的
 * 产物对账——后者是这批增量能被称为非破坏的依据。
 *
 * 日历挂在 `document.body` 上（Portal），所以字节对账取的是 `.so-date-picker` + `.so-date-picker__grid`
 * 两段的 outerHTML，而不是整个 body：RTL 每次 render 都会往 body 追加自己的 container，比 body 会把
 * 容器差异算进「组件差异」。id 也显式给定——`useId()` 生成的 `:r1:` 会让两次渲染天然不等。
 */
const local = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day).getTime();

// 汉字（4e00-9fff）+ CJK 标点（3000-303f）+ 全角形式（ff00-ffef）。
const CJK = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;
const braces = (value: string) =>
  [...value.matchAll(/\{(\w+)\}/g)]
    .map((match) => match[1])
    .sort()
    .join(',');

function english(ui: ReactElement) {
  return render(<LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>{ui}</LocaleProvider>);
}

function pickerMarkup() {
  const root = document.querySelector('.so-date-picker');
  const grid = document.querySelector('.so-date-picker__grid');
  const markup = `${root?.outerHTML ?? ''}${grid?.outerHTML ?? ''}`;
  if (!root || !grid) throw new Error('date picker or calendar grid is not mounted');
  return markup;
}

describe('enUS string set', () => {
  it('covers exactly the keys zhCN declares', () => {
    const enKeys = Object.keys(enUS).sort();
    expect(enKeys).toEqual(Object.keys(zhCN).sort());
    expect(enKeys.length).toBe(63);
  });

  it('keeps every {placeholder} brace pair with zhCN', () => {
    const drift: string[] = [];
    for (const key of Object.keys(zhCN) as (keyof SoLocaleStrings)[]) {
      const value = enUS[key];
      if (typeof value !== 'string') continue;
      const left = braces(zhCN[key] as string);
      const right = braces(value);
      if (left !== right) drift.push(`${key}: zh「${left}」vs en「${right}」`);
    }
    expect(drift).toEqual([]);
  });

  it('keeps the positional array contract (Monday-first weekdays, month-indexed months)', () => {
    expect(enUS.weekdays).toHaveLength(7);
    expect(enUS.months).toHaveLength(12);
    expect(enUS.weekdays[0]).toBe('Mon');
    expect(enUS.months[0]).toBe('January');
    expect(enUS.months[11]).toBe('December');
  });

  it('ships no Chinese glyph in the English copy', () => {
    const offenders = (Object.keys(enUS) as (keyof SoLocaleStrings)[]).filter((key) => {
      const value = enUS[key];
      return typeof value === 'string' && CJK.test(value);
    });
    expect(offenders).toEqual([]);
  });

  it('still merges defineLocale over zhCN, so a partial file keeps Chinese fallbacks', () => {
    const merged = defineLocale({ locale: 'en-US', confirm: 'OK' });
    expect(merged.locale).toBe('en-US');
    expect(merged.strings.confirm).toBe('OK');
    expect(merged.strings.cancel).toBe(zhCN.cancel);
  });
});

describe('english copy reaches the components', () => {
  it('renders SoPagination without a single CJK character', () => {
    english(<SoPagination total={120} />);
    expect(document.body.textContent).not.toMatch(CJK);
    expect(screen.getByLabelText('Pagination')).toBeTruthy();
    expect(screen.getByLabelText('Previous page')).toBeTruthy();
  });

  it('renders the open SoDatePicker panel without a single CJK character', () => {
    english(<SoDatePicker value={local(2026, 11, 26)} defaultOpen />);
    expect(document.body.textContent).not.toMatch(CJK);
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11-26');
    // 表头是周一优先的缩写序，证明 strings.weekdays 也走了 enUS。
    expect(document.querySelector('.so-date-picker__grid')?.children[0].textContent).toBe('Mon');
  });

  it('reaches the month names in month mode', () => {
    english(<SoDatePicker mode="month" value={local(2026, 11, 26)} defaultOpen />);
    expect(document.body.textContent).toMatch(/November/);
    expect(document.body.textContent).not.toMatch(CJK);
  });
});

describe('SoDatePicker format and weekStartsOn', () => {
  it('emits byte-identical markup when the new props are omitted vs explicitly defaulted', () => {
    const omitted = render(<SoDatePicker id="p" value={local(2026, 11, 26)} defaultOpen />);
    const baseline = pickerMarkup();
    expect(baseline).toContain('2026-11-26');
    omitted.unmount();

    const weekStart = render(
      <SoDatePicker id="p" value={local(2026, 11, 26)} defaultOpen weekStartsOn={1} />
    );
    expect(pickerMarkup()).toBe(baseline);
    weekStart.unmount();

    const undefinedFormat = render(
      <SoDatePicker id="p" value={local(2026, 11, 26)} defaultOpen format={undefined} />
    );
    expect(pickerMarkup()).toBe(baseline);
    undefinedFormat.unmount();
  });

  it('keeps YYYY-MM-DD in data-date and valueType="string" when format is set', () => {
    const view = english(
      <SoDatePicker value={local(2026, 11, 26)} defaultOpen format={{ dateStyle: 'long' }} />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('November 26, 2026');
    // 面板里的日子仍是 YYYY-MM-DD：那是选择器契约，不跟显示格式走。
    expect(document.querySelector('[data-date="2026-11-26"]')).not.toBeNull();
    view.unmount();

    const strung = english(
      <SoDatePicker valueType="string" value="2026-11-26" format={{ dateStyle: 'long' }} />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('November 26, 2026');
    strung.unmount();
  });

  it('takes the locale tag from LocaleProvider for the Intl format', () => {
    const en = english(<SoDatePicker value={local(2026, 11, 26)} format={{ dateStyle: 'medium' }} />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Nov 26, 2026');
    en.unmount();

    // 没有 provider 时 locale 仍是 zh-CN，同一条 options 出中文数字序。
    const zh = render(<SoDatePicker value={local(2026, 11, 26)} format={{ dateStyle: 'medium' }} />);
    expect(screen.getByRole('combobox').textContent).toMatch(CJK);
    expect(screen.getByRole('combobox').textContent).toContain('2026');
    zh.unmount();
  });

  it('falls back to the built-in format when Intl rejects the options', () => {
    // `dateStyle` 与 `year` 互斥，Intl 直接 TypeError——显示层不应因此清空触发器。
    render(
      <SoDatePicker value={local(2026, 11, 26)} format={{ dateStyle: 'long', year: 'numeric' }} />
    );
    expect(screen.getByRole('combobox')).toHaveTextContent('2026-11-26');
  });

  it('rotates the header row and the leading blanks with weekStartsOn', () => {
    // 2026-11-01 是周日：周一优先垫 6 个空 span，周日优先垫 0 个。
    const monday = render(<SoDatePicker value={local(2026, 11, 26)} defaultOpen />);
    const grid = document.querySelector('.so-date-picker__grid');
    expect(grid?.children.length).toBe(7 + 6 + 30);
    expect(grid?.children[0].textContent).toBe('一');
    expect(grid?.children[6].textContent).toBe('日');
    monday.unmount();

    const sunday = render(
      <SoDatePicker value={local(2026, 11, 26)} defaultOpen weekStartsOn={0} />
    );
    const rotated = document.querySelector('.so-date-picker__grid');
    expect(rotated?.children.length).toBe(7 + 0 + 30);
    expect(rotated?.children[0].textContent).toBe('日');
    expect(rotated?.children[1].textContent).toBe('一');
    sunday.unmount();
  });

  it('rotates the English header the same way', () => {
    const view = english(
      <SoDatePicker value={local(2026, 11, 26)} defaultOpen weekStartsOn={0} />
    );
    const grid = document.querySelector('.so-date-picker__grid');
    expect(grid?.children[0].textContent).toBe('Sun');
    expect(grid?.children[6].textContent).toBe('Sat');
    view.unmount();
  });
});
