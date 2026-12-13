import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoInput, SoSelect, useSoField } from './index.js';
import type { SoFieldBinding, SoFieldSource, SoSelectValue } from './index.js';

/**
 * §3 G0-1 建议② 的适配层测试。react-hook-form 不是本仓库依赖（`node_modules` 里没有它），
 * 因此下面的假件按 `react-hook-form@7.93.0` 源码里的两条真实路径手抄形状：
 *
 * `logic/createFormControl.ts`（`register` 的 `onChange`，1449-1504 行）：
 *   const target = event.target;                                  // 裸值会在这里抛 TypeError
 *   const fieldValue = target.type ? getFieldValue(field._f)      // ← 带 type 就改读 DOM
 *                                : getEventValue(event);
 *   const isBlurEvent = event.type === 'blur' || event.type === 'focusout';
 *   set(_formValues, name, cloneObject(fieldValue));              // blur 也写值（1492 行）
 *   if (isBlurEvent) { field._f.onBlur?.(event); … }              // touched 在这条分支点亮
 *   …
 *   return { …, onChange, onBlur: onChange, ref }                 // 2138-2140 行：同一个函数
 *
 * `useController.ts`（137-164 行）：
 *   onChange: (event) => registerProps.onChange({ target: { value: getEventValue(event), name }, type: 'change' })
 *   onBlur:   () => { const value = get(control._formValues, name); … }   // 忽略入参，自己回读当前值
 *
 * `logic/getEventValue.ts`：`isPlainObject(event) && event.target ? (type==='checkbox' ? checked
 *  : type==='file' ? files : target.value) : event`。假件必须复刻这段判定，否则「裸值 vs 包装值」
 * 的区别测不出来，适配器也就没有红绿可言。
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    value != null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    !(value instanceof Date)
  );
}

function getEventValue(event: unknown) {
  if (!isPlainObject(event)) return event;
  const target = event.target as
    | { type?: string; checked?: boolean; files?: unknown; value?: unknown }
    | undefined;
  if (!target) return event;
  if (target.type === 'checkbox') return target.checked;
  if (target.type === 'file') return target.files;
  return target.value;
}

interface FakeFormState {
  value: unknown;
  touched: boolean;
  /** 走 `target.type` 分支（即表单库回头读 DOM）的次数，必须始终为 0。 */
  domReads: number;
  /** 裸值直传 `register().onChange` 时抛出的错误，用于证明「不包装就接不上」。 */
  rawError: unknown;
}

function fakeRegisterReturn(name: string, initial: unknown = null) {
  const state: FakeFormState = {
    value: initial,
    touched: false,
    domReads: 0,
    rawError: null
  };
  const handler = (event: unknown) => {
    const target = (event as { target?: Record<string, unknown> })?.target;
    if (!target) {
      // 真实实现是 `const target = event.target` 后立刻读 `target.name`。
      state.rawError = new TypeError("Cannot read properties of undefined (reading 'name')");
      return;
    }
    const fieldValue = target.type ? (() => {
      state.domReads += 1;
      return 'READ_FROM_DOM';
    })() : getEventValue(event);
    setFormValue(fieldValue);
    if (event && (event as { type?: string }).type === 'blur') {
      state.touched = true;
    }
  };
  const setFormValue = (next: unknown) => {
    state.value = JSON.parse(JSON.stringify(next === undefined ? null : next));
  };
  return {
    field: { name, onChange: handler, onBlur: handler, ref: vi.fn() },
    state
  };
}

/** Controller 的 field：`value` 来自表单值，`onChange` 先跑一次 getEventValue 再转交。 */
function fakeControllerField(name: string, initial: unknown = null) {
  const inner = fakeRegisterReturn(name, initial);
  return {
    field: {
      name,
      value: initial,
      onChange: (event: unknown) =>
        inner.field.onChange({
          target: { value: getEventValue(event), name },
          type: 'change'
        }),
      onBlur: () =>
        inner.field.onChange({
          target: { value: inner.state.value, name },
          type: 'blur'
        }),
      ref: inner.field.ref
    },
    state: inner.state
  };
}

const options = [
  { label: '低', value: 'low' },
  { label: '高', value: 'high' }
];

/** 适配结果必须 spread 进真实控件，所以走一次组件而不是在测试函数里调 hook。 */
function BoundSelect({ source }: { source: SoFieldSource<SoSelectValue> }) {
  const binding = useSoField<SoSelectValue>(source);
  return <SoSelect {...binding} options={options} />;
}

describe('useSoField against the register() shape', () => {
  it('publishes the control value, not a DOM read, and lights touched on blur', () => {
    const { field, state } = fakeRegisterReturn('level');
    let captured: SoFieldBinding<SoSelectValue> | null = null;
    function Probe() {
      captured = useSoField<SoSelectValue>(field as SoFieldSource<SoSelectValue>);
      return null;
    }
    render(<Probe />);
    const binding = captured!;

    binding.onChange('high');
    expect(state.value).toBe('high');
    expect(state.domReads).toBe(0);
    expect(state.touched).toBe(false);

    binding.onBlur();
    expect(state.touched).toBe(true);
    // blur 事件同样会写表单值（createFormControl 1492 行），所以带上最后一次的值为零写回。
    expect(state.value).toBe('high');
    expect(state.rawError).toBeNull();
  });

  it('reaches the form library end to end through SoSelect', () => {
    const { field, state } = fakeRegisterReturn('level');
    render(<BoundSelect source={field as SoFieldSource<SoSelectValue>} />);

    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: '高' }));
    expect(state.value).toBe('high');
    expect(state.touched).toBe(true); // 选择即关闭面板，关闭即一次 onBlur
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('reaches the form library end to end through a native control (SoInput)', () => {
    const { field, state } = fakeRegisterReturn('title');
    function BoundInput() {
      const binding = useSoField<string>(field as SoFieldSource<string>);
      return <SoInput {...binding} />;
    }
    render(<BoundInput />);
    const wrapper = document.querySelector('.so-input-wrapper');
    const input = document.querySelector('.so-control__input') as HTMLInputElement;

    // 适配层的 ref 走 rootRef：交出去的是外层容器，`<input>` 仍由组件自己的 forwardRef 管
    expect(field.ref).toHaveBeenCalledWith(wrapper);
    expect(wrapper?.contains(input)).toBe(true);

    fireEvent.change(input, { target: { value: '轨道维修站' } });
    expect(state.value).toBe('轨道维修站');
    expect(state.domReads).toBe(0);
    expect(state.touched).toBe(false);

    fireEvent.blur(input);
    expect(state.touched).toBe(true);
  });

  it('forwards the control root node to the form library ref', () => {
    const received: unknown[] = [];
    const field = {
      name: 'level',
      onChange: () => undefined,
      onBlur: () => undefined,
      ref: (instance: unknown) => received.push(instance)
    };
    render(<BoundSelect source={field} />);

    expect(received[0]).toBe(document.querySelector('.so-select'));
    expect(
      (received[0] as HTMLElement).querySelector('.so-select__trigger')
    ).not.toBeNull();
  });

  it('would throw inside the form library if the raw value were passed through', () => {
    const { field, state } = fakeRegisterReturn('level');
    field.onChange('high');
    expect(state.rawError).toBeInstanceOf(TypeError);
    expect(state.value).toBeNull();
  });
});

describe('useSoField against the Controller field shape', () => {
  it('round-trips the value and keeps untouched until blur', () => {
    const { field, state } = fakeControllerField('level');
    const binding = renderBinding(field as SoFieldSource<SoSelectValue>);

    binding.onChange('low');
    expect(state.value).toBe('low');
    expect(state.touched).toBe(false);

    binding.onBlur();
    expect(state.touched).toBe(true);
    expect(state.value).toBe('low');
  });

  it('exposes the incoming value so the control stays controlled', () => {
    const { field } = fakeControllerField('level', null);
    (field as { value: unknown }).value = 'high';
    const binding = renderBinding(field as SoFieldSource<SoSelectValue>);
    render(<SoSelect {...binding} options={options} />);
    expect(screen.getByRole('combobox')).toHaveTextContent('高');
  });
});

function renderBinding(source: SoFieldSource<SoSelectValue>) {
  let captured: SoFieldBinding<SoSelectValue> | null = null;
  function Probe() {
    captured = useSoField<SoSelectValue>(source);
    return null;
  }
  render(<Probe />);
  return captured!;
}
