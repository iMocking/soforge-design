import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  SoCheckboxGroup,
  SoDatePicker,
  SoRadioGroup,
  SoSegmented,
  SoSelect,
  SoTextarea
} from './index.js';

/**
 * U-6（docs/API-ERGONOMICS-GAPS.md §3 G0-1 第 3 条）的红证：表单库交下来的 `field.onBlur`
 * 在我们现在某些控件上被静默吞掉——TS 不报错（JSX spread 不做多余属性检查），但 touched 态
 * 永远点不亮。这条比编译失败更危险，所以验收锚必须是运行时断言，不能是 `@ts-expect-error`。
 *
 * react-hook-form 不是本仓库的依赖（只有 `scripts/verify-peer.mjs` 建的临时消费工程装它），
 * 因此这里的 field 是照 `react-hook-form@7.93` 的
 * `dist/types/controller.d.ts`（`ControllerRenderProps`）手抄的假件：
 *   onChange: (...event: any[]) => void / onBlur: Noop / value / name / ref: (instance: any) => void
 * 唯一差别是把 `any` 写成 `unknown`——假件本身不能靠 `any` 绕过编译，否则红证失去敏感度。
 */
function fakeField<TValue>(name: string, value: TValue) {
  const onChange = vi.fn();
  const onBlur = vi.fn();
  const ref = vi.fn();
  return { field: { name, value, onChange, onBlur, ref }, onChange, onBlur, ref };
}

const selectOptions = [
  { label: '低', value: 'low' },
  { label: '高', value: 'high' }
];

describe('form-library blur exit on the closed-interface controls', () => {
  it('lets field.onBlur reach SoSelect when the trigger blurs with the panel closed', () => {
    const { field, onBlur } = fakeField<string | null>('level', null);
    render(<SoSelect options={selectOptions} {...field} />);

    const trigger = screen.getByRole('combobox');
    trigger.focus();
    fireEvent.blur(trigger);

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('lets field.onBlur reach SoSelect exactly once when an open panel closes', () => {
    const { field, onBlur } = fakeField<string | null>('level', null);
    render(<SoSelect options={selectOptions} {...field} />);

    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('lets field.onBlur reach SoDatePicker when the trigger blurs with the calendar closed', () => {
    const { field, onBlur } = fakeField<number | null>('due', null);
    render(<SoDatePicker {...field} />);

    const trigger = screen.getByRole('combobox');
    trigger.focus();
    fireEvent.blur(trigger);

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('lets field.onBlur reach SoDatePicker exactly once when an open calendar closes', () => {
    const { field, onBlur } = fakeField<number | null>('due', null);
    render(<SoDatePicker {...field} />);

    const trigger = screen.getByRole('combobox');
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

/**
 * 反向对照：这一组控件的属性是 `Omit<HTMLAttributes<…>>` 交叉，`onBlur` 本来就能落到根节点，
 * 所以它们今天就该绿。把它们写进同一条红证里，是为了证明「修的是闭合接口，不是全线补洞」，
 * 也让 §3 G0-1 建议①点到的 6 个控件都有一条可复跑的断言。
 */
describe('controls whose open interface already forwards blur', () => {
  it('forwards field.onBlur from SoSegmented to its root radiogroup', () => {
    const { field, onBlur } = fakeField<string | number>('view', 'a');
    render(
      <SoSegmented
        options={[
          { label: '甲', value: 'a' },
          { label: '乙', value: 'b' }
        ]}
        {...field}
      />
    );

    fireEvent.blur(screen.getByRole('radio', { name: '甲' }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('forwards field.onBlur from SoCheckboxGroup to its root group', () => {
    const { field, onBlur } = fakeField<Array<string | number>>('tags', []);
    render(
      <SoCheckboxGroup
        options={[
          { label: '甲', value: 'a' },
          { label: '乙', value: 'b' }
        ]}
        {...field}
      />
    );

    fireEvent.blur(screen.getByRole('checkbox', { name: '甲' }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('forwards field.onBlur from SoRadioGroup to its root radiogroup', () => {
    const { field, onBlur } = fakeField<string | number>('mode', 'a');
    render(
      <SoRadioGroup
        options={[
          { label: '甲', value: 'a' },
          { label: '乙', value: 'b' }
        ]}
        {...field}
      />
    );

    fireEvent.blur(screen.getByRole('radio', { name: '甲' }));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('keeps the native blur of a wide textarea forwarding to field.onBlur', () => {
    const { field, onBlur } = fakeField<string>('note', '');
    render(<SoTextarea {...field} />);

    fireEvent.blur(screen.getByRole('textbox'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
