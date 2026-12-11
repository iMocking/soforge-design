import {
  CircleCheck,
  CircleX,
  FileQuestion,
  Info,
  ServerCrash,
  ShieldX,
  TriangleAlert
} from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';
import type { UiLocaleStrings } from '../locale.js';

export type UiResultStatus =
  | 'success'
  | 'error'
  | 'info'
  | 'warning'
  | '403'
  | '404'
  | '500';

/** 属性透传到根 `div`；`title` 是 ReactNode 结果标题（原生 `title` 提示无处安放）。 */
export interface UiResultProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  status?: UiResultStatus;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  extra?: ReactNode;
  children?: ReactNode;
  className?: string;
}

function statusTitle(status: UiResultStatus, strings: UiLocaleStrings): string {
  return {
    success: strings.resultSuccess,
    error: strings.resultError,
    info: strings.resultInfo,
    warning: strings.resultWarning,
    '403': strings.resultForbidden,
    '404': strings.resultNotFound,
    '500': strings.resultServerError
  }[status];
}

const STATUS_ICONS = {
  success: CircleCheck,
  error: CircleX,
  info: Info,
  warning: TriangleAlert,
  '403': ShieldX,
  '404': FileQuestion,
  '500': ServerCrash
} as const;

export function UiResult({
  status = 'info',
  title,
  description,
  icon,
  extra,
  children,
  className,
  ...rest
}: UiResultProps) {
  const { strings } = useLocale();
  const StatusIcon = STATUS_ICONS[status];
  const resolvedTitle = title === undefined ? statusTitle(status, strings) : title;

  return (
    <div
      {...rest}
      className={cx('ui-result', `ui-result--${status}`, className)}
    >
      <div className="ui-result__icon" aria-hidden="true">
        {icon ?? <StatusIcon size={48} strokeWidth={1.5} />}
      </div>
      {resolvedTitle != null && <div className="ui-result__title">{resolvedTitle}</div>}
      {description != null && (
        <div className="ui-result__description">{description}</div>
      )}
      {children != null && <div className="ui-result__body">{children}</div>}
      {extra != null && <div className="ui-result__extra">{extra}</div>}
    </div>
  );
}

export default UiResult;
