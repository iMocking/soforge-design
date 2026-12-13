import { forwardRef, useEffect, useId, useLayoutEffect } from 'react';
import type {
  ChangeEvent,
  CSSProperties,
  KeyboardEventHandler,
  TextareaHTMLAttributes
} from 'react';
import { cx, useChangeAlias, useControllableState, useForkRef, type SoRootRefProps } from '../utils.js';

export type SoTextareaSize = 'small' | 'default' | 'large';
export type SoTextareaResize = 'none' | 'vertical' | 'both';

/**
 * 属性透传到原生 `<textarea>`。`ref` 给可聚焦的 `<textarea>`，`rootRef` 给最外层的
 * `div.so-textarea`（计数条也在其中），与 `SoInput` 同一口径。
 */
export interface SoTextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'defaultValue' | 'onChange' | 'size' | 'value'>,
    SoRootRefProps<HTMLDivElement> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: string) => void;
  size?: SoTextareaSize;
  invalid?: boolean;
  error?: string;
  showCount?: boolean;
  autoResize?: boolean;
  resize?: SoTextareaResize;
  onEnter?: KeyboardEventHandler<HTMLTextAreaElement>;
}

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

function mergeIds(...values: Array<string | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value)))).join(' ') || undefined;
}

export const SoTextarea = forwardRef<HTMLTextAreaElement, SoTextareaProps>(function SoTextarea({
  id,
  className,
  value,
  defaultValue,
  onValueChange,
  onChange,
  size = 'default',
  invalid = false,
  error,
  showCount = false,
  autoResize = false,
  resize = 'vertical',
  onEnter,
  rows = 3,
  disabled = false,
  readOnly = false,
  maxLength,
  style,
  onKeyDown,
  rootRef,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...rest
}, forwardedRef) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const [textareaRef, internalRef] = useForkRef<HTMLTextAreaElement>(forwardedRef);
  const handleValueChange = useChangeAlias<string>(onValueChange, onChange);
  const [displayValue, setDisplayValue] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? '',
    onChange: handleValueChange
  });
  const hasError = Boolean(error);
  const isInvalid = invalid || hasError;
  const errorId = `${textareaId}-error`;
  const describedBy = mergeIds(ariaDescribedBy, hasError ? errorId : undefined);
  const styleHeight = style?.height;

  useIsomorphicLayoutEffect(() => {
    const element = internalRef.current;
    if (!element || !autoResize) return;

    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;

    return () => {
      element.style.height =
        styleHeight === undefined
          ? ''
          : typeof styleHeight === 'number'
            ? `${styleHeight}px`
            : styleHeight;
    };
  }, [autoResize, displayValue, rows, styleHeight]);

  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDisplayValue(event.currentTarget.value);
  };

  const handleKeyDown: KeyboardEventHandler<HTMLTextAreaElement> = (event) => {
    onKeyDown?.(event);
    if (
      !event.defaultPrevented &&
      event.key === 'Enter' &&
      !event.nativeEvent.isComposing &&
      !event.shiftKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      onEnter?.(event);
    }
  };

  const mergedStyle: CSSProperties | undefined = autoResize
    ? { ...style, overflowY: 'hidden' }
    : style;

  return (
    <div
      ref={rootRef}
      className={cx(
        'so-textarea',
        `so-textarea--${size}`,
        isInvalid && 'so-textarea--invalid',
        disabled && 'so-textarea--disabled',
        className
      )}
    >
      <textarea
        {...rest}
        ref={textareaRef}
        id={textareaId}
        className="so-textarea__native"
        value={displayValue}
        rows={rows}
        disabled={disabled}
        readOnly={readOnly}
        maxLength={maxLength}
        style={mergedStyle}
        data-resize={autoResize ? 'none' : resize}
        aria-invalid={isInvalid ? true : ariaInvalid}
        aria-describedby={describedBy}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />
      {hasError || showCount ? (
        <div className="so-textarea__footer">
          {hasError ? (
            <span className="so-field__error" id={errorId}>
              {error}
            </span>
          ) : null}
          {showCount ? (
            <span className="so-textarea__count">
              {displayValue.length}
              {maxLength ? ` / ${maxLength}` : null}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

export default SoTextarea;
