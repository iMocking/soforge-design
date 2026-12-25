import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SO_ICON_NAMES,
  SoAlert,
  SoBreadcrumb,
  SoChatComposer,
  SoCollapse,
  SoDatePicker,
  SoDrawer,
  SoDropdown,
  SoEmpty,
  SoIconProvider,
  SoInput,
  SoMenu,
  SoMessageHost,
  SoModal,
  SoModelPicker,
  SoPagination,
  SoPopconfirm,
  SoResult,
  SoSelect,
  SoSessionStatus,
  SoSteps,
  SoTable,
  SoTag,
  message,
  resolveIcon,
  setIconRegistry
} from './index.js';
import type { SoIconComponent, SoIconProps } from './index.js';

/**
 * §6 G1-13：图标全局可替换。默认仍是 lucide（依赖没有移除，替换是可选的），
 * 生效链是 `SoIconProvider`（子树）> `setIconRegistry`（全局）> lucide 默认。
 *
 * 这里最要紧的一条是「全站点扫描」：给每个图标位换成一个非 svg 的假件后，文档里不应该
 * 再出现任何 `<svg>`。漏接一个图标位就会红——只测两三个组件是测不出「还有一个文件直接
 * import 了 lucide」的。
 */

const Marker: SoIconComponent = (props: SoIconProps) => (
  <span data-testid="icon-marker" aria-hidden={props['aria-hidden']} />
);

/** 每个图标位都指向可区分的假件，用来证明「没有组件绕过注册表」。 */
const FULL_REGISTRY = Object.fromEntries(
  SO_ICON_NAMES.map((name) => [name, Marker])
);

/** 剥掉注释，只留可执行语句——G0-3 的教训：源码里「提到 lucide」的注释会让 grep 假阳。 */
function codeOnly(file: string) {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

/** src 根 + src/components 下所有非测试源文件。 */
function sourceFiles(): string[] {
  const dirs = [resolve(process.cwd(), 'src'), resolve(process.cwd(), 'src', 'components')];
  return dirs.flatMap((dir) =>
    readdirSync(dir)
      .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
      .map((name) => resolve(dir, name))
  );
}

afterEach(() => {
  setIconRegistry(null);
  message.clear();
});

describe('默认实现', () => {
  it('未注入时图标位渲染 lucide 的 svg', () => {
    const { container } = render(<SoAlert type="success" title="已保存" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute('class') ?? '').toContain('lucide');
    expect(svg!.getAttribute('class') ?? '').toContain('circle-check');
  });

  // 断言的是「能渲染出 lucide 图形」而不是 typeof === 'function'：lucide 的图标是
  // forwardRef 组件，typeof 是 'object'，按 function 断言会假红。
  it('注册表覆盖 30 个图标位，逐个都渲染出 lucide 默认图形', () => {
    expect(SO_ICON_NAMES).toHaveLength(30);
    for (const name of SO_ICON_NAMES) {
      const Icon = resolveIcon(name);
      const { container } = render(<Icon size={16} />);
      const svg = container.querySelector('svg');
      expect(svg, name).not.toBeNull();
      expect(svg!.getAttribute('class') ?? '', name).toContain('lucide');
    }
  });

  it('message 的 success 与 alert 的 success 仍是两个不同图形', () => {
    // HEAD：SoAlert 用 `CircleCheck`，SoMessageHost 用旧名 `CheckCircle`（= lucide 0.468 的
    // `circle-check-big`）。G1-13 不许改默认图形，所以两者各自占一个位。哪天要合并，
    // 这条必须连带红——它是一次可见的默认值变更，要单独拍板。
    const alert = render(<SoAlert type="success" title="已保存" />);
    // 先入队再挂宿主：挂载即读到快照，省去等一次外部 store 的 flush。
    message.success('已保存');
    render(<SoMessageHost />);
    const alertSvg = alert.container.querySelector('svg')!;
    const hostSvg = document.querySelector('svg.so-message__icon')!;
    const alertClass = alertSvg.getAttribute('class') ?? '';
    const hostClass = hostSvg.getAttribute('class') ?? '';
    // lucide 把图标名写进 class，所以图形身份可以按类名断言；innerHTML 不等才证明几何确实不同。
    expect(alertClass).toContain('circle-check');
    expect(alertClass).not.toContain('circle-check-big');
    expect(hostClass).toContain('circle-check-big');
    expect(hostSvg.innerHTML).not.toBe(alertSvg.innerHTML);
  });
});

describe('setIconRegistry 全局替换', () => {
  it('注入后所有组件的图标位都换成假件，文档里不再出现 svg', () => {
    setIconRegistry(FULL_REGISTRY);
    const { container } = render(
      <>
        <SoAlert type="error" title="失败" closable />
        <SoBreadcrumb items={[{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }]} />
        <SoChatComposer voice />
        <SoChatComposer
          onSubmit={() => {}}
          attachments={[{ key: 'a', name: '截图' }]}
          onRemoveAttachment={() => {}}
        />
        <SoCollapse items={[{ key: '1', title: '一', children: '内容' }]} defaultActiveKey={['1']} />
        <SoDatePicker open defaultValue={null} valueType="timestamp" />
        <SoDrawer open title="抽屉">
          内容
        </SoDrawer>
        <SoDropdown items={[{ key: 'a', label: 'A' }]} open value="a">
          <span>触发</span>
        </SoDropdown>
        <SoEmpty />
        <SoInput clearable defaultValue="ab" type="password" />
        <SoMenu items={[{ key: 'g', label: '组', children: [{ key: 'c', label: '子' }] }]} defaultOpenKeys={['g']} />
        <SoMessageHost />
        <SoModal open title="弹窗">
          内容
        </SoModal>
        <SoModelPicker
          open
          defaultValue="m1"
          options={[{ key: 'm1', label: '模型一' }]}
          onManage={() => {}}
        />
        <SoPagination currentPage={2} total={100} pageSize={10} />
        <SoPopconfirm title="确认" open>
          <button type="button">触发</button>
        </SoPopconfirm>
        <SoResult status="404" title="没找到" />
        <SoSelect open defaultValue="a" options={[{ label: 'A', value: 'a' }]} clearable searchable />
        <SoSessionStatus environment="本地" branch="main" percent={40} />
        <SoSteps current={2} items={[{ key: 's1', title: '一步' }, { key: 's2', title: '二步' }]} />
        <SoTable
          columns={[{ key: 'name', title: '名称', sortable: true }]}
          data={[{ name: 'a' }]}
          rowKey="name"
          expandable={{
            expandedRowKeys: ['a'],
            expandedRowRender: () => '详情'
          }}
        />
        <SoTag closable>A</SoTag>
      </>
    );
    expect(container.querySelectorAll('svg')).toHaveLength(0);
    expect(document.querySelectorAll('svg')).toHaveLength(0);
    expect(document.querySelectorAll('[data-testid="icon-marker"]').length).toBeGreaterThan(10);
  });

  it('lucide 的直接 import 只剩注册表；依赖本身仍在（替换是可选的）', () => {
    const importers = sourceFiles()
      .filter((file) => /from ['"]lucide-react['"]/.test(codeOnly(file)))
      .map((file) => file.split(/[\\/]/).slice(-2).join('/'));
    // 组件里再出现一条直接 import，就意味着那个图标位绕过了注册表，注入对它无效。
    expect(importers).toEqual(['src/icon-registry.tsx']);
    const manifest = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')
    ) as { dependencies?: Record<string, string> };
    expect(manifest.dependencies?.['lucide-react']).toBeTruthy();
  });

  it('命令式 message 的图标位同样走注册表', () => {
    setIconRegistry(FULL_REGISTRY);
    message.success('已保存');
    // 宿主整体走 Portal，节点不在 container 子树里，只能按文档查询。
    render(<SoMessageHost />);
    expect(document.querySelectorAll('svg')).toHaveLength(0);
    expect(document.querySelectorAll('[data-testid="icon-marker"]').length).toBeGreaterThan(0);
  });

  it('只覆盖写出的键，其余仍是默认实现', () => {
    setIconRegistry({ close: Marker });
    const { container } = render(<SoAlert type="success" title="已保存" closable />);
    // 状态图标没在表里 → lucide；关闭按钮被换掉 → 假件
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.querySelectorAll('[data-testid="icon-marker"]')).toHaveLength(1);
  });

  it('清空注册表回到 lucide 默认', () => {
    setIconRegistry({ close: Marker });
    const first = render(<SoTag closable>A</SoTag>);
    expect(first.container.querySelectorAll('[data-testid="icon-marker"]')).toHaveLength(1);
    first.unmount();
    setIconRegistry(null);
    const second = render(<SoTag closable>A</SoTag>);
    expect(second.container.querySelectorAll('[data-testid="icon-marker"]')).toHaveLength(0);
    expect(second.container.querySelector('svg')).not.toBeNull();
  });
});

describe('注入契约', () => {
  it('库把 size / aria-hidden 透传给注入的图标组件', () => {
    // SoIconComponent 含类组件，vi.fn 的泛型只收函数，所以直接标注这个假件的签名。
    const spy = vi.fn((props: SoIconProps) => (
      <span data-testid="icon-marker" aria-hidden={props['aria-hidden']} />
    ));
    setIconRegistry({ close: spy });
    const { container } = render(<SoTag closable>A</SoTag>);
    expect(container.querySelectorAll('[data-testid="icon-marker"]')).toHaveLength(1);
    // SoIconProps 是第三方组件必须收得下的形状：库确实把 size / aria-hidden 传了下来。
    const props = spy.mock.calls[spy.mock.calls.length - 1]![0];
    expect(props.size).toBe(12);
    expect(props['aria-hidden']).toBe('true');
  });
});

describe('SoIconProvider 子树替换', () => {
  it('provider 覆盖子树，不影响兄弟节点', () => {
    const { container } = render(
      <>
        <SoIconProvider icons={{ circleCheck: Marker }}>
          <SoAlert type="success" title="子树内" />
        </SoIconProvider>
        <SoAlert type="success" title="子树外" />
      </>
    );
    const markers = container.querySelectorAll('[data-testid="icon-marker"]');
    expect(markers).toHaveLength(1);
    expect(markers[0].closest('.so-alert')).toHaveTextContent('子树内');
    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });

  it('优先于全局注册表，未写的键回落到全局', () => {
    setIconRegistry({ close: Marker });
    const Other: SoIconComponent = () => <span data-testid="other" />;
    const { container } = render(
      <SoIconProvider icons={{ close: Other }}>
        <SoTag closable>A</SoTag>
      </SoIconProvider>
    );
    expect(container.querySelectorAll('[data-testid="other"]')).toHaveLength(1);
    expect(container.querySelectorAll('[data-testid="icon-marker"]')).toHaveLength(0);
  });

  it('嵌套 provider 按键合并，内层胜出', () => {
    const Inner: SoIconComponent = () => <span data-testid="inner" />;
    const { container } = render(
      <SoIconProvider icons={{ close: Marker, check: Marker }}>
        <SoIconProvider icons={{ close: Inner }}>
          <SoTag closable>A</SoTag>
          {/* current=1 才让第 0 步进入 complete 态，`check` 图标位才会出现 */}
          {/* current 是 1 基：第 1 步要 current > 1 才进 complete 态，`check` 图标位才会出现 */}
          <SoSteps current={2} items={[{ key: 's1', title: '一步' }, { key: 's2', title: '二步' }]} />
        </SoIconProvider>
      </SoIconProvider>
    );
    expect(container.querySelectorAll('[data-testid="inner"]')).toHaveLength(1);
    // check 仍走外层
    expect(container.querySelectorAll('[data-testid="icon-marker"]')).toHaveLength(1);
  });
});
