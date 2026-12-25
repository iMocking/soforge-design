import { Fragment, forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type {
  ChangeEvent,
  ClipboardEvent,
  HTMLAttributes,
  KeyboardEvent,
  PointerEvent,
  ReactNode
} from 'react';
import {
  cx,
  useChangeAlias,
  useControllableState,
  useForkRef,
  type SoRootRefProps
} from '../utils.js';
import { useLocale } from '../locale.js';
import { useIcon } from '../icon-registry.js';
import { SoButton } from './SoButton.js';
import { SoAttachmentCard, type SoAttachmentCardProps } from './SoAttachmentCard.js';
import { SoDropdown, type SoDropdownItem } from './SoDropdown.js';

export interface SoChatComposerAttachment {
  key: string;
  name: string;
  /** 图片地址（objectURL / data URL / https 均可）。内置卡片拿它渲染缩略图，库内不调 `URL.createObjectURL`。 */
  src?: string;
  /** `'file'` 强制走回退形态；省略时按有无 `src` 推断。 */
  kind?: SoAttachmentCardProps['kind'];
  /** 字节数，只在文件态那一行露出。本批随卡片字段一同改名 `size` → `bytes`（未发布字段，不留别名）。 */
  bytes?: number;
  /** 上传态：`uploading` 出转圈、`error` 换 danger 描边。 */
  status?: SoAttachmentCardProps['status'];
  /** 消费者自带的缩略图节点；它替换卡片的媒体区，卡的名字/状态/移除钮仍由卡片负责。 */
  preview?: ReactNode;
}

/**
 * 访问权限档位。库**不内置任何档位内容**（「每次询问 / 自动审批 / 完全访问」都是消费者的文案与
 * 图标）——这里只规定一个档位长什么样，选择器本身在 composer 里。
 */
export interface SoChatComposerAccessOption {
  key: string;
  label: ReactNode;
  /** 第二行说明；`SoDropdown` 会把它排在 label 下面。 */
  description?: ReactNode;
  /** 档位的图标节点。触发器镜像它，所以「图标 + 文案」就是档位差的第一通道。 */
  icon?: ReactNode;
  /** 高危档：菜单项走既有 `danger` 红（选中态也保持它，不被选中墨盖掉），触发器文字同色。不新增令牌。 */
  danger?: boolean;
  divider?: boolean;
}

export interface SoChatComposerProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'defaultValue' | 'id' | 'onChange' | 'onSubmit' | 'value'
  >,
  SoRootRefProps<HTMLDivElement> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  placeholder?: string;
  inputLabel?: string;
  id?: string;
  name?: string;
  rows?: number;
  autoResize?: boolean;
  maxLength?: number;
  disabled?: boolean;
  readOnly?: boolean;
  submitOnEnter?: boolean;
  /** Left toolbar slot: add, attach, permission selector, … */
  leading?: ReactNode;
  /** Right toolbar controls rendered before the built-in action (model picker, microphone, …). */
  trailing?: ReactNode;
  showAction?: boolean;
  /** When there is no text or attachment, the built-in action speaks instead of sending. */
  voice?: boolean;
  onVoiceStart?: () => void;
  onVoiceEnd?: () => void;
  /**
   * 语音的两种形制。`'toggle'`（本轮起的默认）＝独立麦克风钮切录音，发送位只表三态；
   * `'hold'`＝0.3.1 的形状：发送位自己就是「按住说话」的按钮。**这是行为破坏性变更**，
   * 依赖「空输入框时按住发送键说话」的消费者升级后会拿到一个麦克风钮 + 上箭头。
   */
  voiceMode?: 'toggle' | 'hold';
  /** Controlled recording state (toggle form); pair with `onRecordingChange`. */
  recording?: boolean;
  /** Initial recording state for uncontrolled use. */
  defaultRecording?: boolean;
  onRecordingChange?: (recording: boolean) => void;
  attachments?: SoChatComposerAttachment[];
  onRemoveAttachment?: (key: string, attachment: SoChatComposerAttachment) => void;
  /**
   * 传入即让内置附件卡的图区可点（`SoAttachmentCard.onPreview` 的透传）。放大浮层仍不在库里——
   * 库只负责把「点的是哪一项」交回来。**整体接管渲染（`renderAttachment`）时不走这里**，
   * 那条路径的预览由消费者自己接。
   */
  onPreviewAttachment?: (attachment: SoChatComposerAttachment) => void;
  /**
   * 内置那一排卡片的卡尺（`SoAttachmentCard.mediaSize` 的透传）：单个数＝等边方形，成对＝
   * `[宽, 高]`，缺省即卡自己的 **64×64**。**`renderAttachment` 在场时它不生效**——那条路径
   * 整体接管渲染，尺寸归消费者自己定（与 `onPreviewAttachment` 同一归属规则）。
   */
  attachmentSize?: number | [number, number];
  /** 整体接管附件区的渲染（例如要画上传进度条）。给了它，内置卡片与 `preview` 都不再出现。 */
  renderAttachment?: (attachment: SoChatComposerAttachment) => ReactNode;
  /** 附件入口的图标节点，缺省取 `paperclip` 图标位；传 `false` 连入口一起关掉。 */
  attach?: ReactNode;
  /** 原生 file input 的 `accept`。 */
  accept?: string;
  /** 原生 file input 的 `multiple`，默认 `true`。 */
  multiple?: boolean;
  /** 传了它才有附件入口（回形针 + 粘贴识别）。`origin` 区分「点了选择器」与「粘了剪贴板」。 */
  onAddFiles?: (files: File[], origin: 'picker' | 'paste') => void;
  /** 访问权限档位表。非空即渲染内建选择器；库不内置档位，也不猜默认值。 */
  accessOptions?: SoChatComposerAccessOption[];
  /** Controlled selected access tier; pair with `onAccessModeChange`. */
  accessMode?: string;
  /** Initial access tier for uncontrolled use. */
  defaultAccessMode?: string;
  onAccessModeChange?: (key: string, option: SoChatComposerAccessOption) => void;
  /** 还没选中任何档位时触发器显示的字，缺省取 `strings.chatAccess`。 */
  accessPlaceholder?: ReactNode;
  /** 生成中：发送位换成停止形制，且不再可提交。 */
  busy?: boolean;
  /** 传入即让 busy 态的停止键可用。 */
  onStop?: () => void;
  className?: string;
}

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

export const SoChatComposer = forwardRef<HTMLTextAreaElement, SoChatComposerProps>(
  function SoChatComposer(
    {
      value,
      defaultValue,
      onValueChange,
      onChange,
      onSubmit,
      placeholder,
      inputLabel,
      id,
      name,
      rows = 1,
      autoResize = true,
      maxLength,
      disabled = false,
      readOnly = false,
      submitOnEnter = true,
      leading,
      trailing,
      showAction = true,
      voice = false,
      onVoiceStart,
      onVoiceEnd,
      voiceMode = 'toggle',
      recording,
      defaultRecording = false,
      onRecordingChange,
      attachments,
      onRemoveAttachment,
      onPreviewAttachment,
      attachmentSize,
      renderAttachment,
      attach,
      accept,
      multiple = true,
      onAddFiles,
      accessOptions,
      accessMode,
      defaultAccessMode,
      onAccessModeChange,
      accessPlaceholder,
      busy = false,
      onStop,
      className,
      rootRef,
      ...rest
    },
    forwardedRef
  ) {
    const { strings } = useLocale();
    const ArrowUp = useIcon('arrowUp');
    const AudioLines = useIcon('audioLines');
    const ChevronDown = useIcon('chevronDown');
    const Mic = useIcon('mic');
    const Paperclip = useIcon('paperclip');
    const Stop = useIcon('stop');
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const [setTextareaRef, internalTextareaRef] = useForkRef<HTMLTextAreaElement>(forwardedRef);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const handleValueChange = useChangeAlias<string>(onValueChange, onChange);
    const [displayValue, setDisplayValue] = useControllableState<string>({
      value,
      defaultValue: defaultValue ?? '',
      onChange: handleValueChange
    });
    const [voiceActive, setVoiceActive] = useState(false);
    const voiceActiveRef = useRef(false);
    const [displayRecording, setDisplayRecording] = useControllableState<boolean>({
      value: recording,
      defaultValue: defaultRecording,
      onChange: onRecordingChange
    });
    const [uncontrolledAccess, setUncontrolledAccess] = useState<string | undefined>(
      defaultAccessMode
    );

    const attachmentList = attachments ?? [];
    const hasContent = displayValue.trim().length > 0 || attachmentList.length > 0;
    /**
     * `busy` 也在语音闸门里：麦克风按钮那边已经按 busy 禁用（下面 `micButton`），但闸门只关按钮
     * 不关状态机——录制中把 `busy` 打开时，action 位被「停止生成」那一臂占住，点击只能到
     * `onStop`，于是 `displayRecording` 一直为真、`onRecordingChange(false)` / `onVoiceEnd` 都发不出，
     * `busy` 一退录音又自己活过来。把 busy 计入闸门后，兜底 effect 会立刻强制释放录音态。
     */
    const voiceAllowed = voice && !disabled && !readOnly && !hasContent && !busy;
    const canSubmit =
      hasContent && !disabled && !readOnly && !busy && onSubmit !== undefined;
    const holdVoice = voiceMode === 'hold' && voice && !hasContent;

    useIsomorphicLayoutEffect(() => {
      const element = internalTextareaRef.current;
      if (!element || !autoResize) return;
      element.style.height = 'auto';
      element.style.height = `${element.scrollHeight}px`;
      return () => {
        element.style.height = '';
      };
    }, [autoResize, displayValue, rows]);

    useEffect(() => {
      if (!voiceAllowed && voiceActiveRef.current) {
        voiceActiveRef.current = false;
        setVoiceActive(false);
        onVoiceEnd?.();
      }
    }, [voiceAllowed, onVoiceEnd]);

    /**
     * 录音态只按「和当前值不同」通知一次。`voice` 关掉时 `voiceAllowed` 恒假，下面那条兜底 effect
     * 挂载即跑；没有这个比较，一次普通挂载就会把 `onVoiceEnd` / `onRecordingChange(false)` 发出去
     * （受控模式下 `useControllableState` 照样调 `onChange`，所以连消费者那边也会被通知一次「停了」）。
     */
    function setRecording(next: boolean) {
      if (next === displayRecording) return;
      setDisplayRecording(next);
      if (next) onVoiceStart?.();
      else onVoiceEnd?.();
    }

    useEffect(() => {
      if (!voiceAllowed) setRecording(false);
    }, [voiceAllowed]);

    function handleInputChange(event: ChangeEvent<HTMLTextAreaElement>) {
      setDisplayValue(event.currentTarget.value);
    }

    function handleSubmit() {
      if (!canSubmit) return;
      onSubmit?.(displayValue);
      if (value === undefined) setDisplayValue('');
    }

    function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (
        submitOnEnter &&
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !event.nativeEvent.isComposing
      ) {
        event.preventDefault();
        handleSubmit();
      }
    }

    function beginVoice() {
      if (!voiceAllowed || voiceActiveRef.current) return;
      voiceActiveRef.current = true;
      setVoiceActive(true);
      onVoiceStart?.();
    }

    function endVoice() {
      if (!voiceActiveRef.current) return;
      voiceActiveRef.current = false;
      setVoiceActive(false);
      onVoiceEnd?.();
    }

    function handleVoicePointerDown(event: PointerEvent<HTMLButtonElement>) {
      if (event.button > 0) return;
      beginVoice();
    }

    function handleVoiceKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (event.repeat) return;
      beginVoice();
    }

    function handleVoiceKeyUp(event: KeyboardEvent<HTMLButtonElement>) {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      endVoice();
    }

    function handleRemoveAttachment(attachment: SoChatComposerAttachment) {
      onRemoveAttachment?.(attachment.key, attachment);
      if (!disabled) internalTextareaRef.current?.focus();
    }

    /** 粘贴：只有挂了 `onAddFiles` 才接管，且只拦「剪贴板里确实有文件」那一次。 */
    function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>) {
      if (onAddFiles === undefined || disabled || readOnly) return;
      const files = Array.from(event.clipboardData?.files ?? []);
      if (files.length === 0) return;
      event.preventDefault();
      onAddFiles(files, 'paste');
    }

    function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
      const files = Array.from(event.target.files ?? []);
      // 复位 value，否则连续选同一个文件不再触发 change。
      event.target.value = '';
      if (files.length === 0) return;
      onAddFiles?.(files, 'picker');
    }

    const accessList = accessOptions ?? [];
    const accessKey = accessMode === undefined ? uncontrolledAccess : accessMode;
    const selectedAccess =
      accessList.find((option) => option.key === accessKey) ?? null;

    function handleAccessSelect(item: SoDropdownItem) {
      const option = accessList.find((entry) => entry.key === item.key);
      if (!option) return;
      if (accessMode === undefined) setUncontrolledAccess(option.key);
      onAccessModeChange?.(option.key, option);
    }

    let action: ReactNode = null;
    if (showAction && (onSubmit !== undefined || voice || busy)) {
      if (busy) {
        action = (
          <SoButton
            variant="primary"
            className="so-chat-composer__action"
            aria-label={strings.chatStopGeneration}
            icon={<Stop size={16} aria-hidden="true" />}
            disabled={onStop === undefined}
            onClick={onStop}
          />
        );
      } else if (holdVoice) {
        action = (
          <SoButton
            variant="primary"
            className={cx(
              'so-chat-composer__action',
              voiceActive && 'so-chat-composer__action--active'
            )}
            aria-label={strings.chatVoice}
            aria-pressed={voiceActive}
            icon={<AudioLines size={16} aria-hidden="true" />}
            disabled={disabled || readOnly}
            onPointerDown={handleVoicePointerDown}
            onPointerUp={endVoice}
            onPointerLeave={endVoice}
            onPointerCancel={endVoice}
            onBlur={endVoice}
            onKeyDown={handleVoiceKeyDown}
            onKeyUp={handleVoiceKeyUp}
          />
        );
      } else if (displayRecording) {
        action = (
          <SoButton
            variant="primary"
            className="so-chat-composer__action"
            aria-label={strings.chatStop}
            icon={<AudioLines size={16} aria-hidden="true" />}
            disabled={disabled || readOnly}
            onClick={() => setRecording(false)}
          />
        );
      } else {
        action = (
          <SoButton
            variant="primary"
            className="so-chat-composer__action"
            aria-label={strings.chatSend}
            icon={<ArrowUp size={16} aria-hidden="true" />}
            disabled={!canSubmit}
            onClick={handleSubmit}
          />
        );
      }
    }

    const micButton =
      voice && voiceMode === 'toggle' ? (
        <button
          type="button"
          className={cx(
            'so-icon-button',
            'so-chat-composer__mic',
            displayRecording && 'so-chat-composer__mic--active'
          )}
          aria-label={strings.chatMic}
          aria-pressed={displayRecording}
          disabled={disabled || readOnly || busy}
          onClick={() => setRecording(!displayRecording)}
        >
          <Mic size={16} aria-hidden="true" />
        </button>
      ) : null;

    const attachEnabled = attach !== false && onAddFiles !== undefined;
    const attachEntry = attachEnabled ? (
      <>
        <button
          type="button"
          className={cx('so-icon-button', 'so-chat-composer__attach')}
          aria-label={strings.chatAttach}
          disabled={disabled || readOnly}
          onClick={() => fileInputRef.current?.click()}
        >
          {attach ?? <Paperclip size={16} aria-hidden="true" />}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          className="so-chat-composer__file"
          accept={accept}
          multiple={multiple}
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFileInputChange}
        />
      </>
    ) : null;

    /**
     * 与附件入口同规则：`disabled || readOnly`。此前它是本文件里唯一只听 `disabled` 的入口，
     * 只读态下还能换档位——而 `readOnly` 的语义正是「不改这轮会话的属性」（麦克风、附件、
     * 提交、textarea 全按这条走）。
     */
    const accessSelector =
      accessList.length > 0 ? (
        <SoDropdown
          items={accessList.flatMap<SoDropdownItem>((option) => [
            // `SoDropdown` 的 `divider` 是「这一条本身就是分隔线」（它渲染成 separator 并丢掉 label），
            // 而档位表里的 `divider` 说的是「这一档上面画一条线」，所以在这里拆成独立的一项。
            ...(option.divider ? [{ key: `${option.key}__so_access_divider__`, divider: true }] : []),
            {
              key: option.key,
              label: option.label,
              description: option.description,
              icon: option.icon,
              danger: option.danger,
              checked: option.key === accessKey
            }
          ])}
          value={accessKey}
          onSelect={handleAccessSelect}
          placement="top-start"
          disabled={disabled || readOnly}
          label={strings.chatAccess}
          className="so-chat-composer__access"
        >
          <button
            type="button"
            className="so-chat-composer__access-trigger"
            disabled={disabled || readOnly}
            data-access-mode={accessKey}
            data-access-tone={selectedAccess?.danger ? 'danger' : undefined}
          >
            {/* 触发器此前只有可见文本当无障碍名（读屏念出「工作区可读」却不说这是什么控件）。
                用 sr-only 段而不是 `aria-label`：后者会顶掉可见文本，撞 WCAG 2.5.3「无障碍名须含
                可见文字」。`so-sr-only` 自带 `position: absolute`，绝对定位子项不参与 flex 布局，
                所以它既不占宽也不吃这条规则的 `gap: 6px`。`accessPlaceholder=""` 现在也只是「不显示
                占位文字」，按钮名仍由这一段兜住。 */}
            <span className="so-sr-only">{strings.chatAccess}</span>
            {selectedAccess?.icon != null && (
              <span className="so-chat-composer__access-icon" aria-hidden="true">
                {selectedAccess.icon}
              </span>
            )}
            <span
              className={cx(
                'so-chat-composer__access-label',
                !selectedAccess && 'so-chat-composer__access-label--placeholder'
              )}
            >
              {selectedAccess ? selectedAccess.label : (accessPlaceholder ?? strings.chatAccess)}
            </span>
            <ChevronDown className="so-chat-composer__access-caret" size={14} aria-hidden="true" />
          </button>
        </SoDropdown>
      ) : null;

    const showToolbar =
      leading != null ||
      trailing != null ||
      action !== null ||
      micButton !== null ||
      attachEntry !== null ||
      accessSelector !== null;

    return (
      <div
        {...rest}
        ref={rootRef}
        className={cx(
          'so-chat-composer',
          disabled && 'so-chat-composer--disabled',
          className
        )}
      >
        {attachmentList.length > 0 && (
          <div
            className="so-chat-composer__attachments"
            role="list"
            aria-label={strings.chatAttachments}
          >
            {attachmentList.map((attachment) =>
              renderAttachment ? (
                <Fragment key={attachment.key}>{renderAttachment(attachment)}</Fragment>
              ) : (
                <SoAttachmentCard
                  key={attachment.key}
                  role="listitem"
                  name={attachment.name}
                  src={attachment.src}
                  kind={attachment.kind}
                  bytes={attachment.bytes}
                  // 只在内置这一排透传卡尺；`renderAttachment` 那条路径在上面已经分岔出去了。
                  mediaSize={attachmentSize}
                  status={attachment.status}
                  onRemove={
                    onRemoveAttachment && !disabled
                      ? () => handleRemoveAttachment(attachment)
                      : undefined
                  }
                  // 预览是读操作，不跟着 disabled/readOnly 关：只读态里看图恰恰是主要动作。
                  onPreview={
                    onPreviewAttachment ? () => onPreviewAttachment(attachment) : undefined
                  }
                >
                  {attachment.preview}
                </SoAttachmentCard>
              )
            )}
          </div>
        )}
        <textarea
          ref={setTextareaRef}
          id={textareaId}
          name={name}
          className="so-chat-composer__input"
          value={displayValue}
          rows={rows}
          placeholder={placeholder ?? strings.chatPlaceholder}
          aria-label={inputLabel ?? strings.chatInputLabel}
          disabled={disabled}
          readOnly={readOnly}
          maxLength={maxLength}
          style={autoResize ? { overflowY: 'hidden' } : undefined}
          onChange={handleInputChange}
          onKeyDown={handleTextareaKeyDown}
          onPaste={handlePaste}
        />
        {showToolbar && (
          <div className="so-chat-composer__toolbar">
            <div className="so-chat-composer__leading">
              {leading}
              {attachEntry}
              {accessSelector}
            </div>
            <div className="so-chat-composer__trailing">
              {trailing}
              {micButton}
              {action}
            </div>
          </div>
        )}
      </div>
    );
  }
);

export default SoChatComposer;
