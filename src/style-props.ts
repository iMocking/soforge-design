import type { CSSProperties } from 'react';

/**
 * 样式注入口（G0-3）：`classNames` / `styles` 都以「部件名」为键，键名沿用组件里的 BEM 元素名
 * （`trigger` / `menu` / `option` / `clear` …），所以调用方读源码 `className` 字符串时看到的
 * 就是能注入的键，不需要再记一张映射表。
 *
 * 形状与 Mantine 的 `classNames`/`styles`、AntD 5 的 `styles` 对齐，迁移时是改键名而不是改结构。
 * 未声明的部件不受影响；`classNames[p]` 与库内类合并时消费者类排在最后（同特异性下消费者胜，
 * 真正的同族互斥用 `setClassMerger` 接管），`styles[p]` 覆盖库内行内样式。
 */
export type SoPartMap<TPart extends string, TValue> = Partial<Record<TPart, TValue>>;

/** 一个组件的样式注入对。`TPart` 由组件自己声明（`SoButtonPart` 等）。 */
export interface SoStyleProps<TPart extends string> {
  classNames?: SoPartMap<TPart, string>;
  styles?: SoPartMap<TPart, CSSProperties>;
}

/**
 * 合并行内样式：库内值先写、注入值后写，因此显式的 `styles[p]` 优于库默认。
 * 两侧都空时返回 `undefined`，而不是空对象——`style={undefined}` 根本不产出 `style` 属性，
 * SSR 首屏与「没有注入」的 HTML 才能保持一致。
 */
export function partStyle(
  base: CSSProperties | undefined,
  injected: CSSProperties | undefined
): CSSProperties | undefined {
  if (!injected) return base;
  if (!base) return injected;
  return { ...base, ...injected };
}
