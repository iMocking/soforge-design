import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SoButton,
  SoCheckboxGroup,
  SoDatePicker,
  SoDropdown,
  SoField,
  SoInput,
  SoMessageHost,
  SoModal,
  SoPagination,
  SoSelect,
  SoSwitch,
  message
} from './index.js';

afterEach(() => {
  message.clear();
  vi.useRealTimers();
});

function readStyleRule(source: string, selector: string) {
  const start = source.indexOf(selector);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(source.indexOf('{', start) + 1, source.indexOf('}', start));
}

describe('component interactions', () => {
  it('keeps button content and blocks clicks while loading', () => {
    const onClick = vi.fn();
    render(<SoButton loading onClick={onClick}>保存</SoButton>);
    const button = screen.getByRole('button', { name: '保存' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button.querySelector('.so-button__spinner')).toBeInTheDocument();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('preserves variant foreground colors for disabled and loading buttons', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const disabledRule = readStyleRule(styles, '.so-button:disabled,');

    expect(disabledRule).toContain('opacity: .55');
    expect(disabledRule).not.toMatch(/(?:^|[;\s])color\s*:/);
    // Prefix-agnostic on purpose: after the Ui->So rename a guard written against the old
    // class name would pass vacuously, so both spellings are asserted absent.
    for (const p of ['ui-', 'so-']) {
      expect(styles, `.${p}button--loading`).not.toContain(`.${p}button--loading .${p}button__content`);
    }
  });

  it('uses the daylight on-primary token for primary button text', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const tokens = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
    const daylightTokens = readStyleRule(tokens, 'html[data-theme-style="daylight"]');
    const primaryRule = readStyleRule(styles, '.so-button--primary {');

    expect(daylightTokens).toContain('--so-color-on-primary: #fff;');
    expect(primaryRule).toContain('color: var(--so-color-on-primary);');
    for (const p of ['ui-', 'so-']) {
      expect(styles, `html[data-${p}theme] button`).not.toContain(`html[data-${p}theme] button {`);
    }
    expect(styles).toContain(':where(html[data-so-theme]) :where(button, input, textarea, select)');
  });

  it('keeps date picker values aligned with their calendar icon', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const valueRule = readStyleRule(styles, '.so-date-picker__value {');
    const affixRule = readStyleRule(
      styles,
      '.so-control__prefix,\n.so-control__suffix,\n.so-control__affix {'
    );

    expect(valueRule).toContain('height: auto;');
    expect(valueRule).toContain('text-align: left;');
    expect(affixRule).toContain('flex: 0 0 auto;');
  });

  it('keeps divider lines, table focus and menu layering visible', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const verticalDividerRule = readStyleRule(styles, '.so-divider--vertical::before,');
    const tableFocusRule = readStyleRule(styles, '.so-table__row:focus-visible {');
    const menuPopupRule = readStyleRule(styles, '.so-menu__popup {');

    expect(verticalDividerRule).toContain('height: 100%;');
    expect(styles).toContain(
      ".so-divider__text[data-orientation='left']::before,\n.so-divider__text[data-orientation='right']::after {\n  display: none;"
    );
    expect(tableFocusRule).toContain('outline: 2px solid var(--so-color-focus);');
    // 焦点指示载体判据。原先这里是「tableFocusRule 不含 --{ui,so}-color-focus-ring」的负断言，
    // 而这两个名字在 styles.css 里 0 命中 —— 恒真，改前改后都绿，抓不到任何回归。换成三条能变红的判据
    // （编号沿用反向注入用例，实测见 docs/API-ERGONOMICS-GAPS.md §9.8）：
    const focusBlocks = [...styles.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map((match) => ({ selector: match[1].trim().replace(/\s+/g, ' '), body: match[2] }))
      .filter((block) => /:focus-(visible|within)/.test(block.selector));
    expect(focusBlocks.length).toBeGreaterThan(0);
    // G1) 焦点带不再由 --so-focus-ring 的 box-shadow 承载（内侧 outline 才是载体）。
    expect(styles.match(/box-shadow:[^;]*var\(--so-focus-ring\)/g) ?? []).toHaveLength(0);
    // G4) 任何焦点块都不得「只靠 box-shadow 承载指示」—— 主题级 .so-button--primary 的 box-shadow
    //    覆盖（特异性 0,2,1）会把它整条吃掉，那正是改前 primary 按钮键盘焦点零指示的根因。
    expect(focusBlocks.filter((block) => /box-shadow:/.test(block.body) && !/outline:\s*\d/.test(block.body)))
      .toHaveLength(0);
    // 5) 任何焦点块都不得「只清 outline、不另给载体」—— A1 换成 outline 载体后，
    //    一条裸 outline: none 就能让该控件焦点态彻底不可见（.so-select__trigger 改前正是这样）。
    expect(focusBlocks.filter((block) => /outline:\s*none/.test(block.body)
      && !/box-shadow:/.test(block.body) && !/border-color:/.test(block.body))).toHaveLength(0);
    expect(menuPopupRule).toContain('z-index: var(--so-z-dropdown);');
    expect(menuPopupRule).toContain('box-shadow: var(--so-shadow-popover);');
    expect(menuPopupRule).not.toMatch(/rgb\(/);
  });

  /**
   * 焦点环「全内侧」形状判据（GAPS §9.9）。本轮裁决撤销了 A′ 那轮把按钮环外推的做法：任何控件、
   * 状态、主题都不得在元素盒外画可见高亮。jsdom 25.0.1 不接受 `@layer`，取不到层联级后的 computed
   * 值，所以这里只做源码文本层面的形状断言；联级与像素结论的证据是无头 Chrome 的读数腿（§9.9 表①②③）。
   * 每条负断言都配了非恒真的一侧（同文件另一处对同一形状的正面计数），反向注入变红的实测见 §9.9。
   */
  it('keeps every focus band inside the element box', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const tokens = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
    // 先剥注释：CSS 里写了「正值 offset 外推」这类说明文字，留着判据就会自我满足。
    const css = styles.replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
      selector: match[1].trim().replace(/\s+/g, ' '),
      body: match[2]
    }));
    const segments = (selector: string) => selector.split(',').map((s) => s.trim().replace(/\s+/g, ' '));
    const findRule = (segment: string) => {
      const rule = rules.find((r) => segments(r.selector).includes(segment));
      expect(rule, `missing rule: ${segment}`).toBeDefined();
      return rule!;
    };
    // 极简特异性：只数 (0,b,0) 那一列（类名 + 属性选择器 + 伪类），`:where()` 记 0、伪元素 `::` 不计。
    // 参与比较的规则都不带类型选择器，所以这一列足以定胜负。
    const classWeight = (segment: string) =>
      (segment.replace(/:where\([^)]*\)/g, '').match(/\.[\w-]+|\[[^\]]+\]|:(?!where|:)[\w-]+/g) ?? []).length;

    // R1) 盒外无环的第一半：没有任何正向 outline-offset，且载体组确实把带压在盒内。
    //     offsets 正面计数 12 条 -2px —— 注入一条正值（上一轮的按钮外推）这里立刻非空。
    const offsets = [...css.matchAll(/outline-offset:\s*([^;}]+)/g)].map((m) => Number.parseFloat(m[1]));
    expect(offsets).toHaveLength(12);
    expect(offsets.filter((v) => !Number.isFinite(v) || v > 0)).toEqual([]);
    expect(findRule('.so-button:focus-visible').body).toContain('outline-offset: -2px;');

    // R2) 盒外无环的第二半：两圈分离形态清零。`--so-focus-ring` 的 `0 0 0 2px 底 + 0 0 0 4px 环`
    //     正是在盒外再画一圈；令牌本身按已登记清理项 U-9 保留，所以消费者侧与定义侧都要钉住，
    //     否则「把令牌删掉」也能让这条判据变成恒真。
    expect(css.match(/0 0 0 \d+px var\(--so-color-focus(?![\w-])/g) ?? []).toHaveLength(0);
    expect(css.match(/var\(--so-focus-ring\)/g) ?? []).toHaveLength(0);
    expect(tokens.match(/^\s*--so-focus-ring:/gm) ?? []).toHaveLength(4);

    // R3) G-4 + A′-F2：错误态两条路径分别钉住，且赢在特异性而不是源码顺序。
    //     竞争者是宿主自身的 `outline` 简写（把 outline-color 复位成焦点色）——旧拼法与它同为
    //     (0,2,0)，靠排在后面取胜；新规则排在宿主规则之前，只有抬到 (0,3,0) 才压得住。
    //     带色不用 danger（G-4）：错误态静止时自身 1px 边框就是 `--so-color-danger`，同色令牌比恒等 1.00，
    //     环与边框并成一条线只剩粗细差。这里钉的是「生效的带色令牌名 ≠ 该元素自己的边框令牌名」。
    for (const [invalid, host, ownBorderRule] of [
      ['.so-control.so-control--invalid:focus-within', '.so-control:focus-within', '.so-control--invalid {'],
      ['.so-textarea.so-textarea--invalid:focus-within', '.so-textarea:focus-within', '.so-textarea--invalid {']
    ] as const) {
      const body = findRule(invalid).body;
      expect(body, invalid).toContain('outline-color: var(--so-color-focus-on-accent);');
      expect(body, invalid).not.toContain('outline-color: var(--so-color-danger)');
      // 结构性比对：带色令牌名与自身 border 令牌名不同名（比数值比值更抗主题改动）。
      const bandToken = /outline-color:\s*var\((--[\w-]+)\)/.exec(body)?.[1];
      const borderToken = /border-color:\s*var\((--[\w-]+)\)/.exec(readStyleRule(css, ownBorderRule))?.[1];
      expect(bandToken, `${invalid} band token`).toBeTruthy();
      expect(borderToken, `${ownBorderRule} border token`).toBe('--so-color-danger');
      expect(bandToken, `${invalid} must not re-use its own border token`).not.toBe(borderToken);
      expect(findRule(host).body, host).toMatch(/outline:\s*2px solid var\(--so-color-focus\)/);
      expect(classWeight(invalid), invalid).toBeGreaterThan(classWeight(host));
    }
    expect(css.indexOf('.so-textarea.so-textarea--invalid:focus-within')).toBeLessThan(
      css.indexOf('.so-textarea:focus-within {')
    );

    // R4) A′-F1：六个强调态（含 checkbox 两态与原生 input 相邻变体，共 10 段）改用派生带色。
    //     漏掉任一段，那个状态的里侧带就退回与自身填充同色（A′ 实测比值 1.00、只剩粗细变化）。
    const accentRule = findRule('.so-button.so-button--primary:focus-visible');
    expect(accentRule.body).toContain('outline-color: var(--so-color-focus-on-accent);');
    expect(segments(accentRule.selector)).toHaveLength(10);
    for (const segment of [
      '.so-button.so-button--primary:focus-visible',
      '.so-pagination__item.so-pagination__item--active:focus-visible',
      '.so-date-picker__day.so-date-picker__day--selected:focus-visible',
      ".so-checkbox__box[data-checked='true']:focus-visible",
      ".so-checkbox__box[data-indeterminate='true']:focus-visible",
      ".so-checkbox__native:focus-visible + .so-checkbox__box[data-checked='true']",
      ".so-checkbox__native:focus-visible + .so-checkbox__box[data-indeterminate='true']",
      ".so-radio__native:focus-visible + .so-radio__control[data-checked='true']",
      ".so-tab[aria-selected='true']:focus-visible",
      ".so-switch[aria-checked='true']:focus-visible"
    ]) {
      expect(segments(accentRule.selector), segment).toContain(segment);
    }
    // 派生令牌与默认焦点色在五个主题块里都不同名不同值（同名同值 = A′-F1 复现）。
    expect(tokens.match(/--so-color-focus-on-accent:/g) ?? []).toHaveLength(5);

    // R5) 载体覆盖面：这 8 个部件此前在 styles.css 里没有任何焦点规则，键盘焦点露出的是画在盒外的
    //     UA 环（Chrome 的 computed outline-offset 仍是 0，只看偏移量抓不到）。内侧带补上后，
    //     「盒外不得有高亮环」才在全量探针上成立；从载体组里删掉任意一条，这里变红。
    const carried = rules
      .filter((rule) => /:focus-(visible|within)/.test(rule.selector) && /outline:/.test(rule.body))
      .flatMap((rule) => segments(rule.selector).map((segment) => (/\.[\w-]+/.exec(segment) ?? [''])[0]))
      .filter(Boolean);
    for (const part of [
      '.so-control__clear',
      '.so-date-picker__day',
      '.so-option',
      '.so-dropdown__item',
      '.so-dropdown__trigger',
      '.so-mobile-nav__item',
      '.so-table__sort',
      '.so-tabs__panel'
    ]) {
      expect(carried, part).toContain(part);
    }
    // G-6：`SoDropdown` 自带的 `<span role="button">` 触发器过去没有类名 ⇒ 按类名匹配的载体组覆盖不到它。
    //     这里钉两件事：它确实在共享声明的那一组里，且共享的就是内侧带那两条声明（新写一条规则会漏掉
    //     `outline-offset` 的正面计数，所以 `offsets` 仍是 12 条）。
    const triggerRule = findRule('.so-dropdown__trigger:focus-visible');
    expect(triggerRule.body).toContain('outline: 2px solid var(--so-color-focus);');
    expect(triggerRule.body).toContain('outline-offset: -2px;');
    // 共享声明 = 必须在 `.so-button:focus-visible` 那一条组里，而不是另起一条规则。
    expect(segments(findRule('.so-button:focus-visible').selector)).toContain(
      '.so-dropdown__trigger:focus-visible'
    );

    // R6) 原生宿主的读数解释（不是恒真断言）：无头探针在 `.so-checkbox__native` / `.so-radio__native`
    //     上会读到 UA 的 `outline-style: auto` 与 1–2px offset，但隐藏由我们自己的规则负责——
    //     1×1 + opacity:0 与 clip-path 的节点在盒外没有可见像素，可见带在代理节点（组里
    //     `+ .so-*__box` / `+ .so-*__control` 那几条）上。删掉下面任一条声明，读数腿上的盒外环就是真缺陷。
    expect(readStyleRule(css, '.so-checkbox__native {')).toContain('opacity: 0;');
    expect(readStyleRule(css, '.so-radio__native {')).toContain('clip-path: inset(50%);');
    // 内层原生输入不是隐藏节点：由 `outline: 0` 消掉 UA 环，宿主自己画内侧带。
    expect(readStyleRule(css, '.so-control__input,')).toContain('outline: 0;');
  });

  /**
   * G-6 的组件侧半边：CSS 里有 `.so-dropdown__trigger:focus-visible` 不代表触发器带着这个类名渲染。
   * 库自有的那个 `<span role="button">` 只在 children 不是单个有效元素时出现（`SoDropdown.tsx:278`
   * 那条分支，字符串/多子节点才走到），单元素 children 会被 `cloneElement`（`:274-277`）当作宿主触发器
   * 透传——按裁决那属于宿主焦点呈现，库不注入 class、不并类名。两半都在这里钉住。
   */
  it('puts the focus carrier class on its own dropdown trigger only', () => {
    const own = render(<SoDropdown items={[{ key: 'a', label: 'A' }]}>触发</SoDropdown>);
    const trigger = own.container.querySelector('.so-dropdown__trigger');
    expect(trigger, 'lib-owned trigger span carries no focus-carrier class').not.toBeNull();
    expect(trigger?.getAttribute('role')).toBe('button');
    expect(trigger?.getAttribute('tabindex')).toBe('0');
    own.unmount();

    const host = render(
      <SoDropdown items={[{ key: 'a', label: 'A' }]}>
        <button type="button" className="host-trigger">
          触发
        </button>
      </SoDropdown>
    );
    const hostTrigger = host.container.querySelector('.host-trigger');
    expect(hostTrigger).not.toBeNull();
    expect(hostTrigger?.className, 'childTrigger branch must not merge library classes').toBe('host-trigger');
  });

  it('associates field errors with the input', () => {
    render(
      <SoField label="资产名称" error="不能为空">
        <SoInput id="asset-name" />
      </SoField>
    );
    const input = screen.getByLabelText('资产名称');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    const describedBy = input.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy ?? '')).toHaveTextContent('不能为空');
  });

  it('associates field errors with select and date controls', () => {
    render(
      <>
        <SoField label="资产类型" error="请选择资产类型">
          <SoSelect options={[{ label: '场景', value: 'scene' }]} />
        </SoField>
        <SoField label="目标日期" error="请选择目标日期">
          <SoDatePicker />
        </SoField>
      </>
    );

    for (const name of ['资产类型', '目标日期']) {
      const control = screen.getByRole('combobox', { name });
      expect(control).toHaveAttribute('aria-invalid', 'true');
      const describedBy = control.getAttribute('aria-describedby');
      expect(document.getElementById(describedBy ?? '')).toHaveTextContent('请选择');
    }
  });

  it('clears an uncontrolled input and keeps focus', () => {
    const { container } = render(<SoInput defaultValue="轨道维修站" clearable />);
    const input = screen.getByRole('textbox');
    fireEvent.click(container.querySelector('.so-control__clear') as HTMLElement);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('updates checkbox group values once', () => {
    const onValueChange = vi.fn();
    render(
      <SoCheckboxGroup
        value={['a']}
        onValueChange={onValueChange}
        options={[
          { label: '选项 A', value: 'a' },
          { label: '选项 B', value: 'b' }
        ]}
      />
    );
    fireEvent.click(screen.getByLabelText('选项 B'));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(['a', 'b']);
  });

  it('exposes switch state to assistive technology', () => {
    const onCheckedChange = vi.fn();
    render(<SoSwitch checked={false} onCheckedChange={onCheckedChange} label="自动同步" />);
    const control = screen.getByRole('switch', { name: '自动同步' });
    expect(control).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('selects an option through the combobox', () => {
    const onValueChange = vi.fn();
    render(
      <SoSelect
        value="scene"
        onValueChange={onValueChange}
        options={[
          { label: '场景', value: 'scene' },
          { label: '角色', value: 'character' }
        ]}
      />
    );
    fireEvent.click(screen.getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: '角色' }));
    expect(onValueChange).toHaveBeenCalledWith('character');
  });

  it('forwards an explicit aria-label to the select trigger', () => {
    const options = [
      { label: '分析模式', value: 'analyze' },
      { label: '创作模式', value: 'create' }
    ];
    const { unmount } = render(
      <SoSelect value="analyze" options={options} aria-label="输入形态 · 分析模式" />
    );
    const trigger = screen.getByRole('combobox', { name: '输入形态 · 分析模式' });
    expect(trigger).toHaveAttribute('aria-label', '输入形态 · 分析模式');
    // 标签只落在触发器上，不扩散到表单隐藏域
    expect(document.querySelector('input[type="hidden"]')).not.toHaveAttribute('aria-label');
    // 1089 第四批（B3）：不传时行为与此前一致——可访问名仍由可见值文本推导，不留空属性
    unmount();
    render(<SoSelect value="create" options={options} />);
    const plain = screen.getByRole('combobox');
    expect(plain).not.toHaveAttribute('aria-label');
    expect(plain).toHaveTextContent('创作模式');
  });

  it('moves calendar focus with arrow keys and selects the focused day', async () => {
    const onValueChange = vi.fn();
    render(
      <SoDatePicker
        value={new Date(2026, 10, 26).getTime()}
        onValueChange={onValueChange}
      />
    );
    fireEvent.click(screen.getByRole('combobox'));
    const selectedDay = screen.getByRole('button', { name: '2026-11-26' });
    expect(selectedDay).toHaveFocus();
    fireEvent.keyDown(selectedDay, { key: 'ArrowRight' });
    const nextDay = screen.getByRole('button', { name: '2026-11-27' });
    await waitFor(() => expect(nextDay).toHaveFocus());
    fireEvent.click(nextDay);
    expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 10, 27).getTime());
  });

  it('clamps an out-of-range pagination value', () => {
    render(<SoPagination total={100} currentPage={99} pageSize={10} />);
    expect(screen.getByRole('button', { name: '10' })).toHaveClass('so-pagination__item--active');
  });

  it('traps and restores focus around a modal', () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <SoButton onClick={() => setOpen(true)}>打开</SoButton>
          <SoModal open={open} onOpenChange={setOpen} title="确认">
            <SoButton data-autofocus>确认操作</SoButton>
          </SoModal>
        </div>
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: '打开' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '确认操作' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('limits messages and removes timed messages', () => {
    vi.useFakeTimers();
    render(<SoMessageHost />);
    act(() => {
      for (let index = 0; index < 6; index += 1) message.info(`消息 ${index}`);
    });
    expect(document.querySelectorAll('.so-message')).toHaveLength(5);
    act(() => vi.runAllTimers());
    expect(document.querySelectorAll('.so-message')).toHaveLength(0);
  });
});
