import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';
import { isValidElement } from 'react';
import type {
  FocusEvent as ReactFocusEvent,
  HTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode
} from 'react';
import {
  autoUpdate,
  flip,
  offset,
  shift,
  useDismiss,
  useFloating,
  useInteractions
} from '@floating-ui/react';
import {
  cx,
  Portal,
  useBlurGate,
  useControllableState,
  useForkRef,
  type SoBlurHandler,
  type SoRootRefProps
} from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { useLocale } from '../locale.js';
import { type SoContainerProps } from '../overlay.js';
import { partStyle, type SoStyleProps } from '../style-props.js';

export type SoSelectValue = string | number | null;
export type SoSelectSize = 'small' | 'default' | 'large';

/**
 * G0-3 部件名。控件本体分三层（`root` 外层 `div.so-select` / `control` 内层定位壳 / `trigger`
 * 真正可聚焦的 `role="combobox"`），面板一侧用 `menu` 而不是 `dropdown`——库内类名就是
 * `so-select__menu`，注入键与源码里的类名同名，不需要再记一张映射表。
 */
export type SoSelectPart =
  | 'root'
  | 'control'
  | 'trigger'
  | 'value'
  | 'caret'
  | 'clear'
  | 'error'
  | 'menu'
  | 'search'
  | 'searchInput'
  | 'option'
  | 'optionBody'
  | 'optionLabel'
  | 'optionDescription'
  | 'optionCheck'
  | 'empty';

export interface SoSelectOption {
  label: ReactNode;
  value: SoSelectValue;
  description?: ReactNode;
  disabled?: boolean;
}

/**
 * 属性透传到根 `div.so-select`：G1-2 之前这里是 `Pick<AriaAttributes, …>` 的闭合接口，
 * `style` / `data-*` / 原生事件全部无处安放，是四处闭合接口之一。被库占用而不走透传的键：
 * `children`（面板由 `options` 渲染）、`value` / `defaultValue` / `onChange` / `onValueChange`
 * （值语义，非事件语义）、`onBlur`（见下）、`id`（落点是触发按钮，见下）。
 * 两个有意为之的落点差异：
 * ①`aria-label` / `aria-describedby` / `aria-invalid` 落到 `role="combobox"` 的触发按钮，
 *    那才是可访问名与错误态的宿主（1089 第四批 B3 的白名单，语义不变）；
 * ②`onBlur` 是表单库契约的失焦出口（见 `SoBlurHandler`），由库在「面板关闭」与「触发器真实
 *    失焦」两处按会话发一次，而不是原生 focusout 的逐次冒泡。
 * ③`style` 与 `classNames` 一样落根节点（透传），面板一侧用 `styles[menu]` 显式注入——
 *    后者写在库的行内定位之后，所以它覆盖得住（G0-3）。
 */
export interface SoSelectProps
  extends Omit<
      HTMLAttributes<HTMLDivElement>,
      'children' | 'defaultValue' | 'id' | 'onBlur' | 'onChange' | 'value'
    >,
    SoRootRefProps<HTMLDivElement>,
    SoContainerProps,
    SoStyleProps<SoSelectPart> {
  options: SoSelectOption[];
  value?: SoSelectValue;
  defaultValue?: SoSelectValue;
  onValueChange?: (value: SoSelectValue) => void;
  searchable?: boolean;
  clearable?: boolean;
  invalid?: boolean;
  error?: ReactNode;
  disabled?: boolean;
  size?: SoSelectSize;
  placeholder?: string;
  name?: string;
  id?: string;
  className?: string;
  renderValue?: (option: SoSelectOption) => ReactNode;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: SoSelectValue) => void;
  /** 面板关闭或触发器失焦时各会话恰好一次；表单库用它点亮 touched。 */
  onBlur?: SoBlurHandler;
  /** Controlled panel state; pair with `onOpenChange`. */
  open?: boolean;
  /** Initial panel state for uncontrolled use. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function getSearchText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return '';
  }
  if (
    typeof node === 'string' ||
    typeof node === 'number' ||
    typeof node === 'bigint'
  ) {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getSearchText).join(' ');
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return getSearchText(node.props.children);
  }
  if (typeof node === 'object' && Symbol.iterator in node) {
    return Array.from(node as Iterable<ReactNode>).map(getSearchText).join(' ');
  }
  return '';
}

function filterOptions(options: SoSelectOption[], query: string) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return options;
  return options.filter((option) => {
    const label = getSearchText(option.label).toLowerCase();
    const description = getSearchText(option.description).toLowerCase();
    return label.includes(keyword) || description.includes(keyword);
  });
}

function firstEnabledIndex(options: SoSelectOption[], fromEnd = false) {
  if (fromEnd) {
    for (let index = options.length - 1; index >= 0; index -= 1) {
      if (!options[index].disabled) return index;
    }
    return -1;
  }
  return options.findIndex((option) => !option.disabled);
}

export const SoSelect = forwardRef<HTMLButtonElement, SoSelectProps>(function SoSelect({
  options,
  value,
  defaultValue = null,
  onValueChange,
  searchable = false,
  clearable = false,
  invalid = false,
  error,
  disabled = false,
  size = 'default',
  placeholder,
  name,
  id,
  className,
  classNames,
  style,
  styles,
  container,
  renderValue,
  onChange,
  onBlur,
  rootRef,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-label': ariaLabel,
  ...rest
}, forwardedRef) {
  const Check = useIcon('check');
  const ChevronDown = useIcon('chevronDown');
  const Search = useIcon('search');
  const X = useIcon('close');
  const autoId = useId();
  const selectId = id ?? `so-select-${autoId}`;
  const menuId = `${selectId}-listbox`;
  const errorId = `${selectId}-error`;
  const { strings } = useLocale();
  const resolvedPlaceholder = placeholder ?? strings.selectPlaceholder;
  const [open, setOpen] = useControllableState<boolean>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [mergedRootRef, rootElement] = useForkRef<HTMLDivElement>(rootRef);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const { beginBlurSession, emitBlur } = useBlurGate(onBlur);

  const handleValueChange = useCallback(
    (nextValue: SoSelectValue) => {
      onValueChange?.(nextValue);
      onChange?.(nextValue);
    },
    [onChange, onValueChange]
  );
  const [selectedValue, setSelectedValue] = useControllableState<SoSelectValue>({
    value,
    defaultValue,
    onChange: handleValueChange
  });

  const focusTrigger = useCallback((defer = false) => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    const focus = () => triggerRef.current?.focus();
    if (defer && typeof window !== 'undefined') {
      focusTimerRef.current = window.setTimeout(() => {
        focusTimerRef.current = null;
        focus();
      }, 0);
    } else {
      focus();
    }
  }, []);

  const closeMenu = useCallback(
    (restoreFocus = true, deferFocus = false) => {
      setOpen(false);
      // 面板关闭就是「这个字段编辑完了」的信号，即使焦点还被还回触发器（G0-1 的 onBlur 出口）。
      emitBlur();
      if (restoreFocus) focusTrigger(deferFocus);
    },
    [emitBlur, focusTrigger]
  );

  const openMenu = useCallback(
    (preferLast = false) => {
      if (disabled) return;
      beginBlurSession();
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
      const selectedIndex = options.findIndex(
        (option) => option.value === selectedValue && !option.disabled
      );
      setQuery('');
      setActiveIndex(
        selectedIndex >= 0
          ? selectedIndex
          : firstEnabledIndex(options, preferLast)
      );
      setOpen(true);
    },
    [disabled, options, selectedValue]
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean, _event?: Event, reason?: string) => {
      if (nextOpen) {
        openMenu();
      } else {
        closeMenu(true, reason === 'outside-press');
      }
    },
    [closeMenu, openMenu]
  );

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: handleOpenChange,
    placement: 'bottom-start',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate
  });
  const dismiss = useDismiss(context, {
    outsidePress: (event) =>
      !(event.target instanceof Node && rootElement.current?.contains(event.target))
  });
  const { getFloatingProps } = useInteractions([dismiss]);

  const setTriggerRef = useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
      refs.setReference(node);
      if (typeof forwardedRef === 'function') forwardedRef(node);
      else if (forwardedRef) (forwardedRef as { current: HTMLButtonElement | null }).current = node;
    },
    [refs, forwardedRef]
  );
  const setMenuRef = useCallback(
    (node: HTMLDivElement | null) => {
      menuRef.current = node;
      refs.setFloating(node);
    },
    [refs]
  );

  const selectedOption = useMemo(
    () => options.find((option) => option.value === selectedValue) ?? null,
    [options, selectedValue]
  );
  const filteredOptions = useMemo(
    () => filterOptions(options, query),
    [options, query]
  );
  const activeOption =
    open && activeIndex >= 0 ? filteredOptions[activeIndex] : undefined;
  const activeDescendant =
    activeOption && !activeOption.disabled
      ? `${selectId}-option-${activeIndex}`
      : undefined;
  const isPlaceholder = selectedOption === null && selectedValue === null;
  const displayValue = selectedOption
    ? renderValue
      ? renderValue(selectedOption)
      : selectedOption.label
    : selectedValue === null
      ? resolvedPlaceholder
      : String(selectedValue);
  const showClear = clearable && selectedValue !== null && !disabled;
  const hasError = invalid || Boolean(error) || ariaInvalid === true || ariaInvalid === 'true';
  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined;

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    if (
      activeIndex < 0 ||
      activeIndex >= filteredOptions.length ||
      filteredOptions[activeIndex]?.disabled
    ) {
      const nextIndex = firstEnabledIndex(filteredOptions);
      if (nextIndex !== activeIndex) setActiveIndex(nextIndex);
    }
  }, [activeIndex, filteredOptions, open]);

  useEffect(() => {
    if (!open || !activeOption) return;
    const menu = menuRef.current;
    const option = menu?.querySelector<HTMLElement>(
      `[data-index="${activeIndex}"]`
    );
    if (!menu || !option) return;
    if (option.offsetTop < menu.scrollTop) {
      menu.scrollTop = option.offsetTop;
    } else if (
      option.offsetTop + option.offsetHeight >
      menu.scrollTop + menu.clientHeight
    ) {
      menu.scrollTop = option.offsetTop + option.offsetHeight - menu.clientHeight;
    }
  }, [activeIndex, activeOption, open]);

  const moveActive = (step: number) => {
    if (!filteredOptions.length) {
      setActiveIndex(-1);
      return;
    }
    let nextIndex = activeIndex < 0 ? (step > 0 ? -1 : 0) : activeIndex;
    for (let attempt = 0; attempt < filteredOptions.length; attempt += 1) {
      nextIndex =
        (nextIndex + step + filteredOptions.length) % filteredOptions.length;
      if (!filteredOptions[nextIndex].disabled) {
        setActiveIndex(nextIndex);
        return;
      }
    }
    setActiveIndex(-1);
  };

  const chooseOption = (option: SoSelectOption) => {
    if (option.disabled) return;
    setSelectedValue(option.value);
    closeMenu(true);
  };

  const chooseActive = () => {
    if (activeOption) chooseOption(activeOption);
  };

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (!open) return;
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
        break;
      case 'ArrowDown':
        event.preventDefault();
        moveActive(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        moveActive(-1);
        break;
      case 'Home':
        if (searchable && event.target === searchRef.current) return;
        event.preventDefault();
        setActiveIndex(firstEnabledIndex(filteredOptions));
        break;
      case 'End':
        if (searchable && event.target === searchRef.current) return;
        event.preventDefault();
        setActiveIndex(firstEnabledIndex(filteredOptions, true));
        break;
      case 'Enter':
        event.preventDefault();
        chooseActive();
        break;
      case ' ':
        if (searchable && event.target === searchRef.current) return;
        event.preventDefault();
        chooseActive();
        break;
      case 'Tab':
        closeMenu(true);
        break;
      default:
        break;
    }
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        openMenu(event.key === 'ArrowUp' || event.key === 'End');
      }
      return;
    }
    handlePanelKeyDown(event);
  };

  const clearSelection = () => {
    setSelectedValue(null);
    if (open) closeMenu(true);
    else triggerRef.current?.focus();
  };

  return (
    <div
      {...rest}
      ref={mergedRootRef}
      className={cx(
        'so-select',
        `so-select--${size}`,
        disabled && 'is-disabled',
        className,
        classNames?.root
      )}
      style={partStyle(style, styles?.root)}
    >
      <input
        type="hidden"
        name={name}
        disabled={disabled}
        value={selectedValue === null ? '' : selectedValue}
        readOnly
      />
      {/* G0-3：`position: relative` 原写在这里的行内，挪进 styles.css 的 `.so-select__control`——
          注入 `styles.control` 时不再被行内值压住，CSS 侧也才改得动。 */}
      <div className={cx('so-select__control', classNames?.control)} style={styles?.control}>
      <button
        ref={setTriggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-activedescendant={activeDescendant}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        aria-label={ariaLabel}
        disabled={disabled}
        className={cx(
          'so-control',
          'so-select__trigger',
          size !== 'default' && `so-control--${size}`,
          open && 'is-open',
          hasError && 'is-invalid so-control--invalid',
          disabled && 'is-disabled so-control--disabled',
          // 有清除按钮时给右侧留出它的宽度——原来是行内 paddingRight，现在同一条声明在 CSS 里。
          showClear && 'so-select__trigger--clear',
          classNames?.trigger
        )}
        style={styles?.trigger}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
        onFocus={() => {
          // 面板还开着时的 focus 是关闭流程自己把焦点还回来（同一次事件里 state 尚未落下），
          // 那不是「重新进入这个字段」，放行会让一次关闭报出两次 onBlur。
          if (!open) beginBlurSession();
        }}
        onBlur={(event: ReactFocusEvent<HTMLElement>) => {
          // 面板开着时的 blur 多半是把焦点交给面板（Portal 在 body 下），不算离开控件。
          if (!open) emitBlur(event);
        }}
      >
        <span
          className={cx('so-select__value', isPlaceholder && 'so-select__value--placeholder', classNames?.value)}
          style={styles?.value}
        >
          {displayValue}
        </span>
        <ChevronDown
          className={cx('so-select__caret', classNames?.caret)}
          style={styles?.caret}
          size={16}
          aria-hidden="true"
        />
      </button>
      {showClear && (
        <button
          type="button"
          className={cx('so-control__clear', 'so-select__clear', classNames?.clear)}
          style={styles?.clear}
          aria-label={strings.clearSelect}
          onMouseDown={(event) => event.preventDefault()}
          onClick={clearSelection}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
      </div>
      {error ? (
        <span
          id={errorId}
          className={cx('so-field__error', classNames?.error)}
          style={styles?.error}
          role="alert"
        >
          {error}
        </span>
      ) : null}
      {open ? (
        <Portal container={container}>
          <div
            {...getFloatingProps({ onKeyDown: handlePanelKeyDown })}
            ref={setMenuRef}
            id={menuId}
            role="listbox"
            aria-label={strings.options}
            className={cx('so-popover', 'so-select__menu', classNames?.menu)}
            // 浮层定位与触发器实测宽度来自运行时，仍留在行内；`maxWidth` 那条常量挪进了 CSS，
            // 于是 `styles.menu` 里写 `maxWidth` 覆盖得住（G0-3）。
            style={partStyle(
              {
                ...floatingStyles,
                minWidth: triggerRef.current?.offsetWidth || undefined
              },
              styles?.menu
            )}
          >
            {searchable ? (
              <div className={cx('so-control', 'so-select__search', classNames?.search)} style={styles?.search}>
                <Search className="so-control__prefix" size={14} aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="text"
                  className={cx('so-control__input', classNames?.searchInput)}
                  style={styles?.searchInput}
                  aria-label={strings.searchOptions}
                  aria-controls={menuId}
                  aria-activedescendant={activeDescendant}
                  aria-autocomplete="list"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={strings.searchPlaceholder}
                  value={query}
                  onChange={(event) => {
                    const nextQuery = event.target.value;
                    setQuery(nextQuery);
                    setActiveIndex(
                      firstEnabledIndex(filterOptions(options, nextQuery))
                    );
                  }}
                />
              </div>
            ) : null}
            {filteredOptions.map((option, index) => {
              const selected = option.value === selectedValue;
              return (
                <button
                  key={`${typeof option.value}-${String(option.value)}-${index}`}
                  id={`${selectId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={option.disabled}
                  tabIndex={-1}
                  data-index={index}
                  data-active={index === activeIndex}
                  className={cx('so-option', classNames?.option)}
                  style={styles?.option}
                  onMouseEnter={() => {
                    if (!option.disabled) setActiveIndex(index);
                  }}
                  onFocus={() => {
                    if (!option.disabled) setActiveIndex(index);
                  }}
                  onClick={() => chooseOption(option)}
                >
                  <span
                    className={cx('so-option__body', classNames?.optionBody)}
                    style={styles?.optionBody}
                  >
                    <span
                      className={cx('so-option__label', classNames?.optionLabel)}
                      style={styles?.optionLabel}
                    >
                      {option.label}
                    </span>
                    {option.description !== undefined &&
                    option.description !== null &&
                    option.description !== false ? (
                      <span
                        className={cx('so-option__description', classNames?.optionDescription)}
                        style={styles?.optionDescription}
                      >
                        {option.description}
                      </span>
                    ) : null}
                  </span>
                  {selected ? (
                    <Check
                      className={cx('so-option__check', classNames?.optionCheck)}
                      style={styles?.optionCheck}
                      size={14}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
            {!filteredOptions.length ? (
              <div className={cx('so-option', classNames?.empty)} style={styles?.empty} role="status">
                {strings.noMatch}
              </div>
            ) : null}
          </div>
        </Portal>
      ) : null}
    </div>
  );
});

export default SoSelect;
