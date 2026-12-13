import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState
} from 'react';
import type {
  FocusEvent as ReactFocusEvent,
  HTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  ReactElement,
  ReactNode,
  RefAttributes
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
  scrollIntoViewIfNeeded,
  useBlurGate,
  useControllableState,
  useForkRef,
  type SoBlurHandler,
  type SoRootRefProps
} from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { formatString, useLocale } from '../locale.js';
import { type SoContainerProps } from '../overlay.js';

export type SoDateMode = 'date' | 'datetime' | 'month';
export type SoDatePickerSize = 'small' | 'default' | 'large';
/** 一周的第一天，`Date#getDay()` 的编号：0 = 周日 … 6 = 周六。`SoDatePicker` 默认 `1`（周一）。 */
export type SoWeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** 受控值的形态轴（G0-1 建议③）。默认 `'timestamp'`，即 0.2.x 的行为。 */
export type SoDateValueType = 'timestamp' | 'string' | 'date';
/** `SoDatePickerProps<T>` 在 `T` 形态下的受控值类型。 */
export type SoDatePickerValue<T extends SoDateValueType = 'timestamp'> =
  T extends 'string' ? string | null : T extends 'date' ? Date | null : number | null;

/**
 * 属性透传到根 `div.so-date-picker`（G1-2：原先是 `Pick<AriaAttributes, …>` 的闭合接口，
 * `style` / `data-*` / 原生事件无处安放）。被库占用而不走透传的键：`children`（日历由 `mode`
 * 渲染）、`value` / `defaultValue` / `onChange` / `onValueChange`（值语义，形状由 `valueType`
 * 决定）、`onBlur`（见 `SoBlurHandler`）、`id`（落点是触发按钮）。`aria-describedby` /
 * `aria-invalid` 仍落到 `role="combobox"` 的触发按钮，与 `SoSelect` 同一条口径。
 */
export interface SoDatePickerProps<T extends SoDateValueType = 'timestamp'>
  extends Omit<
      HTMLAttributes<HTMLDivElement>,
      'children' | 'defaultValue' | 'id' | 'onBlur' | 'onChange' | 'value'
    >,
    SoRootRefProps<HTMLDivElement>,
    SoContainerProps {
  value?: SoDatePickerValue<T>;
  defaultValue?: SoDatePickerValue<T>;
  onValueChange?: (value: SoDatePickerValue<T>) => void;
  /** Alias of `onValueChange`; both fire once per change. */
  onChange?: (value: SoDatePickerValue<T>) => void;
  /**
   * 受控值的形态，默认 `'timestamp'`（epoch 毫秒），与 0.2.x 完全一致。
   * `'string'` 走 `YYYY-MM-DD[ HH:mm]`（与面板显示同一套格式，长度由 `mode` 决定），
   * `'date'` 走 `Date`；只影响进出边界，日历内部一律按时间戳计算，`min` / `max` 也仍是时间戳。
   */
  valueType?: T;
  mode?: SoDateMode;
  size?: SoDatePickerSize;
  invalid?: boolean;
  error?: ReactNode;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  name?: string;
  /** 可选下界，epoch 毫秒；不随 `valueType` 改变形态。 */
  min?: number;
  /** 可选上界，epoch 毫秒；不随 `valueType` 改变形态。 */
  max?: number;
  className?: string;
  /** 面板关闭或触发器失焦时各会话恰好一次；表单库用它点亮 touched。 */
  onBlur?: SoBlurHandler;
  /** Controlled panel state; pair with `onOpenChange`. */
  open?: boolean;
  /** Initial panel state for uncontrolled use. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * G1-8：只改触发器上那一行**显示文本**的形态，交给 `Intl.DateTimeFormat`，语言取
   * `LocaleProvider` 的 `locale`。不传 = 0.2.x 的 `formatDate`（`YYYY-MM-DD[ HH:mm]`），逐字节不变。
   *
   * 它刻意不影响另外三处：`data-date` 属性、`valueType: 'string'` 的出参、`min` / `max` 的比较——
   * 前两者是选择器与回解析契约（`parseDateInput` 只认 `YYYY-MM-DD`），后者是时间戳。
   */
  format?: Intl.DateTimeFormatOptions;
  /**
   * 一周的第一天，取 `Date#getDay()` 的编号（0 = 周日，1 = 周一）。默认 `1`，即 0.2.x 的周一开头。
   * 它同时决定表头顺序、当月首行空位与 `Home` / `End` 的行内偏移；`strings.weekdays` 本身始终是
   * 周一优先（见 `SoLocaleStrings`），这里只做展示层的轮转。
   */
  weekStartsOn?: SoWeekStartsOn;
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function isValidTimestamp(timestamp: number | null | undefined): timestamp is number {
  return (
    typeof timestamp === 'number' &&
    Number.isFinite(timestamp) &&
    !Number.isNaN(new Date(timestamp).getTime())
  );
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfDay(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999
  );
}

function isSameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function isSameMonth(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth()
  );
}

function formatDate(timestamp: number | null, mode: SoDateMode) {
  if (!isValidTimestamp(timestamp)) return '';
  const date = new Date(timestamp);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  if (mode === 'month') return day.slice(0, 7);
  if (mode === 'datetime') {
    return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
  return day;
}

function formatTime(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeBoundary(
  timestamp: number | undefined,
  mode: SoDateMode
): number | undefined {
  if (!isValidTimestamp(timestamp)) return undefined;
  const date = new Date(timestamp);
  if (mode === 'month') return startOfMonth(date).getTime();
  if (mode === 'date') return startOfDay(date).getTime();
  return timestamp;
}

function isOutsideRange(
  timestamp: number,
  mode: SoDateMode,
  min?: number,
  max?: number
) {
  const value = normalizeBoundary(timestamp, mode) ?? timestamp;
  const minimum = normalizeBoundary(min, mode);
  const maximum = normalizeBoundary(max, mode);
  return (
    (minimum !== undefined && value < minimum) ||
    (maximum !== undefined && value > maximum)
  );
}

function isDayOutsideRange(
  date: Date,
  mode: SoDateMode,
  min?: number,
  max?: number
) {
  if (mode !== 'datetime') {
    return isOutsideRange(startOfDay(date).getTime(), mode, min, max);
  }
  const dayStart = startOfDay(date).getTime();
  const dayEnd = endOfDay(date).getTime();
  return (
    (isValidTimestamp(min) && dayEnd < min) ||
    (isValidTimestamp(max) && dayStart > max)
  );
}

function clampToRange(timestamp: number, min?: number, max?: number) {
  let result = timestamp;
  if (isValidTimestamp(min) && result < min) result = min;
  if (isValidTimestamp(max) && result > max) result = max;
  return result;
}

function timeBoundForDay(bound: number | undefined, day: Date) {
  if (!isValidTimestamp(bound)) return undefined;
  const date = new Date(bound);
  return isSameDay(date, day) ? formatTime(date) : undefined;
}

/** `YYYY-MM-DD[ HH:mm[:ss]]`，日期与时间之间允许空格或 `T`，与 `formatDate` 的产出一一对应。 */
const DATE_TEXT =
  /^(\d{4})-(\d{2})(?:-(\d{2}))?(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/;

/**
 * 把 `valueType: 'string'` 的入参解析成本地时间戳。手工拆组分隔 `new Date(yyyy, mm, dd)`
 * 而不是交给 `Date.parse`：后者对 `YYYY-MM-DD` 按 UTC 解释，会让东八区读到前一天。
 * 解析不出或日期非法（`2024-02-31` 溢出、越界小时）按空值处理，不猜调用方的意图。
 */
function parseDateText(text: string, mode: SoDateMode): number | null {
  const match = DATE_TEXT.exec(text.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3] ?? '1');
  const hours = Number(match[4] ?? '0');
  const minutes = Number(match[5] ?? '0');
  const seconds = Number(match[6] ?? '0');
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  const date =
    mode === 'datetime'
      ? new Date(year, month - 1, day, hours, minutes, seconds)
      : new Date(year, month - 1, day);
  return isValidTimestamp(date.getTime()) ? date.getTime() : null;
}

/** 公开形态 → 内部时间戳。形态不符按空值处理。 */
function toTimestamp(
  value: SoDatePickerValue<SoDateValueType> | undefined,
  valueType: SoDateValueType,
  mode: SoDateMode
): number | null {
  if (value === null || value === undefined) return null;
  if (valueType === 'date') {
    return value instanceof Date && isValidTimestamp(value.getTime())
      ? value.getTime()
      : null;
  }
  if (valueType === 'string') {
    return typeof value === 'string' ? parseDateText(value, mode) : null;
  }
  return isValidTimestamp(value as number | null) ? (value as number) : null;
}

/** 内部时间戳 → 公开形态。`'string'` 与面板显示共用 `formatDate`，因此格式串总能被解析回来。 */
function fromTimestamp(
  timestamp: number | null,
  valueType: SoDateValueType,
  mode: SoDateMode
): SoDatePickerValue<SoDateValueType> {
  if (timestamp === null) return null;
  if (valueType === 'date') return new Date(timestamp);
  if (valueType === 'string') return formatDate(timestamp, mode);
  return timestamp;
}

/**
 * G1-8：`format` 走 `Intl.DateTimeFormat`，语言取 locale 上下文的 BCP 47 标签。无效时间戳与
 * `Intl` 抛错都退回 `formatDate`——显示层不该因为一个选项拼错就把触发器清空。
 */
function formatWithIntl(
  timestamp: number | null,
  options: Intl.DateTimeFormatOptions,
  localeTag: string,
  mode: SoDateMode
) {
  if (!isValidTimestamp(timestamp)) return formatDate(timestamp, mode);
  try {
    return new Intl.DateTimeFormat(localeTag, options).format(new Date(timestamp));
  } catch {
    return formatDate(timestamp, mode);
  }
}

/**
 * 某个日期在网格里的列号（0 起）。`weekStartsOn` 是 `getDay()` 的编号，所以直接相减取模；
 * 默认 `1` 时它等于旧的 `(getDay() + 6) % 7`，逐位相同。
 */
function columnIndex(date: Date, weekStartsOn: SoWeekStartsOn) {
  return (date.getDay() - weekStartsOn + 7) % 7;
}

const SoDatePickerImpl = forwardRef<HTMLButtonElement, SoDatePickerProps<SoDateValueType>>(function SoDatePicker({
  value,
  defaultValue,
  onValueChange,
  valueType = 'timestamp',
  mode = 'date',
  size = 'default',
  invalid = false,
  error,
  disabled = false,
  placeholder,
  id,
  name,
  min,
  max,
  className,
  container,
  onChange,
  onBlur,
  rootRef,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  format,
  weekStartsOn = 1,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  ...rest
}, forwardedRef) {
  const CalendarDays = useIcon('calendar');
  const ChevronDown = useIcon('chevronDown');
  const ChevronLeft = useIcon('chevronLeft');
  const ChevronRight = useIcon('chevronRight');
  const autoId = useId();
  const pickerId = id ?? `so-date-picker-${autoId}`;
  const calendarId = `${pickerId}-calendar`;
  const titleId = `${calendarId}-title`;
  const errorId = `${pickerId}-error`;
  const { locale: localeTag, strings } = useLocale();
  const resolvedPlaceholder = placeholder ?? strings.datePlaceholder;
  const [mergedRootRef] = useForkRef<HTMLDivElement>(rootRef);
  const { beginBlurSession, emitBlur } = useBlurGate(onBlur);
  const [open, setOpen] = useControllableState<boolean>({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const calendarRef = useRef<HTMLDivElement | null>(null);

  const publishValue = useCallback(
    (timestamp: number | null) => {
      const nextValue = fromTimestamp(timestamp, valueType, mode);
      onValueChange?.(nextValue);
      onChange?.(nextValue);
    },
    [mode, onChange, onValueChange, valueType]
  );
  const [selectedValue, setSelectedValue] = useControllableState<number | null>({
    // 内部一律按 epoch 毫秒计算，`valueType` 只改写进出边界，因此日历、`min` / `max`
    // 与隐藏 input 的行为和 0.2.x 完全一致。
    value: value === undefined ? undefined : toTimestamp(value, valueType, mode),
    defaultValue: toTimestamp(defaultValue, valueType, mode),
    onChange: publishValue
  });

  const initialDate = isValidTimestamp(selectedValue)
    ? new Date(selectedValue)
    : new Date();
  const [viewDate, setViewDate] = useState(() => startOfMonth(initialDate));
  const [draftDate, setDraftDate] = useState(() => new Date(initialDate));

  const closeCalendar = useCallback((restoreFocus = true) => {
    setOpen(false);
    // 面板关闭即「这个字段编辑完了」，即使焦点还正被还回触发器（G0-1 的 onBlur 出口）。
    emitBlur();
    if (restoreFocus) triggerRef.current?.focus();
  }, [emitBlur]);

  const openCalendar = useCallback(() => {
    if (disabled) return;
    beginBlurSession();
    const selectedDate = isValidTimestamp(selectedValue)
      ? new Date(selectedValue)
      : new Date();
    setDraftDate(new Date(selectedDate));
    setViewDate(startOfMonth(selectedDate));
    setOpen(true);
  }, [disabled, selectedValue]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean, _event?: Event, reason?: string) => {
      if (nextOpen) {
        openCalendar();
      } else {
        closeCalendar(reason !== 'outside-press');
      }
    },
    [closeCalendar, openCalendar]
  );

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: handleOpenChange,
    placement: 'bottom-start',
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate
  });
  const dismiss = useDismiss(context);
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
  const setCalendarRef = useCallback(
    (node: HTMLDivElement | null) => {
      calendarRef.current = node;
      refs.setFloating(node);
    },
    [refs]
  );

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useEffect(() => {
    if (isValidTimestamp(selectedValue)) {
      const date = new Date(selectedValue);
      setDraftDate(date);
      if (open) setViewDate(startOfMonth(date));
    }
  }, [open, selectedValue]);

  useEffect(() => {
    if (!open) return;
    const calendar = calendarRef.current;
    const target =
      calendar?.querySelector<HTMLButtonElement>(
        '.so-date-picker__day--selected:not(:disabled)'
      ) ??
      calendar?.querySelector<HTMLButtonElement>(
        '.so-date-picker__day--today:not(:disabled)'
      ) ??
      calendar?.querySelector<HTMLButtonElement>('.so-date-picker__day:not(:disabled)') ??
      calendar;
    target?.focus();
  }, [open]);

  const commitValue = (nextValue: number | null) => {
    if (nextValue !== null) setDraftDate(new Date(nextValue));
    setSelectedValue(nextValue);
  };

  const chooseDay = (date: Date) => {
    const candidate =
      mode === 'datetime'
        ? new Date(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
            draftDate.getHours(),
            draftDate.getMinutes()
          ).getTime()
        : startOfDay(date).getTime();
    if (isDayOutsideRange(date, mode, min, max)) return;
    const nextValue =
      mode === 'datetime' ? clampToRange(candidate, min, max) : candidate;
    setViewDate(startOfMonth(date));
    commitValue(nextValue);
    if (mode !== 'datetime') closeCalendar(true);
  };

  const chooseMonth = (month: number) => {
    const candidate = new Date(viewDate.getFullYear(), month, 1).getTime();
    if (isOutsideRange(candidate, mode, min, max)) return;
    commitValue(candidate);
    closeCalendar(true);
  };

  const changeTime = (rawTime: string) => {
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(rawTime);
    if (!match) return;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = Number(match[3] ?? 0);
    if (hours > 23 || minutes > 59 || seconds > 59) return;
    const candidate = new Date(
      draftDate.getFullYear(),
      draftDate.getMonth(),
      draftDate.getDate(),
      hours,
      minutes,
      seconds
    ).getTime();
    if (isOutsideRange(candidate, mode, min, max)) return;
    setDraftDate(new Date(candidate));
    commitValue(candidate);
  };

  const moveView = (amount: number) => {
    setViewDate(
      (current) =>
        new Date(
          current.getFullYear(),
          current.getMonth() + amount,
          1
        )
    );
  };

  const focusDay = (date: Date) => {
    if (isDayOutsideRange(date, mode, min, max)) return;
    setViewDate(startOfMonth(date));
    window.setTimeout(() => {
      const day = calendarRef.current?.querySelector<HTMLButtonElement>(
        `[data-date="${formatDate(date.getTime(), 'date')}"]`
      );
      day?.focus();
      scrollIntoViewIfNeeded(day);
    }, 0);
  };

  const handleDayKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    date: Date
  ) => {
    const weekday = columnIndex(date, weekStartsOn);
    let nextDate: Date;

    switch (event.key) {
      case 'ArrowLeft':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
        break;
      case 'ArrowRight':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
        break;
      case 'ArrowUp':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 7);
        break;
      case 'ArrowDown':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7);
        break;
      case 'Home':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() - weekday);
        break;
      case 'End':
        nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 6 - weekday);
        break;
      default:
        return;
    }

    event.preventDefault();
    focusDay(nextDate);
  };

  const focusMonth = (date: Date) => {
    if (isOutsideRange(date.getTime(), mode, min, max)) return;
    setViewDate(startOfMonth(date));
    window.setTimeout(() => {
      const month = calendarRef.current?.querySelector<HTMLButtonElement>(
        `[data-month="${date.getMonth()}"]`
      );
      month?.focus();
      scrollIntoViewIfNeeded(month);
    }, 0);
  };

  const handleMonthKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    month: number
  ) => {
    let nextMonth: number;

    switch (event.key) {
      case 'ArrowLeft':
        nextMonth = month - 1;
        break;
      case 'ArrowRight':
        nextMonth = month + 1;
        break;
      case 'ArrowUp':
        nextMonth = month - 4;
        break;
      case 'ArrowDown':
        nextMonth = month + 4;
        break;
      case 'Home':
        nextMonth = 0;
        break;
      case 'End':
        nextMonth = 11;
        break;
      case 'PageUp':
        nextMonth = month - 12;
        break;
      case 'PageDown':
        nextMonth = month + 12;
        break;
      default:
        return;
    }

    event.preventDefault();
    focusMonth(new Date(viewDate.getFullYear(), nextMonth, 1));
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (open && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeCalendar(true);
      return;
    }
    if (
      !open &&
      (event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === 'Enter' ||
        event.key === ' ')
    ) {
      event.preventDefault();
      openCalendar();
    }
  };

  const handleCalendarKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    closeCalendar(true);
  };

  const selectedDate = isValidTimestamp(selectedValue)
    ? new Date(selectedValue)
    : null;
  const displayValue = selectedDate
    ? format
      ? formatWithIntl(selectedValue, format, localeTag, mode)
      : formatDate(selectedValue, mode)
    : '';
  const hasError = invalid || Boolean(error) || ariaInvalid === true || ariaInvalid === 'true';
  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined;
  const firstDay = startOfMonth(viewDate);
  const leadingDays = columnIndex(firstDay, weekStartsOn);
  const daysInMonth = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth() + 1,
    0
  ).getDate();
  const today = new Date();
  const timeDisabled =
    disabled || isDayOutsideRange(draftDate, 'datetime', min, max);
  const calendarTitle =
    mode === 'month'
      ? formatString(strings.year, { year: viewDate.getFullYear() })
      : formatString(strings.yearMonth, {
          year: viewDate.getFullYear(),
          month: viewDate.getMonth() + 1
        });

  return (
    <div
      {...rest}
      ref={mergedRootRef}
      className={cx(
        'so-date-picker',
        `so-date-picker--${size}`,
        disabled && 'is-disabled',
        className
      )}
    >
      <input
        type="hidden"
        name={name}
        disabled={disabled}
        value={isValidTimestamp(selectedValue) ? selectedValue : ''}
        readOnly
      />
      <button
        ref={setTriggerRef}
        id={pickerId}
        type="button"
        role="combobox"
        aria-readonly="true"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={calendarId}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        className={cx(
          'so-control',
          'so-date-picker__trigger',
          size !== 'default' && `so-control--${size}`,
          open && 'is-open',
          hasError && 'is-invalid so-control--invalid',
          disabled && 'is-disabled so-control--disabled'
        )}
        onClick={() => (open ? closeCalendar(false) : openCalendar())}
        onKeyDown={handleTriggerKeyDown}
        onFocus={() => {
          // 面板还开着时的 focus 是关闭流程自己把焦点还回来（同一次事件里 state 尚未落下），
          // 那不是「重新进入这个字段」，放行会让一次关闭报出两次 onBlur。
          if (!open) beginBlurSession();
        }}
        onBlur={(event: ReactFocusEvent<HTMLElement>) => {
          // 面板开着时的 blur 多半是把焦点交给面板（Portal 挂在 body 下），不算离开控件。
          if (!open) emitBlur(event);
        }}
      >
        <span className="so-control__affix">
          <CalendarDays size={16} aria-hidden="true" />
        </span>
        <span
          className={cx(
            'so-control__input',
            'so-date-picker__value',
            'so-select__value',
            !displayValue && 'so-date-picker__value--placeholder so-select__value--placeholder'
          )}
        >
          {displayValue || resolvedPlaceholder}
        </span>
        <ChevronDown
          className="so-select__caret"
          size={16}
          aria-hidden="true"
        />
      </button>
      {error ? (
        <span id={errorId} className="so-field__error" role="alert">
          {error}
        </span>
      ) : null}
      {open ? (
        <Portal container={container}>
          <div
            {...getFloatingProps({ onKeyDown: handleCalendarKeyDown })}
            ref={setCalendarRef}
            id={calendarId}
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="so-popover so-date-picker__calendar"
            style={floatingStyles}
          >
            <div className="so-date-picker__header">
              <button
                type="button"
                className="so-icon-button"
                aria-label={mode === 'month' ? strings.previousYear : strings.previousMonth}
                onClick={() => moveView(mode === 'month' ? -12 : -1)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <div id={titleId} className="so-date-picker__title" aria-live="polite">
                {calendarTitle}
              </div>
              <button
                type="button"
                className="so-icon-button"
                aria-label={mode === 'month' ? strings.nextYear : strings.nextMonth}
                onClick={() => moveView(mode === 'month' ? 12 : 1)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
            {mode === 'month' ? (
              <div
                className="so-date-picker__grid so-date-picker__grid--months"
              >
                {strings.months.map((label, month) => {
                  const candidate = new Date(viewDate.getFullYear(), month, 1);
                  const selected =
                    selectedDate !== null && isSameMonth(candidate, selectedDate);
                  const isToday = isSameMonth(candidate, today);
                  const dayDisabled =
                    disabled || isOutsideRange(candidate.getTime(), mode, min, max);
                  return (
                    <button
                      key={month}
                      type="button"
                      aria-label={formatString(strings.monthCell, {
                        year: viewDate.getFullYear(),
                        month: month + 1
                      })}
                      aria-pressed={selected}
                      disabled={dayDisabled}
                      data-month={month}
                      data-date={formatDate(candidate.getTime(), 'date')}
                      onKeyDown={(event) => handleMonthKeyDown(event, month)}
                      className={cx(
                        'so-date-picker__day',
                        selected && 'so-date-picker__day--selected',
                        isToday && 'so-date-picker__day--today'
                      )}
                      onClick={() => chooseMonth(month)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <div className="so-date-picker__grid">
                  {strings.weekdays.map((_, column) => {
                    // `strings.weekdays` 始终周一优先，这里按 weekStartsOn 轮转展示序；默认 1 时
                    // (1 + column + 6) % 7 === column，取到的就是原数组，逐字不变。
                    const weekday = strings.weekdays[(weekStartsOn + column + 6) % 7];
                    return (
                      <span
                        key={weekday}
                        className="so-date-picker__weekday"
                        aria-hidden="true"
                      >
                        {weekday}
                      </span>
                    );
                  })}
                  {Array.from({ length: leadingDays }, (_, index) => (
                    <span key={`empty-${index}`} aria-hidden="true" />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, index) => {
                    const date = new Date(
                      viewDate.getFullYear(),
                      viewDate.getMonth(),
                      index + 1
                    );
                    const candidate =
                      mode === 'datetime'
                        ? new Date(
                            date.getFullYear(),
                            date.getMonth(),
                            date.getDate(),
                            draftDate.getHours(),
                            draftDate.getMinutes()
                          ).getTime()
                        : startOfDay(date).getTime();
                    const selected =
                      selectedDate !== null && isSameDay(date, selectedDate);
                    const isToday = isSameDay(date, today);
                    const dayDisabled =
                      disabled || isDayOutsideRange(date, mode, min, max);
                    return (
                      <button
                        key={index + 1}
                        type="button"
                        aria-label={formatDate(candidate, 'date')}
                        aria-pressed={selected}
                        disabled={dayDisabled}
                        data-date={formatDate(candidate, 'date')}
                        onKeyDown={(event) => handleDayKeyDown(event, date)}
                        className={cx(
                          'so-date-picker__day',
                          selected && 'so-date-picker__day--selected',
                          isToday && 'so-date-picker__day--today'
                        )}
                        onClick={() => chooseDay(date)}
                      >
                        {index + 1}
                      </button>
                    );
                  })}
                </div>
                {mode === 'datetime' ? (
                  <div className="so-date-picker__time">
                    <label className="so-date-picker__time-label">
                      <span>{strings.timeLabel}</span>
                      <input
                        type="time"
                        aria-label={strings.timeLabel}
                        className="so-input"
                        step={60}
                        value={formatTime(draftDate)}
                        min={timeBoundForDay(min, draftDate)}
                        max={timeBoundForDay(max, draftDate)}
                        disabled={timeDisabled}
                        onChange={(event) => changeTime(event.target.value)}
                      />
                    </label>
                    <button
                      type="button"
                      className="so-button so-button--secondary so-button--small"
                      onClick={() => closeCalendar(true)}
                    >
                      {strings.done}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </Portal>
      ) : null}
    </div>
  );
});

/**
 * `forwardRef` 不透出泛型参数（它把 props 类型固定成实参那一刻的类型），所以这里把入口签名
 * 声明回泛型：`valueType` 决定 `value` / `onValueChange` 的形状，缺省仍是 0.2.x 的时间戳。
 * 运行时组件完全不变，只是让 TS 能按 `valueType` 收窄而不是把三种形态并成联合。
 */
export const SoDatePicker =
  SoDatePickerImpl as unknown as <T extends SoDateValueType = 'timestamp'>(
    props: SoDatePickerProps<T> & RefAttributes<HTMLButtonElement>
  ) => ReactElement | null;

export default SoDatePicker;
