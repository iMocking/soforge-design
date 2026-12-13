import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SoDropdown } from './components/SoDropdown.js';
import { SoPopconfirm } from './components/SoPopconfirm.js';
import { SoTooltip } from './components/SoTooltip.js';
import {
  resolvePlacement,
  type SoDropdownPlacement,
  type SoPlacement,
  type SoPlacementInput,
  type SoPopconfirmPlacement,
  type SoTooltipPlacement
} from './index.js';

/**
 * §3 G1-6 的守卫。两条独立的面：
 * ①映射表本身（`resolvePlacement`）逐条给定期望值——把 `topLeft` 写成 `top-end` 会直接红；
 * ②三个组件确实把**归一后**的值交给 floating-ui。第二面靠 `vi.mock` 包住 `useFloating`，
 *   记录它收到的 `placement`：如果只改类型不在调用点归一，这里会收到 `'topLeft'`（floating-ui
 *   不认识的值）而红。仅断言「组件能渲染」是测不出来的，jsdom 里两种方位的坐标都是 0。
 */
let seenPlacements: unknown[] = [];

vi.mock('@floating-ui/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@floating-ui/react')>();
  return {
    ...actual,
    useFloating: (options?: Parameters<typeof actual.useFloating>[0]) => {
      seenPlacements.push(options?.placement);
      return actual.useFloating(options);
    }
  };
});

const CANONICAL: SoPlacement[] = [
  'top',
  'top-start',
  'top-end',
  'bottom',
  'bottom-start',
  'bottom-end',
  'left',
  'left-start',
  'left-end',
  'right',
  'right-start',
  'right-end'
];

const ALIASES: Array<[SoPlacementInput, SoPlacement]> = [
  ['topLeft', 'top-start'],
  ['topRight', 'top-end'],
  ['bottomLeft', 'bottom-start'],
  ['bottomRight', 'bottom-end'],
  ['leftTop', 'left-start'],
  ['leftBottom', 'left-end'],
  ['rightTop', 'right-start'],
  ['rightBottom', 'right-end']
];

describe('resolvePlacement', () => {
  it.each(CANONICAL)('passes the canonical value %s through', (value) => {
    expect(resolvePlacement(value)).toBe(value);
  });

  it.each(ALIASES)('maps the AntD alias %s to %s', (alias, expected) => {
    expect(resolvePlacement(alias)).toBe(expected);
  });

  it('covers every alias exactly once and derives the target from its two words', () => {
    const targets = ALIASES.map(([, target]) => target);
    expect(new Set(targets).size).toBe(ALIASES.length);
    for (const [alias, target] of ALIASES) {
      // 第一个词是轴向（面板贴在触发器的哪一侧），第二个词是面板自身对齐的那条边：
      // Left/Top 对齐起始边，Right/Bottom 对齐结束边。写反任一别名都会在这里红。
      const axis = /^(top|bottom|left|right)/.exec(alias)![1];
      const side = /(Left|Top)$/.test(alias) ? 'start' : 'end';
      expect(target).toBe(`${axis}-${side}`);
    }
  });
});

describe('placement props reach floating-ui normalized', () => {
  beforeEach(() => {
    seenPlacements = [];
  });

  it('normalizes SoTooltip', () => {
    render(
      <SoTooltip content="提示" placement="topLeft">
        <span>触发</span>
      </SoTooltip>
    );
    expect(seenPlacements).toContain('top-start');
    expect(seenPlacements).not.toContain('topLeft');
  });

  it('normalizes SoDropdown', () => {
    render(
      <SoDropdown items={[{ key: 'a', label: 'A' }]} placement="bottomRight" open>
        <span>触发</span>
      </SoDropdown>
    );
    expect(seenPlacements).toContain('bottom-end');
  });

  it('normalizes SoPopconfirm', () => {
    render(
      <SoPopconfirm title="确认" placement="rightTop" open>
        <button type="button">触发</button>
      </SoPopconfirm>
    );
    expect(seenPlacements).toContain('right-start');
  });

  it('keeps a canonical value untouched in SoTooltip', () => {
    render(
      <SoTooltip content="提示" placement="bottom-end">
        <span>触发</span>
      </SoTooltip>
    );
    // 一次挂载里 useFloating 会被多次渲染调用（受控状态、effect），因此按集合而不是次数断言：
    // 只要出现过的值全等于 `bottom-end`，归一化就没有改写它，也没有塞进第二个值。
    expect(new Set(seenPlacements)).toEqual(new Set(['bottom-end']));
  });
});

/**
 * 编译面：存量调用方的 12 个规范值必须继续可用，别名必须新增可用。这段没有运行时断言，
 * 由 `npm run typecheck` 把关——把 `SoTooltipPlacement` 改回 `Placement` 时 `topLeft` 会红。
 */
const tooltipPlacements: SoTooltipPlacement[] = [...CANONICAL, 'topLeft'];
const dropdownPlacements: SoDropdownPlacement[] = [...CANONICAL, 'bottomLeft'];
const popconfirmPlacements: SoPopconfirmPlacement[] = [...CANONICAL, 'rightBottom'];

export const PLACEMENT_TYPE_PROOFS = {
  tooltipPlacements,
  dropdownPlacements,
  popconfirmPlacements
};
