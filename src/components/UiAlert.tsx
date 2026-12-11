import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';

export type UiAlertType = 'info' | 'success' | 'warning' | 'error';

/** 属性透传到根 `div[role="alert"]`。`children` / `title` 被占用：内容走 `title` / `description` / `action`。 */
export interface UiAlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  type?: UiAlertType;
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

export function UiAlert({
  type = 'info',
  title,
  description,
  closable = false,
  onClose,
  action,
  className,
  ...rest
}: UiAlertProps) {
  const { strings } = useLocale();
  const StatusIcon = STATUS_ICONS[type];
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  return (
    <div
      {...rest}
      className={cx('ui-alert', `ui-alert--${type}`, className)}
      role="alert"
    >
      <StatusIcon className="ui-alert__icon" size={16} aria-hidden="true" />
      <div className="ui-alert__content">
        {title != null && <div className="ui-alert__title">{title}</div>}
        {description != null && (
          <div className="ui-alert__description">{description}</div>
        )}
        {action}
      </div>
      {closable && (
        <button
          type="button"
          className="ui-icon-button ui-alert__close"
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
