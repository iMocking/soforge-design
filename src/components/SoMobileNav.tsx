import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, type SoRootRefProps } from '../utils.js';
import { useLocale } from '../locale.js';

export interface SoMobileNavItem {
  key: string;
  label: ReactNode;
  icon: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}

/** 属性透传到根 `nav`。`onChange` 是原生事件，本组件用 `onValueChange` 的别名 `onChange` 承担值变更。 */
export interface SoMobileNavProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>,
  SoRootRefProps<HTMLElement> {
  items: SoMobileNavItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: string) => void;
  fixed?: boolean;
  className?: string;
}

export function SoMobileNav({
  items,
  value,
  defaultValue,
  onValueChange,
  onChange,
  fixed = true,
  className,
  rootRef,
  ...rest
}: SoMobileNavProps) {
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
      ref={rootRef}
      {...rest}
      className={cx('so-mobile-nav', className)}
      aria-label={rest['aria-label'] ?? strings.mobileNav}
      style={fixed ? rest.style : { ...rest.style, position: 'static' }}
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            className="so-mobile-nav__item"
            aria-current={active ? 'page' : undefined}
            disabled={item.disabled}
            onClick={() => {
              if (!item.disabled) setActiveKey(item.key);
            }}
          >
            <span aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== null && item.badge !== '' && (
              <span className="so-mobile-nav__badge">{item.badge}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export default SoMobileNav;
