import { useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { useLocale } from '../locale.js';
import type { SoContainerProps } from '../overlay.js';
import {
  SoDropdown,
  type SoDropdownItem,
  type SoDropdownPlacement
} from './SoDropdown.js';

export interface SoModelOption {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  disabled?: boolean;
}

export interface SoModelPickerProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    | 'children'
    | 'defaultValue'
    | 'onChange'
    | 'onClick'
    | 'onKeyDown'
    | 'onMouseEnter'
    | 'onMouseLeave'
    | 'onSelect'
  >,
  SoRootRefProps<HTMLDivElement>,
  SoContainerProps {
  options: SoModelOption[];
  value?: string | null;
  defaultValue?: string | null;
  onSelect?: (option: SoModelOption) => void;
  /** Alias of `onSelect`; both fire once per choice. */
  onValueChange?: (option: SoModelOption) => void;
  onManage?: () => void;
  manageLabel?: ReactNode;
  detail?: ReactNode;
  placeholder?: ReactNode;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: SoDropdownPlacement;
  className?: string;
}

const MANAGE_DIVIDER_KEY = '__so_model_divider__';
const MANAGE_KEY = '__so_model_manage__';

export function SoModelPicker({
  options,
  value,
  defaultValue,
  onSelect,
  onValueChange,
  onManage,
  manageLabel,
  detail,
  placeholder,
  disabled = false,
  open,
  defaultOpen,
  onOpenChange,
  placement = 'top-end',
  className,
  container,
  rootRef,
  ...rest
}: SoModelPickerProps) {
  const { strings } = useLocale();
  const SettingsIcon = useIcon('settings');
  const ChevronDown = useIcon('chevronDown');
  const handleSelectOption = useChangeAlias<SoModelOption>(onSelect, onValueChange);
  const [uncontrolledValue, setUncontrolledValue] = useState<string | null>(
    defaultValue ?? null
  );
  const selectedKey = value === undefined ? uncontrolledValue : value;
  const selected = options.find((option) => option.key === selectedKey) ?? null;

  const items: SoDropdownItem[] = options.map((option) => ({
    key: option.key,
    icon: option.icon,
    disabled: option.disabled,
    label: (
      <span className="so-model-picker__option">
        <span className="so-model-picker__option-label">{option.label}</span>
        {option.badge != null && <span className="so-model-picker__badge">{option.badge}</span>}
        {option.meta != null && <span className="so-model-picker__meta">{option.meta}</span>}
      </span>
    )
  }));

  if (onManage) {
    items.push({ key: MANAGE_DIVIDER_KEY, divider: true });
    items.push({
      key: MANAGE_KEY,
      icon: <SettingsIcon size={14} aria-hidden="true" />,
      label: manageLabel ?? strings.modelManage
    });
  }

  function handleDropdownSelect(item: SoDropdownItem) {
    if (item.key === MANAGE_KEY) {
      onManage?.();
      return;
    }
    const option = options.find((entry) => entry.key === item.key);
    if (!option) return;
    if (value === undefined) setUncontrolledValue(option.key);
    handleSelectOption(option);
  }

  return (
    <SoDropdown
      {...rest}
      items={items}
      value={selected?.key}
      onSelect={handleDropdownSelect}
      placement={placement}
      disabled={disabled}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      label={strings.modelSelect}
      container={container}
      rootRef={rootRef}
      className={cx('so-model-picker', className)}
    >
      <button type="button" className="so-model-picker__trigger" disabled={disabled}>
        {selected?.icon != null && (
          <span className="so-model-picker__trigger-icon" aria-hidden="true">
            {selected.icon}
          </span>
        )}
        <span
          className={cx(
            'so-model-picker__trigger-label',
            !selected && 'so-model-picker__trigger-label--placeholder'
          )}
        >
          {selected ? selected.label : (placeholder ?? strings.modelSelect)}
        </span>
        {selected && detail != null && (
          <span className="so-model-picker__trigger-detail">{detail}</span>
        )}
        <ChevronDown className="so-model-picker__caret" size={14} aria-hidden="true" />
      </button>
    </SoDropdown>
  );
}

export default SoModelPicker;
