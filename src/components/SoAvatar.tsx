import { useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  HTMLAttributes,
  ReactNode,
  SyntheticEvent
} from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { useLocale } from '../locale.js';
import type { SoLocaleStrings } from '../locale.js';

export type SoAvatarSize = 'small' | 'default' | 'large' | number;
export type SoAvatarShape = 'circle' | 'square' | 'rounded';
export type SoAvatarStatus = 'online' | 'away' | 'busy' | 'offline';

/** 属性透传到根 `span`。`children` 被占用：头像内容由 `src` / `fallback` / `icon` 决定。 */
export interface SoAvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
  SoRootRefProps<HTMLSpanElement> {
  src?: string;
  alt?: string;
  fallback?: ReactNode;
  icon?: ReactNode;
  size?: SoAvatarSize;
  shape?: SoAvatarShape;
  status?: SoAvatarStatus;
  statusLabel?: string;
  className?: string;
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void;
}

function statusLabelFor(status: SoAvatarStatus, strings: SoLocaleStrings): string {
  return {
    online: strings.statusOnline,
    away: strings.statusAway,
    busy: strings.statusBusy,
    offline: strings.statusOffline
  }[status];
}

function getInitials(name?: string) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  return words
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('')
    .toUpperCase();
}

export function SoAvatar({
  src,
  alt,
  fallback,
  icon,
  size = 'default',
  shape = 'circle',
  status,
  statusLabel,
  className,
  onError,
  rootRef,
  ...rest
}: SoAvatarProps) {
  const { strings } = useLocale();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const reportedFailureSrc = useRef<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  useEffect(() => {
    reportedFailureSrc.current = null;
  }, [src]);
  const customSize =
    typeof size === 'number' && Number.isFinite(size) ? `${size}px` : undefined;
  const style = customSize
    ? ({ ...rest.style, '--so-avatar-size': customSize } as CSSProperties)
    : rest.style;
  const fallbackText =
    (typeof fallback === 'string' || typeof fallback === 'number') &&
    String(fallback).trim()
      ? String(fallback).trim()
      : undefined;
  const accessibleName = alt?.trim() || fallbackText || strings.avatarFallback;
  const fallbackContent = fallback ?? icon ?? getInitials(alt);
  const resolvedStatusLabel = statusLabel ?? (status ? statusLabelFor(status, strings) : undefined);

  function handleError(event: SyntheticEvent<HTMLImageElement>) {
    if (!src || reportedFailureSrc.current === src) return;
    reportedFailureSrc.current = src;
    setFailedSrc(src);
    onError?.(event);
  }

  return (
    <span
      ref={rootRef}
      {...rest}
      className={cx(
        'so-avatar',
        `so-avatar--${shape}`,
        typeof size === 'number' ? 'so-avatar--custom' : `so-avatar--${size}`,
        className
      )}
      style={style}
    >
      {showImage ? (
        <img
          className="so-avatar__image"
          src={src}
          alt={accessibleName}
          onError={handleError}
        />
      ) : (
        <span
          className="so-avatar__fallback"
          role="img"
          aria-label={accessibleName}
        >
          {fallbackContent}
        </span>
      )}
      {status && (
        <span
          className={cx('so-avatar__status', `so-avatar__status--${status}`)}
          role="status"
          aria-label={resolvedStatusLabel}
          title={resolvedStatusLabel}
        />
      )}
    </span>
  );
}

export default SoAvatar;
