import { createRef } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider, SoChatComposer, SoModelPicker, enUS } from './index.js';
import type { SoModelOption } from './index.js';

describe('SoChatComposer', () => {
  it('renders the default copy with leading and trailing slots around the built-in action', () => {
    const { container } = render(
      <SoChatComposer
        onSubmit={() => {}}
        leading={<button type="button">添加</button>}
        trailing={<button type="button">权限</button>}
      />
    );

    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });
    expect(textarea).toHaveAttribute('placeholder', '长按鼠标说话 · / 查命令，@ 添加上下文');
    expect(textarea).toHaveValue('');

    const leading = container.querySelector('.so-chat-composer__leading');
    const trailing = container.querySelector('.so-chat-composer__trailing');
    expect(leading).toContainElement(screen.getByRole('button', { name: '添加' }));
    expect(trailing).toContainElement(screen.getByRole('button', { name: '权限' }));
    expect(trailing?.lastElementChild).toBe(screen.getByRole('button', { name: '发送' }));
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled();
  });

  it('tracks uncontrolled text, publishes both change aliases, and submits on Enter or click', () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    render(
      <SoChatComposer onValueChange={onValueChange} onChange={onChange} onSubmit={onSubmit} />
    );

    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });
    const send = screen.getByRole('button', { name: '发送' });

    fireEvent.change(textarea, { target: { value: '   ' } });
    expect(send).toBeDisabled();

    fireEvent.change(textarea, { target: { value: '你好，帮我查一下' } });
    expect(onValueChange).toHaveBeenLastCalledWith('你好，帮我查一下');
    expect(onChange).toHaveBeenLastCalledWith('你好，帮我查一下');
    expect(send).toBeEnabled();

    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledWith('你好，帮我查一下');
    expect(textarea).toHaveValue('');

    fireEvent.change(textarea, { target: { value: '再试一次' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(onSubmit).toHaveBeenLastCalledWith('再试一次');
  });

  it('ignores composing Enter and honors submitOnEnter={false}', () => {
    const onSubmit = vi.fn();
    const { rerender } = render(<SoChatComposer defaultValue="草稿" onSubmit={onSubmit} />);
    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });

    fireEvent.keyDown(textarea, { key: 'Enter', isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(<SoChatComposer defaultValue="草稿" onSubmit={onSubmit} submitOnEnter={false} />);
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(onSubmit).toHaveBeenCalledWith('草稿');
  });

  it('keeps a controlled value on submit until the parent updates it', () => {
    const onSubmit = vi.fn();
    const onValueChange = vi.fn();
    render(<SoChatComposer value="固定内容" onSubmit={onSubmit} onValueChange={onValueChange} />);

    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });
    fireEvent.change(textarea, { target: { value: '下一版' } });
    expect(onValueChange).toHaveBeenCalledWith('下一版');
    expect(textarea).toHaveValue('固定内容');

    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(onSubmit).toHaveBeenCalledWith('固定内容');
    expect(textarea).toHaveValue('固定内容');
  });

  it('renders attachment previews and fallbacks, enables send, and returns focus after removal', () => {
    const onRemoveAttachment = vi.fn();
    const onSubmit = vi.fn();
    const attachments = [
      { key: 'shot', name: 'screenshot.png', preview: <img alt="" src="shot.png" /> }
    ];
    render(
      <SoChatComposer
        attachments={attachments}
        onRemoveAttachment={onRemoveAttachment}
        onSubmit={onSubmit}
      />
    );

    const list = screen.getByRole('list', { name: '附件' });
    expect(within(list).getByText('screenshot.png')).toBeInTheDocument();
    const item = within(list).getByRole('listitem');
    expect(item).toHaveAttribute('title', 'screenshot.png');
    expect(item.querySelector('img')).not.toBeNull();
    expect(screen.getByRole('button', { name: '发送' })).toBeEnabled();

    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });
    fireEvent.click(screen.getByRole('button', { name: '移除 screenshot.png' }));
    expect(onRemoveAttachment).toHaveBeenCalledWith('shot', attachments[0]);
    expect(document.activeElement).toBe(textarea);
  });

  it('uses the first letter as the fallback preview and hides remove without a handler', () => {
    const { container, rerender } = render(
      <SoChatComposer attachments={[{ key: 'doc', name: 'report' }]} />
    );
    expect(container.querySelector('.so-chat-composer__attachment-fallback')).toHaveTextContent(
      'R'
    );
    expect(screen.queryByRole('button', { name: /移除/ })).toBeNull();

    rerender(
      <SoChatComposer
        disabled
        attachments={[{ key: 'doc', name: 'report' }]}
        onSubmit={() => {}}
        onRemoveAttachment={() => {}}
      />
    );
    expect(screen.queryByRole('button', { name: /移除/ })).toBeNull();
    expect(screen.getByRole('textbox', { name: 'AI 会话输入' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '发送' })).toBeDisabled();
  });

  it('morphs the primary action from hold-to-talk to send once there is content', () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    const onSubmit = vi.fn();
    render(
      <SoChatComposer
        voice
        onSubmit={onSubmit}
        onVoiceStart={onVoiceStart}
        onVoiceEnd={onVoiceEnd}
      />
    );

    const voice = screen.getByRole('button', { name: '按住说话' });
    expect(voice).toHaveAttribute('aria-pressed', 'false');

    // jsdom has no PointerEvent constructor, so a MouseEvent carries the `button` field React reads.
    const pointerDown = (button = 0) =>
      fireEvent(voice, new MouseEvent('pointerdown', { bubbles: true, cancelable: true, button }));

    pointerDown();
    expect(onVoiceStart).toHaveBeenCalledTimes(1);
    expect(voice).toHaveAttribute('aria-pressed', 'true');
    expect(voice).toHaveClass('so-chat-composer__action--active');
    fireEvent.pointerUp(voice);
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
    expect(voice).toHaveAttribute('aria-pressed', 'false');

    pointerDown(2);
    expect(onVoiceStart).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(voice, { key: ' ' });
    expect(onVoiceStart).toHaveBeenCalledTimes(2);
    fireEvent.keyUp(voice, { key: ' ' });
    expect(onVoiceEnd).toHaveBeenCalledTimes(2);

    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });
    fireEvent.change(textarea, { target: { value: '在吗' } });
    expect(screen.queryByRole('button', { name: '按住说话' })).toBeNull();
    expect(screen.getByRole('button', { name: '发送' })).toBeEnabled();
  });

  it('ends an active voice hold when content arrives', () => {
    const onVoiceEnd = vi.fn();
    render(<SoChatComposer voice onSubmit={() => {}} onVoiceEnd={onVoiceEnd} />);
    const voice = screen.getByRole('button', { name: '按住说话' });
    fireEvent.pointerDown(voice, { button: 0 });
    fireEvent.change(screen.getByRole('textbox', { name: 'AI 会话输入' }), {
      target: { value: '开始输入' }
    });
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
  });

  it('hides the built-in action with showAction={false} while keeping the slots', () => {
    render(
      <SoChatComposer
        showAction={false}
        voice
        onSubmit={() => {}}
        leading={<span>左侧</span>}
        trailing={<span>右侧</span>}
      />
    );
    expect(screen.queryByRole('button', { name: '按住说话' })).toBeNull();
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull();
    expect(screen.getByText('左侧')).toBeInTheDocument();
    expect(screen.getByText('右侧')).toBeInTheDocument();
  });

  it('forwards the textarea ref and attributes, and toggles auto-resize overflow', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { rerender } = render(
      <SoChatComposer ref={ref} id="prompt" name="prompt" rows={3} maxLength={200} />
    );
    const textarea = screen.getByRole('textbox', { name: 'AI 会话输入' });
    expect(ref.current).toBe(textarea);
    expect(textarea).toHaveAttribute('id', 'prompt');
    expect(textarea).toHaveAttribute('name', 'prompt');
    expect(textarea).toHaveAttribute('rows', '3');
    expect(textarea).toHaveAttribute('maxlength', '200');
    expect(textarea.style.overflowY).toBe('hidden');

    rerender(<SoChatComposer autoResize={false} rows={3} />);
    expect(textarea.style.overflowY).toBe('');
  });

  it('renders English copy and attachment labels through LocaleProvider', () => {
    render(
      <LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>
        <SoChatComposer
          voice
          onSubmit={() => {}}
          attachments={[{ key: 'doc', name: 'report.pdf' }]}
          onRemoveAttachment={() => {}}
        />
      </LocaleProvider>
    );
    expect(screen.getByRole('textbox', { name: 'AI chat input' })).toHaveAttribute(
      'placeholder',
      'Hold to talk · / commands, @ context'
    );
    expect(screen.getByRole('list', { name: 'Attachments' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove report.pdf' })).toBeInTheDocument();
  });
});

describe('SoModelPicker', () => {
  const options: SoModelOption[] = [
    {
      key: 'deepseek',
      label: 'DeepSeek-Flash',
      icon: <span data-testid="brand-deepseek">D</span>,
      badge: '上新',
      meta: '0.1×'
    },
    {
      key: 'glm',
      label: 'GLM-5.4',
      icon: <span data-testid="brand-glm">G</span>,
      meta: '0.8×'
    }
  ];

  it('shows the selected option on the trigger with its icon and detail', () => {
    render(<SoModelPicker options={options} defaultValue="deepseek" detail="最大" />);
    const trigger = screen.getByRole('button', { name: /DeepSeek-Flash/ });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('brand-deepseek')).toBeInTheDocument();
    expect(trigger.querySelector('.so-model-picker__trigger-detail')).toHaveTextContent('最大');
  });

  it('falls back to the placeholder label when nothing is selected', () => {
    render(<SoModelPicker options={options} placeholder="选择模型提供商" detail="最大" />);
    const trigger = screen.getByRole('button', { name: /选择模型提供商/ });
    expect(trigger.querySelector('.so-model-picker__trigger-label--placeholder')).not.toBeNull();
    expect(trigger.querySelector('.so-model-picker__trigger-detail')).toBeNull();
  });

  it('opens a menu with badges, metas and selection, then selects and closes', () => {
    const onSelect = vi.fn();
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <SoModelPicker
        options={options}
        onSelect={onSelect}
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /选择模型/ });
    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('menu', { name: '选择模型' });
    expect(menu.querySelector('.so-model-picker__badge')).toHaveTextContent('上新');
    expect(menu.querySelectorAll('.so-model-picker__meta')).toHaveLength(2);
    expect(within(menu).getByTestId('brand-deepseek')).toBeInTheDocument();
    expect(within(menu).getByTestId('brand-glm')).toBeInTheDocument();

    fireEvent.click(within(menu).getByRole('menuitem', { name: /GLM-5.4/ }));
    expect(onSelect).toHaveBeenCalledWith(options[1]);
    expect(onValueChange).toHaveBeenCalledWith(options[1]);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveTextContent('GLM-5.4');
    expect(screen.getByTestId('brand-glm')).toBeInTheDocument();
  });

  it('marks the selected option with a check when reopened', () => {
    render(<SoModelPicker options={options} defaultValue="deepseek" defaultOpen />);
    const menu = screen.getByRole('menu', { name: '选择模型' });
    const selectedItem = within(menu).getByRole('menuitem', { name: /DeepSeek-Flash/ });
    const otherItem = within(menu).getByRole('menuitem', { name: /GLM-5.4/ });
    expect(selectedItem.querySelector('.so-dropdown__check')).not.toBeNull();
    expect(otherItem.querySelector('.so-dropdown__check')).toBeNull();
  });

  it('keeps a controlled value unchanged until the parent updates it', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <SoModelPicker options={options} value="deepseek" onValueChange={onValueChange} />
    );
    const trigger = screen.getByRole('button', { name: /DeepSeek-Flash/ });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: /GLM-5.4/ }));
    expect(onValueChange).toHaveBeenCalledWith(options[1]);
    expect(trigger).toHaveTextContent('DeepSeek-Flash');

    rerender(<SoModelPicker options={options} value="glm" onValueChange={onValueChange} />);
    expect(trigger).toHaveTextContent('GLM-5.4');
  });

  it('adds a divider and a manage row when onManage is provided', () => {
    const onManage = vi.fn();
    const onSelect = vi.fn();
    render(
      <SoModelPicker
        options={options}
        defaultOpen
        onManage={onManage}
        onSelect={onSelect}
        manageLabel="模型管理"
      />
    );
    const menu = screen.getByRole('menu', { name: '选择模型' });
    expect(within(menu).getByRole('separator')).toBeInTheDocument();
    const manage = within(menu).getByRole('menuitem', { name: '模型管理' });
    expect(manage.querySelector('svg')).not.toBeNull();

    fireEvent.click(manage);
    expect(onManage).toHaveBeenCalledTimes(1);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('omits the manage row and divider without onManage', () => {
    render(<SoModelPicker options={options} defaultOpen />);
    const menu = screen.getByRole('menu', { name: '选择模型' });
    expect(within(menu).queryByRole('separator')).toBeNull();
    expect(within(menu).queryByRole('menuitem', { name: '模型管理' })).toBeNull();
  });

  it('does not open while disabled', () => {
    render(<SoModelPicker options={options} disabled />);
    const trigger = screen.getByRole('button', { name: /选择模型/ });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes on Escape and restores focus to the trigger', () => {
    render(<SoModelPicker options={options} />);
    const trigger = screen.getByRole('button', { name: /选择模型/ });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('menu', { name: '选择模型' }), { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('passes container attributes through and speaks English through LocaleProvider', () => {
    render(
      <LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>
        <SoModelPicker
          options={options}
          defaultOpen
          placeholder="Pick model"
          onManage={() => {}}
          data-testid="model-picker"
        />
      </LocaleProvider>
    );
    const root = screen.getByTestId('model-picker');
    expect(root).toHaveClass('so-model-picker');
    expect(screen.getByRole('button', { name: /Pick model/ })).toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Select model' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Manage models' })).toBeInTheDocument();
  });
});
