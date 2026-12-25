import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRef } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider, SoChatComposer, SoIconProvider, SoModelPicker, enUS } from './index.js';
import type { SoIconComponent, SoModelOption } from './index.js';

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
    expect(textarea).toHaveAttribute('placeholder', '点麦克风说话 · / 查命令，@ 添加上下文');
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

  it('falls back to the paperclip block inside the card and hides remove without a handler', () => {
    const { container, rerender } = render(
      <SoChatComposer attachments={[{ key: 'doc', name: 'report' }]} />
    );
    // 本轮：附件区是独立的 SoAttachmentCard，旧的 .so-chat-composer__attachment* 整套没有兼容层。
    expect(container.querySelector('.so-chat-composer__attachment')).toBeNull();
    const card = container.querySelector('.so-attachment-card');
    expect(card).not.toBeNull();
    expect(card!.querySelector('.so-attachment-card__fallback svg.lucide-paperclip')).not.toBeNull();
    expect(card!.querySelector('.so-attachment-card__ext')).toBeNull();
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

  it('carries attachmentSize onto the built-in row only, and reads bytes off the record', () => {
    // G-2：卡尺透传只管内置那一排。`renderAttachment` 整体接管渲染，尺寸归消费者自己定，
    // 所以我们的自定义属性不得出现在它产出的节点里（与 `onPreviewAttachment` 同一归属规则）。
    const { container } = render(
      <SoChatComposer
        attachments={[{ key: 'doc', name: 'report.pdf', bytes: 1536000 }]}
        attachmentSize={[112, 72]}
      />
    );
    const card = container.querySelector('.so-attachment-card') as HTMLElement;
    expect(card.style.getPropertyValue('--so-attachment-card-w')).toBe('112px');
    expect(card.style.getPropertyValue('--so-attachment-card-h')).toBe('72px');
    // 字节字段改名 `size` → `bytes`，展示类同时改名 `__size` → `__bytes`。
    expect(container.querySelector('.so-attachment-card__bytes')).toHaveTextContent('1.5 MB');
    expect(container.querySelector('.so-attachment-card__size')).toBeNull();

    const takeover = render(
      <SoChatComposer
        attachments={[{ key: 'doc', name: 'report.pdf' }]}
        attachmentSize={48}
        renderAttachment={(attachment) => <span className="own-row">{attachment.name}</span>}
      />
    );
    expect(takeover.container.querySelector('.so-attachment-card')).toBeNull();
    expect(takeover.container.querySelector('.own-row')!.getAttribute('style')).toBeNull();

    // 不传 `attachmentSize` 时内置卡片也不带内联，默认 64×64 归样式表兜底。
    const untouched = render(<SoChatComposer attachments={[{ key: 'doc', name: 'report.pdf' }]} />)
      .container.querySelector('.so-attachment-card') as HTMLElement;
    expect(untouched.getAttribute('style')).toBeNull();
  });

  it('keeps the 0.3.1 hold-to-talk action under voiceMode="hold", and drops it on content', () => {
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    const onSubmit = vi.fn();
    render(
      <SoChatComposer
        voice
        voiceMode="hold"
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
    render(
      <SoChatComposer voice voiceMode="hold" onSubmit={() => {}} onVoiceEnd={onVoiceEnd} />
    );
    const voice = screen.getByRole('button', { name: '按住说话' });
    fireEvent.pointerDown(voice, { button: 0 });
    fireEvent.change(screen.getByRole('textbox', { name: 'AI 会话输入' }), {
      target: { value: '开始输入' }
    });
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
  });

  it('hides the built-in action with showAction={false} but keeps the independent mic', () => {
    const slots = (
      <SoChatComposer
        voice
        onSubmit={() => {}}
        leading={<span>左侧</span>}
        trailing={<span>右侧</span>}
      />
    );
    const { container, rerender } = render(
      <SoChatComposer showAction={false} voice onSubmit={() => {}} leading={<span>左侧</span>} trailing={<span>右侧</span>} />
    );
    // 默认 `voiceMode: 'toggle'` 下发送位的名字是「发送」，「按住说话」根本不出现——那条名字断言
    // 在新默认下恒真，showAction 失效也抓不到。改成按默认形制断整枚 action 槽缺席，并留同 props
    // 关掉 showAction 的正向对照，防「本来就渲染不出来」的假绿。
    expect(container.querySelector('.so-chat-composer__action')).toBeNull();
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull();
    // showAction 只管发送位；麦克风是 voice 的入口，不受它管（见 README 的三态表）。
    expect(container.querySelector('.so-chat-composer__mic')).not.toBeNull();
    expect(screen.getByRole('button', { name: '语音输入' })).toBeInTheDocument();
    expect(screen.getByText('左侧')).toBeInTheDocument();
    expect(screen.getByText('右侧')).toBeInTheDocument();

    rerender(slots);
    expect(container.querySelector('.so-chat-composer__action')).not.toBeNull();
    expect(screen.getByRole('button', { name: '发送' })).toBeInTheDocument();

    // hold 形制的名字锁要留着：`chatVoice` 只在 hold 臂出现，toggle 臂用的是 `chatMic`。
    rerender(<SoChatComposer showAction={false} voiceMode="hold" voice onSubmit={() => {}} />);
    expect(container.querySelector('.so-chat-composer__action')).toBeNull();
    expect(screen.queryByRole('button', { name: '按住说话' })).toBeNull();
    rerender(<SoChatComposer voiceMode="hold" voice onSubmit={() => {}} />);
    const hold = screen.getByRole('button', { name: '按住说话' });
    expect(hold).toHaveAttribute('aria-pressed', 'false');
    expect(hold.className).toContain('so-chat-composer__action');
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
      'Click the mic to talk · / commands, @ context'
    );
    expect(screen.getByRole('list', { name: 'Attachments' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove report.pdf' })).toBeInTheDocument();
  });

  /** 三态完全体：常态上箭头 / 录音中音浪 / busy 停止。图形取自图标位的 lucide 默认 class。 */
  const actionGlyph = () =>
    (document.querySelector('.so-chat-composer__action svg')?.getAttribute('class') ?? '');

  it('shows an up-arrow send action in the default form, with the mic split out', () => {
    const { container } = render(<SoChatComposer voice onSubmit={() => {}} />);
    const send = screen.getByRole('button', { name: '发送' });
    expect(send).toHaveClass('so-chat-composer__action');
    expect(actionGlyph()).toContain('lucide-arrow-up');
    expect(container.querySelector('.so-chat-composer__action--active')).toBeNull();
    // 0.3.1 的空输入框形状是「按住说话」的音浪键；默认翻到 toggle 之后它不存在了。
    expect(screen.queryByRole('button', { name: '按住说话' })).toBeNull();
    const mic = screen.getByRole('button', { name: '语音输入' });
    expect(mic).toHaveAttribute('aria-pressed', 'false');
    expect(mic).toHaveClass('so-icon-button', 'so-chat-composer__mic');
  });

  it('toggles recording from the mic: audio-lines action, one notify per intent', () => {
    const onRecordingChange = vi.fn();
    const onVoiceStart = vi.fn();
    const onVoiceEnd = vi.fn();
    const { container } = render(
      <SoChatComposer
        voice
        onSubmit={() => {}}
        onRecordingChange={onRecordingChange}
        onVoiceStart={onVoiceStart}
        onVoiceEnd={onVoiceEnd}
      />
    );
    const mic = screen.getByRole('button', { name: '语音输入' });

    fireEvent.click(mic);
    expect(mic).toHaveAttribute('aria-pressed', 'true');
    expect(mic).toHaveClass('so-chat-composer__mic--active');
    expect(onRecordingChange).toHaveBeenCalledTimes(1);
    expect(onRecordingChange).toHaveBeenLastCalledWith(true);
    expect(onVoiceStart).toHaveBeenCalledTimes(1);
    expect(actionGlyph()).toContain('lucide-audio-lines');

    // 录音中的发送位换成「停止」，点它结束录音而不是提交。
    const stop = screen.getByRole('button', { name: '停止' });
    fireEvent.click(stop);
    expect(onRecordingChange).toHaveBeenCalledTimes(2);
    expect(onRecordingChange).toHaveBeenLastCalledWith(false);
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
    expect(mic).toHaveAttribute('aria-pressed', 'false');
    expect(container.querySelector('.so-chat-composer__mic--active')).toBeNull();
    expect(actionGlyph()).toContain('lucide-arrow-up');
  });

  it('does not announce a recording stop on mount when voice is off', () => {
    const onVoiceEnd = vi.fn();
    const onRecordingChange = vi.fn();
    render(<SoChatComposer onSubmit={() => {}} onVoiceEnd={onVoiceEnd} onRecordingChange={onRecordingChange} />);
    // voiceAllowed 挂载即为假；没有「同值不通知」那道比较，挂载就会把停止发出去。
    expect(onVoiceEnd).not.toHaveBeenCalled();
    expect(onRecordingChange).not.toHaveBeenCalled();
  });

  it('honours a controlled recording value and re-notifies on every intent', () => {
    const onRecordingChange = vi.fn();
    const { rerender } = render(
      <SoChatComposer voice recording={false} onRecordingChange={onRecordingChange} />
    );
    const mic = screen.getByRole('button', { name: '语音输入' });
    fireEvent.click(mic);
    expect(onRecordingChange).toHaveBeenCalledTimes(1);
    expect(onRecordingChange).toHaveBeenLastCalledWith(true);

    rerender(<SoChatComposer voice recording onRecordingChange={onRecordingChange} />);
    expect(mic).toHaveAttribute('aria-pressed', 'true');
    expect(actionGlyph()).toContain('lucide-audio-lines');
    fireEvent.click(screen.getByRole('button', { name: '停止' }));
    expect(onRecordingChange).toHaveBeenCalledTimes(2);
    expect(onRecordingChange).toHaveBeenLastCalledWith(false);
    // 消费者没落地，值就还是 true——库不自作主张。
    expect(mic).toHaveAttribute('aria-pressed', 'true');
  });

  it('stops recording when content arrives, like the hold path does', () => {
    const onRecordingChange = vi.fn();
    const onVoiceEnd = vi.fn();
    render(
      <SoChatComposer
        voice
        defaultRecording
        onSubmit={() => {}}
        onRecordingChange={onRecordingChange}
        onVoiceEnd={onVoiceEnd}
      />
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'AI 会话输入' }), {
      target: { value: '改成打字' }
    });
    expect(onRecordingChange).toHaveBeenCalledTimes(1);
    expect(onRecordingChange).toHaveBeenLastCalledWith(false);
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
  });

  it('puts busy above recording and above submit, and gates stop on onStop', () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    const onRecordingChange = vi.fn();
    const onVoiceEnd = vi.fn();
    const { rerender } = render(
      <SoChatComposer
        voice
        defaultRecording
        busy
        onSubmit={onSubmit}
        onStop={onStop}
        onRecordingChange={onRecordingChange}
        onVoiceEnd={onVoiceEnd}
      />
    );
    const stop = screen.getByRole('button', { name: '停止生成' });
    expect(actionGlyph()).toContain('lucide-square');
    // busy && recording：busy 赢，麦克风同时不可用（不能被点成第二个停止）。
    expect(screen.getByRole('button', { name: '语音输入' })).toBeDisabled();
    // busy 计入 voiceAllowed 的显式锁：录音态必须当场释放，且要通知出去。否则 action 位被
    // 「停止生成」占住，点它只走 onStop，`displayRecording` 会一直停在 true（麦克风
    // aria-pressed 也是 true），busy 一退录音又自己活过来。
    expect(screen.getByRole('button', { name: '语音输入' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.queryByRole('button', { name: '停止' })).toBeNull();
    expect(onRecordingChange).toHaveBeenCalledWith(false);
    expect(onVoiceEnd).toHaveBeenCalledTimes(1);
    fireEvent.click(stop);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(<SoChatComposer busy defaultValue="有内容" onSubmit={onSubmit} />);
    expect(screen.getByRole('button', { name: '停止生成' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '停止生成' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('cannot submit while busy even from Enter', () => {
    const onSubmit = vi.fn();
    render(<SoChatComposer defaultValue="草稿" busy onSubmit={onSubmit} onStop={() => {}} />);
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'AI 会话输入' }), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '停止生成' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  const fileOf = (name: string, type = 'image/png') => new File(['x'], name, { type });
  const pasteWith = (files: File[]) => {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { files } });
    screen.getByRole('textbox', { name: 'AI 会话输入' }).dispatchEvent(event);
    return event;
  };

  it('routes pasted files through onAddFiles with origin "paste" and takes over the event', () => {
    const onAddFiles = vi.fn();
    const onValueChange = vi.fn();
    render(
      <SoChatComposer
        onSubmit={() => {}}
        onValueChange={onValueChange}
        onAddFiles={onAddFiles}
        defaultValue="原文"
      />
    );
    const shot = fileOf('shot.png');
    const event = pasteWith([shot]);
    expect(onAddFiles).toHaveBeenCalledWith([shot], 'paste');
    expect(event.defaultPrevented).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();

    // 纯文本粘贴不归库管：既不 preventDefault，也不叫 onAddFiles。
    const plain = pasteWith([]);
    expect(plain.defaultPrevented).toBe(false);
    expect(onAddFiles).toHaveBeenCalledTimes(1);
  });

  it('leaves paste alone without onAddFiles and hides the attach entry with attach={false}', () => {
    const { container, rerender } = render(<SoChatComposer onSubmit={() => {}} />);
    expect(container.querySelector('.so-chat-composer__attach')).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();
    const event = pasteWith([fileOf('shot.png')]);
    expect(event.defaultPrevented).toBe(false);

    rerender(<SoChatComposer onSubmit={() => {}} onAddFiles={() => {}} attach={false} />);
    expect(container.querySelector('.so-chat-composer__attach')).toBeNull();

    const withBoth = render(<SoChatComposer onSubmit={() => {}} accept="image/*" />);
    expect(withBoth.container.querySelector('.so-chat-composer__attach')).toBeNull();
  });

  it('opens the native picker from the paperclip and reports origin "picker"', () => {
    const onAddFiles = vi.fn();
    const { container } = render(
      <SoChatComposer onSubmit={() => {}} onAddFiles={onAddFiles} accept="image/*" multiple={false} />
    );
    const entry = screen.getByRole('button', { name: '添加附件' });
    expect(entry).toHaveClass('so-icon-button', 'so-chat-composer__attach');
    expect(entry.querySelector('svg.lucide-paperclip')).not.toBeNull();

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toHaveAttribute('accept', 'image/*');
    expect(input).not.toHaveAttribute('multiple');
    expect(input.tabIndex).toBe(-1);

    const doc = fileOf('spec.pdf', 'application/pdf');
    Object.defineProperty(input, 'files', { value: [doc], configurable: true });
    fireEvent.change(input);
    expect(onAddFiles).toHaveBeenCalledWith([doc], 'picker');
    // 复位 value，否则连着选同一个文件不再触发 change。
    expect(input.value).toBe('');

    Object.defineProperty(input, 'files', { value: [], configurable: true });
    fireEvent.change(input);
    expect(onAddFiles).toHaveBeenCalledTimes(1);
  });

  describe('built-in access selector', () => {
    const tiers = [
      { key: 'ask', label: '每次询问', description: '每步都等你点头', icon: <span data-testid="tier-ask">A</span> },
      { key: 'auto', label: '自动审批', description: '常规动作直接做', icon: <span data-testid="tier-auto">U</span> },
      { key: 'full', label: '完全访问', description: '不再确认，含删除', danger: true, divider: true }
    ];

    it('renders nothing until the consumer supplies tiers', () => {
      const { container } = render(<SoChatComposer onSubmit={() => {}} />);
      expect(container.querySelector('.so-chat-composer__access')).toBeNull();
      expect(container.querySelector('.so-chat-composer__access-trigger')).toBeNull();
      const empty = render(<SoChatComposer onSubmit={() => {}} accessOptions={[]} />);
      expect(empty.container.querySelector('.so-chat-composer__access-trigger')).toBeNull();
    });

    it('mirrors the chosen tier on the trigger with icon, label and data-access-mode', () => {
      const { container } = render(
        <SoChatComposer onSubmit={() => {}} accessOptions={tiers} defaultAccessMode="ask" />
      );
      const trigger = container.querySelector('.so-chat-composer__access-trigger') as HTMLElement;
      expect(trigger).toHaveTextContent('每次询问');
      expect(trigger).toHaveAttribute('data-access-mode', 'ask');
      expect(trigger.getAttribute('data-access-tone')).toBeNull();
      expect(within(trigger).getByTestId('tier-ask')).toBeInTheDocument();
      expect(trigger.querySelector('svg.so-chat-composer__access-caret')).not.toBeNull();

      fireEvent.click(trigger);
      const menu = screen.getByRole('menu', { name: '访问权限' });
      // 选择结果要好拿：命中项是 menuitemcheckbox 且 aria-checked=true。
      const chosen = within(menu).getByRole('menuitemcheckbox', { name: /每次询问/ });
      expect(chosen).toHaveAttribute('aria-checked', 'true');
      expect(within(menu).getByRole('menuitemcheckbox', { name: /自动审批/ })).toHaveAttribute(
        'aria-checked',
        'false'
      );
      expect(within(menu).getByRole('separator')).toBeInTheDocument();
      expect(chosen.querySelector('.so-dropdown__check')).not.toBeNull();
      // 高危档只用既有 danger，不新增令牌。
      expect(
        within(menu).getByRole('menuitemcheckbox', { name: /完全访问/ })
      ).toHaveClass('so-dropdown__item--danger');
      expect(within(menu).getByTestId('tier-auto')).toBeInTheDocument();
    });

    it('gates the access selector on readOnly like the attach and mic entries', () => {
      const { container } = render(
        <SoChatComposer
          onSubmit={() => {}}
          accessOptions={tiers}
          defaultAccessMode="ask"
          readOnly
        />
      );
      const trigger = container.querySelector(
        '.so-chat-composer__access-trigger'
      ) as HTMLButtonElement;
      expect(trigger.disabled).toBe(true);
      fireEvent.click(trigger);
      expect(screen.queryByRole('menu')).toBeNull();

      // 同 props 去掉 readOnly 的正向对照：证明红的是 readOnly，不是别的条件。
      const editable = render(
        <SoChatComposer onSubmit={() => {}} accessOptions={tiers} defaultAccessMode="ask" />
      );
      const openTrigger = editable.container.querySelector(
        '.so-chat-composer__access-trigger'
      ) as HTMLButtonElement;
      expect(openTrigger.disabled).toBe(false);
      fireEvent.click(openTrigger);
      expect(screen.getByRole('menu', { name: '访问权限' })).toBeInTheDocument();
    });

    it('gives the trigger an access-permission name and keeps the paperclip ahead of it', () => {
      const { container } = render(
        <SoChatComposer
          onSubmit={() => {}}
          onAddFiles={() => {}}
          accessOptions={tiers}
          defaultAccessMode="ask"
          leading={<button type="button">加号</button>}
        />
      );
      const trigger = container.querySelector('.so-chat-composer__access-trigger') as HTMLElement;
      // 无障碍名要同时含「控件是什么」与「可见文字」（WCAG 2.5.3 要求名字含可见文字，所以是
      // sr-only 段而不是 aria-label）。
      expect(trigger).toHaveAccessibleName(/访问权限/);
      expect(trigger).toHaveAccessibleName(/每次询问/);
      // 占位文字为空串时也不能出无名按钮。
      const bare = render(
        <SoChatComposer onSubmit={() => {}} accessOptions={tiers} accessPlaceholder="" />
      );
      expect(
        bare.container.querySelector('.so-chat-composer__access-trigger')
      ).toHaveAccessibleName(/访问权限/);

      // 图一的左侧序：+ → 📎 → 权限档。
      const leadingGroup = container.querySelector('.so-chat-composer__leading') as HTMLElement;
      const order = Array.from(leadingGroup.children);
      const indexOf = (sel: string) => order.indexOf(leadingGroup.querySelector(sel) as Element);
      expect(indexOf('button:not([class])')).toBeLessThan(indexOf('.so-chat-composer__attach'));
      expect(indexOf('.so-chat-composer__attach')).toBeLessThan(indexOf('.so-chat-composer__access'));
    });

    it('takes the placeholder when nothing is chosen yet', () => {
      const { container } = render(
        <SoChatComposer onSubmit={() => {}} accessOptions={tiers} accessPlaceholder="选择权限" />
      );
      const trigger = container.querySelector('.so-chat-composer__access-trigger') as HTMLElement;
      expect(trigger).toHaveTextContent('选择权限');
      expect(trigger).not.toHaveAttribute('data-access-mode');
      expect(trigger.querySelector('.so-chat-composer__access-label--placeholder')).not.toBeNull();

      fireEvent.click(trigger);
      const menu = screen.getByRole('menu', { name: '访问权限' });
      expect(within(menu).getAllByRole('menuitemcheckbox')).toHaveLength(3);
      expect(within(menu).getByRole('menuitemcheckbox', { name: /每次询问/ })).toHaveAttribute(
        'aria-checked',
        'false'
      );
    });

    it('reports the choice as (key, option) and repaints the trigger', () => {
      const onAccessModeChange = vi.fn();
      const { container } = render(
        <SoChatComposer
          onSubmit={() => {}}
          accessOptions={tiers}
          defaultAccessMode="ask"
          onAccessModeChange={onAccessModeChange}
        />
      );
      const trigger = container.querySelector('.so-chat-composer__access-trigger') as HTMLElement;
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /完全访问/ }));
      expect(onAccessModeChange).toHaveBeenCalledTimes(1);
      expect(onAccessModeChange.mock.calls[0][0]).toBe('full');
      expect(onAccessModeChange.mock.calls[0][1]).toMatchObject({ key: 'full', danger: true });
      expect(trigger).toHaveTextContent('完全访问');
      expect(trigger).toHaveAttribute('data-access-mode', 'full');
      expect(trigger).toHaveAttribute('data-access-tone', 'danger');
      expect(screen.queryByRole('menu')).toBeNull();
    });

    it('keeps a controlled tier until the parent moves it', () => {
      const onAccessModeChange = vi.fn();
      const { container } = render(
        <SoChatComposer
          onSubmit={() => {}}
          accessOptions={tiers}
          accessMode="ask"
          onAccessModeChange={onAccessModeChange}
        />
      );
      const trigger = container.querySelector('.so-chat-composer__access-trigger') as HTMLElement;
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /自动审批/ }));
      expect(onAccessModeChange).toHaveBeenCalledTimes(1);
      expect(onAccessModeChange).toHaveBeenLastCalledWith('auto', tiers[1]);
      expect(trigger).toHaveTextContent('每次询问');
    });
  });

  it('hands the attachment row over to renderAttachment', () => {
    const { container } = render(
      <SoChatComposer
        onSubmit={() => {}}
        attachments={[{ key: 'a', name: 'x.png' }]}
        onRemoveAttachment={() => {}}
        renderAttachment={(attachment) => <b data-testid="own-card">{attachment.name}</b>}
      />
    );
    expect(screen.getByTestId('own-card')).toHaveTextContent('x.png');
    expect(container.querySelector('.so-attachment-card')).toBeNull();
    // 接管即全接管：内置的移除钮不再出现，list 容器仍然在。
    expect(screen.queryByRole('button', { name: /移除/ })).toBeNull();
    expect(screen.getByRole('list', { name: '附件' })).toBeInTheDocument();
  });

  it('opens the built-in card preview through onPreviewAttachment', () => {
    const onPreviewAttachment = vi.fn();
    const { container } = render(
      <SoChatComposer
        onSubmit={() => {}}
        attachments={[{ key: 'a', name: 'x.png', src: 'data:image/png;base64,AA' }]}
        onPreviewAttachment={onPreviewAttachment}
      />
    );
    const preview = container.querySelector('.so-attachment-card__preview') as HTMLButtonElement;
    expect(preview).not.toBeNull();
    fireEvent.click(preview);
    expect(onPreviewAttachment).toHaveBeenCalledTimes(1);
    expect(onPreviewAttachment.mock.calls[0][0]).toMatchObject({ key: 'a', name: 'x.png' });

    // 不传就没有预览钮：图区不该平白进焦点序。放大浮层仍归消费者（库里不画）。
    const plain = render(
      <SoChatComposer
        onSubmit={() => {}}
        attachments={[{ key: 'b', name: 'y.png', src: 'data:image/png;base64,AA' }]}
      />
    );
    expect(plain.container.querySelector('.so-attachment-card__preview')).toBeNull();
  });

  it('takes a consumer mic icon through the icon registry', () => {
    const CustomMic: SoIconComponent = (props) => (
      <span data-testid="custom-mic" aria-hidden={props['aria-hidden']} />
    );
    const { container } = render(
      <SoIconProvider icons={{ mic: CustomMic }}>
        <SoChatComposer voice onSubmit={() => {}} />
      </SoIconProvider>
    );
    const mic = screen.getByRole('button', { name: '语音输入' });
    expect(within(mic).getByTestId('custom-mic')).toBeInTheDocument();
    // 只换 `mic` 这一位，其余槽位仍走 lucide 默认（证明注入是逐位生效、不是整表顶掉）。
    expect(container.querySelector('.so-chat-composer__mic svg')).toBeNull();
    expect(screen.getByRole('button', { name: '发送' }).querySelector('svg')).not.toBeNull();
  });

  it('carries the new focus carriers on the shared inner-band group', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const group = /([^}]*outline-offset: -2px;)\n\}/.exec(css)?.[1] ?? '';
    for (const carrier of [
      '.so-attachment-card__remove:focus-visible',
      '.so-attachment-card__preview:focus-visible',
      '.so-chat-composer__access-trigger:focus-visible'
    ]) {
      expect(group, carrier).toContain(carrier);
    }
    expect(group).not.toContain('.so-chat-composer__attachment-remove');
  });

  /**
   * 高危档 × 已选中 的用色锁（特异性轴）。`.so-dropdown__item[aria-checked='true']` 是 (0,2,0)，
   * 单独的 `.so-dropdown__item--danger` 只有 (0,1,0)，会被前者盖成 primary；勾选符那条同理
   * （(0,3,0) 的 primary 规则在前）。jsdom 算不了级联，这里锁形制：danger 一族必须自带属性式，
   * 且勾选符的覆写必须排在 primary 那条之后——同分靠源码顺序取胜，换序即失效。
   */
  it('keeps the danger tier winning over the checked-state ink (specificity lock)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/styles.css'), 'utf8');
    const rowChecked = css.indexOf(".so-dropdown__item[aria-checked='true'] {");
    const dangerChecked = css.indexOf(".so-dropdown__item--danger[aria-checked='true'] {");
    const checkPrimary = css.indexOf(".so-dropdown__item[aria-checked='true'] .so-dropdown__check {");
    const checkDanger = css.indexOf(
      ".so-dropdown__item--danger[aria-checked='true'] .so-dropdown__check {"
    );
    expect(dangerChecked, 'danger row rule').toBeGreaterThanOrEqual(0);
    expect(checkDanger, 'danger check rule').toBeGreaterThanOrEqual(0);
    expect(dangerChecked, 'row order').toBeGreaterThan(rowChecked);
    expect(checkDanger, 'check order').toBeGreaterThan(checkPrimary);
    expect(css.slice(dangerChecked, dangerChecked + 200)).toContain('color: var(--so-color-danger)');
    expect(css.slice(checkDanger, checkDanger + 220)).toContain('color: var(--so-color-danger)');
    // primary 那条不能被顺手删掉：非高危档的选中态仍然靠它。
    expect(css.slice(checkPrimary, checkPrimary + 120)).toContain('color: var(--so-color-primary)');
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
