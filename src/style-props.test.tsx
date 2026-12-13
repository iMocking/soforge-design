import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  SoButton,
  SoDatePicker,
  SoInput,
  SoModal,
  SoSelect,
  SoTable
} from './index.js';
import { cx, setClassMerger } from './utils.js';
import type { SoClassMerger } from './utils.js';

/**
 * §3 G0-3 首批：`classNames` / `styles` 两个按部件注入口，加上行内样式入 CSS 的那次搬家。
 *
 * 断言形状都取「把实现改坏就会红」：
 * - 落点：注入的类必须出现在**那一个**节点上（`querySelector` 定位到部件），只看
 *   `container.textContent` 里有没有字符串是不成立的。
 * - 来路：行内样式搬家后，同时断言 ①节点不再有行内值（`getAttribute('style')` 里没有该属性）
 *   与 ②`getComputedStyle` 仍取到该值——只测 ① 的话，把声明整条删掉也是绿的。jsdom 不解析
 *   `var()`，所以取的是 `position` / `padding-right` 这类字面量声明。
 * - 顺序：库内类在前、消费者类在后（同特异性下后者胜），这是注入能生效的前提。
 */

const LAYER_ORDER = /^@layer[\w\s,-]*;$/;
const LAYER_OPEN = /^@layer\s+[\w-]+\s*\{$/;
const LAYER_CLOSE = /^\}\s*\/\*\s*end @layer[\w\s-]*\*\/$/;

/**
 * jsdom 25.0.1 解析不了 `@layer`：一份带层包裹的 `<style>` 会整张被判为
 * "Could not parse CSS stylesheet"，`document.styleSheets[0]` 直接是 null，本文件所有
 * computed style 断言一起变红（实测 6 条）。所以注入前先剥掉层包裹，只留规则本身。
 * 剥完的源码顺序仍是 so-base 在前、so-components 在后，特异性结论与入层前一致；
 * 「层的优先级」本身 jsdom 量不出来，只能在真浏览器里取，见 D:/tmp/layer/probe/。
 */
function stripLayerWrappers(source: string) {
  const kept: string[] = [];
  for (const line of source.split('\n')) {
    const t = line.trim();
    if (LAYER_ORDER.test(t) || LAYER_OPEN.test(t) || LAYER_CLOSE.test(t)) continue;
    kept.push(line);
  }
  return kept.join('\n');
}

const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
const jsdomCss = stripLayerWrappers(css);
const declLines = (source: string) => source.match(/^\s+[-a-zA-Z]+:/gm) ?? [];

beforeAll(() => {
  // jsdom 的 getComputedStyle 会走 `<style>` 里的类选择器，因此把真样式表挂进文档，
  // 「声明确实来自 CSS」就可以按计算值断言，而不是按源码文本断言。
  const style = document.createElement('style');
  style.textContent = jsdomCss;
  document.head.appendChild(style);
});

describe('层包裹对 jsdom 的剥离', () => {
  it('剥完不含 @layer，且没有吃掉任何一条声明', () => {
    const lines = css.split('\n').map((line) => line.trim());
    const count = (re: RegExp) => lines.filter((line) => re.test(line)).length;
    expect(count(LAYER_ORDER), '顺序声明条数').toBe(1);
    expect(count(LAYER_OPEN), '层开始行数').toBe(2);
    expect(count(LAYER_CLOSE), '层结束行数').toBe(2);
    // 注释里会提到 @layer（解释为什么分层），所以判据是「剥掉注释后不再有层构造」。
    expect(jsdomCss.replace(/\/\*[\s\S]*?\*\//g, ''), '剥完仍残留层构造').not.toContain('@layer');
    expect(declLines(jsdomCss).length, '声明条数必须与未剥离的源文件一致').toBe(declLines(css).length);
  });

  it('注入的那张表真的被 jsdom 解析了（否则本文件的计算值断言全是空的）', () => {
    const sheet = Array.from(document.styleSheets).pop();
    expect(sheet, 'jsdom 丢掉了整张样式表').toBeDefined();
    expect(sheet!.cssRules.length).toBeGreaterThan(500);
  });
});

afterEach(() => {
  setClassMerger(null);
});

/** 取节点上那条行内声明：自定义属性与普通属性都走这里。 */
function inlineValue(node: HTMLElement, property: string) {
  return node.style.getPropertyValue(property);
}

describe('classNames 按部件注入', () => {
  it('SoButton 的 root / content / spinner 各自落到对应节点', () => {
    const { container } = render(
      <SoButton loading classNames={{ root: 'b-root', content: 'b-content', spinner: 'b-spin' }}>
        提交
      </SoButton>
    );
    const button = container.querySelector<HTMLElement>('button.so-button');
    const content = container.querySelector<HTMLElement>('.so-button__content');
    const spinner = container.querySelector<HTMLElement>('.so-button__spinner');
    expect(button).not.toBeNull();
    expect(button).toHaveClass('b-root');
    // 注入的是 root，不能顺带污染 content
    expect(content).not.toHaveClass('b-root');
    expect(content).toHaveClass('b-content');
    expect(spinner).toHaveClass('b-spin');
    expect(spinner).toHaveClass('so-spinner');
  });

  it('SoInput 的 control / input / prefix / count 分别注入', () => {
    const { container } = render(
      <SoInput
        clearable
        showCount
        maxLength={4}
        defaultValue="ab"
        prefix="$"
        error="必填"
        classNames={{
          root: 'i-root',
          control: 'i-control',
          input: 'i-input',
          prefix: 'i-prefix',
          count: 'i-count',
          error: 'i-error'
        }}
      />
    );
    expect(container.querySelector('.so-input-wrapper')).toHaveClass('i-root');
    expect(container.querySelector('.so-control')).toHaveClass('i-control');
    expect(container.querySelector('input.so-control__input')).toHaveClass('i-input');
    expect(container.querySelector('.so-control__prefix')).toHaveClass('i-prefix');
    expect(container.querySelector('.so-control__count')).toHaveClass('i-count');
    expect(container.querySelector('.so-field__error')).toHaveClass('i-error');
  });

  it('SoSelect 的 trigger / option / menu 键名沿用 BEM 元素名', () => {
    const { container } = render(
      <SoSelect
        open
        clearable
        defaultValue="a"
        options={[
          { label: 'A', value: 'a' },
          { label: 'B', value: 'b', description: '副文案' }
        ]}
        classNames={{ trigger: 's-trigger', menu: 's-menu', option: 's-option', optionLabel: 's-label' }}
      />
    );
    expect(container.querySelector('.so-select__trigger')).toHaveClass('s-trigger');
    expect(document.querySelector('.so-select__menu')).toHaveClass('s-menu');
    const option = document.querySelector<HTMLElement>('.so-option');
    expect(option).toHaveClass('s-option');
    expect(option!.querySelector('.so-option__label')).toHaveClass('s-label');
    // 面板的 ARIA 结构不因注入而改变
    expect(document.querySelector('.so-select__menu')).toHaveAttribute('role', 'listbox');
  });

  it('SoTable 的 row / cell / headerCell 注入到每一个单元格', () => {
    const { container } = render(
      <SoTable
        columns={[
          { key: 'name', title: '名称' },
          { key: 'role', title: '角色' }
        ]}
        data={[
          { name: 'a', role: 'dev' },
          { name: 'b', role: 'ops' }
        ]}
        rowKey="name"
        classNames={{ root: 't-root', headerCell: 't-th', row: 't-row', cell: 't-cell' }}
      />
    );
    expect(container.querySelector('.so-table')).toHaveClass('t-root');
    expect(container.querySelectorAll('th.so-table__header-cell.t-th')).toHaveLength(2);
    expect(container.querySelectorAll('tr.so-table__row.t-row')).toHaveLength(2);
    expect(container.querySelectorAll('td.so-table__cell.t-cell')).toHaveLength(4);
  });

  it('SoModal 的 overlay 与 root 分开注入，遮罩不是面板', () => {
    render(
      <SoModal
        open
        title="确认"
        description="说明"
        classNames={{ overlay: 'm-overlay', root: 'm-root', body: 'm-body', description: 'm-desc' }}
      >
        弹窗内容
      </SoModal>
    );
    const overlay = document.querySelector<HTMLElement>('.so-modal-overlay');
    const panel = document.querySelector<HTMLElement>('.so-modal');
    expect(overlay).toHaveClass('m-overlay');
    expect(overlay).not.toHaveClass('m-root');
    expect(panel).toHaveClass('m-root');
    expect(panel).not.toHaveClass('m-overlay');
    expect(panel!.querySelector('.so-modal__body')).toHaveClass('m-body');
    expect(panel!.querySelector('.so-modal__description')).toHaveClass('m-desc');
  });
});

describe('styles 按部件注入', () => {
  it('SoInput 的 styles.input 落在 input 元素的行内', () => {
    const { container } = render(
      <SoInput defaultValue="ab" styles={{ input: { letterSpacing: '2px' } }} />
    );
    const input = container.querySelector<HTMLInputElement>('input.so-control__input');
    expect(input!.style.letterSpacing).toBe('2px');
    expect(input!.parentElement!.style.letterSpacing).toBe('');
  });

  it('root 级 style 透传与 styles.root 合并，两者都不丢', () => {
    const { container } = render(
      <SoButton style={{ letterSpacing: '1px' }} styles={{ root: { lineHeight: '3px' } }}>
        提交
      </SoButton>
    );
    const button = container.querySelector<HTMLElement>('button.so-button');
    expect(button!.style.letterSpacing).toBe('1px');
    expect(button!.style.lineHeight).toBe('3px');
  });

  it('styles.menu 与 floating-ui 的定位共存，注入不覆盖坐标', () => {
    render(
      <SoSelect
        open
        options={[{ label: 'A', value: 'a' }]}
        styles={{ menu: { letterSpacing: '4px' } }}
      />
    );
    const menu = document.querySelector<HTMLElement>('.so-select__menu');
    expect(menu!.style.letterSpacing).toBe('4px');
    // 运行时定位仍由库持有：注入只追加声明，不接管坐标
    expect(menu!.getAttribute('style')).toContain('position:');
  });

  it('未注入的部件不产出 style 属性', () => {
    const { container } = render(<SoButton>提交</SoButton>);
    const button = container.querySelector<HTMLElement>('button.so-button');
    expect(button!.hasAttribute('style')).toBe(false);
    expect(container.querySelector<HTMLElement>('.so-button__content')!.hasAttribute('style')).toBe(
      false
    );
  });
});

describe('合并顺序与可注入的 merge', () => {
  it('消费者类排在库内类之后', () => {
    const { container } = render(
      <SoInput className="flex-col" classNames={{ control: 'my-control' }} />
    );
    const wrapper = container.querySelector<HTMLElement>('.so-input-wrapper');
    const control = container.querySelector<HTMLElement>('.so-control');
    const wrapperClasses = wrapper!.className.split(' ');
    const controlClasses = control!.className.split(' ');
    expect(wrapperClasses.indexOf('flex-col')).toBeGreaterThan(
      wrapperClasses.indexOf('so-input-wrapper')
    );
    expect(controlClasses.indexOf('my-control')).toBeGreaterThan(
      controlClasses.indexOf('so-control')
    );
    expect(controlClasses.indexOf('my-control')).toBeGreaterThan(
      controlClasses.indexOf('so-control--default')
    );
  });

  it('setClassMerger 接管同族冲突，注入的函数收到原序值', () => {
    // 假件只做一件事：同一族（`flex-` 前缀）保留最后一个——这正是 tailwind-merge 的职责形状。
    // 它收到的是原序值序列，一个元素可能带多个类，所以自己拆。
    const merger = vi.fn<SoClassMerger>((...values) => {
      const list = values.flatMap((value) => (value ? value.trim().split(/\s+/) : []));
      const flexLast = list.filter((value) => /^flex-/.test(value)).pop();
      const nonFlex = list.filter((value) => !/^flex-/.test(value));
      return [...nonFlex, ...(flexLast ? [flexLast] : [])].join(' ');
    });
    setClassMerger(merger);
    const { container } = render(<SoButton className="flex-row flex-col">flex</SoButton>);
    const classes = container.querySelector<HTMLElement>('button.so-button')!.className.split(' ');
    expect(classes).not.toContain('flex-row');
    expect(classes).toContain('flex-col');
    expect(classes).toContain('so-button');
    expect(merger).toHaveBeenCalled();
    // 注入点拿到的顺序就是库内合并顺序：库内类在前，消费者的 className 排在最后。
    // 取第一次调用（root），后续调用是 content / spinner 的合并。
    const received = merger.mock.calls[0]!.filter((value) => Boolean(value));
    expect(received[0]).toBe('so-button');
    expect(received[received.length - 1]).toBe('flex-row flex-col');
  });

  it('注入后清空即回到朴素 join，默认产物不受影响', () => {
    setClassMerger((...values) => values.filter(Boolean).join('-'));
    const joined = cx('a', false, 'b');
    expect(joined).toBe('a-b');
    setClassMerger(null);
    expect(cx('a', false, 'b')).toBe('a b');
    const { container } = render(<SoButton className="x">flex</SoButton>);
    expect(container.querySelector<HTMLElement>('button.so-button')!.className).toBe(
      'so-button so-button--primary so-button--default x'
    );
  });
});

describe('行内样式已换到来路', () => {
  it('SoSelect 清除按钮的定位来自样式表，节点不再写行内值', () => {
    const { container } = render(
      <SoSelect clearable defaultValue="a" options={[{ label: 'A', value: 'a' }]} />
    );
    const clear = container.querySelector<HTMLElement>('.so-select__clear');
    expect(clear).not.toBeNull();
    expect(inlineValue(clear!, 'position')).toBe('');
    expect(clear!.hasAttribute('style')).toBe(false);
    const computed = getComputedStyle(clear!);
    expect(computed.position).toBe('absolute');
    expect(computed.top).toBe('50%');
    expect(computed.right).toBe('30px');
    // 定位基准也来自样式表（`.so-select__control`）
    const control = container.querySelector<HTMLElement>('.so-select__control');
    expect(getComputedStyle(control!).position).toBe('relative');
    expect(inlineValue(control!, 'position')).toBe('');
  });

  it('有清除按钮时触发器带修饰类，右内边距由样式表给出', () => {
    const withClear = render(
      <SoSelect clearable defaultValue="a" options={[{ label: 'A', value: 'a' }]} />
    );
    const trigger = withClear.container.querySelector<HTMLElement>('.so-select__trigger');
    expect(trigger).toHaveClass('so-select__trigger--clear');
    expect(inlineValue(trigger!, 'padding-right')).toBe('');
    expect(getComputedStyle(trigger!).paddingRight).toBe('38px');
    withClear.unmount();

    const withoutClear = render(
      <SoSelect options={[{ label: 'A', value: 'a' }]} defaultValue="a" />
    );
    expect(withoutClear.container.querySelector('.so-select__trigger')).not.toHaveClass(
      'so-select__trigger--clear'
    );
    expect(getComputedStyle(withoutClear.container.querySelector<HTMLElement>('.so-select__trigger')!).paddingRight).not.toBe(
      '38px'
    );
  });

  it('选项体的 flex 结构来自样式表', () => {
    render(
      <SoSelect
        open
        options={[{ label: 'A', value: 'a', description: '副文案' }]}
        defaultValue="a"
      />
    );
    const body = document.querySelector<HTMLElement>('.so-option__body');
    expect(body).not.toBeNull();
    expect(body!.hasAttribute('style')).toBe(false);
    const computed = getComputedStyle(body!);
    expect(computed.display).toBe('flex');
    expect(computed.flexDirection).toBe('column');
  });

  it('面板与日历的 maxWidth 来自样式表', () => {
    const select = render(
      <SoSelect open options={[{ label: 'A', value: 'a' }]} defaultValue="a" />
    );
    const menu = document.querySelector<HTMLElement>('.so-select__menu');
    expect(inlineValue(menu!, 'max-width')).toBe('');
    expect(getComputedStyle(menu!).maxWidth).toBe('calc(100vw - 16px)');
    // 运行时定位仍在行内，搬家没有把它们一起清掉
    expect(menu!.getAttribute('style')).toContain('position:');
    select.unmount();

    render(<SoDatePicker open defaultValue={null} mode="month" valueType="timestamp" />);
    const calendar = document.querySelector<HTMLElement>('.so-date-picker__calendar');
    expect(calendar).not.toBeNull();
    expect(inlineValue(calendar!, 'max-width')).toBe('');
    expect(getComputedStyle(calendar!).maxWidth).toBe('calc(100vw - 16px)');
    expect(calendar!.getAttribute('style')).toContain('position:');
  });

  it('月视图的列数由修饰类给出，日视图仍是七列', () => {
    const monthView = render(<SoDatePicker open defaultValue={null} mode="month" valueType="timestamp" />);
    const months = document.querySelector<HTMLElement>('.so-date-picker__grid');
    expect(months).toHaveClass('so-date-picker__grid--months');
    expect(inlineValue(months!, 'grid-template-columns')).toBe('');
    expect(getComputedStyle(months!).gridTemplateColumns).toBe('repeat(4, 1fr)');
    monthView.unmount();

    const dayView = render(<SoDatePicker open defaultValue={null} valueType="timestamp" />);
    const days = document.querySelector<HTMLElement>('.so-date-picker__grid');
    expect(days).not.toHaveClass('so-date-picker__grid--months');
    expect(getComputedStyle(days!).gridTemplateColumns).toBe('repeat(7, 1fr)');
    dayView.unmount();
  });

  it('datetime 的时间标签结构来自样式表', () => {
    render(
      <SoDatePicker open defaultValue={null} mode="datetime" valueType="timestamp" />
    );
    const label = document.querySelector<HTMLElement>('label.so-date-picker__time-label');
    expect(label).not.toBeNull();
    expect(label!.hasAttribute('style')).toBe(false);
    const computed = getComputedStyle(label!);
    expect(computed.display).toBe('flex');
    expect(computed.alignItems).toBe('center');
  });
});

describe('注入与既有机制共存', () => {
  it('遮罩注入 classNames.overlay 后仍交递增序', () => {
    const { unmount } = render(
      <SoModal open title="确认" classNames={{ overlay: 'm-overlay' }} styles={{ body: { padding: '1px' } }}>
        内容
      </SoModal>
    );
    const overlay = document.querySelector<HTMLElement>('.so-modal-overlay');
    expect(overlay).toHaveClass('m-overlay');
    expect(overlay!.style.getPropertyValue('--so-overlay-step')).toBe('1');
    expect(overlay!.style.zIndex).toBe('');
    unmount();
  });

  it('styles.overlay 可以补行内值，但不改写递增序', () => {
    const { unmount } = render(
      <SoModal open title="确认" styles={{ overlay: { backdropFilter: 'blur(2px)' } }}>
        内容
      </SoModal>
    );
    const overlay = document.querySelector<HTMLElement>('.so-modal-overlay');
    expect(overlay!.style.backdropFilter).toBe('blur(2px)');
    expect(overlay!.style.getPropertyValue('--so-overlay-step')).toBe('1');
    unmount();
  });

  it('className 与 classNames.root 同时给时两者都保留', () => {
    render(
      <SoModal open title="确认" className="host-modal" classNames={{ root: 'part-modal' }}>
        内容
      </SoModal>
    );
    const panel = document.querySelector<HTMLElement>('.so-modal');
    expect(panel).toHaveClass('host-modal');
    expect(panel).toHaveClass('part-modal');
  });

  it('CSS 侧确实收下了搬来的声明（防整条删除）', () => {
    const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const selector of [
      '.so-select__control',
      '.so-select__trigger--clear',
      '.so-select__clear',
      '.so-select__menu',
      '.so-option__body',
      '.so-date-picker__grid--months',
      '.so-date-picker__time-label'
    ]) {
      expect(body, selector).toContain(`${selector} {`);
    }
    expect(body).toMatch(/\.so-select__clear\s*\{[^}]*position:\s*absolute/);
    expect(body).toMatch(/\.so-select__trigger--clear\s*\{[^}]*padding-right:\s*38px/);
    expect(body).toMatch(/\.so-date-picker__grid--months\s*\{[^}]*repeat\(4, 1fr\)/);
  });
});
