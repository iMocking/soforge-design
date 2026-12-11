import { useEffect, useRef, useState } from 'react';
import type {
  CSSProperties,
  HTMLAttributes,
  ReactNode,
  SyntheticEvent
} from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';
import type { UiLocaleStrings } from '../locale.js';

export type UiAvatarSize = 'small' | 'default' | 'large' | number;
export type UiAvatarShape = 'circle' | 'square' | 'rounded';
export type UiAvatarStatus = 'online' | 'away' | 'busy' | 'offline';

/** 属性透传到根 `span`。`children` 被占用：头像内容由 `src` / `fallback` / `icon` 决定。 */
export interface UiAvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  src?: string;
  alt?: string;
  fallback?: ReactNode;
  icon?: ReactNode;
  size?: UiAvatarSize;
  shape?: UiAvatarShape;
  status?: UiAvatarStatus;
  statusLabel?: string;
  className?: string;
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void;
}

function statusLabelFor(status: UiAvatarStatus, strings: UiLocaleStrings): string {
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

export function UiAvatar({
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
  ...rest
}: UiAvatarProps) {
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
    ? ({ ...rest.style, '--ui-avatar-size': customSize } as CSSProperties)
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
      {...rest}
      className={cx(
        'ui-avatar',
        `ui-avatar--${shape}`,
        typeof size === 'number' ? 'ui-avatar--custom' : `ui-avatar--${size}`,
        className
      )}
      style={style}
    >
      {showImage ? (
        <img
          className="ui-avatar__image"
          src={src}
          alt={accessibleName}
          onError={handleError}
        />
      ) : (
        <span
          className="ui-avatar__fallback"
          role="img"
          aria-label={accessibleName}
        >
          {fallbackContent}
        </span>
      )}
      {status && (
        <span
          className={cx('ui-avatar__status', `ui-avatar__status--${status}`)}
          role="status"
          aria-label={resolvedStatusLabel}
          title={resolvedStatusLabel}
        />
      )}
    </span>
  );
}

export default UiAvatar;
