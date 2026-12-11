// @vitest-environment node
import { renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import * as library from './index.js';
import {
  LocaleProvider,
  ThemeProvider,
  SoAlert,
  SoAvatar,
  SoBadge,
  SoBreadcrumb,
  SoButton,
  SoCard,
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
  SoPagination,
  SoPopconfirm,
  SoProgress,
  SoRadio,
  SoRadioGroup,
  SoResult,
  SoSegmented,
  SoSelect,
  SoSkeleton,
  SoSpace,
  SoSpin,
  SoSteps,
  SoSwitch,
  SoTable,
  SoTabs,
  SoTag,
  SoTextarea,
  SoTimeline,
  SoTooltip
} from './index.js';
import { message } from './components/SoMessageHost.js';

describe('server rendering', () => {
  it('renders the theme and a component without browser globals', () => {
    const html = renderToString(
      <ThemeProvider defaultTheme="ironcore">
        <SoButton variant="primary">保存</SoButton>
      </ThemeProvider>
    );

    expect(html).toContain('保存');
    expect(html).toContain('so-button--primary');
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
const trigger = <SoButton>触发</SoButton>;

const smokeCases: Array<readonly [string, ReactNode]> = [
  ['SoButton', <SoButton variant="primary">保存</SoButton>],
  ['SoField', <SoField label="资产类型"><SoInput /></SoField>],
  ['SoInput', <SoInput defaultValue="轨道维修站" />],
  ['SoTextarea', <SoTextarea defaultValue="备注" />],
  ['SoSelect', <SoSelect options={[{ label: '场景', value: 'scene' }]} />],
  ['SoCheckbox', <SoCheckbox label="自动巡检" />],
  ['SoCheckboxGroup', <SoCheckboxGroup options={[{ label: '轨道', value: 'orbit' }]} />],
  ['SoRadio', <SoRadio label="单选" />],
  ['SoRadioGroup', <SoRadioGroup options={[{ label: '是', value: 'yes' }]} />],
  ['SoSwitch', <SoSwitch label="告警开关" />],
  ['SoDatePicker', <SoDatePicker />],
  ['SoTabs', <SoTabs items={[{ key: 'overview', title: '概览' }]} />],
  ['SoSteps', <SoSteps items={[{ title: '准备' }, { title: '执行' }]} />],
  ['SoDropdown', <SoDropdown items={[{ key: 'rename', label: '重命名' }]}>{trigger}</SoDropdown>],
  ['SoMenu', <SoMenu items={[{ key: 'assets', label: '资产' }]} />],
  ['SoPopconfirm', <SoPopconfirm title="确认删除？">{trigger}</SoPopconfirm>],
  ['SoSegmented', <SoSegmented options={[{ label: '列表', value: 'list' }]} />],
  ['SoTag', <SoTag tone="info">运行中</SoTag>],
  ['SoSpin', <SoSpin />],
  ['SoPagination', <SoPagination total={120} />],
  [
    'SoTable',
    <SoTable
      columns={[{ key: 'name', title: '名称' }]}
      data={[{ name: '轨道维修站' }]}
      rowKey="name"
    />
  ],
  ['SoModal', <SoModal title="标题">内容</SoModal>],
  ['SoDrawer', <SoDrawer title="标题">内容</SoDrawer>],
  ['SoMessageHost', <SoMessageHost />],
  ['SoCard', <SoCard title="资产">内容</SoCard>],
  ['SoProgress', <SoProgress percent={40} />],
  ['SoEmpty', <SoEmpty preset="data" />],
  ['SoSkeleton', <SoSkeleton lines={2} />],
  ['SoTooltip', <SoTooltip content="提示">{trigger}</SoTooltip>],
  ['SoAlert', <SoAlert title="提示" description="内容" />],
  [
    'SoMobileNav',
    <SoMobileNav items={[{ key: 'home', label: '首页', icon: <SoBadge dot>{trigger}</SoBadge> }]} />
  ],
  ['SoBreadcrumb', <SoBreadcrumb items={[{ key: 'home', title: '首页' }]} />],
  [
    'SoDescriptions',
    <SoDescriptions items={[{ key: 'name', label: '名称', children: '轨道站' }]} />
  ],
  ['SoTimeline', <SoTimeline items={[{ key: 'first', title: '第一步' }]} />],
  ['SoCollapse', <SoCollapse items={[{ key: 'a', title: '标题 A', children: '内容 A' }]} />],
  ['SoAvatar', <SoAvatar fallback="SM" />],
  ['SoBadge', <SoBadge count={3}>{trigger}</SoBadge>],
  ['SoDivider', <SoDivider />],
  ['SoSpace', <SoSpace>{<SoButton>甲</SoButton>}{<SoButton>乙</SoButton>}</SoSpace>],
  ['SoResult', <SoResult status="success" title="操作成功" />]
];

/** Closed overlays and the message host have no server markup at all (`Portal` returns null). */
const EMPTY_ON_SERVER = new Set(['SoModal', 'SoDrawer', 'SoMessageHost']);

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
      expect(html).toContain('so-');
    }
  });
});

describe('server rendering surface coverage', () => {
  it('smoke-covers every exported Ui component', () => {
    const exported = Object.keys(library).filter((name) => /^So[A-Z]/.test(name));
    const covered = new Set(smokeCases.map(([name]) => name));
    expect(exported.filter((name) => !covered.has(name))).toEqual([]);
    expect(covered.size).toBe(40);
  });

  it('keeps locale context usable without a DOM', () => {
    expect(() =>
      renderToString(
        <LocaleProvider>
          <SoEmpty preset="search" />
        </LocaleProvider>
      )
    ).not.toThrow();
  });

  it('leaves the document element untouched while rendering on the server', () => {
    // the file-level `@vitest-environment node` pragma is what makes this a real SSR run
    expect(typeof document).toBe('undefined');

    const bare = renderToString(<SoCard title="资产">内容</SoCard>);
    const html = renderToString(
      <ThemeProvider defaultTheme="daylight" defaultMode="light">
        <SoCard title="资产">内容</SoCard>
      </ThemeProvider>
    );

    // ThemeProvider writes `data-theme-*` and the inline `color-scheme` only inside effects,
    // which never run during renderToString, so it contributes no markup at all.
    expect(bare).toContain('so-card');
    expect(html).toBe(bare);
    expect(html).not.toMatch(/data-theme-(style|mode)/);
    // `/data-so-theme/` alone would be vacuous the moment the attribute is renamed again, so
    // the SSR invariant is stated as "no theme attribute at all", across both prefixes.
    expect(html).not.toMatch(/data-(?:ui|so)-theme/);
    expect(html).not.toMatch(/color-scheme/);
    expect(html).not.toMatch(/<html/i);
  });
});
