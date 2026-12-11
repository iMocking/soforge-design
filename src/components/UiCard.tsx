import type {
  HTMLAttributes,
  KeyboardEvent,
  KeyboardEventHandler,
  MouseEventHandler,
  ReactNode
} from 'react';
import { cx } from '../utils.js';

/**
 * 属性透传到根 `div`，三个名字除外：`title` 是 ReactNode 卡片标题（原生 `title` 提示无处
 * 安放），`onClick` / `onKeyDown` 只在 `interactive` 下有意义（配套 `role="button"`、
 * `tabIndex` 与 Enter/Space 激活），所以它们被 `Omit` 后用交叉类型重新声明——
 * 不写 `interactive` 就传 `onClick` 是编译错误，而不是「接受但不生效」。
 */
interface UiCardShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onClick' | 'onKeyDown'> {
  title?: ReactNode;
  description?: ReactNode;
  extra?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Clickable card: `interactive` must be written explicitly. */
export type UiCardInteractiveProps = UiCardShellProps & {
  interactive: true;
  onClick?: MouseEventHandler<HTMLDivElement>;
  onKeyDown?: KeyboardEventHandler<HTMLDivElement>;
};

/** Plain card: the click handlers are not offered at all. */
export type UiCardStaticProps = UiCardShellProps & {
  interactive?: false;
  onClick?: never;
  onKeyDown?: never;
};

export type UiCardProps = UiCardStaticProps | UiCardInteractiveProps;

export function UiCard({
  title,
  description,
  extra,
  footer,
  interactive = false,
  onClick,
  onKeyDown,
  children,
  className,
  ...rest
}: UiCardProps) {
  const clickable = interactive && onClick !== undefined;
  const hasHeader = title != null || description != null || extra != null;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.currentTarget.click();
  }

  return (
    <div
      {...rest}
      className={cx('ui-card', clickable && 'ui-card--interactive', className)}
      role={clickable ? 'button' : rest.role}
      tabIndex={clickable ? 0 : rest.tabIndex}
      onClick={clickable ? onClick : undefined}
      onKeyDown={clickable ? handleKeyDown : onKeyDown}
    >
      {hasHeader && (
        <div className="ui-card__header">
          <div>
            {title != null && <h3 className="ui-card__title">{title}</h3>}
            {description != null && (
              <p className="ui-card__description">{description}</p>
            )}
          </div>
          {extra}
        </div>
      )}
      <div className="ui-card__body">{children}</div>
      {footer != null && <div className="ui-card__footer">{footer}</div>}
    </div>
  );
}
