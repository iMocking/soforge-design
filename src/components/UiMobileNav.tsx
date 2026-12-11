import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState } from '../utils.js';
import { useLocale } from '../locale.js';

export interface UiMobileNavItem {
  key: string;
  label: ReactNode;
  icon: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}

/** 属性透传到根 `nav`。`onChange` 是原生事件，本组件用 `onValueChange` 的别名 `onChange` 承担值变更。 */
export interface UiMobileNavProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  items: UiMobileNavItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: string) => void;
  fixed?: boolean;
  className?: string;
}

export function UiMobileNav({
  items,
  value,
  defaultValue,
  onValueChange,
  onChange,
  fixed = true,
  className,
  ...rest
}: UiMobileNavProps) {
  const { strings } = useLocale();
  const firstEnabledKey = items.find((item) => !item.disabled)?.key ?? '';
  const handleValueChange = useChangeAlias<string>(onValueChange, onChange);
  const [activeKey, setActiveKey] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? firstEnabledKey,
    onChange: handleValueChange
  });

  return (
    <nav
      {...rest}
      className={cx('ui-mobile-nav', className)}
      aria-label={rest['aria-label'] ?? strings.mobileNav}
      style={fixed ? rest.style : { ...rest.style, position: 'static' }}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            className="ui-mobile-nav__item"
            aria-current={active ? 'page' : undefined}
            disabled={item.disabled}
            onClick={() => {
              if (!item.disabled) setActiveKey(item.key);
            }}
          >
            <span aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== null && item.badge !== '' && (
              <span className="ui-mobile-nav__badge">{item.badge}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default UiMobileNav;
