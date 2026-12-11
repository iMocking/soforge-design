import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, MouseEventHandler } from 'react';
import { cx, useChangeAlias, useControllableState } from '../utils.js';

export interface UiSwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'onClick' | 'type'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Alias of `onCheckedChange`; both fire once per change. */
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export const UiSwitch = forwardRef<HTMLButtonElement, UiSwitchProps>(function UiSwitch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  disabled = false,
  label,
  className,
  children,
  onClick,
  ...rest
}, ref) {
  const handleCheckedChange = useChangeAlias<boolean>(onCheckedChange, onChange);
  const [isChecked, setIsChecked] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange: handleCheckedChange
  });

  const handleClick: MouseEventHandler<HTMLButtonElement> = (event) => {
    onClick?.(event);
    if (!event.defaultPrevented) setIsChecked((currentValue) => !currentValue);
  };

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      className={cx('ui-switch', disabled && 'ui-switch--disabled', className)}
      role="switch"
      aria-checked={isChecked}
      aria-label={label}
      disabled={disabled}
      onClick={handleClick}
    >
      <span className="ui-switch__track" aria-hidden="true">
        <span className="ui-switch__thumb" />
      </span>
      {children}
    </button>
  );
});

export default UiSwitch;
