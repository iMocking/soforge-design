import { forwardRef, useEffect, useId } from 'react';
import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, useForkRef } from '../utils.js';

export interface UiCheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'checked' | 'defaultChecked' | 'onChange' | 'type'> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Alias of `onCheckedChange`; both fire once per change. */
  onChange?: (checked: boolean) => void;
  indeterminate?: boolean;
  disabled?: boolean;
  label?: ReactNode;
  description?: ReactNode;
}

function hasContent(value: ReactNode) {
  return value !== undefined && value !== null && value !== false && value !== '';
}

export const UiCheckbox = forwardRef<HTMLInputElement, UiCheckboxProps>(function UiCheckbox({
  id,
  className,
  checked,
  defaultChecked = false,
  onCheckedChange,
  onChange,
  indeterminate = false,
  disabled = false,
  label,
  description,
  children,
  ...rest
}, forwardedRef) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [inputRef, internalRef] = useForkRef<HTMLInputElement>(forwardedRef);
  const handleCheckedChange = useChangeAlias<boolean>(onCheckedChange, onChange);
  const [isChecked, setIsChecked] = useControllableState<boolean>({
    value: checked,
    defaultValue: defaultChecked,
    onChange: handleCheckedChange
  });
  const visibleLabel = children ?? label;
  const showBody = hasContent(visibleLabel) || hasContent(description);

  useEffect(() => {
    if (internalRef.current) internalRef.current.indeterminate = indeterminate;
  }, [checked, defaultChecked, indeterminate, isChecked, internalRef]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setIsChecked(event.currentTarget.checked);
  };

  return (
    <label
      className={cx('ui-checkbox', disabled && 'ui-checkbox--disabled', className)}
      htmlFor={inputId}
    >
      <input
        {...rest}
        ref={inputRef}
        id={inputId}
        className="ui-checkbox__native"
        type="checkbox"
        checked={isChecked}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : isChecked}
        onChange={handleChange}
      />
      <span
        className="ui-checkbox__box"
        aria-hidden="true"
        data-checked={isChecked}
        data-indeterminate={indeterminate}
      />
      {showBody ? (
        <span className="ui-checkbox__content">
          {hasContent(visibleLabel) ? visibleLabel : null}
          {hasContent(description) ? (
            <span className="ui-checkbox__description">{description}</span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

export default UiCheckbox;
