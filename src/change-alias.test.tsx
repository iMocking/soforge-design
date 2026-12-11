import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UiCheckbox, UiCollapse, UiInput, UiSegmented, UiTabs } from './index.js';

/**
 * P0-3 的别名契约在组件层的接线断言：`onChange` 是 `onValueChange` 的别名，同传时两个名字
 * 各自随一次变更触发、拿到同一个值（`src/utils.ts` 的 `useChangeAlias` 是共享实现，但它是
 * 一个纯 hook，改坏它不会让任何既有测试变红）。`UiCheckbox` 走的是同一条规则的另一行：
 * `onChange` 别名对应 `onCheckedChange`。
 */
describe('value callback aliases', () => {
  it('routes onChange to onValueChange once per change on every value component', () => {
    const inputPair = [vi.fn(), vi.fn()] as const;
    const segmentedPair = [vi.fn(), vi.fn()] as const;
    const tabsPair = [vi.fn(), vi.fn()] as const;
    const collapsePair = [vi.fn(), vi.fn()] as const;

    render(
      <>
        <UiInput aria-label="名称" onValueChange={inputPair[0]} onChange={inputPair[1]} />
        <UiSegmented
          aria-label="视图"
          defaultValue="a"
          onValueChange={segmentedPair[0]}
          onChange={segmentedPair[1]}
          options={[
            { label: 'A', value: 'a' },
            { label: 'C', value: 'c' }
          ]}
        />
        <UiTabs
          aria-label="分区"
          defaultValue="one"
          onValueChange={tabsPair[0]}
          onChange={tabsPair[1]}
          items={[
            { key: 'one', title: '一' },
            { key: 'two', title: '二' }
          ]}
        />
        <UiCollapse
          ariaLabel="面板"
          onValueChange={collapsePair[0]}
          onChange={collapsePair[1]}
          items={[{ key: 'a', title: '标题 A', children: '内容 A' }]}
        />
      </>
    );

    fireEvent.change(screen.getByRole('textbox', { name: '名称' }), { target: { value: 'a' } });
    fireEvent.click(screen.getByRole('radio', { name: 'C' }));
    fireEvent.click(screen.getByRole('tab', { name: '二' }));
    fireEvent.click(screen.getByRole('button', { name: '标题 A' }));

    expect(inputPair[0]).toHaveBeenCalledTimes(1);
    expect(inputPair[0]).toHaveBeenCalledWith('a');
    expect(inputPair[1]).toHaveBeenCalledTimes(1);
    expect(inputPair[1]).toHaveBeenCalledWith('a');

    expect(segmentedPair[0]).toHaveBeenCalledTimes(1);
    expect(segmentedPair[0]).toHaveBeenCalledWith('c');
    expect(segmentedPair[1]).toHaveBeenCalledWith('c');

    expect(tabsPair[0]).toHaveBeenCalledTimes(1);
    expect(tabsPair[0]).toHaveBeenCalledWith('two');
    expect(tabsPair[1]).toHaveBeenCalledWith('two');

    expect(collapsePair[0]).toHaveBeenCalledTimes(1);
    expect(collapsePair[0]).toHaveBeenCalledWith(['a']);
    expect(collapsePair[1]).toHaveBeenCalledWith(['a']);
  });

  it('routes onChange to onCheckedChange on the boolean controls', () => {
    const checked = vi.fn();
    const changed = vi.fn();

    render(<UiCheckbox aria-label="同意" onCheckedChange={checked} onChange={changed} />);
    fireEvent.click(screen.getByRole('checkbox', { name: '同意' }));

    expect(checked).toHaveBeenCalledTimes(1);
    expect(checked).toHaveBeenCalledWith(true);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith(true);
  });
});
