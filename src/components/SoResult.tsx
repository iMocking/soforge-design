import { useIcon, type SoIconName } from '../icon-registry.js';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { useLocale } from '../locale.js';
import type { SoLocaleStrings } from '../locale.js';

export type SoResultStatus =
  | 'success'
  | 'error'
  | 'info'
  | 'warning'
  | '403'
  | '404'
  | '500';

/** 属性透传到根 `div`；`title` 是 ReactNode 结果标题（原生 `title` 提示无处安放）。 */
export interface SoResultProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>,
  SoRootRefProps<HTMLDivElement> {
  status?: SoResultStatus;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  extra?: ReactNode;
  children?: ReactNode;
  className?: string;
}

function statusTitle(status: SoResultStatus, strings: SoLocaleStrings): string {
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

/** G1-13：表里存图标位名，渲染时经 `useIcon` 解析。 */
const STATUS_ICONS: Record<SoResultStatus, SoIconName> = {
  success: 'circleCheck',
  error: 'circleX',
  info: 'info',
  warning: 'triangleAlert',
  '403': 'shieldX',
  '404': 'fileQuestion',
  '500': 'serverCrash'
};

export function SoResult({
  status = 'info',
  title,
  description,
  icon,
  extra,
  children,
  className,
  rootRef,
  ...rest
}: SoResultProps) {
  const { strings } = useLocale();
  const StatusIcon = useIcon(STATUS_ICONS[status]);
  const resolvedTitle = title === undefined ? statusTitle(status, strings) : title;

  return (
    <div
      ref={rootRef}
      {...rest}
      className={cx('so-result', `so-result--${status}`, className)}
    >
      <div className="so-result__icon" aria-hidden="true">
        {icon ?? <StatusIcon size={48} strokeWidth={1.5} />}
      </div>
      {resolvedTitle != null && <div className="so-result__title">{resolvedTitle}</div>}
      {description != null && (
        <div className="so-result__description">{description}</div>
      )}
      {children != null && <div className="so-result__body">{children}</div>}
      {extra != null && <div className="so-result__extra">{extra}</div>}
    </div>
  );
}

export default SoResult;
