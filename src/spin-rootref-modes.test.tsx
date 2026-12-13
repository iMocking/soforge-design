/**
 * 修 D-2：`SoSpin` 的 `rootRef` 必须按**渲染分支**成立，而不是只按组件成立。
 *
 * 验收棒的教训写在 `docs`-外的证据里：仓库原有 `src/root-ref.test.tsx` 是「每组件一例」，只走到默认
 * 分支；`SoSpin` 有三个 return（覆盖 / `spinning === false` 的 null / 独立），覆盖模式那条漏了 `ref`，
 * 于是「All 40 components take rootRef」这句话在该分支上是假的。本文件因此逐分支断言，并把读数打成
 * 一行 JSON（`ROOTREF-MODES {...}`）供取证脚本抓走——**测试自己不写文件**，CI 在 Linux 上也要能跑。
 *
 * 反向注入红证：`D:/tmp/fix1/d2-counterfactual.txt`（把覆盖分支的 `ref={rootRef}` 撤掉 → 本文件红）。
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { SoSpin, type SoSpinProps } from './index.js';

type Reading = Record<string, string>;
const readings: Reading = {};

/** 回调 ref 是一次性的：每个形态都要用全新的闭包，且记录落在哪个元素上。 */
function mountRef(props: SoSpinProps, children?: ReactNode) {
  let got: unknown = 'not-called';
  const rootRef = (node: unknown) => {
    got = node;
  };
  const element =
    children === undefined
      ? render(<SoSpin {...props} rootRef={rootRef} />)
      : render(
          <SoSpin {...props} rootRef={rootRef}>
            {children}
          </SoSpin>
        );
  const describeNode = () =>
    got instanceof Element
      ? `Element ${got.tagName.toLowerCase()}.${String(got.className).split(' ')[0]}`
      : String(got);
  return { read: describeNode, unmount: element.unmount, container: element.container };
}

describe('SoSpin rootRef per render branch', () => {
  it('standalone / wrapped-by-children / overlay prop all hand back the root div', () => {
    const standalone = mountRef({});
    const withChildren = mountRef({}, <span>content</span>);
    const overlayProp = mountRef({ overlay: true });

    readings.standalone = standalone.read();
    readings.withChildren = withChildren.read();
    readings.overlayProp = overlayProp.read();
    readings.overlayRootClass =
      withChildren.container.querySelector('div')?.className ?? 'none';

    // 每条都必须是根 div，且覆盖分支的根就是包着 children 的那一层（不是内部的 .so-spin__overlay）
    expect(readings.standalone).toBe('Element div.so-spin');
    expect(readings.withChildren).toBe('Element div.so-spin');
    expect(readings.overlayProp).toBe('Element div.so-spin');
    expect(readings.overlayRootClass).toContain('so-spin--overlay');
    expect(withChildren.container.textContent).toContain('content');
    expect(
      (withChildren.container.querySelector('div') as HTMLElement).contains(
        withChildren.container.querySelector('span') as Node
      )
    ).toBe(true);

    standalone.unmount();
    withChildren.unmount();
    overlayProp.unmount();
  });

  it('overlay mode keeps the ref even when spinning is off', () => {
    const stopped = mountRef({ spinning: false }, <span>content</span>);
    readings.overlayNotSpinning = stopped.read();
    expect(readings.overlayNotSpinning).toBe('Element div.so-spin');
    stopped.unmount();
  });

  it('the only branch without a root is standalone + spinning=false, which renders null', () => {
    const empty = mountRef({ spinning: false });
    readings.standaloneNotSpinning = empty.read();
    expect(empty.container.innerHTML).toBe('');
    expect(readings.standaloneNotSpinning).toBe('not-called');
    empty.unmount();
  });

  it('publishes the branch reading for the acceptance probe', () => {
    // eslint-disable-next-line no-console
    console.log(`ROOTREF-MODES ${JSON.stringify(readings)}`);
    expect(Object.keys(readings).sort()).toEqual([
      'overlayNotSpinning',
      'overlayProp',
      'overlayRootClass',
      'standalone',
      'standaloneNotSpinning',
      'withChildren'
    ]);
  });
});
