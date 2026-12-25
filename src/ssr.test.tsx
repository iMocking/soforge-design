// @vitest-environment node
import { renderToString } from 'react-dom/server';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import * as library from './index.js';
import {
  LocaleProvider,
  ThemeProvider,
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
  SoIconProvider,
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
  SoTextarea,
  SoTimeline,
  SoTooltip,
  SoWorktable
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

  it('resolves injected icons without a DOM', () => {
    // 图标注入不能只在浏览器里成立：`useIcon` 走 context，服务端渲染要给出同一结果。
    const html = renderToString(
      <SoIconProvider icons={{ close: Glyph }}>
        <SoTag closable>标签</SoTag>
      </SoIconProvider>
    );
    expect(html).toContain('data-so-glyph');
    expect(html).not.toContain('<svg');
  });

  it('server-renders a resizable worktable sash, which has no observer and no layout to read', () => {
    // 上面那条 smoke 用例没开 `resizable`，所以「sash 的服务端输出稳定」此前只是推理。
    // 这条把它读出来：effect 在服务端不跑 ⇒ `ResizeObserver` 守卫那条分支给上界（480），
    // 宽度属性是内联的自定义属性，两次 renderToString 必须逐字节相同。
    const tree = (
      <ThemeProvider>
        <SoWorktable resizable header="顶" aside="侧" main="主" defaultAsideWidth={240} />
      </ThemeProvider>
    );
    const html = renderToString(tree);

    expect(html).toContain('role="separator"');
    expect(html).toContain('aria-orientation="vertical"');
    expect(html).toContain('aria-valuemin="180"');
    expect(html).toContain('aria-valuemax="480"');
    expect(html).toContain('aria-valuenow="240"');
    expect(html).toContain('--so-worktable-aside-width:240px');
    // F-3：main 槽是 div，服务端 HTML 里也不该出现第二个 `<main>` 地标。
    expect(html).not.toContain('<main');
    expect(renderToString(tree)).toBe(html);
  });
});

/**
 * P1-16: the README promises SSR for the whole surface, so every public component is
 * rendered once on the server with the smallest legal props. Portal-backed overlays only
 * produce their trigger (or nothing) server-side, so these cases assert "does not throw and
 * returns a string" — never panel content.
 */
const trigger = <SoButton>触发</SoButton>;

/** 假件图标：非 svg，用来证明注入的图标位在服务端也能解析出来。 */
function Glyph({ size }: { size?: number | string }) {
  return <i data-so-glyph="" style={{ fontSize: size }} />;
}

const smokeCases: Array<readonly [string, ReactNode]> = [
  ['SoButton', <SoButton variant="primary">保存</SoButton>],
  ['SoField', <SoField label="资产类型"><SoInput /></SoField>],
  ['SoInput', <SoInput defaultValue="轨道维修站" />],
  ['SoTextarea', <SoTextarea defaultValue="备注" />],
  ['SoAttachmentCard', <SoAttachmentCard name="shot.png" src="shot.png" onRemove={() => {}} />],
  ['SoChatComposer', <SoChatComposer voice />],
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
  [
    'SoModelPicker',
    <SoModelPicker
      options={[{ key: 'deepseek', label: 'DeepSeek-Flash' }]}
      defaultValue="deepseek"
    />
  ],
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
  ['SoSessionStatus', <SoSessionStatus environment="本地" branch="main" percent={40} />],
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
  ['SoResult', <SoResult status="success" title="操作成功" />],
  ['SoWorktable', <SoWorktable header="顶" aside="侧" main="主" />],
  // G1-13：provider 自己也要过一遍服务端渲染——它读的是 context，包住的图标位必须在
  // renderToString 下也能解析（不依赖 useEffect 或 DOM）。
  [
    'SoIconProvider',
    <SoIconProvider icons={{ close: Glyph }}>
      <SoTag closable>标签</SoTag>
    </SoIconProvider>
  ]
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
  it('smoke-covers every exported So component', () => {
    const exported = Object.keys(library).filter((name) => /^So[A-Z]/.test(name));
    const covered = new Set(smokeCases.map(([name]) => name));
    expect(exported.filter((name) => !covered.has(name))).toEqual([]);
    // 46 = 45 个对外组件 + SoIconProvider。这条门数的是「导出的 So* 命名空间都要过一遍 SSR」，
    // 与 README/package.json 里那个「45 a11y-aware components」不是同一口径——后者按
    // scripts/check-package.mjs 的规则排除 `*Provider`（它发布的是 context，不是控件）。
    expect(covered.size).toBe(46);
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
