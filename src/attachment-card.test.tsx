import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider, SoAttachmentCard, enUS } from './index.js';

describe('SoAttachmentCard', () => {
  it('draws the image branch with the name as alt and title, and takes the given bytes', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <SoAttachmentCard
        rootRef={ref}
        name="screenshot.png"
        src="blob:shot"
        bytes={1536000}
        className="own-card"
        data-testid="card"
      />
    );
    const card = screen.getByTestId('card');
    expect(ref.current).toBe(card);
    expect(card).toHaveClass('so-attachment-card', 'own-card');
    expect(card).toHaveAttribute('title', 'screenshot.png');
    // 卡尺已改成可传参面（`mediaSize`），这里钉的是它的另一半：**未传时组件不下 `style`**，
    // 64×64 由样式表 `var(--so-attachment-card-w, 64px)` 兜底。写成无条件内联会让我们的自定义
    // 属性稳压消费者的 class / `partStyle`（G0-3 的次序约定），所以「不传就没有内联」是契约，
    // 不是偶然——改前这条注释写的是「尺寸口径不在 JS 里另写一套」，那时无条件不写才成立。
    expect(card.getAttribute('style')).toBeNull();
    expect(card.style.getPropertyValue('--so-attachment-card-w')).toBe('');
    expect(card.style.getPropertyValue('--so-attachment-card-h')).toBe('');
    const img = container.querySelector('.so-attachment-card__img') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe('blob:shot');
    expect(img).toHaveAttribute('alt', 'screenshot.png');
    // 图态不显示体积；文件态那一行才用得上。
    expect(container.querySelector('.so-attachment-card__bytes')).toBeNull();
  });

  it('falls back to extension + bytes for a non-image and keeps the paperclip glyph', () => {
    const { container } = render(
      <SoAttachmentCard name="巡检报告.pdf" kind="file" bytes={1536000} />
    );
    expect(container.querySelector('img')).toBeNull();
    const fallback = container.querySelector('.so-attachment-card__fallback');
    expect(fallback).not.toBeNull();
    expect(fallback!.querySelector('svg.lucide-paperclip')).not.toBeNull();
    expect(container.querySelector('.so-attachment-card__ext')).toHaveTextContent('PDF');
    expect(container.querySelector('.so-attachment-card__bytes')).toHaveTextContent('1.5 MB');
    // 没有 onPreview 就没有可点的图区，也没有浮层——放大预览归消费者。
    expect(container.querySelector('.so-attachment-card__preview')).toBeNull();
    expect(document.body.querySelectorAll('.so-modal, .so-overlay')).toHaveLength(0);
  });

  it('degrades a broken image to the fallback block instead of a torn icon', () => {
    const { container } = render(<SoAttachmentCard name="shot.png" src="blob:gone" />);
    const img = container.querySelector('.so-attachment-card__img') as HTMLImageElement;
    fireEvent.error(img);
    expect(container.querySelector('.so-attachment-card__img')).toBeNull();
    expect(container.querySelector('.so-attachment-card__fallback')).not.toBeNull();
    expect(container.querySelector('.so-attachment-card__ext')).toHaveTextContent('PNG');
  });

  it('keeps the extension rule honest for dotted and dotless names', () => {
    const cases: Array<[string, string | null]> = [
      ['archive.tar.gz', 'GZ'],
      ['README', null],
      ['notes.', null],
      ['weird.longextension', null]
    ];
    for (const [name, expected] of cases) {
      const { container, unmount } = render(<SoAttachmentCard name={name} kind="file" />);
      const ext = container.querySelector('.so-attachment-card__ext');
      expect(ext?.textContent ?? null, name).toBe(expected);
      unmount();
    }
  });

  it('speaks the upload state: busy spinner for uploading, danger glyph for error', () => {
    const { container, rerender } = render(
      <SoAttachmentCard name="big.zip" kind="file" status="uploading" />
    );
    const card = container.querySelector('.so-attachment-card') as HTMLElement;
    expect(card).toHaveClass('so-attachment-card--uploading');
    expect(card).toHaveAttribute('aria-busy', 'true');
    expect(card.querySelector('.so-spinner')).not.toBeNull();
    expect(screen.getByText('上传中')).toBeInTheDocument();

    rerender(<SoAttachmentCard name="big.zip" kind="file" status="error" />);
    expect(card).not.toHaveAttribute('aria-busy');
    expect(card).toHaveClass('so-attachment-card--error');
    expect(card.querySelector('.so-attachment-card__status svg.lucide-circle-alert')).not.toBeNull();
    expect(screen.getByText('上传失败')).toBeInTheDocument();
    expect(card.querySelector('.so-spinner')).toBeNull();
  });

  it('renders the remove control only with a handler, and names it after the file', () => {
    const onRemove = vi.fn();
    const { rerender } = render(<SoAttachmentCard name="shot.png" src="blob:shot" />);
    expect(screen.queryByRole('button', { name: /移除/ })).toBeNull();

    rerender(<SoAttachmentCard name="shot.png" src="blob:shot" onRemove={onRemove} />);
    const remove = screen.getByRole('button', { name: '移除 shot.png' });
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);

    rerender(
      <LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>
        <SoAttachmentCard name="shot.png" onRemove={onRemove} />
      </LocaleProvider>
    );
    expect(screen.getByRole('button', { name: 'Remove shot.png' })).toBeInTheDocument();
  });

  it('makes the media clickable as a real button when onPreview is given', () => {
    const onPreview = vi.fn();
    const { container } = render(
      <SoAttachmentCard name="shot.png" src="blob:shot" onPreview={onPreview} />
    );
    const preview = screen.getByRole('button', { name: 'shot.png' });
    expect(preview).toHaveClass('so-attachment-card__preview');
    expect(preview.querySelector('.so-attachment-card__img')).not.toBeNull();
    fireEvent.click(preview);
    expect(onPreview).toHaveBeenCalledTimes(1);
    // 点了不弹东西：库里没有预览浮层。
    expect(container.querySelector('.so-modal')).toBeNull();
    expect(document.body.querySelectorAll('.so-modal-overlay')).toHaveLength(0);
  });

  it('lets consumer children replace the media area and spreads the rest', () => {
    const { container } = render(
      <SoAttachmentCard name="shot.png" data-owner="composer" aria-label="附件一">
        <img alt="" src="own.png" />
      </SoAttachmentCard>
    );
    const img = container.querySelector('.so-attachment-card__img');
    expect(img).toBeNull();
    expect(container.querySelector('.so-attachment-card__fallback')).toBeNull();
    expect(container.querySelector('img[alt=""]')).toHaveAttribute('src', 'own.png');
    const card = container.querySelector('.so-attachment-card') as HTMLElement;
    expect(card).toHaveAttribute('data-owner', 'composer');
    expect(card).toHaveAttribute('aria-label', '附件一');
  });

  it('lets children win when src is also given (collision state)', () => {
    // 上面那条只覆盖了「没有 src」的一半；`SoChatComposer` 是同时传 `src` 与 `preview` 的，
    // 先前 `showImage` 分支在前，children 被静默丢掉，而四处文档写的是「写进去即替换媒体区」。
    const { container } = render(
      <SoAttachmentCard name="shot.png" src="blob:shot">
        <img alt="" src="own.png" />
      </SoAttachmentCard>
    );
    expect(container.querySelector('.so-attachment-card__img')).toBeNull();
    expect(container.querySelector('img[alt=""]')).toHaveAttribute('src', 'own.png');
    // 卡自己的名字与移除钮不受影响——插槽只换媒体区。
    expect(container.querySelector('.so-attachment-card__media img')).not.toBeNull();
  });

  it('keeps the documented 64×64 default in the stylesheet (text lock)', () => {
    // 卡尺此前只写在注释与文档里，没有机检：改宽改高不会让任何测试变红。默认值住在样式表的
    // `var()` 兜底里（JS 只在 `mediaSize` 合法时才下自定义属性），所以这条读的是 fallback 字面。
    const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const rule = /\.so-attachment-card \{[^}]*\}/.exec(css)?.[0] ?? '';
    expect(rule).toContain('width: var(--so-attachment-card-w, 64px);');
    expect(rule).toContain('height: var(--so-attachment-card-h, 64px);');
    // 附件排是 flex row，缺了这条卡片会被挤扁（图一那排不换行也不缩宽）。
    expect(rule).toContain('flex: 0 0 auto;');
    // 触控带下限对齐同块的 `.so-tag__close::before`（伪元素吃的是 16px 填充盒，-14px 才是 44×44；
    // -12px 实测 40×40，浏览器 `getComputedStyle(el,'::before')` 读过），但四个方向不再等值：等边
    // -14px 会把 26×26 压在缩略图上，而 coarse 档 ✕ 常显 ⇒ 点图删件（DEF-1）。多出来的 28px 全给
    // 右（同排后继卡后画在上，只被吃到圆角 1 格；换行时改吃上一行的斜角卡，总量不变），纵向 14/14。
    const pad = /\.so-attachment-card__remove::before \{[^}]*\}/.exec(css)?.[0] ?? '';
    expect(pad).toContain('inset: -14px -28px -14px 0;');
    // 下限的算法侧：宽 = 16 + 0 + 28，高 = 16 + 14 + 14。等边形制写回即红（本规则的注释里
    // 出现过裸 `-14px` / `-12px` 字样，所以否定锁只咬完整的声明形制）。
    expect(pad).not.toContain('inset: -14px;');
    // 展示行跟着字节字段改名：卡尺占掉 `size` 之后 `__size` 是歧义词。
    expect(/\.so-attachment-card__size \{/.test(css)).toBe(false);
    const byteRule = /\.so-attachment-card__bytes \{[^}]*\}/.exec(css)?.[0] ?? '';
    expect(byteRule).toContain('font-size: 10px;');
  });

  it('pairs the ✕ visibility with hit-testing in both pointer regimes (text lock)', () => {
    // DEF-2：fine 档默认态 ✕ `opacity: 0` 却照旧吃命中，14×14 落在图上、点即不可撤销地删件。
    // jsdom 读不到未注入的样式表，命中区结论只能由浏览器腿给；这条钉的是「成对写」的形制——
    // 三处可见性声明各带一个 `pointer-events`，漏任何一处都会红。
    const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const standalone = Array.from(
      css.matchAll(/^\s*\.so-attachment-card__remove \{([^}]*)\}/gm)
    ).map((m) => m[1]);
    // 恰好两条独立规则：基础（隐藏）与 coarse 块（常显）。新增第三条就该来复核这笔账。
    expect(standalone.length).toBe(2);
    expect(standalone[0]).toContain('opacity: 0;');
    expect(standalone[0]).toContain('pointer-events: none;');
    expect(standalone[1]).toContain('opacity: 1;');
    expect(standalone[1]).toContain('pointer-events: auto;');
    // 可见态那一组（hover / focus-within）：只翻 opacity 的话，fine 档 hover 之后仍然按不动。
    const shownBody =
      /\.so-attachment-card:focus-within \.so-attachment-card__remove \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(shownBody).toContain('opacity: 1;');
    expect(shownBody).toContain('pointer-events: auto;');
  });

  it('passes the media box through custom properties (square value or width/height pair)', () => {
    // jsdom 读不到未注入的样式表，所以行为锁只钉「属性有没有按值落到根节点」；样式表那一半
    // 由上面那条文本锁负责。两条通道各自的形制：单值＝等边方形，成对＝宽×高。
    const square = render(<SoAttachmentCard name="shot.png" mediaSize={48} />).container
      .firstElementChild as HTMLElement;
    expect(square.style.getPropertyValue('--so-attachment-card-w')).toBe('48px');
    expect(square.style.getPropertyValue('--so-attachment-card-h')).toBe('48px');

    const pair = render(<SoAttachmentCard name="shot.png" mediaSize={[120, 80]} />).container
      .firstElementChild as HTMLElement;
    expect(pair.style.getPropertyValue('--so-attachment-card-w')).toBe('120px');
    expect(pair.style.getPropertyValue('--so-attachment-card-h')).toBe('80px');

    // 消费者自带的 style 与这两个键合并，谁也不覆盖对方的其它键。
    const merged = render(<SoAttachmentCard name="shot.png" mediaSize={40} style={{ marginLeft: 4 }} />)
      .container.firstElementChild as HTMLElement;
    expect(merged.style.getPropertyValue('--so-attachment-card-w')).toBe('40px');
    expect(merged.style.marginLeft).toBe('4px');

    const plain = render(<SoAttachmentCard name="shot.png" style={{ marginLeft: 6 }} />).container
      .firstElementChild as HTMLElement;
    expect(plain.style.marginLeft).toBe('6px');
    expect(plain.style.getPropertyValue('--so-attachment-card-w')).toBe('');
  });

  it('treats a malformed mediaSize as "not given" rather than clamping it', () => {
    // 非法形制＝按未传处理（根节点不带内联），不是夹到某个值：夹取会让消费者以为自己的尺寸
    // 生效了，而「未传」回到文档写明的 64×64，是一条可预期的回落。
    const leaked: string[] = [];

    for (const bad of [0, -24, Number.NaN, Number.POSITIVE_INFINITY, [96], [96, 0], [96, -1], ['64px', 64]]) {
      const el = render(<SoAttachmentCard name="shot.png" mediaSize={bad as never} />).container
        .firstElementChild as HTMLElement;
      if (el.getAttribute('style') !== null) leaked.push(`${JSON.stringify(bad)} => ${el.getAttribute('style')}`);
    }

    expect(leaked).toEqual([]);
  });
});
