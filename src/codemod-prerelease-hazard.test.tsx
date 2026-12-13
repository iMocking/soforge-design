/**
 * 修「codemod 抢跑于改名」的行为前提：`G1-3-tag-visible`（`visible` → `open`）在 0.3.0 不能被 `--write`，
 * 因为 `SoTag` 今天不认 `open`。实测（`D:/tmp/fix1/d3-ts-leg.txt`）：
 *  · 直接写 `<SoTag open={false}>` 会被 `tsc` 拦住（TS2322），这条是响的；
 *  · 但 `<SoTag {...spread}>` 与 `{...{ open: false }}` 都过类型检查（JSX spread 不触发多余属性检查），
 *    运行时也不生效——`open` 只是顺着 `...rest` 排到 `<span>` 上，显隐仍读 `visible`。JS 消费者、
 *    `allowJs` 不带 `checkJs` 的工程、以及被 spread 包住的写法，拿到的是**照跑照错**的产物。
 * 所以 `scripts/deprecations.mjs` 把它记成 `announced-prerelease`（预演照报、`--write` 拒绝）。0.4.0 真的
 * 加上 `open` 时本文件会变红，逼着改它的人同步台账——那正是我们想要的红。
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { SoTag } from './index.js';

describe('the announced-but-unpublished `open` name is inert on SoTag today', () => {
  it('visible={false} hides the tag (the only spelling that works)', () => {
    const view = render(<SoTag visible={false}>body</SoTag>);
    expect(view.container.textContent).toBe('');
    view.unmount();
  });

  it('open={false} via a spread still renders — the rewrite would break silently, not fail to compile', () => {
    const props = { open: false };
    const view = render(<SoTag {...props}>body</SoTag>);
    expect(view.container.textContent).toBe('body');
    const span = view.container.querySelector('span') as HTMLElement;
    expect(span.className).toContain('so-tag');
    expect(span.getAttribute('visible')).toBeNull();
    view.unmount();
  });

  it('defaultOpen={false} is inert the same way (G1-3-tag-default-visible is prerelease too)', () => {
    const props = { defaultOpen: false };
    const view = render(
      <SoTag {...props} closable onClose={() => {}}>
        body
      </SoTag>
    );
    expect(view.container.textContent).toBe('body');
    view.unmount();
  });
});
