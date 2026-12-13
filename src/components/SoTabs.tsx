import { useId, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { cx, useChangeAlias, useControllableState, type SoRootRefProps } from '../utils.js';

export interface SoTabItem {
  key: string;
  title: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
}

/** 属性透传到根节点。`children` 被占用：它在本组件里可以是「渲染函数」；`onChange` 承担值变更。 */
export interface SoTabsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'>,
  SoRootRefProps<HTMLDivElement> {
  items: SoTabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: string) => void;
  stretch?: boolean;
  children?: ReactNode | ((activeKey: string) => ReactNode);
  className?: string;
}

export function SoTabs({
  items,
  value,
  defaultValue,
  onValueChange,
  onChange,
  stretch = false,
  children,
  className,
  rootRef,
  ...rest
}: SoTabsProps) {
  const instanceId = useId();
  const firstEnabledKey = items.find((item) => !item.disabled)?.key ?? '';
  const handleValueChange = useChangeAlias<string>(onValueChange, onChange);
  const [activeKey, setActiveKey] = useControllableState<string>({
    value,
    defaultValue: defaultValue ?? firstEnabledKey,
    onChange: handleValueChange
  });
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeItem = items.find((item) => item.key === activeKey);
  const firstEnabledIndex = items.findIndex((item) => !item.disabled);
  const panelId = `${instanceId}-panel`;

  function select(item: SoTabItem) {
    if (!item.disabled) setActiveKey(item.key);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();

    const enabledItems = items
      .map((item, itemIndex) => ({ item, itemIndex }))
      .filter(({ item }) => !item.disabled);
    if (enabledItems.length === 0) return;

    const currentIndex = enabledItems.findIndex(({ itemIndex }) => itemIndex === index);
    let nextIndex = currentIndex;
    if (event.key === 'ArrowLeft') {
      nextIndex = currentIndex < 0 ? enabledItems.length - 1 : (currentIndex - 1 + enabledItems.length) % enabledItems.length;
    } else if (event.key === 'ArrowRight') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % enabledItems.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else {
      nextIndex = enabledItems.length - 1;
    }

    const target = enabledItems[nextIndex];
    if (!target) return;
    select(target.item);
    tabRefs.current[target.itemIndex]?.focus();
  }

  return (
    <div ref={rootRef} {...rest} className={cx('so-tabs', stretch && 'so-tabs--stretch', className)}>
      <div className="so-tabs__list" role="tablist" aria-orientation="horizontal">
        {items.map((item, index) => {
          const selected = item.key === activeKey;
          const tabId = `${instanceId}-tab-${index}`;
          const tabbable = selected || (!activeItem && index === firstEnabledIndex);

          return (
            <button
              key={item.key}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              className="so-tab"
              role="tab"
              id={tabId}
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={item.disabled ? -1 : tabbable ? 0 : -1}
              disabled={item.disabled}
              onClick={() => select(item)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span>{item.title}</span>
              {item.badge !== undefined && item.badge !== null && item.badge !== '' && (
                <span className="so-tab__badge">{item.badge}</span>
              )}
            </button>
          );
        })}
      </div>
      {activeItem && (
        <div
          className="so-tabs__panel"
          role="tabpanel"
          id={panelId}
          aria-labelledby={`${instanceId}-tab-${items.indexOf(activeItem)}`}
          tabIndex={0}
        >
          {typeof children === 'function' ? children(activeKey) : children}
        </div>
      )}
    </div>
  );
}

export default SoTabs;
