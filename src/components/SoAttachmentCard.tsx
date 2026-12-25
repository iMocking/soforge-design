import { useState } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { cx, type SoRootRefProps } from '../utils.js';
import { formatString, useLocale } from '../locale.js';
import { useIcon } from '../icon-registry.js';

/**
 * 附件卡：`SoChatComposer` 附件区（以及消息气泡里任何「一个文件」的位）的缩略图形态。
 * 默认 **64×64 方形**，卡尺可由 `mediaSize` 传参（单值＝等边方形，成对＝宽×高）；图走
 * `object-fit: cover` 裁切，非图片走扩展名 / 回形针回退块。
 *
 * 根节点只出 `rootRef`，不 `forwardRef`：卡里没有可聚焦的原生字段，`ref` 无处可指——与
 * `SoModelPicker` / `SoSessionStatus` 同一形制（README 那句「nine of them are also forwardRef」
 * 因此不涨）。
 *
 * `children` 没有被 `Omit` 掉，这是有意的：0.3.1 已发布的 `SoChatComposerAttachment.preview`
 * 是「消费者自己给的缩略图节点」，内置附件区要能继续承接它。给它另起一个字段名就是多一套插槽
 * 词汇，而把它留在 composer 里另画一遍卡片就会有两套附件标记（含移除钮）。所以卡留标准槽位，
 * 写进去即替换媒体区，卡的名字、状态与移除钮仍由卡自己负责。
 */
export interface SoAttachmentCardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onClick'>,
    SoRootRefProps<HTMLDivElement> {
  /** 文件名。卡面不显示它（参考图那两张卡里没有文字），它进 `title`、无障碍名与 `alt` 缺省值。 */
  name: string;
  /** 图片地址（`objectURL` / data URL / https 均可）。省略即走回退形态；库内不调 `URL.createObjectURL`。 */
  src?: string;
  /** 图片的替代文本，缺省复用 `name`。 */
  alt?: string;
  /** 有 `src` 时按图片渲染；`'file'` 强制回退；省略时按有无 `src` 推断。 */
  kind?: 'image' | 'file';
  /**
   * 卡面尺寸（CSS 像素）。单个数＝等边方形，成对＝`[宽, 高]`；**缺省 64×64**，由样式表的
   * `var(--so-attachment-card-w, 64px)` / `--so-attachment-card-h` 兜住。
   *
   * 非法值（非有限数、`<= 0`、数组长度不是 2、成员非法）一律按**未传**处理，不夹到某个值：
   * 夹取会让消费者以为自己的尺寸生效了，而「按未传处理」回到文档写明的 64×64，是一条可预期
   * 的回落。库内也不告警——本件的其它入参口径（`formatBytes` 对负数与非有限数给空串）同样是
   * 静默回落，两处一起保持同一形制。
   */
  mediaSize?: number | [number, number];
  /**
   * 字节数。展示口径是 KB / MB 一档（一位小数，≥10 取整）；只在文件态那一行露出。
   *
   * 本批改名 `size` → `bytes`：卡尺做成 prop 之后，`size` 同时是「字节数」与本库尺度轴
   * （`small | default | large`）两义，展示类 `.so-attachment-card__size` 也一并叫
   * `.so-attachment-card__bytes`。该字段与那个类都在本批未发布的面里（`v0.3.1` 没有这个组件），
   * 改名对已发布 API 零影响，**不留兼容别名**；类名那一半属 CSS-side breaking，与 `.so-chat-composer__attachment*`
   * 硬迁同批（见 CHANGELOG）。
   */
  bytes?: number;
  /** 上传态。`uploading` 压暗媒体区并出转圈，`error` 换 danger 描边与警示图形。 */
  status?: 'uploading' | 'error' | 'done';
  /** 传入即渲染右上角 ✕。 */
  onRemove?: () => void;
  /** 传入则图区可点（`<button>` 形制、进焦点序）。**浮层不在库里**：放大预览归消费者。 */
  onPreview?: () => void;
}

/** 末段扩展名，超过 4 字符（多半是文件名里还有点）就不当扩展名用。 */
function extensionOf(name: string) {
  const base = name.trim();
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) return '';
  const extension = base.slice(dot + 1);
  return extension.length <= 4 ? extension.toUpperCase() : '';
}

/**
 * `mediaSize` → `[宽, 高]`，非法形制给 `null`（＝按未传处理，回落见样式表的 64px 兜底）。
 * 单值在这里展开成等边，是为了让「方形」与「成对」两条通道写进同一对自定义属性——样式表
 * 只认那两个属性，不认 JS 的两形制。
 */
function mediaBox(mediaSize?: number | [number, number]): [number, number] | null {
  if (typeof mediaSize === 'number') {
    return Number.isFinite(mediaSize) && mediaSize > 0 ? [mediaSize, mediaSize] : null;
  }
  if (Array.isArray(mediaSize) && mediaSize.length === 2) {
    const [width, height] = mediaSize;
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) return [width, height];
  }
  return null;
}

/** 一档单位：B / KB / MB / GB，一位小数（≥10 取整）。 */
function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10} ${units[index]}`;
}

export function SoAttachmentCard({
  name,
  src,
  alt,
  kind,
  mediaSize,
  bytes,
  status = 'done',
  onRemove,
  onPreview,
  title,
  className,
  children,
  rootRef,
  ...rest
}: SoAttachmentCardProps) {
  const { strings } = useLocale();
  const X = useIcon('close');
  const Paperclip = useIcon('paperclip');
  const CircleAlert = useIcon('circleAlert');
  /**
   * 图挂了不能留碎图：按「哪一版 `src` 失败过」记状态，`src` 换掉即自动回到图片形态，
   * 不需要 effect 去复位（复位型的 effect 在换源时会多留一帧空态）。
   */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const resolvedKind = kind ?? (src ? 'image' : 'file');
  const showImage = resolvedKind === 'image' && !!src && failedSrc !== src;
  const extension = extensionOf(name);
  const bytesText = bytes === undefined ? '' : formatBytes(bytes);

  /**
   * 尺寸走 CSS 自定义属性，且**只在 `mediaSize` 合法时**写：未传时根节点不带 `style`，默认
   * 由样式表 `var(--so-attachment-card-w, 64px)` 兜住。消费者的 class / `partStyle` 排在样式表
   * 之后（G0-3），要压过默认就要求我们不无条件写内联——内联稳压任何层。消费者自带的 `style`
   * 与这两个键合并，两边都不覆盖对方的其它键。
   */
  const box = mediaBox(mediaSize);
  const styleVars =
    box || rest.style
      ? ({
          ...rest.style,
          ...(box ? { '--so-attachment-card-w': `${box[0]}px`, '--so-attachment-card-h': `${box[1]}px` } : null)
        } as CSSProperties)
      : undefined;

  /**
   * `children` 在最外层取胜：文档四处都写「写进去即替换媒体区」，那它就得在有 `src` 时也一样
   * 生效。先前 `showImage` 分支在前，`SoChatComposer` 又同时传 `src` 与 `preview`（0.3.1 的
   * `preview` 因此在有缩略图地址时没有出口），两语义相抵。回落顺序：children → 图 → 扩展名块。
   */
  const media =
    children ??
    (showImage ? (
      <img
        className="so-attachment-card__img"
        src={src}
        alt={alt ?? name}
        onError={() => setFailedSrc(src ?? null)}
      />
    ) : (
      <span className="so-attachment-card__fallback">
        <Paperclip size={16} aria-hidden="true" />
        {extension && <span className="so-attachment-card__ext">{extension}</span>}
        {bytesText && <span className="so-attachment-card__bytes">{bytesText}</span>}
      </span>
    ));

  return (
    <div
      {...rest}
      ref={rootRef}
      title={title ?? name}
      style={styleVars}
      aria-busy={status === 'uploading' || undefined}
      className={cx(
        'so-attachment-card',
        status === 'uploading' && 'so-attachment-card--uploading',
        status === 'error' && 'so-attachment-card--error',
        className
      )}
    >
      <span className="so-attachment-card__media">
        {onPreview ? (
          <button type="button" className="so-attachment-card__preview" onClick={onPreview}>
            {media}
          </button>
        ) : (
          media
        )}
      </span>
      <span className="so-sr-only">{name}</span>
      {status === 'uploading' && (
        <>
          <span className="so-spinner so-attachment-card__spinner" aria-hidden="true" />
          <span className="so-sr-only">{strings.attachmentUploading}</span>
        </>
      )}
      {status === 'error' && (
        <>
          <span className="so-attachment-card__status" aria-hidden="true">
            <CircleAlert size={14} />
          </span>
          <span className="so-sr-only">{strings.attachmentFailed}</span>
        </>
      )}
      {onRemove && (
        <button
          type="button"
          className="so-attachment-card__remove"
          aria-label={formatString(strings.removeAttachment, { name })}
          onClick={onRemove}
        >
          <X size={12} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default SoAttachmentCard;
