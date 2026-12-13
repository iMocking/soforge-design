/**
 * 浮层方位的唯一词表（§3 G1-6）。
 *
 * 改前三份并存：`SoTooltipPlacement` 直接别名到 `@floating-ui/react` 的 `Placement`（于是
 * 第三方类型出现在 `dist/components/SoTooltip.d.ts:1` 的 props 位置上），`SoDropdownPlacement`
 * 是手写 12 值联合，`SoPopconfirmPlacement` 又是别名到 `Placement` 的第三份。这里把它收敛成
 * 一个自建联合 + 一张别名映射表，公开类型不再引用第三方包；`@floating-ui` 的 `Placement`
 * 只在运行时/内部出现。
 *
 * 两套拼写有意并存：`top-start` 系是 floating-ui / Radix 的表达，`topLeft` 系是 AntD 用户的
 * 肌肉记忆。它们不是同义词表，而是**同一位置的两种拼法**，进来以后立刻归一到 `SoPlacement`
 * （`resolvePlacement`），库内不再有第二种表示——这与尺寸轴上拒绝 `md`/`medium`（见
 * `SoButtonProps.size` 的注释）不同：那条轴上两个词会各自承载一档，而这里 `topLeft` 完全等于
 * `top-start`，接受别名不产生第二套语义。
 */

/** 12 个规范方位，与 floating-ui 的取值集合一一对应（不再有第 13 个）。 */
export type SoPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

/**
 * AntD 风格别名：第二个词描述**面板自身**对齐的那条边（`topLeft` = 面板左上角对齐触发器），
 * 映射到 `top-start`。8 个，四个轴向各两个；`top`/`bottom`/`left`/`right` 本身不带别名。
 */
export type SoPlacementAlias =
  | 'topLeft'
  | 'topRight'
  | 'bottomLeft'
  | 'bottomRight'
  | 'leftTop'
  | 'leftBottom'
  | 'rightTop'
  | 'rightBottom';

/** props 接受的完整输入域：规范值 + 别名。 */
export type SoPlacementInput = SoPlacement | SoPlacementAlias;

const ALIAS_TO_PLACEMENT: Record<SoPlacementAlias, SoPlacement> = {
  topLeft: 'top-start',
  topRight: 'top-end',
  bottomLeft: 'bottom-start',
  bottomRight: 'bottom-end',
  leftTop: 'left-start',
  leftBottom: 'left-end',
  rightTop: 'right-start',
  rightBottom: 'right-end'
};

/** 交给 floating-ui 之前归一化。规范值原样返回，别名查表。 */
export function resolvePlacement(placement: SoPlacementInput): SoPlacement {
  return ALIAS_TO_PLACEMENT[placement as SoPlacementAlias] ?? (placement as SoPlacement);
}
