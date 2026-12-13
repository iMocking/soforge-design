import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/react';
import {
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode, Ref } from 'react';
import {
  cx,
  Portal,
  scrollIntoViewIfNeeded,
  useChangeAlias,
  useControllableState,
  useForkRef,
  type SoRootRefProps
} from '../utils.js';
import { useIcon } from '../icon-registry.js';

export type SoMenuMode = 'inline' | 'vertical' | 'horizontal';

export interface SoMenuItem {
  key: string;
  label?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
  badge?: ReactNode;
  children?: SoMenuItem[];
}

/**
 * 属性透传到根 `nav`。`children` 与 `onSelect` 由库占用（内容只来自 `items`，
 * `onSelect` 在本组件里是「选中项」语义而非原生 selection 事件），因此 `Omit`。
 */
export interface SoMenuProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onSelect'>,
  SoRootRefProps<HTMLElement> {
  items: readonly SoMenuItem[];
  mode?: SoMenuMode;
  selectedKey?: string;
  defaultSelectedKey?: string;
  onSelect?: (item: SoMenuItem) => void;
  /** Alias of `onSelect`; both fire once per selection. */
  onValueChange?: (item: SoMenuItem) => void;
  openKeys?: string[];
  defaultOpenKeys?: string[];
  onOpenChange?: (keys: string[]) => void;
  collapsed?: boolean;
  ariaLabel?: string;
  className?: string;
}

interface MenuContextValue {
  instanceId: string;
  mode: SoMenuMode;
  collapsed: boolean;
  selectedKey?: string;
  expandedKeys: string[];
  focusedKey?: string;
  toggleOpen: (key: string) => void;
  openSubmenu: (key: string) => void;
  closeSubmenu: (key: string) => void;
  focusItem: (key: string) => void;
  focusKey: (key: string) => void;
  registerTrigger: (key: string, element: HTMLButtonElement | null) => void;
  registerPopup: (key: string, element: HTMLUListElement | null) => void;
  selectItem: (item: SoMenuItem) => void;
  handleKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    item: SoMenuItem,
    siblings: readonly SoMenuItem[],
    parentKey: string | undefined
  ) => void;
}

const MenuContext = createContext<MenuContextValue | null>(null);
const SUBMENU_MIDDLEWARE = [offset(6), flip(), shift({ padding: 8 })];

function useMenuContext() {
  const context = useContext(MenuContext);
  if (!context) throw new Error('SoMenu subcomponents must be rendered inside SoMenu');
  return context;
}

function getText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') {
    return String(node);
  }
  if (Array.isArray(node)) return node.map(getText).join(' ');
  if (isValidElement<{ children?: ReactNode }>(node)) return getText(node.props.children);
  if (typeof node === 'object' && Symbol.iterator in node) {
    return Array.from(node as Iterable<ReactNode>).map(getText).join(' ');
  }
  return '';
}

function collectSubmenuKeys(items: readonly SoMenuItem[], keys = new Set<string>()) {
  for (const item of items) {
    if (item.divider) continue;
    if (item.children?.length) {
      keys.add(item.key);
      collectSubmenuKeys(item.children, keys);
    }
  }
  return keys;
}

function enabledItems(items: readonly SoMenuItem[]) {
  return items.filter((item) => !item.disabled && !item.divider);
}

function MenuList({
  items,
  depth,
  parentKey,
  parentPath = [],
  id,
  popup = false,
  style,
  listRef
}: {
  items: readonly SoMenuItem[];
  depth: number;
  parentKey?: string;
  parentPath?: string[];
  id?: string;
  popup?: boolean;
  style?: CSSProperties;
  listRef?: Ref<HTMLUListElement>;
}) {
  const { mode } = useMenuContext();

  return (
    <ul
      ref={listRef}
      id={id}
      className={cx('so-menu__list', popup && 'so-menu__popup')}
      role="menu"
      aria-orientation={mode === 'horizontal' && depth === 0 ? 'horizontal' : 'vertical'}
      style={style}
    >
      {items.map((item) => (
        <MenuNode
          key={item.key}
          item={item}
          siblings={items}
          depth={depth}
          parentKey={parentKey}
          path={[...parentPath, item.key]}
        />
      ))}
    </ul>
  );
}

function MenuNode({
  item,
  siblings,
  depth,
  parentKey,
  path
}: {
  item: SoMenuItem;
  siblings: readonly SoMenuItem[];
  depth: number;
  parentKey?: string;
  path: string[];
}) {
  const ChevronRight = useIcon('chevronRight');
  const {
    instanceId,
    mode,
    collapsed,
    selectedKey,
    expandedKeys,
    focusedKey,
    toggleOpen,
    openSubmenu,
    registerTrigger,
    registerPopup,
    selectItem,
    focusKey,
    handleKeyDown
  } = useMenuContext();
  const hasChildren = !item.divider && Boolean(item.children?.length);
  const expanded = hasChildren && !item.disabled && expandedKeys.includes(item.key);
  const selected = !item.divider && !hasChildren && item.key === selectedKey;
  const label = getText(item.label);
  const collapsedName = label || (item.label === undefined || item.label === null ? item.key : undefined);
  const itemId = `${instanceId}-item-${path.map(encodeURIComponent).join('-')}`;
  const submenuId = `${itemId}-submenu`;
  const available = enabledItems(siblings);
  const focusedSibling = available.find((sibling) => sibling.key === focusedKey);
  const selectedSibling = available.find((sibling) => sibling.key === selectedKey);
  const tabbableKey = focusedSibling?.key ?? selectedSibling?.key ?? available[0]?.key;
  const { refs, floatingStyles } = useFloating({
    open: expanded && mode !== 'inline',
    placement: mode === 'horizontal' && depth === 0 ? 'bottom-start' : 'right-start',
    strategy: 'fixed',
    middleware: SUBMENU_MIDDLEWARE,
    whileElementsMounted: autoUpdate
  });

  if (item.divider) {
    return <li key={item.key} className="so-menu__divider" role="separator" />;
  }

  const nestedList = expanded && item.children ? (
    <MenuList
      items={item.children}
      depth={depth + 1}
      parentKey={item.key}
      parentPath={path}
      id={submenuId}
      popup={mode !== 'inline'}
      style={mode === 'inline' ? undefined : floatingStyles}
      listRef={
        mode === 'inline'
          ? undefined
          : (element) => {
              registerPopup(item.key, element);
              refs.setFloating(element);
            }
      }
    />
  ) : null;

  return (
    <li
      className={cx(
        'so-menu__item',
        hasChildren && 'so-menu__submenu',
        selected && 'so-menu__item--selected',
        item.danger && 'so-menu__item--danger',
        item.disabled && 'so-menu__item--disabled'
      )}
    >
      <button
        ref={(element) => {
          registerTrigger(item.key, element);
          refs.setReference(element);
        }}
        id={itemId}
        type="button"
        role="menuitem"
        className="so-menu__trigger"
        disabled={item.disabled}
        tabIndex={item.disabled ? -1 : item.key === tabbableKey ? 0 : -1}
        aria-current={selected ? 'page' : undefined}
        aria-label={collapsed ? collapsedName : undefined}
        aria-haspopup={hasChildren ? 'menu' : undefined}
        aria-expanded={hasChildren ? expanded : undefined}
        aria-controls={hasChildren && expanded ? submenuId : undefined}
        onFocus={() => focusKey(item.key)}
        onClick={() => {
          if (item.disabled) return;
          focusKey(item.key);
          if (hasChildren) toggleOpen(item.key);
          else selectItem(item);
        }}
        onKeyDown={(event) => handleKeyDown(event, item, siblings, parentKey)}
        onMouseEnter={() => {
          if (hasChildren && !item.disabled && mode !== 'inline') openSubmenu(item.key);
        }}
      >
        {item.icon !== undefined && item.icon !== null && (
          <span className="so-menu__icon" aria-hidden="true">
            {item.icon}
          </span>
        )}
        <span className="so-menu__label">{item.label}</span>
        {collapsed && item.label !== undefined && item.label !== null && (
          <span className="so-sr-only">{item.label}</span>
        )}
        {item.badge !== undefined && item.badge !== null && (
          <span className="so-menu__badge">{item.badge}</span>
        )}
        {hasChildren && (
          <span className="so-menu__arrow" aria-hidden="true">
            <ChevronRight size={14} />
          </span>
        )}
      </button>
      {mode === 'inline' ? nestedList : expanded ? <Portal>{nestedList}</Portal> : null}
    </li>
  );
}

export function SoMenu({
  items,
  mode = 'inline',
  selectedKey,
  defaultSelectedKey,
  onSelect,
  onValueChange,
  openKeys,
  defaultOpenKeys = [],
  onOpenChange,
  collapsed = false,
  ariaLabel,
  className,
  rootRef,
  ...rest
}: SoMenuProps) {
  const instanceId = useId();
  const handleSelect = useChangeAlias<SoMenuItem>(onSelect, onValueChange);
  // rootRef 交给调用方同一个 <nav>，与键盘导航用的内部 ref 在此合并（G0-2）。
  const [setNavRef, navRef] = useForkRef<HTMLElement>(rootRef);
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const popupRefs = useRef(new Map<string, HTMLUListElement>());
  const pendingFocusRef = useRef<string | null>(null);
  const [focusedKey, setFocusedKey] = useState<string>();
  const validSubmenuKeys = useMemo(() => collectSubmenuKeys(items), [items]);
  const [currentSelectedKey, setSelectedKey] = useControllableState<string | undefined>({
    value: selectedKey,
    defaultValue: defaultSelectedKey
  });
  const [currentOpenKeys, setOpenKeys] = useControllableState<string[]>({
    value: openKeys,
    defaultValue: defaultOpenKeys,
    onChange: onOpenChange
  });
  const expandedKeys = useMemo(
    () => [...new Set(currentOpenKeys)].filter((key) => validSubmenuKeys.has(key)),
    [currentOpenKeys, validSubmenuKeys]
  );

  const updateOpenKeys = useCallback(
    (keys: string[]) => {
      setOpenKeys([...new Set(keys)].filter((key) => validSubmenuKeys.has(key)));
    },
    [setOpenKeys, validSubmenuKeys]
  );

  const focusItem = useCallback((key: string) => {
    setFocusedKey(key);
    const element = triggerRefs.current.get(key);
    if (element?.isConnected) {
      element.focus();
      scrollIntoViewIfNeeded(element);
    } else pendingFocusRef.current = key;
  }, []);

  const registerTrigger = useCallback((key: string, element: HTMLButtonElement | null) => {
    if (element) triggerRefs.current.set(key, element);
    else triggerRefs.current.delete(key);
  }, []);

  const registerPopup = useCallback((key: string, element: HTMLUListElement | null) => {
    if (element) popupRefs.current.set(key, element);
    else popupRefs.current.delete(key);
  }, []);

  const openSubmenu = useCallback(
    (key: string) => {
      if (!validSubmenuKeys.has(key) || expandedKeys.includes(key)) return;
      updateOpenKeys([...expandedKeys, key]);
    },
    [expandedKeys, updateOpenKeys, validSubmenuKeys]
  );

  const toggleOpen = useCallback(
    (key: string) => {
      if (!validSubmenuKeys.has(key)) return;
      updateOpenKeys(
        expandedKeys.includes(key)
          ? expandedKeys.filter((openKey) => openKey !== key)
          : [...expandedKeys, key]
      );
    },
    [expandedKeys, updateOpenKeys, validSubmenuKeys]
  );

  const closeSubmenu = useCallback(
    (key: string) => {
      updateOpenKeys(expandedKeys.filter((openKey) => openKey !== key));
      focusItem(key);
    },
    [expandedKeys, focusItem, updateOpenKeys]
  );

  useEffect(() => {
    const key = pendingFocusRef.current;
    if (!key) return;
    const element = triggerRefs.current.get(key);
    if (!element) return;
    pendingFocusRef.current = null;
    element.focus();
    setFocusedKey(key);
  }, [expandedKeys, items, mode]);

  useEffect(() => {
    if (mode === 'inline' || expandedKeys.length === 0) return;

    function handleOutsidePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (navRef.current?.contains(target)) return;
      for (const popup of popupRefs.current.values()) {
        if (popup.contains(target)) return;
      }
      setFocusedKey(undefined);
      updateOpenKeys([]);
    }

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, [expandedKeys, mode, updateOpenKeys]);

  function moveFocus(
    event: KeyboardEvent<HTMLButtonElement>,
    siblings: readonly SoMenuItem[],
    direction: number,
    edge?: 'Home' | 'End'
  ) {
    const available = enabledItems(siblings);
    if (available.length === 0) return;
    const resolvedIndex = available.findIndex(
      (sibling) => triggerRefs.current.get(sibling.key) === event.currentTarget
    );
    const nextIndex = edge === 'Home' ? 0 : edge === 'End' ? available.length - 1 :
      resolvedIndex < 0 ? (direction > 0 ? 0 : available.length - 1) :
        (resolvedIndex + direction + available.length) % available.length;
    const target = available[nextIndex];
    if (target) focusItem(target.key);
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    item: SoMenuItem,
    siblings: readonly SoMenuItem[],
    parentKey: string | undefined
  ) {
    if (event.defaultPrevented || item.disabled) return;
    const hasChildren = !item.divider && Boolean(item.children?.length);

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (hasChildren) closeSubmenu(item.key);
      else if (parentKey) closeSubmenu(parentKey);
      return;
    }

    if (
      (event.key === 'ArrowRight' ||
        (event.key === 'ArrowDown' && mode === 'horizontal' && !parentKey)) &&
      hasChildren
    ) {
      event.preventDefault();
      event.stopPropagation();
      openSubmenu(item.key);
      const firstChild = item.children ? enabledItems(item.children)[0] : undefined;
      if (firstChild) focusItem(firstChild.key);
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      if (hasChildren) closeSubmenu(item.key);
      else if (parentKey) closeSubmenu(parentKey);
      else if (mode === 'horizontal') moveFocus(event, siblings, -1);
      return;
    }

    if (event.key === 'ArrowRight' && !hasChildren && !parentKey && mode === 'horizontal') {
      event.preventDefault();
      moveFocus(event, siblings, 1);
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(event, siblings, event.key === 'ArrowDown' ? 1 : -1);
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      moveFocus(event, siblings, 0, event.key);
    }
  }

  function selectItem(item: SoMenuItem) {
    if (item.disabled || item.divider || item.children?.length) return;
    setSelectedKey(item.key);
    handleSelect(item);
  }

  const context: MenuContextValue = {
    instanceId,
    mode,
    collapsed,
    selectedKey: currentSelectedKey,
    expandedKeys,
    focusedKey,
    toggleOpen,
    openSubmenu,
    closeSubmenu,
    focusItem,
    focusKey: setFocusedKey,
    registerTrigger,
    registerPopup,
    selectItem,
    handleKeyDown
  };

  return (
    <MenuContext.Provider value={context}>
      <nav
        {...rest}
        ref={setNavRef}
        className={cx('so-menu', `so-menu--${mode}`, collapsed && 'so-menu--collapsed', className)}
        aria-label={ariaLabel ?? rest['aria-label']}
      >
        <MenuList items={items} depth={0} />
      </nav>
    </MenuContext.Provider>
  );
}

export default SoMenu;
