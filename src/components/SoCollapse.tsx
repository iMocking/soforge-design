import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';

export interface SoCollapseItem {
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
export interface SoCollapseProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'>,
  SoRootRefProps<HTMLDivElement> {
  items: readonly SoCollapseItem[];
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

export function SoCollapse({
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
  rootRef,
  ...rest
}: SoCollapseProps) {
  const ChevronRight = useIcon('chevronRight');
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
      ref={rootRef}
      {...rest}
      className={cx(
        'so-collapse',
        bordered && 'so-collapse--bordered',
        ghost && 'so-collapse--ghost',
        accordion && 'so-collapse--accordion',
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
              'so-collapse__item',
              expanded && 'so-collapse__item--active',
              item.disabled && 'so-collapse__item--disabled'
            )}
          >
            <button
              id={triggerId}
              type="button"
              className="so-collapse__trigger"
              disabled={item.disabled}
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => toggleItem(item.key)}
            >
              <span className="so-collapse__title">{item.title}</span>
              {item.label !== undefined && item.label !== null && (
                <span className="so-collapse__label">{item.label}</span>
              )}
              {showArrow && (
                <span className="so-collapse__arrow" aria-hidden="true">
                  <ChevronRight size={16} />
                </span>
              )}
            </button>
            {item.extra !== undefined && item.extra !== null && (
              <div className="so-collapse__extra">{item.extra}</div>
            )}
            <div
              id={panelId}
              className="so-collapse__panel"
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

export default SoCollapse;
