import { readFileSync } from 'node:fs';
import type { ReactElement } from 'react';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SoDatePicker,
  SoDrawer,
  SoDropdown,
  SoModal,
  SoPopconfirm,
  SoSelect,
  SoTooltip
} from './index.js';

/**
 * §3 G0-4 的守卫：浮层的挂载容器、滚动锁、层叠基准三处注入口。
 *
 * 断言都取「把实现改坏就会红」的形状：
 * - 容器：看节点的 `parentElement`，不看 `document.body` 里还有没有——Portal 回落时 body 里
 *   永远找得到，那种断言恒绿。
 * - 滚动锁：改前 `acquireOverlay()` 无条件锁 body，`lockScroll={false}` 若只是被忽略就红在这里。
 * - 递增序：改前遮罩写的是行内 `z-index: 81`；现在必须是 `--so-overlay-step`，否则 CSS 侧的
 *   `calc(var(--so-z-modal) + …)` 取不到序，改 token 依旧无效（G2-3 记的双源）。
 */

function host() {
  const node = document.createElement('div');
  node.setAttribute('data-testid', 'host');
  document.body.appendChild(node);
  return node;
}

afterEach(() => {
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
  Reflect.deleteProperty(document.documentElement, 'clientWidth');
  document.querySelectorAll('[data-testid="host"]').forEach((node) => node.remove());
});

describe('container 注入口', () => {
  it('SoModal 的遮罩落在给定容器内，而不是 document.body', () => {
    const node = host();
    render(
      <SoModal open container={node} title="确认">
        弹窗内容
      </SoModal>
    );
    const overlay = node.querySelector<HTMLElement>('.so-modal-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay!.parentElement).toBe(node);
  });

  it('容器可以是求值函数，在挂载时才求值', () => {
    const node = host();
    const getContainer = vi.fn(() => node);
    render(
      <SoDropdown items={[{ key: 'a', label: 'A' }]} container={getContainer} open>
        <span>触发</span>
      </SoDropdown>
    );
    expect(getContainer).toHaveBeenCalled();
    expect(node.querySelector('.so-dropdown__menu')).not.toBeNull();
  });

  it('函数返回空值时回落 document.body', () => {
    render(
      <SoTooltip content="提示" container={() => undefined} open>
        <span>触发</span>
      </SoTooltip>
    );
    expect(document.body.querySelector('.so-tooltip')).not.toBeNull();
  });

  const anchored: Array<[string, (node: HTMLElement) => ReactElement]> = [
    ['SoSelect', (node) => <SoSelect options={[{ label: 'A', value: 'a' }]} container={node} open />],
    [
      'SoDatePicker',
      (node) => <SoDatePicker defaultValue={null} container={node} open valueType="timestamp" />
    ],
    [
      'SoPopconfirm',
      (node) => (
        <SoPopconfirm title="确认" container={node} open>
          <button type="button">触发</button>
        </SoPopconfirm>
      )
    ],
    [
      'SoDrawer',
      (node) => (
        <SoDrawer open container={node} title="抽屉">
          内容
        </SoDrawer>
      )
    ]
  ];

  it.each(anchored)('%s 的面板落在容器内', (_name, build) => {
    const node = host();
    render(build(node));
    expect(node.firstElementChild).not.toBeNull();
  });
});

describe('lockScroll 与滚动条补偿', () => {
  it('默认锁 body 滚动并在卸载后还原调用方原值', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = render(
      <SoModal open title="确认">
        内容
      </SoModal>
    );
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('lockScroll={false} 不碰宿主', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = render(
      <SoModal open lockScroll={false} title="确认">
        内容
      </SoModal>
    );
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.paddingRight).toBe('');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('按实测滚动条宽度补右内边距，释放时撤掉', () => {
    // jsdom 无布局，clientWidth 恒为 0，直接相减得到的是整个视口宽——这里打桩成 17px 滚动条。
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      get: () => window.innerWidth - 17
    });
    const { unmount } = render(
      <SoModal open title="确认">
        内容
      </SoModal>
    );
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('17px');
    unmount();
    expect(document.body.style.paddingRight).toBe('');
  });

  it('已有的宿主右内边距是累加而不是覆盖', () => {
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      get: () => window.innerWidth - 12
    });
    document.body.style.paddingRight = '30px';
    const { unmount } = render(
      <SoModal open title="确认">
        内容
      </SoModal>
    );
    expect(document.body.style.paddingRight).toBe('42px');
    unmount();
    // 释放要还原宿主自己的值，不是抹成 0。
    expect(document.body.style.paddingRight).toBe('30px');
  });

  it('无布局环境下的不可信读数不加内边距', () => {
    expect(document.documentElement.clientWidth).toBe(0);
    const { unmount } = render(
      <SoModal open title="确认">
        内容
      </SoModal>
    );
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.paddingRight).toBe('');
    unmount();
  });

  it('两层浮层在全部关闭后才解锁', () => {
    const outer = render(
      <SoModal open title="外层">
        内容
      </SoModal>
    );
    const inner = render(
      <SoDrawer open title="内层">
        内容
      </SoDrawer>
    );
    expect(document.body.style.overflow).toBe('hidden');
    inner.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    outer.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('不锁滚动的那层关闭时不会替上一层解锁', () => {
    const outer = render(
      <SoModal open title="外层">
        内容
      </SoModal>
    );
    const inner = render(
      <SoDrawer open lockScroll={false} title="内层">
        内容
      </SoDrawer>
    );
    inner.unmount();
    expect(document.body.style.overflow).toBe('hidden');
    outer.unmount();
    expect(document.body.style.overflow).toBe('');
  });
});

describe('层叠基准单一来源', () => {
  it('遮罩交出去的是递增序，行内不再写死 z-index', () => {
    const { unmount } = render(
      <SoModal open title="确认">
        内容
      </SoModal>
    );
    const overlay = document.querySelector<HTMLElement>('.so-modal-overlay');
    expect(overlay).not.toBeNull();
    expect(overlay!.style.zIndex).toBe('');
    expect(overlay!.style.getPropertyValue('--so-overlay-step')).toBe('1');
    unmount();
  });

  it('后打开的那层递增序更大', () => {
    const first = render(
      <SoModal open title="第一层">
        内容
      </SoModal>
    );
    const second = render(
      <SoDrawer open title="第二层">
        内容
      </SoDrawer>
    );
    const steps = Array.from(
      document.querySelectorAll<HTMLElement>('.so-modal-overlay, .so-drawer-overlay')
    ).map((node) => node.style.getPropertyValue('--so-overlay-step'));
    expect(steps).toEqual(['1', '2']);
    second.unmount();
    first.unmount();
  });

  it('传 zIndex 时以内联值覆盖，且不再输出递增序', () => {
    const { unmount } = render(
      <SoModal open zIndex={1200} title="确认">
        内容
      </SoModal>
    );
    const overlay = document.querySelector<HTMLElement>('.so-modal-overlay');
    expect(overlay!.style.zIndex).toBe('1200');
    expect(overlay!.style.getPropertyValue('--so-overlay-step')).toBe('');
    unmount();
  });

  it('styles.css 里遮罩的层叠基准来自 token 并叠加递增序', () => {
    // 注释里也写了同一条声明，先剥块注释再取规则体，否则改坏了仍能读到注释而假绿。
    const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8').replace(
      /\/\*[\s\S]*?\*\//g,
      ''
    );
    const rule = css
      .split('}')
      .find((block) => block.includes('.so-modal-overlay') && block.includes('z-index'));
    expect(rule).toBeDefined();
    expect(rule!.replace(/\s+/g, ' ')).toContain(
      'z-index: calc(var(--so-z-modal) + var(--so-overlay-step, 0))'
    );
    // 双源的形状：CSS 里不该再有一条裸 `z-index: var(--so-z-modal)` 与 JS 的行内值并存。
    expect(css.match(/z-index:\s*var\(--so-z-modal\)\s*;/g)).toBeNull();
  });

  it('overlay.ts 里不再存在第二个层叠基准常量', () => {
    const overlayModule = readFileSync(resolve(process.cwd(), 'src/overlay.ts'), 'utf8');
    expect(overlayModule).not.toMatch(/OVERLAY_Z_INDEX/);
    expect(overlayModule).not.toMatch(/zIndex:\s*8\d\b/);
  });
});
