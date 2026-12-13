import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, type SoRootRefProps } from '../utils.js';
import SoCheckbox from './SoCheckbox.js';

export type SoCheckboxValue = string | number;
export type SoCheckboxGroupOrientation = 'horizontal' | 'vertical';

export interface SoCheckboxOption {
  label: ReactNode;
  value: SoCheckboxValue;
  description?: ReactNode;
  disabled?: boolean;
}

export type SoCheckboxGroupOption = SoCheckboxOption;

export interface SoCheckboxGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'>,
  SoRootRefProps<HTMLDivElement> {
  options: readonly SoCheckboxOption[];
  value?: SoCheckboxValue[];
  defaultValue?: SoCheckboxValue[];
  onValueChange?: (value: SoCheckboxValue[]) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: SoCheckboxValue[]) => void;
  disabled?: boolean;
  orientation?: SoCheckboxGroupOrientation;
  name?: string;
}

export function SoCheckboxGroup({
  options,
  value,
  defaultValue = [],
  onValueChange,
  onChange,
  disabled = false,
  orientation = 'horizontal',
  name,
  className,
  rootRef,
  ...rest
}: SoCheckboxGroupProps) {
  const handleValueChange = useChangeAlias<SoCheckboxValue[]>(onValueChange, onChange);
  const [selectedValues, setSelectedValues] = useControllableState<SoCheckboxValue[]>({
    value,
    defaultValue,
    onChange: handleValueChange
  });

  const toggle = (optionValue: SoCheckboxValue, checked: boolean) => {
    setSelectedValues((currentValues) =>
      checked
        ? [...currentValues.filter((item) => item !== optionValue), optionValue]
        : currentValues.filter((item) => item !== optionValue)
    );
  };

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx('so-checkbox-group', `so-checkbox-group--${orientation}`, className)}
      role="group"
    >
      {options.map((option) => (
        <SoCheckbox
          key={`${typeof option.value}:${String(option.value)}`}
          label={option.label}
          description={option.description}
          name={name}
          disabled={disabled || option.disabled}
          checked={selectedValues.includes(option.value)}
          onCheckedChange={(checked) => toggle(option.value, checked)}
        />
      ))}
    </div>
  );
}

export default SoCheckboxGroup;
