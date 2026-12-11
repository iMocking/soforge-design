import { ChevronRight } from 'lucide-react';
import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState } from '../utils.js';

export interface UiCollapseItem {
  key: string;
  title: ReactNode;
  label?: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  showArrow?: boolean;
  extra?: ReactNode;
  destroyInactive?: boolean;
}

/** 属性透传到根 `div[role="group"]`。`children` 由 `items` 渲染，`onChange` 是值变更回调。 */
export interface UiCollapseProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'> {
  items: readonly UiCollapseItem[];
  activeKey?: string | string[];
  defaultActiveKey?: string | string[];
  onValueChange?: (keys: string[]) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (keys: string[]) => void;
  accordion?: boolean;
  bordered?: boolean;
  ghost?: boolean;
  destroyInactive?: boolean;
  ariaLabel?: string;
  className?: string;
}

function normalizeKeys(value: string | string[] | undefined): string[] {
  const keys = value === undefined ? [] : Array.isArray(value) ? value : [value];
  return [...new Set(keys)];
}

export function UiCollapse({
  items,
  activeKey,
  defaultActiveKey,
  onValueChange,
  onChange,
  accordion = false,
  bordered = true,
  ghost = false,
  destroyInactive = false,
  ariaLabel,
  className,
  ...rest
}: UiCollapseProps) {
  const instanceId = useId();
  const handleValueChange = useChangeAlias<string[]>(onValueChange, onChange);
  const [currentKeys, setActiveKeys] = useControllableState<string[]>({
    value: activeKey === undefined ? undefined : normalizeKeys(activeKey),
    defaultValue: normalizeKeys(defaultActiveKey),
    onChange: handleValueChange
  });
  const activeKeys = accordion ? currentKeys.slice(0, 1) : currentKeys;

  function toggleItem(key: string) {
    const expanded = activeKeys.includes(key);
    const nextKeys = accordion
      ? expanded ? [] : [key]
      : expanded
        ? activeKeys.filter((active) => active !== key)
        : [...activeKeys, key];
    setActiveKeys(nextKeys);
  }

  return (
    <div
      {...rest}
      className={cx(
        'ui-collapse',
        bordered && 'ui-collapse--bordered',
        ghost && 'ui-collapse--ghost',
        accordion && 'ui-collapse--accordion',
        className
      )}
      role="group"
      aria-label={ariaLabel ?? rest['aria-label']}
    >
      {items.map((item, index) => {
        const expanded = activeKeys.includes(item.key);
        const triggerId = `${instanceId}-trigger-${index}`;
        const panelId = `${instanceId}-panel-${index}`;
        const showArrow = item.showArrow ?? true;
        const destroy = item.destroyInactive ?? destroyInactive;

        return (
          <div
            key={item.key}
            className={cx(
              'ui-collapse__item',
              expanded && 'ui-collapse__item--active',
              item.disabled && 'ui-collapse__item--disabled'
            )}
          >
            <button
              id={triggerId}
              type="button"
              className="ui-collapse__trigger"
              disabled={item.disabled}
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => toggleItem(item.key)}
            >
              <span className="ui-collapse__title">{item.title}</span>
              {item.label !== undefined && item.label !== null && (
                <span className="ui-collapse__label">{item.label}</span>
              )}
              {showArrow && (
                <span className="ui-collapse__arrow" aria-hidden="true">
                  <ChevronRight size={16} />
                </span>
              )}
            </button>
            {item.extra !== undefined && item.extra !== null && (
              <div className="ui-collapse__extra">{item.extra}</div>
            )}
            <div
              id={panelId}
              className="ui-collapse__panel"
              role="region"
              aria-labelledby={triggerId}
              hidden={!expanded}
            >
              {(!destroy || expanded) && item.children}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default UiCollapse;
