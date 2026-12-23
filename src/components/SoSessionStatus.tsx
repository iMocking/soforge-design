import type { HTMLAttributes, ReactNode } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { useIcon } from '../icon-registry.js';
import { useLocale } from '../locale.js';
import { SoProgress } from './SoProgress.js';

export interface SoSessionStatusProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
  SoRootRefProps<HTMLDivElement> {
  environment?: ReactNode;
  environmentIcon?: ReactNode;
  workspace?: ReactNode;
  workspaceIcon?: ReactNode;
  branch?: ReactNode;
  branchIcon?: ReactNode;
  percent?: number;
  progressLabel?: string;
  className?: string;
}

export function SoSessionStatus({
  environment,
  environmentIcon,
  workspace,
  workspaceIcon,
  branch,
  branchIcon,
  percent,
  progressLabel,
  className,
  rootRef,
  role = 'group',
  'aria-label': ariaLabel,
  ...rest
}: SoSessionStatusProps) {
  const { strings } = useLocale();
  const Monitor = useIcon('monitor');
  const GitBranch = useIcon('gitBranch');

  return (
    <div
      {...rest}
      ref={rootRef}
      role={role}
      aria-label={ariaLabel ?? strings.sessionStatus}
      className={cx('so-session-status', className)}
    >
      <div className="so-session-status__main">
        {environment != null && (
          <span className="so-session-status__item so-session-status__environment">
            <span className="so-session-status__icon" aria-hidden="true">
              {environmentIcon ?? <Monitor size={14} aria-hidden="true" />}
            </span>
            <span className="so-session-status__label">{environment}</span>
          </span>
        )}
        {workspace != null && (
          <span className="so-session-status__item so-session-status__workspace">
            {workspaceIcon != null && (
              <span className="so-session-status__icon" aria-hidden="true">
                {workspaceIcon}
              </span>
            )}
            <span className="so-session-status__label">{workspace}</span>
          </span>
        )}
        {branch != null && (
          <span className="so-session-status__item so-session-status__branch">
            <span className="so-session-status__icon" aria-hidden="true">
              {branchIcon ?? <GitBranch size={14} aria-hidden="true" />}
            </span>
            <span className="so-session-status__label">{branch}</span>
          </span>
        )}
      </div>
      {percent !== undefined && (
        <div className="so-session-status__usage">
          <SoProgress
            className="so-session-status__progress"
            percent={percent}
            showValue
            aria-label={progressLabel ?? strings.sessionUsage}
          />
        </div>
      )}
    </div>
  );
}

export default SoSessionStatus;
