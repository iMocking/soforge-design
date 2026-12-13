import {
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useRef
} from 'react';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/react';
import {
  cx,
  Portal,
  scrollIntoViewIfNeeded,
  useChangeAlias,
  useControllableState,
  type SoRootRefProps
} from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { resolvePlacement, type SoPlacementInput } from '../placement.js';
import { type SoContainerProps } from '../overlay.js';
import { useLocale } from '../locale.js';

export interface SoDropdownItem {
  key: string;
  label?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
  checked?: boolean;
}

/**
 * G1-6：这里曾经是手写的 12 值联合（与 `SoTooltip` 那份 `= Placement`、`SoPopconfirm` 的第三份
 * 并存）。三处现在共用 `SoPlacement`，并且都额外接受 AntD 风格别名（`topLeft` → `top-start`）。
 */
export type SoDropdownPlacement = SoPlacementInput;

/**
 * 根节点是浮层触发器的包裹层，库内已占用点击/键盘/悬停事件（开合与 hover 触发），
 * 因此这些键 `Omit` 掉；`data-*`、`id`、`aria-*`、样式与其余原生事件透传到根节点。
 */
export interface SoDropdownProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'onClick' | 'onKeyDown' | 'onMouseEnter' | 'onMouseLeave' | 'onSelect'
  >,
  SoRootRefProps<HTMLDivElement>,
  SoContainerProps {
  items: SoDropdownItem[];
  value?: string;
  onSelect?: (item: SoDropdownItem) => void;
  /** Alias of `onSelect`; both fire once per choice. */
  onValueChange?: (item: SoDropdownItem) => void;
  placement?: SoDropdownPlacement;
  trigger?: 'click' | 'hover';
  disabled?: boolean;
  /** Controlled panel state; pair with `onOpenChange`. */
  open?: boolean;
  /** Initial panel state for uncontrolled use. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  label?: ReactNode;
  children?: ReactNode;
  className?: string;
}

interface TriggerProps {
  'aria-haspopup'?: 'menu';
  'aria-expanded'?: boolean;
  'aria-controls'?: string;
  'aria-disabled'?: boolean | 'true' | 'false';
  disabled?: boolean;
}

const FLOATING_MIDDLEWARE = [offset(6), flip(), shift({ padding: 8 })];
const MENU_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

export function SoDropdown({
  items,
  value,
  onSelect,
  onValueChange,
  placement = 'bottom-start',
  trigger = 'click',
  disabled = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  label,
  children,
  className,
  container,
  rootRef,
  ...rest
}: SoDropdownProps) {
  const Check = useIcon('check');
  const menuId = useId();
  const { strings } = useLocale();
  const handleSelect = useChangeAlias<SoDropdownItem>(onSelect, onValueChange);
  const [open, setOpen] = useControllableState<boolean>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const childTrigger =
    isValidElement<TriggerProps>(children) && children.type !== Fragment ? children : null;
  const isDisabled =
    disabled ||
    childTrigger?.props.disabled === true ||
    childTrigger?.props['aria-disabled'] === true ||
    childTrigger?.props['aria-disabled'] === 'true';
  const menuLabel =
    typeof label === 'string'
      ? label
      : typeof children === 'string'
        ? children
        : strings.menu;

  const { refs, floatingStyles } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: resolvePlacement(placement),
    strategy: 'fixed',
    middleware: FLOATING_MIDDLEWARE,
    whileElementsMounted: autoUpdate
  });

  function clearCloseTimer() {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function openMenu() {
    if (isDisabled || open) return;
    clearCloseTimer();
    setOpen(true);
  }

  function restoreTriggerFocus() {
    const target =
      triggerRef.current?.querySelector<HTMLElement>(
        'button:not(:disabled), a[href], [role="button"], [tabindex]:not([tabindex="-1"])'
      ) ?? triggerRef.current;
    target?.focus();
  }

  function closeMenu(restoreFocus = false) {
    clearCloseTimer();
    setOpen(false);
    if (restoreFocus) restoreTriggerFocus();
  }

  function scheduleHoverClose() {
    if (trigger !== 'hover' || !open) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => closeMenu(true), 120);
  }

  function choose(item: SoDropdownItem) {
    if (item.disabled || item.divider) return;
    handleSelect(item);
    closeMenu(true);
  }

  function handleTriggerClick(event: MouseEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return;
    if (isDisabled) {
      event.preventDefault();
      return;
    }
    if (open) closeMenu(true);
    else openMenu();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || isDisabled) return;
    if (open && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (!open && (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openMenu();
    }
  }

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (!MENU_KEYS.includes(event.key)) return;
    event.preventDefault();

    const enabledItems = items
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !item.disabled && !item.divider);
    if (enabledItems.length === 0) return;

    const currentIndex = enabledItems.findIndex(
      ({ index }) => itemRefs.current[index] === document.activeElement
    );
    let nextIndex = currentIndex;
    if (event.key === 'ArrowDown') {
      nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % enabledItems.length;
    } else if (event.key === 'ArrowUp') {
      nextIndex = currentIndex < 0 ? enabledItems.length - 1 : (currentIndex - 1 + enabledItems.length) % enabledItems.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else {
      nextIndex = enabledItems.length - 1;
    }

    const target = enabledItems[nextIndex];
    if (target) {
      itemRefs.current[target.index]?.focus();
      scrollIntoViewIfNeeded(itemRefs.current[target.index]);
    }
  }

  useEffect(() => {
    if (isDisabled) setOpen(false);
  }, [isDisabled]);

  useEffect(() => {
    if (!open) return;
    const firstItem = itemRefs.current.find(
      (element): element is HTMLButtonElement => element !== null
    );
    firstItem?.focus();

    function handleOutsidePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      clearCloseTimer();
      setOpen(false);
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [open]);

  useEffect(() => clearCloseTimer, []);

  const triggerA11yProps: TriggerProps = {
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    'aria-disabled': isDisabled || undefined
  };

  let triggerElement: ReactNode;
  if (childTrigger) {
    const nativeDisabledProps =
      typeof childTrigger.type === 'string' && childTrigger.type === 'button'
        ? { disabled: isDisabled }
        : 'disabled' in childTrigger.props
          ? { disabled: isDisabled }
          : {};
    triggerElement = cloneElement(childTrigger, {
      ...triggerA11yProps,
      ...nativeDisabledProps
    });
  } else if (children !== undefined && children !== null) {
    triggerElement = (
      <span
        className="so-dropdown__trigger"
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        {...triggerA11yProps}
      >
        {children}
      </span>
    );
  } else {
    triggerElement = (
      <button
        type="button"
        className="so-button so-button--secondary"
        disabled={isDisabled}
        {...triggerA11yProps}
      >
        {label ?? strings.menu}
      </button>
    );
  }

  return (
    <>
      <div
        {...rest}
        ref={(element) => {
          triggerRef.current = element;
          refs.setReference(element);
          if (typeof rootRef === 'function') rootRef(element);
          else if (rootRef) (rootRef as { current: HTMLDivElement | null }).current = element;
        }}
        className={cx('so-dropdown', className)}
        tabIndex={-1}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        onMouseEnter={() => {
          if (trigger === 'hover') openMenu();
        }}
        onMouseLeave={scheduleHoverClose}
      >
        {triggerElement}
      </div>
      {open && (
        <Portal container={container}>
          <div
            ref={(element) => {
              menuRef.current = element;
              refs.setFloating(element);
            }}
            className={cx('so-dropdown__menu', 'so-popover')}
            style={floatingStyles}
            role="menu"
            aria-label={menuLabel}
            tabIndex={-1}
            onKeyDown={handleMenuKeyDown}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleHoverClose}
          >
            {items.map((item, index) => {
              if (item.divider) {
                return <div key={item.key} className="so-dropdown__divider" role="separator" />;
              }

              const checkbox = item.checked !== undefined;
              const showCheck = item.checked === true || (!checkbox && item.key === value);
              return (
                <button
                  key={item.key}
                  ref={(element) => {
                    itemRefs.current[index] = element;
                  }}
                  type="button"
                  className={cx('so-dropdown__item', item.danger && 'so-dropdown__item--danger')}
                  role={checkbox ? 'menuitemcheckbox' : 'menuitem'}
                  aria-checked={checkbox ? item.checked : undefined}
                  disabled={item.disabled}
                  onClick={() => choose(item)}
                >
                  {item.icon !== undefined && item.icon !== null && (
                    <span aria-hidden="true">{item.icon}</span>
                  )}
                  <span className="so-dropdown__label">
                    {item.label}
                    {item.description !== undefined && item.description !== null && (
                      <>
                        <br />
                        <span className="so-dropdown__description">{item.description}</span>
                      </>
                    )}
                  </span>
                  {showCheck && <Check className="so-dropdown__check" size={14} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </Portal>
      )}
    </>
  );
}

export default SoDropdown;
