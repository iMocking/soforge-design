import { CircleAlert, FilterX, Inbox, Search } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../utils.js';
import { useLocale } from '../locale.js';
import type { SoLocaleStrings } from '../locale.js';

export type SoEmptyPreset = 'data' | 'search' | 'filter' | 'error';
export type SoEmptySize = 'small' | 'default' | 'large';

/** 属性透传到根 `div`。`children` / `title` 被占用：内容走 `title` / `description` / `action`。 */
export interface SoEmptyProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  icon?: ReactNode;
  preset?: SoEmptyPreset;
  size?: SoEmptySize;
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

function presetTitle(preset: SoEmptyPreset, strings: SoLocaleStrings): string {
  return {
    data: strings.emptyData,
    search: strings.emptySearch,
    filter: strings.emptyFilter,
    error: strings.emptyError
  }[preset];
}

export function SoEmpty({
  icon,
  preset = 'data',
  size = 'default',
  showIcon = true,
  title,
  description,
  action,
  className,
  ...rest
}: SoEmptyProps) {
  const { strings } = useLocale();
  const PresetIcon = PRESET_ICONS[preset];
  const iconContent = icon !== undefined ? icon : <PresetIcon size={22} aria-hidden="true" />;
  const titleContent = title !== undefined ? title : presetTitle(preset, strings);
  const showIconContent = showIcon && iconContent != null && iconContent !== false;

  return (
    <div
      {...rest}
      className={cx('so-empty', `so-empty--${size}`, `so-empty--${preset}`, className)}
    >
      {showIconContent && <div className="so-empty__icon">{iconContent}</div>}
      {titleContent != null && <div className="so-empty__title">{titleContent}</div>}
      {description != null && (
        <div className="so-empty__description">{description}</div>
      )}
      {action != null && <div className="so-empty__action">{action}</div>}
    </div>
  );
}
