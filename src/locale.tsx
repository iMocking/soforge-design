import { createContext, useContext, useMemo } from 'react';
import type { ReactNode } from 'react';

/**
 * Built-in copy and accessible names. Every string a component renders for its own
 * sake lives here, so a host application (or a translation) can replace the whole set
 * through `LocaleProvider` without patching components.
 *
 * `{placeholder}` braces are interpolated: pass values as the second argument of
 * `formatString`, which components use for counted labels such as `selectRow`.
 *
 * Two of the 80 keys are arrays with a positional contract, not just a list of labels:
 * `weekdays` is Monday-first (index 0 renders under `SoDatePicker`'s first column, and
 * `weekStartsOn` rotates it at display time) and `months` is indexed by `Date#getMonth()`.
 */
export interface SoLocaleStrings {
  confirm: string;
  cancel: string;
  done: string;
  close: string;
  closeModal: string;
  closeDrawer: string;
  closeNotification: string;
  closeAlert: string;
  closeTag: string;
  clearInput: string;
  clearSelect: string;
  selectPlaceholder: string;
  datePlaceholder: string;
  showPassword: string;
  hidePassword: string;
  searchOptions: string;
  searchPlaceholder: string;
  noMatch: string;
  options: string;
  selectAll: string;
  selectRow: string;
  expandRow: string;
  collapseRow: string;
  expand: string;
  loading: string;
  menu: string;
  mobileNav: string;
  breadcrumb: string;
  pagination: string;
  previousPage: string;
  nextPage: string;
  pageSize: string;
  perPage: string;
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  monthCell: string;
  timeLabel: string;
  year: string;
  yearMonth: string;
  weekdays: readonly string[];
  months: readonly string[];
  yes: string;
  no: string;
  emptyData: string;
  emptySearch: string;
  emptyFilter: string;
  emptyError: string;
  resultSuccess: string;
  resultError: string;
  resultInfo: string;
  resultWarning: string;
  resultForbidden: string;
  resultNotFound: string;
  resultServerError: string;
  statusOnline: string;
  statusAway: string;
  statusBusy: string;
  statusOffline: string;
  avatarFallback: string;
  unreadMessages: string;
  unreadCount: string;
  chatInputLabel: string;
  chatPlaceholder: string;
  chatAttachments: string;
  chatSend: string;
  chatVoice: string;
  chatMic: string;
  chatStop: string;
  /** `busy` 态那一枚的无障碍名（停止本轮生成），与「停止录音」的 `chatStop` 分键。 */
  chatStopGeneration: string;
  chatAttach: string;
  chatAccess: string;
  removeAttachment: string;
  attachmentUploading: string;
  attachmentFailed: string;
  modelSelect: string;
  modelManage: string;
  sessionStatus: string;
  sessionUsage: string;
  /** `SoWorktable` 的 sash（`role=separator`）无障碍名。 */
  worktableResize: string;
}

/** Default set: Simplified Chinese, matching the copy the presets were designed with. */
export const zhCN: SoLocaleStrings = {
  confirm: '确定',
  cancel: '取消',
  done: '完成',
  close: '关闭',
  closeModal: '关闭弹窗',
  closeDrawer: '关闭抽屉',
  closeNotification: '关闭通知',
  closeAlert: '关闭提示',
  closeTag: '关闭标签',
  clearInput: '清空输入',
  clearSelect: '清空选择',
  selectPlaceholder: '请选择',
  datePlaceholder: '请选择日期',
  showPassword: '显示密码',
  hidePassword: '隐藏密码',
  searchOptions: '搜索选项',
  searchPlaceholder: '搜索...',
  noMatch: '无匹配选项',
  options: '选项',
  selectAll: '选择全部',
  selectRow: '选择第 {index} 行',
  expandRow: '展开第 {index} 行',
  collapseRow: '收起第 {index} 行',
  expand: '展开',
  loading: '加载中…',
  menu: '菜单',
  mobileNav: '移动导航',
  breadcrumb: '面包屑导航',
  pagination: '分页导航',
  previousPage: '上一页',
  nextPage: '下一页',
  pageSize: '每页条数',
  perPage: '{size} 条/页',
  previousMonth: '上个月',
  nextMonth: '下个月',
  previousYear: '上一年',
  nextYear: '下一年',
  monthCell: '{year}年{month}月',
  timeLabel: '时间',
  year: '{year}年',
  yearMonth: '{year}年{month}月',
  weekdays: ['一', '二', '三', '四', '五', '六', '日'],
  months: [
    '1月',
    '2月',
    '3月',
    '4月',
    '5月',
    '6月',
    '7月',
    '8月',
    '9月',
    '10月',
    '11月',
    '12月'
  ],
  yes: '是',
  no: '否',
  emptyData: '暂无数据',
  emptySearch: '未找到匹配结果',
  emptyFilter: '暂无筛选结果',
  emptyError: '加载失败',
  resultSuccess: '操作成功',
  resultError: '操作失败',
  resultInfo: '提示',
  resultWarning: '警告',
  resultForbidden: '无权限访问',
  resultNotFound: '页面不存在',
  resultServerError: '服务器错误',
  statusOnline: '在线',
  statusAway: '离开',
  statusBusy: '忙碌',
  statusOffline: '离线',
  avatarFallback: '用户头像',
  unreadMessages: '有未读消息',
  unreadCount: '{count} 条未读消息',
  chatInputLabel: 'AI 会话输入',
  // 默认 `voiceMode: 'toggle'`：语音是「点麦克风开/关」，不是长按。占位语要说得出当前真正可用的
  // 手势（`voiceMode="hold"` 的手感由 `chatVoice` 那条按钮名承担，它在 hold 臂上仍然为真）。
  chatPlaceholder: '点麦克风说话 · / 查命令，@ 添加上下文',
  chatAttachments: '附件',
  chatSend: '发送',
  chatVoice: '按住说话',
  chatMic: '语音输入',
  chatStop: '停止',
  chatStopGeneration: '停止生成',
  chatAttach: '添加附件',
  chatAccess: '访问权限',
  removeAttachment: '移除 {name}',
  attachmentUploading: '上传中',
  attachmentFailed: '上传失败',
  modelSelect: '选择模型',
  modelManage: '模型管理',
  sessionStatus: '工作区会话状态',
  sessionUsage: '会话用量',
  worktableResize: '调整侧栏宽度'
};

/**
 * English set (G1-8). Key-for-key with `zhCN`, including the `{placeholder}` braces —
 * `src/locale-parity.test.ts` fails if either side drifts, because a missing brace silently
 * renders the raw template. `weekdays` stays Monday-first like `zhCN`: the array order is a
 * contract, and `SoDatePicker`'s `weekStartsOn` rotates it for display.
 */
export const enUS: SoLocaleStrings = {
  confirm: 'OK',
  cancel: 'Cancel',
  done: 'Done',
  close: 'Close',
  closeModal: 'Close dialog',
  closeDrawer: 'Close panel',
  closeNotification: 'Close notification',
  closeAlert: 'Close alert',
  closeTag: 'Remove tag',
  clearInput: 'Clear input',
  clearSelect: 'Clear selection',
  selectPlaceholder: 'Select…',
  datePlaceholder: 'Select a date',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  searchOptions: 'Search options',
  searchPlaceholder: 'Search…',
  noMatch: 'No matching options',
  options: 'Options',
  selectAll: 'Select all',
  selectRow: 'Select row {index}',
  expandRow: 'Expand row {index}',
  collapseRow: 'Collapse row {index}',
  expand: 'Expand',
  loading: 'Loading…',
  menu: 'Menu',
  mobileNav: 'Mobile navigation',
  breadcrumb: 'Breadcrumb',
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  pageSize: 'Rows per page',
  perPage: '{size} / page',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  monthCell: '{month} {year}',
  timeLabel: 'Time',
  year: '{year}',
  yearMonth: '{month} {year}',
  weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  months: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ],
  yes: 'Yes',
  no: 'No',
  emptyData: 'No data',
  emptySearch: 'No results found',
  emptyFilter: 'No filtered results',
  emptyError: 'Failed to load',
  resultSuccess: 'Operation succeeded',
  resultError: 'Operation failed',
  resultInfo: 'Notice',
  resultWarning: 'Warning',
  resultForbidden: 'Access denied',
  resultNotFound: 'Page not found',
  resultServerError: 'Server error',
  statusOnline: 'Online',
  statusAway: 'Away',
  statusBusy: 'Busy',
  statusOffline: 'Offline',
  avatarFallback: 'User avatar',
  unreadMessages: 'You have unread messages',
  unreadCount: '{count} unread messages',
  chatInputLabel: 'AI chat input',
  // See the zh note: the default `voiceMode` is 'toggle', so the gesture is a click on the mic,
  // not a hold.
  chatPlaceholder: 'Click the mic to talk · / commands, @ context',
  chatAttachments: 'Attachments',
  chatSend: 'Send',
  chatVoice: 'Hold to talk',
  chatMic: 'Voice input',
  chatStop: 'Stop',
  chatStopGeneration: 'Stop generating',
  chatAttach: 'Add attachment',
  chatAccess: 'Access',
  removeAttachment: 'Remove {name}',
  attachmentUploading: 'Uploading',
  attachmentFailed: 'Upload failed',
  modelSelect: 'Select model',
  modelManage: 'Manage models',
  sessionStatus: 'Workspace session status',
  sessionUsage: 'Session usage',
  worktableResize: 'Resize sidebar'
};

export interface SoLocale {
  /** BCP 47 tag, written onto the nearest host element as `lang` by the caller if wanted. */
  locale: string;
  strings: SoLocaleStrings;
}

const DEFAULT_LOCALE: SoLocale = { locale: 'zh-CN', strings: zhCN };
const LocaleContext = createContext<SoLocale>(DEFAULT_LOCALE);

/**
 * Merge a partial string set over `zhCN`. Unknown keys are rejected at compile time, so
 * a stale translation file cannot silently shadow a renamed string.
 */
export function defineLocale(input: { locale?: string } & Partial<SoLocaleStrings>): SoLocale {
  const { locale, ...strings } = input;
  return {
    locale: locale?.trim() || DEFAULT_LOCALE.locale,
    strings: { ...zhCN, ...stripUndefined(strings) }
  };
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== undefined) out[key] = entry;
  }
  return out as Partial<T>;
}

export interface LocaleProviderProps {
  locale?: SoLocale;
  children?: ReactNode;
}

export function LocaleProvider({ locale = DEFAULT_LOCALE, children }: LocaleProviderProps) {
  const value = useMemo(() => locale, [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Falls back to the built-in Simplified Chinese set outside a `LocaleProvider`. */
export function useLocale(): SoLocale {
  return useContext(LocaleContext);
}

/** Replaces `{name}` braces with the matching value. */
export function formatString(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}
