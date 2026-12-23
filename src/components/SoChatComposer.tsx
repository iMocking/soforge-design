import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type {
  ChangeEvent,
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
import { formatString, useLocale } from '../locale.js';
import { useIcon } from '../icon-registry.js';
import { SoButton } from './SoButton.js';

export interface SoChatComposerAttachment {
  key: string;
  name: string;
  preview?: ReactNode;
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
  attachments?: SoChatComposerAttachment[];
  onRemoveAttachment?: (key: string, attachment: SoChatComposerAttachment) => void;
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
      attachments,
      onRemoveAttachment,
      className,
      rootRef,
      ...rest
    },
    forwardedRef
  ) {
    const { strings } = useLocale();
    const X = useIcon('close');
    const ArrowUp = useIcon('arrowUp');
    const AudioLines = useIcon('audioLines');
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const [setTextareaRef, internalTextareaRef] = useForkRef<HTMLTextAreaElement>(forwardedRef);
    const handleValueChange = useChangeAlias<string>(onValueChange, onChange);
    const [displayValue, setDisplayValue] = useControllableState<string>({
      value,
      defaultValue: defaultValue ?? '',
      onChange: handleValueChange
    });
    const [voiceActive, setVoiceActive] = useState(false);
    const voiceActiveRef = useRef(false);

    const attachmentList = attachments ?? [];
    const hasContent = displayValue.trim().length > 0 || attachmentList.length > 0;
    const voiceAllowed = voice && !disabled && !readOnly && !hasContent;
    const canSubmit = hasContent && !disabled && !readOnly && onSubmit !== undefined;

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

    let action: ReactNode = null;
    if (showAction && (onSubmit !== undefined || voice)) {
      if (voice && !hasContent) {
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

    const showToolbar = leading != null || trailing != null || action !== null;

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
            {attachmentList.map((attachment) => (
              <div
                key={attachment.key}
                className="so-chat-composer__attachment"
                role="listitem"
                title={attachment.name}
              >
                <span className="so-chat-composer__attachment-preview" aria-hidden="true">
                  {attachment.preview ?? (
                    <span className="so-chat-composer__attachment-fallback">
                      {attachment.name.trim().slice(0, 1).toUpperCase() || '?'}
                    </span>
                  )}
                </span>
                <span className="so-sr-only">{attachment.name}</span>
                {onRemoveAttachment && !disabled && (
                  <button
                    type="button"
                    className="so-chat-composer__attachment-remove"
                    aria-label={formatString(strings.removeAttachment, { name: attachment.name })}
                    onClick={() => handleRemoveAttachment(attachment)}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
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
        />
        {showToolbar && (
          <div className="so-chat-composer__toolbar">
            <div className="so-chat-composer__leading">{leading}</div>
            <div className="so-chat-composer__trailing">
              {trailing}
              {action}
            </div>
          </div>
        )}
      </div>
    );
  }
);

export default SoChatComposer;
