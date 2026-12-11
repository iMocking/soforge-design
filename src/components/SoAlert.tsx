import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';

export type SoAlertType = 'info' | 'success' | 'warning' | 'error';

/** 属性透传到根 `div[role="alert"]`。`children` / `title` 被占用：内容走 `title` / `description` / `action`。 */
export interface SoAlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  type?: SoAlertType;
  title?: ReactNode;
  description?: ReactNode;
  closable?: boolean;
  onClose?: () => void;
  action?: ReactNode;
  className?: string;
}

const STATUS_ICONS = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  error: CircleX
} as const;

export function SoAlert({
  type = 'info',
  title,
  description,
  closable = false,
  onClose,
  action,
  className,
  ...rest
}: SoAlertProps) {
  const { strings } = useLocale();
  const StatusIcon = STATUS_ICONS[type];
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  return (
    <div
      {...rest}
      className={cx('so-alert', `so-alert--${type}`, className)}
      role="alert"
    >
      <StatusIcon className="so-alert__icon" size={16} aria-hidden="true" />
      <div className="so-alert__content">
        {title != null && <div className="so-alert__title">{title}</div>}
        {description != null && (
          <div className="so-alert__description">{description}</div>
        )}
        {action}
      </div>
      {closable && (
        <button
          type="button"
          className="so-icon-button so-alert__close"
          aria-label={strings.closeAlert}
          onClick={() => {
            setClosed(true);
            onClose?.();
          }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
