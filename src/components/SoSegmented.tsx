import { useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, type SoRootRefProps } from '../utils.js';

export type SoSegmentedValue = string | number;
export type SoSegmentedSize = 'small' | 'default' | 'large';

export interface SoSegmentedOption {
  label: ReactNode;
  value: SoSegmentedValue;
  icon?: ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
}

/** 属性透传到根 `div[role="radiogroup"]`。`children` 被占用：分段内容由 `options` 渲染。 */
export interface SoSegmentedProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'>,
  SoRootRefProps<HTMLDivElement> {
  options: readonly SoSegmentedOption[];
  value?: SoSegmentedValue;
  defaultValue?: SoSegmentedValue;
  onValueChange?: (value: SoSegmentedValue) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: SoSegmentedValue) => void;
  size?: SoSegmentedSize;
  block?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

const navigationKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);

export function SoSegmented({
  options,
  value,
  defaultValue,
  onValueChange,
  onChange,
  size = 'default',
  block = false,
  disabled = false,
  ariaLabel,
  className,
  rootRef,
  ...rest
}: SoSegmentedProps) {
  const handleValueChange = useChangeAlias<SoSegmentedValue>(onValueChange, onChange);
  const [selectedValue, setSelectedValue] = useControllableState<SoSegmentedValue | undefined>({
    value,
    defaultValue,
    onChange: (nextValue) => {
      if (nextValue !== undefined) handleValueChange(nextValue);
    }
  });
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const enabledIndexes = options
    .map((option, index) => (!option.disabled ? index : -1))
    .filter((index) => index >= 0);
  const selectedEnabledIndex = options.findIndex(
    (option) => !option.disabled && option.value === selectedValue
  );
  const tabStopIndex = selectedEnabledIndex >= 0 ? selectedEnabledIndex : enabledIndexes[0];

  const select = (option: SoSegmentedOption) => {
    if (!disabled && !option.disabled) setSelectedValue(option.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!navigationKeys.has(event.key) || disabled || enabledIndexes.length === 0) return;
    event.preventDefault();

    const currentPosition = enabledIndexes.indexOf(index);
    let nextPosition = currentPosition;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextPosition =
        currentPosition < 0
          ? enabledIndexes.length - 1
          : (currentPosition - 1 + enabledIndexes.length) % enabledIndexes.length;
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextPosition = currentPosition < 0 ? 0 : (currentPosition + 1) % enabledIndexes.length;
    } else if (event.key === 'Home') {
      nextPosition = 0;
    } else {
      nextPosition = enabledIndexes.length - 1;
    }

    const targetIndex = enabledIndexes[nextPosition];
    const target = options[targetIndex];
    if (!target) return;
    select(target);
    buttonRefs.current[targetIndex]?.focus();
  };

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx(
        'so-segmented',
        `so-segmented--${size}`,
        block && 'so-segmented--block',
        disabled && 'so-segmented--disabled',
        className
      )}
      role="radiogroup"
      aria-label={ariaLabel ?? rest['aria-label']}
      aria-orientation="horizontal"
      aria-disabled={disabled || undefined}
    >
      {options.map((option, index) => {
        const selected = option.value === selectedValue;
        const optionDisabled = disabled || option.disabled;

        return (
          <button
            key={`${typeof option.value}:${String(option.value)}`}
            ref={(element) => {
              buttonRefs.current[index] = element;
            }}
            type="button"
            className="so-segmented__option"
            role="radio"
            aria-label={option.ariaLabel}
            aria-checked={selected}
            tabIndex={!optionDisabled && index === tabStopIndex ? 0 : -1}
            disabled={optionDisabled}
            onClick={() => select(option)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.icon !== undefined && option.icon !== null && option.icon !== false ? (
              <span className="so-segmented__icon" aria-hidden="true">
                {option.icon}
              </span>
            ) : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default SoSegmented;
