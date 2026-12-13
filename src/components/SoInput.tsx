import { forwardRef, useId, useState } from 'react';
import type {
  ChangeEvent,
  InputHTMLAttributes,
  KeyboardEventHandler,
  ReactNode
} from 'react';
import { cx, mergeIds, useChangeAlias, useControllableState, useForkRef, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { type SoStyleProps } from '../style-props.js';
import { useLocale } from '../locale.js';

export type SoInputSize = 'small' | 'default' | 'large';

/**
 * G0-3 部件名。注意库内类名是 `so-control__*` 家族（wrapper 与 control 分两层），部件键名取元素
 * 名而非前缀：`input` 对 `so-control__input`，`clear` 对 `so-control__clear`。密码可见切换与清除
 * 按钮共用 `so-control__clear` 的观感，但分属 `passwordToggle` / `clear` 两个键，注入时不必互相让步。
 */
export type SoInputPart =
  | 'root'
  | 'control'
  | 'input'
  | 'prefix'
  | 'suffix'
  | 'clear'
  | 'passwordToggle'
  | 'count'
  | 'error';

/**
 * 属性透传到原生 `<input>`。两个 ref 落点分开：`ref` 给可聚焦的 `<input>`（表单库要的就是它），
 * `rootRef` 给最外层的 `div.so-input-wrapper`（「点外面关闭」「滚动到字段」看的是容器）。
 */
export interface SoInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'defaultValue' | 'onChange' | 'prefix' | 'size' | 'value'>,
    SoRootRefProps<HTMLDivElement>,
    SoStyleProps<SoInputPart> {
  value?: string | number | null;
  defaultValue?: string | number | null;
  onValueChange?: (value: string) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: string) => void;
  size?: SoInputSize;
  invalid?: boolean;
  error?: string;
  clearable?: boolean;
  showCount?: boolean;
  prefix?: ReactNode;
  suffix?: ReactNode;
  onClear?: () => void;
  onEnter?: KeyboardEventHandler<HTMLInputElement>;
}

export const SoInput = forwardRef<HTMLInputElement, SoInputProps>(function SoInput({
  id,
  className,
  classNames,
  styles,
  value,
  defaultValue,
  onValueChange,
  onChange,
  size = 'default',
  invalid = false,
  error,
  clearable = false,
  showCount = false,
  prefix,
  suffix,
  onClear,
  onEnter,
  type = 'text',
  disabled = false,
  readOnly = false,
  maxLength,
  autoComplete = 'off',
  onKeyDown,
  rootRef,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...rest
}, forwardedRef) {
  const X = useIcon('close');
  const Eye = useIcon('eye');
  const EyeOff = useIcon('eyeOff');
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [inputRef, internalRef] = useForkRef<HTMLInputElement>(forwardedRef);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const { strings } = useLocale();
  const handleValueChange = useChangeAlias<string>(onValueChange, onChange);
  const [displayValue, setDisplayValue] = useControllableState<string>({
    value: value === undefined ? undefined : value === null ? '' : String(value),
    defaultValue: defaultValue === undefined || defaultValue === null ? '' : String(defaultValue),
    onChange: handleValueChange
  });
  const hasError = Boolean(error);
  const isInvalid = invalid || hasError;
  const errorId = `${inputId}-error`;
  const describedBy = mergeIds(ariaDescribedBy, hasError ? errorId : undefined);
  const canClear = clearable && displayValue.length > 0 && !disabled && !readOnly;
  const actualType = type === 'password' && passwordVisible ? 'text' : type;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDisplayValue(event.currentTarget.value);
  };

  const handleClear = () => {
    setDisplayValue('');
    onClear?.();
    internalRef.current?.focus();
  };

  const handleKeyDown: KeyboardEventHandler<HTMLInputElement> = (event) => {
    onKeyDown?.(event);
    if (
      !event.defaultPrevented &&
      event.key === 'Enter' &&
      !event.nativeEvent.isComposing
    ) {
      onEnter?.(event);
    }
  };

  return (
    <div
      ref={rootRef}
      className={cx('so-input-wrapper', className, classNames?.root)}
      style={styles?.root}
    >
      <div
        className={cx(
          'so-control',
          `so-control--${size}`,
          isInvalid && 'so-control--invalid',
          disabled && 'so-control--disabled',
          classNames?.control
        )}
        style={styles?.control}
      >
        {prefix !== undefined && prefix !== null ? (
          <span className={cx('so-control__prefix', classNames?.prefix)} style={styles?.prefix}>
            {prefix}
          </span>
        ) : null}
        <input
          {...rest}
          ref={inputRef}
          id={inputId}
          className={cx('so-control__input', classNames?.input)}
          style={styles?.input}
          type={actualType}
          value={displayValue}
          disabled={disabled}
          readOnly={readOnly}
          maxLength={maxLength}
          autoComplete={autoComplete}
          aria-invalid={isInvalid ? true : ariaInvalid}
          aria-describedby={describedBy}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
        />
        {canClear ? (
          <button
            type="button"
            className={cx('so-control__clear', classNames?.clear)}
            style={styles?.clear}
            aria-label={strings.clearInput}
            onMouseDown={(event) => event.preventDefault()}
            onClick={handleClear}
          >
            <X size={14} aria-hidden="true" />
          </button>
        ) : null}
        {type === 'password' ? (
          <button
            type="button"
            className={cx('so-control__clear', classNames?.passwordToggle)}
            style={styles?.passwordToggle}
            disabled={disabled}
            aria-label={passwordVisible ? strings.hidePassword : strings.showPassword}
            aria-pressed={passwordVisible}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setPasswordVisible((visible) => !visible)}
          >
            {passwordVisible ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            )}
          </button>
        ) : null}
        {suffix !== undefined && suffix !== null ? (
          <span className={cx('so-control__suffix', classNames?.suffix)} style={styles?.suffix}>
            {suffix}
          </span>
        ) : null}
        {showCount ? (
          <span className={cx('so-control__count', classNames?.count)} style={styles?.count}>
            {displayValue.length}
            {maxLength ? ` / ${maxLength}` : null}
          </span>
        ) : null}
      </div>
      {hasError ? (
        <p
          className={cx('so-field__error', classNames?.error)}
          style={styles?.error}
          id={errorId}
        >
          {error}
        </p>
      ) : null}
    </div>
  );
});

export default SoInput;
