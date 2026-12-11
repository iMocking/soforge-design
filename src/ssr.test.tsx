// @vitest-environment node
import { renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import * as library from './index.js';
import {
  LocaleProvider,
  ThemeProvider,
  UiAlert,
  UiAvatar,
  UiBadge,
  UiBreadcrumb,
  UiButton,
  UiCard,
  UiCheckbox,
  UiCheckboxGroup,
  UiCollapse,
  UiDatePicker,
  UiDescriptions,
  UiDivider,
  UiDrawer,
  UiDropdown,
  UiEmpty,
  UiField,
  UiInput,
  UiMenu,
  UiMessageHost,
  UiMobileNav,
  UiModal,
  UiPagination,
  UiPopconfirm,
  UiProgress,
  UiRadio,
  UiRadioGroup,
  UiResult,
  UiSegmented,
  UiSelect,
  UiSkeleton,
  UiSpace,
  UiSpin,
  UiSteps,
  UiSwitch,
  UiTable,
  UiTabs,
  UiTag,
  UiTextarea,
  UiTimeline,
  UiTooltip
} from './index.js';
import { message } from './components/UiMessageHost.js';

describe('server rendering', () => {
  it('renders the theme and a component without browser globals', () => {
    const html = renderToString(
      <ThemeProvider defaultTheme="ironcore">
        <UiButton variant="primary">保存</UiButton>
      </ThemeProvider>
    );

    expect(html).toContain('保存');
    expect(html).toContain('ui-button--primary');
  });

  it('keeps the message server snapshot empty and safe', () => {
    expect(() => message.info('server-only')).not.toThrow();
    const html = renderToString(<div />);
    expect(html).toBe('<div></div>');
  });
});

/**
 * P1-16: the README promises SSR for the whole surface, so every public component is
 * rendered once on the server with the smallest legal props. Portal-backed overlays only
 * produce their trigger (or nothing) server-side, so these cases assert "does not throw and
 * returns a string" — never panel content.
 */
const trigger = <UiButton>触发</UiButton>;

const smokeCases: Array<readonly [string, ReactNode]> = [
  ['UiButton', <UiButton variant="primary">保存</UiButton>],
  ['UiField', <UiField label="资产类型"><UiInput /></UiField>],
  ['UiInput', <UiInput defaultValue="轨道维修站" />],
  ['UiTextarea', <UiTextarea defaultValue="备注" />],
  ['UiSelect', <UiSelect options={[{ label: '场景', value: 'scene' }]} />],
  ['UiCheckbox', <UiCheckbox label="自动巡检" />],
  ['UiCheckboxGroup', <UiCheckboxGroup options={[{ label: '轨道', value: 'orbit' }]} />],
  ['UiRadio', <UiRadio label="单选" />],
  ['UiRadioGroup', <UiRadioGroup options={[{ label: '是', value: 'yes' }]} />],
  ['UiSwitch', <UiSwitch label="告警开关" />],
  ['UiDatePicker', <UiDatePicker />],
  ['UiTabs', <UiTabs items={[{ key: 'overview', title: '概览' }]} />],
  ['UiSteps', <UiSteps items={[{ title: '准备' }, { title: '执行' }]} />],
  ['UiDropdown', <UiDropdown items={[{ key: 'rename', label: '重命名' }]}>{trigger}</UiDropdown>],
  ['UiMenu', <UiMenu items={[{ key: 'assets', label: '资产' }]} />],
  ['UiPopconfirm', <UiPopconfirm title="确认删除？">{trigger}</UiPopconfirm>],
  ['UiSegmented', <UiSegmented options={[{ label: '列表', value: 'list' }]} />],
  ['UiTag', <UiTag tone="info">运行中</UiTag>],
  ['UiSpin', <UiSpin />],
  ['UiPagination', <UiPagination total={120} />],
  [
    'UiTable',
    <UiTable
      columns={[{ key: 'name', title: '名称' }]}
      data={[{ name: '轨道维修站' }]}
      rowKey="name"
    />
  ],
  ['UiModal', <UiModal title="标题">内容</UiModal>],
  ['UiDrawer', <UiDrawer title="标题">内容</UiDrawer>],
  ['UiMessageHost', <UiMessageHost />],
  ['UiCard', <UiCard title="资产">内容</UiCard>],
  ['UiProgress', <UiProgress percent={40} />],
  ['UiEmpty', <UiEmpty preset="data" />],
  ['UiSkeleton', <UiSkeleton lines={2} />],
  ['UiTooltip', <UiTooltip content="提示">{trigger}</UiTooltip>],
  ['UiAlert', <UiAlert title="提示" description="内容" />],
  [
    'UiMobileNav',
    <UiMobileNav items={[{ key: 'home', label: '首页', icon: <UiBadge dot>{trigger}</UiBadge> }]} />
  ],
  ['UiBreadcrumb', <UiBreadcrumb items={[{ key: 'home', title: '首页' }]} />],
  [
    'UiDescriptions',
    <UiDescriptions items={[{ key: 'name', label: '名称', children: '轨道站' }]} />
  ],
  ['UiTimeline', <UiTimeline items={[{ key: 'first', title: '第一步' }]} />],
  ['UiCollapse', <UiCollapse items={[{ key: 'a', title: '标题 A', children: '内容 A' }]} />],
  ['UiAvatar', <UiAvatar fallback="SM" />],
  ['UiBadge', <UiBadge count={3}>{trigger}</UiBadge>],
  ['UiDivider', <UiDivider />],
  ['UiSpace', <UiSpace>{<UiButton>甲</UiButton>}{<UiButton>乙</UiButton>}</UiSpace>],
  ['UiResult', <UiResult status="success" title="操作成功" />]
];

/** Closed overlays and the message host have no server markup at all (`Portal` returns null). */
const EMPTY_ON_SERVER = new Set(['UiModal', 'UiDrawer', 'UiMessageHost']);

describe.each(smokeCases)('server-renders %s', (name, element) => {
  it('returns a string without touching browser globals', () => {
    let html: string | undefined;
    expect(() => {
      html = renderToString(<ThemeProvider>{element}</ThemeProvider>);
    }).not.toThrow();
    expect(typeof html).toBe('string');

    if (name && EMPTY_ON_SERVER.has(name)) {
      // these three are portal-only: `Portal` bails out on the server, so nothing is emitted
      expect(html).toHaveLength(0);
    } else {
      expect((html ?? '').length).toBeGreaterThan(0);
      expect(html).toContain('ui-');
    }
  });
});

describe('server rendering surface coverage', () => {
  it('smoke-covers every exported Ui component', () => {
    const exported = Object.keys(library).filter((name) => /^Ui[A-Z]/.test(name));
    const covered = new Set(smokeCases.map(([name]) => name));
    expect(exported.filter((name) => !covered.has(name))).toEqual([]);
    expect(covered.size).toBe(40);
  });

  it('keeps locale context usable without a DOM', () => {
    expect(() =>
      renderToString(
        <LocaleProvider>
          <UiEmpty preset="search" />
        </LocaleProvider>
      )
    ).not.toThrow();
  });

  it('leaves the document element untouched while rendering on the server', () => {
    // the file-level `@vitest-environment node` pragma is what makes this a real SSR run
    expect(typeof document).toBe('undefined');

    const bare = renderToString(<UiCard title="资产">内容</UiCard>);
    const html = renderToString(
      <ThemeProvider defaultTheme="daylight" defaultMode="light">
        <UiCard title="资产">内容</UiCard>
      </ThemeProvider>
    );

    // ThemeProvider writes `data-theme-*` and the inline `color-scheme` only inside effects,
    // which never run during renderToString, so it contributes no markup at all.
    expect(bare).toContain('ui-card');
    expect(html).toBe(bare);
    expect(html).not.toMatch(/data-theme-(style|mode)/);
    expect(html).not.toMatch(/data-ui-theme/);
    expect(html).not.toMatch(/color-scheme/);
    expect(html).not.toMatch(/<html/i);
  });
});
