import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, MouseEventHandler } from 'react';
import { cx, useChangeAlias, useControllableState, useMergedRef, type SoRootRefProps } from '../utils.js';

export interface SoSwitchProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'onClick' | 'type'>,
    SoRootRefProps<HTMLButtonElement> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Alias of `onCheckedChange`; both fire once per change. */
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export const SoSwitch = forwardRef<HTMLButtonElement, SoSwitchProps>(function SoSwitch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  disabled = false,
  label,
  className,
  children,
  onClick,
  rootRef,
  ...rest
}, ref) {
  const setNodeRef = useMergedRef<HTMLButtonElement>(ref, rootRef);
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
      ref={setNodeRef}
      type="button"
      className={cx('so-switch', disabled && 'so-switch--disabled', className)}
      role="switch"
      aria-checked={isChecked}
      aria-label={label}
      disabled={disabled}
      onClick={handleClick}
    >
      <span className="so-switch__track" aria-hidden="true">
        <span className="so-switch__thumb" />
      </span>
      {children}
    </button>
  );
});

export default SoSwitch;
