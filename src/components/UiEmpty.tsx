import { CircleAlert, FilterX, Inbox, Search } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';
import type { UiLocaleStrings } from '../locale.js';

export type UiEmptyPreset = 'data' | 'search' | 'filter' | 'error';
export type UiEmptySize = 'small' | 'default' | 'large';

/** 属性透传到根 `div`。`children` / `title` 被占用：内容走 `title` / `description` / `action`。 */
export interface UiEmptyProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  icon?: ReactNode;
  preset?: UiEmptyPreset;
  size?: UiEmptySize;
  showIcon?: boolean;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

const PRESET_ICONS = {
  data: Inbox,
  search: Search,
  filter: FilterX,
  error: CircleAlert
} as const;

function presetTitle(preset: UiEmptyPreset, strings: UiLocaleStrings): string {
  return {
    data: strings.emptyData,
    search: strings.emptySearch,
    filter: strings.emptyFilter,
    error: strings.emptyError
  }[preset];
}

export function UiEmpty({
  icon,
  preset = 'data',
  size = 'default',
  showIcon = true,
  title,
  description,
  action,
  className,
  ...rest
}: UiEmptyProps) {
  const { strings } = useLocale();
  const PresetIcon = PRESET_ICONS[preset];
  const iconContent = icon !== undefined ? icon : <PresetIcon size={22} aria-hidden="true" />;
  const titleContent = title !== undefined ? title : presetTitle(preset, strings);
  const showIconContent = showIcon && iconContent != null && iconContent !== false;

  return (
    <div
      {...rest}
      className={cx('ui-empty', `ui-empty--${size}`, `ui-empty--${preset}`, className)}
    >
      {showIconContent && <div className="ui-empty__icon">{iconContent}</div>}
      {titleContent != null && <div className="ui-empty__title">{titleContent}</div>}
      {description != null && (
        <div className="ui-empty__description">{description}</div>
      )}
      {action != null && <div className="ui-empty__action">{action}</div>}
    </div>
  );
}
