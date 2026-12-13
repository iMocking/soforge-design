import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, TransitionEvent } from 'react';
import type { SoPortalContainer } from './utils.js';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

let overlaySeed = 0;
/** 参与层叠递增的浮层数（与是否锁滚动无关）。 */
let overlayCount = 0;
/** 真正持有 body 滚动锁的数量：`lockScroll={false}` 的不计数。 */
let scrollLocks = 0;
let savedOverflow = '';
let savedPaddingRight = '';

/**
 * 滚动条宽度补偿量。`innerWidth - documentElement.clientWidth` 在没有布局信息的环境里（jsdom 的
 * `clientWidth` 恒为 0）会读出整个视口宽度，那种读数不可信，一律按 0 处理——否则一次 `overflow:
 * hidden` 就给宿主 body 加上 1024px 内边距。真实滚动条不会超过 64px，这个上限是量级判断而非
 * 调参：超过它说明拿到的不是滚动条宽度。
 */
function measureScrollbarGap(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const gap = window.innerWidth - document.documentElement.clientWidth;
  return gap > 0 && gap <= 64 ? gap : 0;
}

function lockBodyScroll(): void {
  const body = document.body;
  savedOverflow = body.style.overflow;
  savedPaddingRight = body.style.paddingRight;
  const gap = measureScrollbarGap();
  body.style.overflow = 'hidden';
  if (gap > 0) {
    // 已有的右内边距属于宿主，补偿要累加而不是覆盖。
    const computed = Number.parseFloat(window.getComputedStyle(body).paddingRight);
    body.style.paddingRight = `${(Number.isFinite(computed) ? computed : 0) + gap}px`;
  }
}

function unlockBodyScroll(): void {
  const body = document.body;
  body.style.overflow = savedOverflow;
  body.style.paddingRight = savedPaddingRight;
  savedOverflow = '';
  savedPaddingRight = '';
}

/** 返回本次浮层的层叠递增序（从 1 起），0 表示当前环境无法挂载。 */
export function acquireOverlay(lockScroll: boolean): number {
  if (typeof document === 'undefined' || !document.body) return 0;

  if (overlayCount === 0) overlaySeed = 0;
  overlayCount += 1;
  overlaySeed += 1;

  if (lockScroll && scrollLocks === 0) lockBodyScroll();
  if (lockScroll) scrollLocks += 1;

  return overlaySeed;
}

export function releaseOverlay(lockScroll: boolean): void {
  if (typeof document === 'undefined' || !document.body || overlayCount === 0) return;

  overlayCount -= 1;
  if (lockScroll && scrollLocks > 0) {
    scrollLocks -= 1;
    if (scrollLocks === 0) unlockBodyScroll();
  }
  if (overlayCount === 0) overlaySeed = 0;
}

/**
 * 遮罩节点的行内样式：显式 `zIndex` 优先（内联压过 CSS），否则只把递增序交给 CSS 去算绝对值。
 * 自定义属性必须写成字符串——React 对 `--*` 键走 `style.setProperty`。
 */
export function overlayStyle(step: number, zIndex?: number): CSSProperties | undefined {
  if (zIndex !== undefined) return { zIndex };
  if (step <= 0) return undefined;
  return { '--so-overlay-step': String(step) } as CSSProperties;
}

/** 浮层组件共享的三个注入口（§3 G0-4）。 */
export interface SoContainerProps {
  /**
   * Portal 的挂载节点，缺省 `document.body`。可传节点或求值函数（触发时才读容器，适合容器
   * 由宿主异步准备好的场景）。函数返回空值时回落到 `document.body`。
   */
  container?: SoPortalContainer;
}

export interface SoOverlayProps extends SoContainerProps {
  /** 打开期间锁定 body 滚动（默认开）。关掉后仍然参与层叠递增，只是不动宿主。 */
  lockScroll?: boolean;
  /** 覆盖本层浮层的层叠基准；缺省由 CSS 用 `--so-z-modal` + 递增序算出。 */
  zIndex?: number;
}

interface UseOverlayOptions {
  closeOnEsc: boolean;
  onEscape?: () => void;
  /** 缺省锁：与 `SoOverlayProps.lockScroll` 同一语义。 */
  lockScroll?: boolean;
}

function isHidden(element: HTMLElement, panel: HTMLElement) {
  let current: HTMLElement | null = element;

  while (current && current !== panel) {
    if (
      current.hasAttribute('hidden') ||
      current.hasAttribute('inert') ||
      current.getAttribute('aria-hidden') === 'true'
    ) {
      return true;
    }

    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const style = window.getComputedStyle(current);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
      ) {
        return true;
      }
    }

    current = current.parentElement;
  }

  return false;
}

function isFocusable(element: HTMLElement | null, panel: HTMLElement, programmatic = false) {
  if (!element || element.matches(':disabled') || isHidden(element, panel)) return false;
  if (!programmatic && element.hasAttribute('tabindex') && element.tabIndex < 0) return false;
  return true;
}

function getFocusableElements(panel: HTMLElement) {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) =>
    isFocusable(element, panel)
  );
}

function focusPanel(panel: HTMLElement) {
  const autofocus = panel.querySelector<HTMLElement>('[data-autofocus]');
  const target =
    autofocus && isFocusable(autofocus, panel, true)
      ? autofocus
      : (getFocusableElements(panel)[0] ?? panel);
  target.focus();
}

function trapFocus(event: KeyboardEvent<HTMLElement>, panel: HTMLElement) {
  const focusable = getFocusableElements(panel);

  if (focusable.length === 0) {
    event.preventDefault();
    panel.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (!panel.contains(active) || !focusable.includes(active as HTMLElement)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }

  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

export function useOverlay(
  open: boolean,
  panelRef: { current: HTMLElement | null },
  { closeOnEsc, onEscape, lockScroll = true }: UseOverlayOptions
) {
  const [step, setStep] = useState(0);
  const closeOnEscRef = useRef(closeOnEsc);
  const onEscapeRef = useRef(onEscape);

  closeOnEscRef.current = closeOnEsc;
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!open) {
      setStep(0);
      return;
    }

    const panel = panelRef.current;
    if (!panel || typeof document === 'undefined') {
      setStep(0);
      return;
    }

    const active = document.activeElement;
    const trigger = active instanceof HTMLElement && active !== document.body ? active : null;

    // `lockScroll` 取自本次 effect 的闭包，与释放时用的是同一个值：调用方在浮层开着期间改它
    // 不会让锁计数错位（effect 不在依赖里列它，因此不会重跑）。
    setStep(acquireOverlay(lockScroll));
    focusPanel(panel);

    return () => {
      releaseOverlay(lockScroll);
      if (trigger && trigger.ownerDocument.contains(trigger)) trigger.focus();
    };
  }, [open, panelRef]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      if (!closeOnEscRef.current) return;
      event.preventDefault();
      onEscapeRef.current?.();
      return;
    }

    if (event.key === 'Tab') {
      event.stopPropagation();
      const panel = panelRef.current;
      if (panel) trapFocus(event, panel);
    }
  };

  return { step, handleKeyDown };
}

/** 过渡时长读不出来时（jsdom、被样式覆盖等）的兜底退场时长 */
const EXIT_FALLBACK_MS = 200;
/** 真实时长之外再多等一帧，保证退场状态已经落地 */
const EXIT_SETTLE_MS = 40;

/** 面板上最长的 transition 时长；读不到（无样式或 jsdom）时回落到 `EXIT_FALLBACK_MS` */
export function transitionDurationMs(panel: HTMLElement | null): number {
  if (!panel || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return EXIT_FALLBACK_MS;
  }

  const raw = window.getComputedStyle(panel).transitionDuration || '';
  return raw.split(',').reduce((longest, part) => {
    const value = Number.parseFloat(part);
    if (!Number.isFinite(value)) return longest;
    const ms = part.trim().endsWith('ms') ? value : value * 1000;
    return Math.max(longest, ms);
  }, 0);
}

interface UseOverlayLifecycleOptions {
  closeOnEsc: boolean;
  onEscape: () => void;
  /** 这些属性的过渡一旦结束就立刻卸载；缺省只按兜底时长收尾 */
  exitProperties?: readonly string[];
  lockScroll?: boolean;
}

/**
 * Drawer 与 Modal 共用的开合生命周期（P1-8），保证两类浮层的退场观感一致：
 * 挂载态与展开态拆开——退场动画期间 DOM 仍在、层级沿用上一次的值，动画收尾才卸载。
 * 调用方用 `expanded` 渲染 `data-state`，用 `mounted` 决定是否输出节点。
 */
export function useOverlayLifecycle(
  open: boolean,
  panelRef: { current: HTMLElement | null },
  { closeOnEsc, onEscape, exitProperties = [], lockScroll = true }: UseOverlayLifecycleOptions
) {
  const [mounted, setMounted] = useState(open);
  const [expanded, setExpanded] = useState(false);

  // 入场：先以收起态挂载，等浏览器真正画过一帧再切展开态，位移过渡才有起点
  // （只等一次 rAF，React 可能把它和挂载更新合并到同一帧，过渡会被吞掉）
  useEffect(() => {
    if (!open) return;
    setMounted(true);
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setExpanded(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [open]);

  // 退场：先切回收起态，过渡结束后再卸载；过渡被禁用时按兜底时长收尾
  useEffect(() => {
    if (open) return;
    setExpanded(false);
    if (!mounted) return;
    const timer = window.setTimeout(
      () => setMounted(false),
      transitionDurationMs(panelRef.current) + EXIT_SETTLE_MS
    );
    return () => window.clearTimeout(timer);
  }, [open, mounted, panelRef]);

  const active = open && mounted;
  const { step, handleKeyDown } = useOverlay(active, panelRef, {
    closeOnEsc,
    onEscape,
    lockScroll
  });
  const lastStepRef = useRef(0);

  useEffect(() => {
    if (step > 0) lastStepRef.current = step;
  }, [step]);

  const handleTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || open) return;
    if (!exitProperties.includes(event.propertyName)) return;
    setMounted(false);
  };

  return {
    mounted,
    expanded,
    // 退场时 useOverlay 已释放递增序，沿用上一次的值，避免动画途中掉到别的浮层下面
    step: active ? step : lastStepRef.current,
    handleKeyDown,
    handleTransitionEnd
  };
}
