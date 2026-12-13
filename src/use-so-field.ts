import { useCallback, useRef, type RefCallback } from 'react';

/**
 * 表单库交给控件的那一组字段属性。这里按 react-hook-form 7.93 的两条来源取交集：
 * `register()` 返回 `{ name, onChange, onBlur, ref }`（`onChange` 与 `onBlur` 是同一个
 * `ChangeHandler`，见 `src/logic/createFormControl.ts` 2138-2140 行），
 * `Controller` 的 `field` 是 `{ onChange, onBlur, value, name, disabled, ref }`。
 * 写成结构化最小形状，因此本仓库不需要把 react-hook-form 变成依赖。
 */
export interface SoFieldSource<TValue = unknown> {
  name: string;
  /**
   * register 的是 `(event) => …`（第一行就读 `event.target.name`），Controller 的是
   * `(...event) => void`，两者都收单个值。写成方法简写而不是属性类型：`strictFunctionTypes`
   * 下属性签名要求逆变，RHF 的 `ChangeHandler = (event: { target: any }) => …` 会被判给不了
   * `(...event: unknown[]) => void`，方法简写走双变才接得住真实类型。
   */
  onChange(...event: unknown[]): void;
  /** register 的需要事件对象，Controller 的忽略入参（`Noop`）。同样按方法简写收两种形状。 */
  onBlur(...event: unknown[]): void;
  /** `register()` 不带值，此时适配结果的 `value` 缺席，控件保持非受控。 */
  value?: TValue;
  /** 表单库的 DOM 登记入口；适配层把它接到 `rootRef` 上（见 `SoRootRefProps`）。 */
  ref?: (instance: unknown) => void;
}

/** 可直接 spread 到值控件上的 props。 */
export interface SoFieldBinding<TValue = unknown> {
  name: string;
  value?: TValue;
  /** 值语义：控件交出的是值本身，这里负责包装成表单库要的事件形状。 */
  onChange: (value: TValue) => void;
  /** 无参出口：控件的 `onBlur` 可以直接对接它（`SoBlurHandler` 的入参是可选的）。 */
  onBlur: () => void;
  /**
   * 落点是控件根节点，让表单库自己往下找隐藏 input。取 `Element` 而不是 `HTMLElement`：
   * 它是所有根节点类型的父类，spread 到 `Ref<HTMLDivElement>` 与 `Ref<Element>` 上都成立。
   */
  rootRef: RefCallback<Element>;
}

/**
 * 把 react-hook-form 的字段接到我们的值控件上（§3 G0-1 建议②）。存在的理由是三处形状差异：
 * ①控件的 `onChange` 是值语义，`register` 的是事件语义（`event.target.name` 必需，裸值会抛
 *   TypeError）；②`register` 的 `onChange` 用 `target.type ? getFieldValue(ref) : getEventValue(event)`
 *   决定读 DOM 还是读事件，合成的 `target` 一旦带上 `type` 就会去读触发按钮上不存在的 `.value`；
 *   ③它的 blur 分支要求顶层 `event.type === 'blur'`，否则 touched 点不亮。
 * 同一份合成事件对 `Controller` 也成立：它的 `onChange` 先对入参跑一次 `getEventValue`，
 * 于是 `{ target: { value } }` 原样回到我们手里，`onBlur` 则忽略入参。
 */
export function useSoField<TValue = unknown>(
  source: SoFieldSource<TValue>
): SoFieldBinding<TValue> {
  const { name, onChange, onBlur, value, ref } = source;
  /** 最后一次交回表单库的值：`register()` 没有 `value`，blur 时靠它避免把字段写成 undefined。 */
  const lastValueRef = useRef<TValue | undefined>(value);

  if (value !== undefined) lastValueRef.current = value;

  const handleChange = useCallback(
    (nextValue: TValue) => {
      lastValueRef.current = nextValue;
      onChange({ target: { name, value: nextValue } });
    },
    [name, onChange]
  );

  const handleBlur = useCallback(() => {
    onBlur({ type: 'blur', target: { name, value: lastValueRef.current } });
  }, [name, onBlur]);

  const handleRootRef = useCallback<RefCallback<Element>>(
    (node) => {
      ref?.(node);
    },
    [ref]
  );

  return {
    name,
    value,
    onChange: handleChange,
    onBlur: handleBlur,
    rootRef: handleRootRef
  };
}

export default useSoField;
