import { forwardRef, useId } from 'react';
import type { ChangeEvent, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, useForkRef } from '../utils.js';

export type UiRadioValue = string | number;
export type UiRadioGroupDirection = 'horizontal' | 'vertical';

export interface UiRadioProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'checked' | 'defaultChecked' | 'onChange' | 'type' | 'size'
  > {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Alias of `onCheckedChange`; both fire once per change. */
  onChange?: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface UiRadioOption {
  label: ReactNode;
  value: UiRadioValue;
  description?: ReactNode;
  disabled?: boolean;
}

export interface UiRadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  options: readonly UiRadioOption[];
  value?: UiRadioValue;
  defaultValue?: UiRadioValue;
  onValueChange?: (value: UiRadioValue) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: UiRadioValue) => void;
  name?: string;
  direction?: UiRadioGroupDirection;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

function hasContent(value: ReactNode) {
  return value !== undefined && value !== null && value !== false && value !== '';
}

export const UiRadio = forwardRef<HTMLInputElement, UiRadioProps>(function UiRadio({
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
      className={cx('ui-radio', disabled && 'ui-radio--disabled', className)}
      htmlFor={inputId}
    >
      <input
        {...rest}
        ref={inputRef}
        id={inputId}
        className="ui-radio__native"
        type="radio"
        checked={isChecked}
        disabled={disabled}
        onChange={handleChange}
      />
      <span className="ui-radio__control" aria-hidden="true" data-checked={isChecked} />
      {showBody ? (
        <span className="ui-radio__content">
          {hasContent(visibleLabel) ? visibleLabel : null}
          {hasContent(description) ? (
            <span className="ui-radio__description">{description}</span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

export function UiRadioGroup({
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
  ...rest
}: UiRadioGroupProps) {
  const generatedName = useId();
  const groupName = name ?? generatedName;
  const handleValueChange = useChangeAlias<UiRadioValue>(onValueChange, onChange);
  const [selectedValue, setSelectedValue] = useControllableState<UiRadioValue | undefined>({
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
      {...rest}
      className={cx(
        'ui-radio-group',
        `ui-radio-group--${direction}`,
        disabled && 'ui-radio-group--disabled',
        className
      )}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
    >
      {options.map((option) => (
        <UiRadio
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

export default UiRadio;
