import { fireEvent, render, screen } from '@testing-library/react';
import { Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import {
  SoAlert,
  SoAttachmentCard,
  SoAvatar,
  SoBadge,
  SoBreadcrumb,
  SoButton,
  SoCard,
  SoChatComposer,
  SoCheckbox,
  SoCheckboxGroup,
  SoCollapse,
  SoDatePicker,
  SoDescriptions,
  SoDivider,
  SoDrawer,
  SoDropdown,
  SoEmpty,
  SoField,
  SoInput,
  SoMenu,
  SoMessageHost,
  SoMobileNav,
  SoModal,
  SoModelPicker,
  SoPagination,
  SoPopconfirm,
  SoProgress,
  SoRadio,
  SoRadioGroup,
  SoResult,
  SoSegmented,
  SoSelect,
  SoSessionStatus,
  SoSkeleton,
  SoSpace,
  SoSpin,
  SoSteps,
  SoSwitch,
  SoTable,
  SoTabs,
  SoTag,
  SoTimeline,
  SoTooltip,
  SoTextarea,
  SoWorktable,
  ThemeProvider
} from './index.js';

const trigger = <SoButton>触发</SoButton>;

/**
 * G0-2：全库 45 个组件都接 `rootRef`，语义是「组件在文档流里的根节点」。
 * 断言只用两条通用事实，避免和类名/文案耦合：
 * ① 拿到的节点等于本次 render 的最外层元素（`container.firstElementChild`）；
 * ② 它的宿主标签与接口里 `SoRootRefProps<T>` 声明的元素类型一致（防止内部偷偷 cast）。
 * 面板类（Modal / Drawer / MessageHost）根节点在 Portal 里，容器内取不到，改按面板类名断言。
 * 另有 9 个组件同时 `forwardRef`：那里的 `ref` 指的是可聚焦元素，与根节点可能是两个节点
 * （SoInput 的 ref 是 `<input>`，rootRef 是外层 div），SoButton / SoSwitch 的根就是那个元素。
 */
interface RootCase {
  name: string;
  render: (rootRef: (node: Element | null) => void) => ReactNode;
  tag: string;
  panel?: string;
}

const rootCases: RootCase[] = [
  { name: 'SoAlert', tag: 'DIV', render: (r) => <SoAlert rootRef={r} title="提示" /> },
  { name: 'SoAttachmentCard', tag: 'DIV', render: (r) => <SoAttachmentCard rootRef={r} name="shot.png" /> },
  { name: 'SoAvatar', tag: 'SPAN', render: (r) => <SoAvatar rootRef={r} fallback="SM" /> },
  { name: 'SoBadge', tag: 'SPAN', render: (r) => <SoBadge rootRef={r} count={3}>{trigger}</SoBadge> },
  {
    name: 'SoBreadcrumb',
    tag: 'NAV',
    render: (r) => <SoBreadcrumb rootRef={r} items={[{ key: 'home', title: '首页' }]} />
  },
  { name: 'SoCard', tag: 'DIV', render: (r) => <SoCard rootRef={r} title="资产">内容</SoCard> },
  { name: 'SoChatComposer', tag: 'DIV', render: (r) => <SoChatComposer rootRef={r} /> },
  {
    name: 'SoCheckboxGroup',
    tag: 'DIV',
    render: (r) => <SoCheckboxGroup rootRef={r} options={[{ label: '轨道', value: 'orbit' }]} />
  },
  {
    name: 'SoCollapse',
    tag: 'DIV',
    render: (r) => (
      <SoCollapse rootRef={r} items={[{ key: 'a', title: '标题 A', children: '内容 A' }]} />
    )
  },
  { name: 'SoDatePicker', tag: 'DIV', render: (r) => <SoDatePicker rootRef={r} /> },
  {
    name: 'SoDescriptions',
    tag: 'DIV',
    render: (r) => (
      <SoDescriptions rootRef={r} items={[{ key: 'name', label: '名称', children: '轨道站' }]} />
    )
  },
  { name: 'SoDivider', tag: 'DIV', render: (r) => <SoDivider rootRef={r} /> },
  {
    name: 'SoDrawer',
    tag: 'DIV',
    panel: 'so-drawer',
    render: (r) => (
      <SoDrawer rootRef={r} open title="标题">
        内容
      </SoDrawer>
    )
  },
  {
    name: 'SoDropdown',
    tag: 'DIV',
    render: (r) => (
      <SoDropdown rootRef={r} items={[{ key: 'rename', label: '重命名' }]}>{trigger}</SoDropdown>
    )
  },
  { name: 'SoEmpty', tag: 'DIV', render: (r) => <SoEmpty rootRef={r} preset="data" /> },
  {
    name: 'SoField',
    tag: 'DIV',
    render: (r) => (
      <SoField rootRef={r} label="资产类型">
        <SoInput />
      </SoField>
    )
  },
  {
    name: 'SoMenu',
    tag: 'NAV',
    render: (r) => <SoMenu rootRef={r} items={[{ key: 'assets', label: '资产' }]} />
  },
  { name: 'SoMessageHost', tag: 'DIV', panel: 'so-message-host', render: (r) => <SoMessageHost rootRef={r} /> },
  {
    name: 'SoMobileNav',
    tag: 'NAV',
    render: (r) => (
      // 图标位用非交互元素：导航项本身是 <button>，塞进 SoButton 会造出嵌套按钮
      <SoMobileNav rootRef={r} items={[{ key: 'home', label: '首页', icon: <Star size={14} />}]} />
    )
  },
  {
    name: 'SoModal',
    tag: 'DIV',
    panel: 'so-modal',
    render: (r) => (
      <SoModal rootRef={r} open title="标题">
        内容
      </SoModal>
    )
  },
  {
    name: 'SoModelPicker',
    tag: 'DIV',
    render: (r) => <SoModelPicker rootRef={r} options={[{ key: 'm1', label: '模型一' }]} />
  },
  { name: 'SoPagination', tag: 'NAV', render: (r) => <SoPagination rootRef={r} total={120} /> },
  {
    name: 'SoPopconfirm',
    tag: 'BUTTON',
    render: (r) => <SoPopconfirm rootRef={r} title="确认删除？">{trigger}</SoPopconfirm>
  },
  { name: 'SoProgress', tag: 'DIV', render: (r) => <SoProgress rootRef={r} percent={40} /> },
  {
    name: 'SoRadioGroup',
    tag: 'DIV',
    render: (r) => <SoRadioGroup rootRef={r} options={[{ label: '是', value: 'yes' }]} />
  },
  {
    name: 'SoResult',
    tag: 'DIV',
    render: (r) => <SoResult rootRef={r} status="success" title="操作成功" />
  },
  {
    name: 'SoSegmented',
    tag: 'DIV',
    render: (r) => <SoSegmented rootRef={r} options={[{ label: '列表', value: 'list' }]} />
  },
  {
    name: 'SoSelect',
    tag: 'DIV',
    render: (r) => <SoSelect rootRef={r} options={[{ label: '场景', value: 'scene' }]} />
  },
  { name: 'SoSessionStatus', tag: 'DIV', render: (r) => <SoSessionStatus rootRef={r} /> },
  { name: 'SoSkeleton', tag: 'DIV', render: (r) => <SoSkeleton rootRef={r} lines={2} /> },
  {
    name: 'SoSpace',
    tag: 'DIV',
    render: (r) => (
      <SoSpace rootRef={r}>
        <SoButton>甲</SoButton>
        <SoButton>乙</SoButton>
      </SoSpace>
    )
  },
  { name: 'SoSpin', tag: 'DIV', render: (r) => <SoSpin rootRef={r} /> },
  {
    name: 'SoSteps',
    tag: 'OL',
    render: (r) => <SoSteps rootRef={r} items={[{ title: '准备' }, { title: '执行' }]} />
  },
  {
    name: 'SoTable',
    tag: 'DIV',
    render: (r) => (
      <SoTable
        rootRef={r}
        columns={[{ key: 'name', title: '名称' }]}
        data={[{ name: '轨道维修站' }]}
        rowKey="name"
      />
    )
  },
  {
    name: 'SoTabs',
    tag: 'DIV',
    render: (r) => <SoTabs rootRef={r} items={[{ key: 'overview', title: '概览' }]} />
  },
  { name: 'SoTag', tag: 'SPAN', render: (r) => <SoTag rootRef={r} tone="info">运行中</SoTag> },
  {
    name: 'SoTimeline',
    tag: 'OL',
    render: (r) => <SoTimeline rootRef={r} items={[{ key: 'first', title: '第一步' }]} />
  },
  {
    name: 'SoTooltip',
    tag: 'BUTTON',
    render: (r) => <SoTooltip rootRef={r} content="提示">{trigger}</SoTooltip>
  },
  {
    name: 'SoWorktable',
    tag: 'SECTION',
    render: (r) => (
      <SoWorktable rootRef={r} header="顶" aside="侧" main="主" />
    )
  },
  // 以下 6 个是原本只有 forwardRef 的控件：rootRef 与 ref 可能同指一个元素，也可能分指容器与控件
  { name: 'SoButton', tag: 'BUTTON', render: (r) => <SoButton rootRef={r}>保存</SoButton> },
  { name: 'SoCheckbox', tag: 'LABEL', render: (r) => <SoCheckbox rootRef={r} label="自动巡检" /> },
  { name: 'SoInput', tag: 'DIV', render: (r) => <SoInput rootRef={r} defaultValue="轨道维修站" /> },
  { name: 'SoRadio', tag: 'LABEL', render: (r) => <SoRadio rootRef={r} label="单选" /> },
  { name: 'SoSwitch', tag: 'BUTTON', render: (r) => <SoSwitch rootRef={r} label="告警开关" /> },
  { name: 'SoTextarea', tag: 'DIV', render: (r) => <SoTextarea rootRef={r} defaultValue="备注" /> }
];

/**
 * D-4 的读数面：README 里「the six controls that render a native input」这句话此前没有任何锁。
 * 每个组件在**自己的 container** 里查 field（不是 `document.body`——验收棒用全局查询把上一个用例的
 * 残留也算了进来，得出 31/40 的假阳，隔离渲染实测是 9/40）。`scenario` 记录这是默认形态还是补跑形态。
 */
interface FieldReading {
  name: string;
  scenario: string;
  kinds: string[];
}
const fieldReadings: FieldReading[] = [];

function fieldKinds(scope: Element): string[] {
  return Array.from(scope.querySelectorAll('input, textarea, select')).map((node) => {
    const el = node as HTMLInputElement;
    return `${el.tagName.toLowerCase()}${el.type ? `:${el.type}` : ''}`;
  });
}

function useRootHolder() {
  const roots = new Map<string, Element>();
  return {
    collect: (name: string) => (node: Element | null) => {
      if (node) roots.set(name, node);
      else roots.delete(name);
    },
    root: (name: string) => roots.get(name)
  };
}

describe.each(rootCases)('rootRef 交出根节点：$name', (testCase) => {
  it('指向组件最外层元素', () => {
    const { collect, root } = useRootHolder();
    const { container } = render(
      <ThemeProvider>{testCase.render(collect(testCase.name))}</ThemeProvider>
    );
    const node = root(testCase.name);

    expect(node, `${testCase.name} 的 rootRef 未被调用`).toBeInstanceOf(Element);
    expect(node?.isConnected).toBe(true);
    expect(node?.tagName).toBe(testCase.tag);

    if (testCase.panel) {
      expect(node?.classList.contains(testCase.panel)).toBe(true);
      expect(container.contains(node as Element)).toBe(false);
    } else {
      expect(node).toBe(container.firstElementChild);
    }

    // 面板类的根在 Portal 里，field 只可能挂在根节点下面，所以两边都要查一次。
    fieldReadings.push({
      name: testCase.name,
      scenario: 'default',
      kinds: [
        ...fieldKinds(container),
        ...(node && !container.contains(node) ? fieldKinds(node) : [])
      ]
    });
  });
});

/**
 * D-4：README 里「focus management 交给那六个渲染原生 input 的控件」这句话是错的（0.3.0 验收实测
 * `SoSwitch` / `SoButton` 根本没有原生 field，而 `SoCheckboxGroup` / `SoRadioGroup` / `SoPagination`
 * 等被漏掉）。这里用**同一批隔离渲染**复算，判据是可复算的两条：
 *  · `field-bearing` = 该组件自己的 DOM 里出现 `input` / `textarea` / `select`（`SoField` 那种把
 *    控件当 children 传进来的不算，它自己没有 field，见下面的 text-child 形态）；
 *  · `focusable` = 去掉 `type="hidden"` 之后仍有 field——README 那句话是给「该把 ref 给谁」用的，
 *    隐藏的注册 input 不是焦点目标。
 */
describe('native field census (isolated renders)', () => {
  it('SoSelect only gains a focusable input in its searchable panel', () => {
    const { container } = render(
      <SoSelect searchable defaultOpen options={[{ label: '场景', value: 'scene' }]} />
    );
    const panel = document.querySelector('.so-select__menu');
    fieldReadings.push({
      name: 'SoSelect',
      scenario: 'searchable-open',
      kinds: [...fieldKinds(container), ...(panel ? fieldKinds(panel) : [])]
    });
    expect(fieldKinds(container)).toContain('input:hidden');
    expect(panel ? fieldKinds(panel) : []).toContain('input:text');
  });

  it('SoInput keeps one field per render whatever the decorations are', () => {
    const { container } = render(<SoInput type="password" clearable showCount defaultValue="x" />);
    fieldReadings.push({ name: 'SoInput', scenario: 'password', kinds: fieldKinds(container) });
    expect(fieldKinds(container)).toEqual(['input:password']);
  });

  it('SoField contributes no field of its own when the child is text', () => {
    const { container } = render(<SoField label="资产类型">纯文本</SoField>);
    fieldReadings.push({ name: 'SoField', scenario: 'text-child', kinds: fieldKinds(container) });
    expect(fieldKinds(container)).toEqual([]);
  });

  it('publishes the reading and pins the two lists README needs', () => {
    const own = new Map<string, string[]>();
    for (const reading of fieldReadings) {
      own.set(reading.name, [...(own.get(reading.name) ?? []), ...reading.kinds]);
    }
    // SoField 的 default 形态里那个 input 来自 fixture 的 <SoInput />，text-child 形态已证明它自己没有 field。
    own.set('SoField', []);
    const withField = [...own.entries()]
      .filter(([, kinds]) => kinds.length > 0)
      .map(([name]) => name)
      .sort();
    const focusable = [...own.entries()]
      .filter(([, kinds]) => kinds.some((kind) => !kind.endsWith(':hidden')))
      .map(([name]) => name)
      .sort();

    // eslint-disable-next-line no-console
    console.log(`FIELD-CENSUS ${JSON.stringify([...own.entries()].sort())}`);
    expect(withField).toEqual([
      'SoChatComposer',
      'SoCheckbox',
      'SoCheckboxGroup',
      'SoDatePicker',
      'SoInput',
      'SoPagination',
      'SoRadio',
      'SoRadioGroup',
      'SoSelect',
      'SoTextarea'
    ]);
    // SoPagination 只剩 SoSelect 的隐藏注册 input：留在 withField，退出 focusable。
    expect(focusable).toEqual([
      'SoChatComposer',
      'SoCheckbox',
      'SoCheckboxGroup',
      'SoInput',
      'SoRadio',
      'SoRadioGroup',
      'SoSelect',
      'SoTextarea'
    ]);
    expect(withField).not.toContain('SoSwitch');
    expect(withField).not.toContain('SoButton');
  });
});

/**
 * G1-2：原先闭合的四个接口（Select / DatePicker / Popconfirm / Tooltip）改为
 * `Omit<HTMLAttributes<…>, 占用键>`，容器属性要有落点。前两个落根 `div`，
 * 后两个没有自己的根元素（触发器是 `children`），落点是 Portal 内的面板节点。
 */
describe('闭合接口放宽后的属性落点', () => {
  it('SoSelect：style / data-* / onClick 落在根 div', () => {
    const onClick = vi.fn();
    render(
      <SoSelect
        options={[{ label: '场景', value: 'scene' }]}
        style={{ marginTop: '7px' }}
        data-testid="pick"
        data-role="form"
        onClick={onClick}
      />
    );
    const root = screen.getByTestId('pick');
    expect(root).toHaveClass('so-select');
    expect(root).toHaveAttribute('data-role', 'form');
    expect(root.style.marginTop).toBe('7px');
    fireEvent.click(root);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('SoDatePicker：style / data-* / onClick 落在根 div', () => {
    const onClick = vi.fn();
    render(
      <SoDatePicker
        style={{ marginTop: '7px' }}
        data-testid="pick"
        data-role="form"
        onClick={onClick}
      />
    );
    const root = screen.getByTestId('pick');
    expect(root).toHaveClass('so-date-picker');
    expect(root).toHaveAttribute('data-role', 'form');
    expect(root.style.marginTop).toBe('7px');
    fireEvent.click(root);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('SoTooltip：容器属性落到面板，内部 role/id 不被覆盖', () => {
    const onClick = vi.fn();
    render(
      <SoTooltip
        content="提示"
        defaultOpen
        className="mine"
        style={{ marginTop: '7px' }}
        data-testid="tip"
        onClick={onClick}
      >
        {trigger}
      </SoTooltip>
    );
    const panel = screen.getByTestId('tip');
    expect(panel).toHaveClass('so-tooltip', 'mine');
    expect(panel).toHaveAttribute('role', 'tooltip');
    expect(panel.style.marginTop).toBe('7px');
    expect(panel.style.position).toBe('absolute');
    fireEvent.click(panel);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('SoPopconfirm：容器属性落到面板，aria-labelledby 与内部标题 id 合并', () => {
    const onClick = vi.fn();
    render(
      <SoPopconfirm
        title="确认删除？"
        defaultOpen
        className="mine"
        style={{ marginTop: '7px' }}
        data-testid="confirm"
        aria-describedby="extra"
        onClick={onClick}
      >
        {trigger}
      </SoPopconfirm>
    );
    const panel = screen.getByTestId('confirm');
    expect(panel).toHaveClass('so-popconfirm', 'so-popover', 'mine');
    expect(panel).toHaveAttribute('role', 'dialog');
    expect(panel.style.marginTop).toBe('7px');
    expect(panel.getAttribute('aria-labelledby')).toContain('-title');
    expect(panel.getAttribute('aria-describedby')).toMatch(/(^|\s)extra(\s|$)/);
    fireEvent.click(panel);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

/** G2-4：`SoStepItem.key` 缺省时按下标，中间插入会让已有 `<li>` 错位复用。 */
describe('SoSteps 列表行身份', () => {
  function listOf(container: HTMLElement) {
    return Array.from(container.querySelectorAll('li'));
  }

  it('给了 key 时，中间插入一步复用同一步骤的 DOM 节点', () => {
    const { rerender, container } = render(
      <SoSteps items={[{ key: 'a', title: '甲' }, { key: 'b', title: '乙' }]} />
    );
    const [firstA, firstB] = listOf(container);

    rerender(
      <SoSteps items={[{ key: 'c', title: '丙' }, { key: 'a', title: '甲' }, { key: 'b', title: '乙' }]} />
    );
    const next = listOf(container);

    expect(next).toHaveLength(3);
    expect(next[1]).toBe(firstA);
    expect(next[2]).toBe(firstB);
    expect(next[0]).not.toBe(firstA);
    expect(next[0]).toHaveTextContent('丙');
  });

  it('缺省 key 时回落下标（旧行为保持）', () => {
    const { rerender, container } = render(<SoSteps items={[{ title: '甲' }, { title: '乙' }]} />);
    const [firstA] = listOf(container);

    rerender(<SoSteps items={[{ title: '丙' }, { title: '甲' }, { title: '乙' }]} />);
    const next = listOf(container);

    expect(next[0]).toBe(firstA);
    expect(next[0]).toHaveTextContent('丙');
  });
});
