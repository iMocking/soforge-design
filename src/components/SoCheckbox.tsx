import { forwardRef, useEffect, useId } from 'react';
import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, useForkRef, type SoRootRefProps } from '../utils.js';

/**
 * 属性透传到原生 `<input type="checkbox">`。两个 ref 落点分开：`ref` 给那个 input（表单库与
 * `indeterminate` 都只看它），`rootRef` 给最外层的 `label.so-checkbox`。
 */
export interface SoCheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'checked' | 'defaultChecked' | 'onChange' | 'type'>,
    SoRootRefProps<HTMLLabelElement> {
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

export const SoCheckbox = forwardRef<HTMLInputElement, SoCheckboxProps>(function SoCheckbox({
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
  rootRef,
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
      ref={rootRef}
      className={cx('so-checkbox', disabled && 'so-checkbox--disabled', className)}
      htmlFor={inputId}
    >
      <input
        {...rest}
        ref={inputRef}
        id={inputId}
        className="so-checkbox__native"
        type="checkbox"
        checked={isChecked}
        disabled={disabled}
        aria-checked={indeterminate ? 'mixed' : isChecked}
        onChange={handleChange}
      />
      <span
        className="so-checkbox__box"
        aria-hidden="true"
        data-checked={isChecked}
        data-indeterminate={indeterminate}
      />
      {showBody ? (
        <span className="so-checkbox__content">
          {hasContent(visibleLabel) ? visibleLabel : null}
          {hasContent(description) ? (
            <span className="so-checkbox__description">{description}</span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
});

export default SoCheckbox;
