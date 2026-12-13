import { useIcon, type SoIconName } from '../icon-registry.js';
import { useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { useLocale } from '../locale.js';

export type SoAlertType = 'info' | 'success' | 'warning' | 'error';

/** 属性透传到根 `div[role="alert"]`。`children` / `title` 被占用：内容走 `title` / `description` / `action`。 */
export interface SoAlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'>,
  SoRootRefProps<HTMLDivElement> {
  type?: SoAlertType;
  title?: ReactNode;
  description?: ReactNode;
  closable?: boolean;
  onClose?: () => void;
  action?: ReactNode;
  className?: string;
}

/** G1-13：表里存的是图标位名，不是组件——组件要经 `useIcon` 解析才吃得到注入。 */
const STATUS_ICONS: Record<SoAlertType, SoIconName> = {
  info: 'info',
  success: 'circleCheck',
  warning: 'triangleAlert',
  error: 'circleX'
} as const;

export function SoAlert({
  type = 'info',
  title,
  description,
  closable = false,
  onClose,
  action,
  className,
  rootRef,
  ...rest
}: SoAlertProps) {
  const { strings } = useLocale();
  const StatusIcon = useIcon(STATUS_ICONS[type]);
  const X = useIcon('close');
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  return (
    <div
      ref={rootRef}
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
