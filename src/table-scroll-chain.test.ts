import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * `.so-table__scroll` 上的滚轮面守卫（2026-12-25 缺陷报告：光标一进表格区域，滚轮就失效）。
 *
 * 成因是一条 CSS：`overscroll-behavior: contain`。`overflow: auto` 的盒子无论内容是否真的溢出
 * 都是滚动容器，而截断只按「这条链上的这个轴」判定，于是 `max-height` 缺省（纵向不可滚）时，
 * 纵向滚轮照样卸在这个盒子上 —— 既不滚表格，也不链回页面。
 *
 * jsdom 没有滚动链，所以这条只能锁样式表文本；反向证据（把声明写回去必须变红）同样按文本形制注入。
 * 行为读数是真实浏览器里 CDP 滚轮事件测的：截断版样式表下光标停在表格上连滚两格，
 * `documentElement.scrollTop` 恒为 0；去掉截断后同一手势 0 → 480。
 */
const SCROLL_RULE = /(?:^|[\s,{}])\.so-table__scroll(?![\w-])\s*\{([^}]*)\}/g;

function scrollRuleBodies(): string[] {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
  // 注释不是声明：本文件自己就在解释这条被禁的声明，留着注释会让守卫永远红。
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...code.matchAll(SCROLL_RULE)].map((match) => match[1]);
}

describe('table scroll wheel surface', () => {
  it('declares the table scroll box exactly once', () => {
    expect(scrollRuleBodies().length, '.so-table__scroll rule count').toBe(1);
  });

  it('never truncates the scroll chain, so the wheel reaches the page over an unbounded table', () => {
    const [body] = scrollRuleBodies();
    expect(body, 'overscroll-behavior on any axis traps the wheel inside the table').not.toMatch(
      /overscroll-behavior/
    );
    // 下限：规则若被整段删掉，上面的 not.toMatch 会恒真。
    expect(body).toMatch(/overflow:\s*auto/);
    expect(body).toMatch(/max-height:\s*var\(--so-table-max-height,\s*none\)/);
  });
});
