import { forwardRef, useId } from 'react';
import type { ChangeEvent, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, useForkRef, type SoRootRefProps } from '../utils.js';

export type SoRadioValue = string | number;
export type SoRadioGroupDirection = 'horizontal' | 'vertical';

/**
 * 属性透传到原生 `<input type="radio">`。`ref` 给那个 input，`rootRef` 给最外层的
 * `label.so-radio`，与 `SoCheckbox` 同一口径。
 */
export interface SoRadioProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'checked' | 'defaultChecked' | 'onChange' | 'type' | 'size'
  >,
    SoRootRefProps<HTMLLabelElement> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Alias of `onCheckedChange`; both fire once per change. */
  onChange?: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface SoRadioOption {
  label: ReactNode;
  value: SoRadioValue;
  description?: ReactNode;
  disabled?: boolean;
}

export interface SoRadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'>,
  SoRootRefProps<HTMLDivElement> {
  options: readonly SoRadioOption[];
  value?: SoRadioValue;
  defaultValue?: SoRadioValue;
  onValueChange?: (value: SoRadioValue) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: SoRadioValue) => void;
  name?: string;
  direction?: SoRadioGroupDirection;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

function hasContent(value: ReactNode) {
  return value !== undefined && value !== null && value !== false && value !== '';
}

export const SoRadio = forwardRef<HTMLInputElement, SoRadioProps>(function SoRadio({
  id,
  className,
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  disabled = false,
  label,
  description,
  children,
  rootRef,
  ...rest
}, forwardedRef) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [inputRef] = useForkRef<HTMLInputElement>(forwardedRef);
  const handleCheckedChange = useChangeAlias<boolean>(onCheckedChange, onChange);
  const [isChecked, setIsChecked] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange: handleCheckedChange
  });
  const visibleLabel = children ?? label;
  const showBody = hasContent(visibleLabel) || hasContent(description);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setIsChecked(event.currentTarget.checked);
  };

  return (
    <label
      ref={rootRef}
      className={cx('so-radio', disabled && 'so-radio--disabled', className)}
      htmlFor={inputId}
    >
      <input
        {...rest}
        ref={inputRef}
        id={inputId}
        className="so-radio__native"
        type="radio"
        checked={isChecked}
        disabled={disabled}
        onChange={handleChange}
      />
      <span className="so-radio__control" aria-hidden="true" data-checked={isChecked} />
      {showBody ? (
        <span className="so-radio__content">
          {hasContent(visibleLabel) ? visibleLabel : null}
          {hasContent(description) ? (
            <span className="so-radio__description">{description}</span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

export function SoRadioGroup({
  options,
  value,
  defaultValue,
  onValueChange,
  onChange,
  name,
  direction = 'horizontal',
  disabled = false,
  ariaLabel,
  className,
  rootRef,
  ...rest
}: SoRadioGroupProps) {
  const generatedName = useId();
  const groupName = name ?? generatedName;
  const handleValueChange = useChangeAlias<SoRadioValue>(onValueChange, onChange);
  const [selectedValue, setSelectedValue] = useControllableState<SoRadioValue | undefined>({
    value,
    defaultValue,
    onChange: handleValueChange
      ? (nextValue) => {
          if (nextValue !== undefined) handleValueChange(nextValue);
        }
      : undefined
  });

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx(
        'so-radio-group',
        `so-radio-group--${direction}`,
        disabled && 'so-radio-group--disabled',
        className
      )}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
    >
      {options.map((option) => (
        <SoRadio
          key={`${typeof option.value}:${String(option.value)}`}
          name={groupName}
          value={option.value}
          label={option.label}
          description={option.description}
          disabled={disabled || option.disabled}
          checked={selectedValue === option.value}
          onCheckedChange={(checked) => {
            if (checked) setSelectedValue(option.value);
          }}
        />
      ))}
    </div>
  );
}

export default SoRadio;
