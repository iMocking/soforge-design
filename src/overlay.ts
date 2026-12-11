import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, TransitionEvent } from 'react';

const OVERLAY_Z_INDEX = 80;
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
let scrollLocks = 0;
let savedOverflow = '';

export function acquireOverlay(): number {
  if (typeof document === 'undefined' || !document.body) return 0;

  if (scrollLocks === 0) {
    overlaySeed = 0;
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }

  scrollLocks += 1;
  overlaySeed += 1;
  return OVERLAY_Z_INDEX + overlaySeed;
}

export function releaseOverlay(): void {
  if (typeof document === 'undefined' || !document.body || scrollLocks === 0) return;

  scrollLocks -= 1;
  if (scrollLocks === 0) {
    document.body.style.overflow = savedOverflow;
    savedOverflow = '';
    overlaySeed = 0;
  }
}

interface UseOverlayOptions {
  closeOnEsc: boolean;
  onEscape?: () => void;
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
  { closeOnEsc, onEscape }: UseOverlayOptions
) {
  const [zIndex, setZIndex] = useState(0);
  const closeOnEscRef = useRef(closeOnEsc);
  const onEscapeRef = useRef(onEscape);

  closeOnEscRef.current = closeOnEsc;
  onEscapeRef.current = onEscape;

  useEffect(() => {
    if (!open) {
      setZIndex(0);
      return;
    }

    const panel = panelRef.current;
    if (!panel || typeof document === 'undefined') {
      setZIndex(0);
      return;
    }

    const active = document.activeElement;
    const trigger = active instanceof HTMLElement && active !== document.body ? active : null;

    setZIndex(acquireOverlay());
    focusPanel(panel);

    return () => {
      releaseOverlay();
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

  return { zIndex, handleKeyDown };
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
}

/**
 * Drawer 与 Modal 共用的开合生命周期（P1-8），保证两类浮层的退场观感一致：
 * 挂载态与展开态拆开——退场动画期间 DOM 仍在、层级沿用上一次的值，动画收尾才卸载。
 * 调用方用 `expanded` 渲染 `data-state`，用 `mounted` 决定是否输出节点。
 */
export function useOverlayLifecycle(
  open: boolean,
  panelRef: { current: HTMLElement | null },
  { closeOnEsc, onEscape, exitProperties = [] }: UseOverlayLifecycleOptions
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
  const { zIndex, handleKeyDown } = useOverlay(active, panelRef, { closeOnEsc, onEscape });
  const lastZIndexRef = useRef(0);

  useEffect(() => {
    if (zIndex > 0) lastZIndexRef.current = zIndex;
  }, [zIndex]);

  const handleTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || open) return;
    if (!exitProperties.includes(event.propertyName)) return;
    setMounted(false);
  };

  return {
    mounted,
    expanded,
    // 退场时 useOverlay 已释放层级，沿用上一次的值，避免动画途中掉到别的浮层下面
    zIndex: active ? zIndex : lastZIndexRef.current,
    handleKeyDown,
    handleTransitionEnd
  };
}
