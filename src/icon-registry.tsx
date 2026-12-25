import { createContext, useContext, useMemo } from 'react';
import type { ComponentType, CSSProperties, ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  CircleCheck,
  CircleCheckBig,
  CircleX,
  Eye,
  EyeOff,
  FileQuestion,
  FilterX,
  GitBranch,
  Inbox,
  Info,
  Mic,
  Monitor,
  Paperclip,
  Search,
  ServerCrash,
  Settings,
  ShieldX,
  Square,
  TriangleAlert,
  X
} from 'lucide-react';

/**
 * 图标注入的最小契约（G1-13）。`SoAlert` 的 16px 语义图标和 `SoResult` 的 48px 状态图共用这一套
 * props，所以类型只声明「所有落点都用得到」的那几条；消费者换成自己的图标组件时不需要满足更多
 * 形状。反过来，库传给图标的 `size` / `strokeWidth` 一定会传，第三方组件必须收得下。
 */
export interface SoIconProps {
  size?: number | string;
  strokeWidth?: number;
  color?: string;
  className?: string;
  style?: CSSProperties;
  role?: string;
  'aria-hidden'?: boolean | 'true' | 'false';
  'aria-label'?: string;
}

export type SoIconComponent = ComponentType<SoIconProps>;

/**
 * 库内图标位的稳定名（30 个）。命名口径：一个键 = 一个视觉职责，不是 lucide 的导出名——`close`
 * 在六处都是「关掉/清掉」，所以它一个键；lucide 那边它是 `X`。方向类图标按形状命名
 * （`chevronDown`），因为它们在库里就是同一形状的不同朝向，语义由调用方给。
 */
export type SoIconName = keyof typeof DEFAULT_ICONS;

export type SoIconRegistry = Partial<Record<SoIconName, SoIconComponent>>;

/** lucide 仍是默认实现：这张表没被替换时，渲染结果与 G1-13 之前一字不差。 */
const DEFAULT_ICONS = {
  arrowDown: ArrowDown,
  arrowUp: ArrowUp,
  audioLines: AudioLines,
  calendar: CalendarDays,
  check: Check,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  chevronsUpDown: ChevronsUpDown,
  circleAlert: CircleAlert,
  circleCheck: CircleCheck,
  // 不是冗余：HEAD 上 `SoMessageHost` 用的是 lucide 的旧名 `CheckCircle`，而 0.468 里
  // `check-circle.js` 再导出的是 `circle-check-big.js`（粗钩版），与 `SoAlert` 的 `CircleCheck`
  // 是两个不同图形。G1-13 要求默认图形一字不变，所以这里保留两个位；把 message 收进
  // `circleCheck` 属改默认值，得单独拍板。
  circleCheckBig: CircleCheckBig,
  circleX: CircleX,
  close: X,
  eye: Eye,
  eyeOff: EyeOff,
  fileQuestion: FileQuestion,
  filter: FilterX,
  gitBranch: GitBranch,
  inbox: Inbox,
  info: Info,
  mic: Mic,
  monitor: Monitor,
  paperclip: Paperclip,
  search: Search,
  serverCrash: ServerCrash,
  settings: Settings,
  shieldX: ShieldX,
  // `stop` 是「正在录音/生成，点一下中断」那一个视觉职责，默认形制取空心方块（lucide `Square`）：
  // 它和 `close`（`X`）、`audioLines`、`arrowUp` 共用发送位，靠形状而不是颜色区分三态。
  stop: Square,
  triangleAlert: TriangleAlert
} satisfies Record<string, SoIconComponent>;

/**
 * 全局默认表。写成模块状态而不是 provider，是因为 `message.error()` 这类命令式入口在 React 树外
 * 起渲染，拿不到 context；两级合起来的优先级是：`SoIconProvider`（子树）> 全局表 > lucide。
 * 名字与 prop 都按 0.4 的 `SoConfigProvider.iconRegistry` 预留：那时把它收进大 provider 是加一条
 * 读取路径，不是改名。
 */
let globalIcons: SoIconRegistry = {};

export function setIconRegistry(next?: SoIconRegistry | null): void {
  globalIcons = next ?? {};
}

const SoIconContext = createContext<SoIconRegistry | null>(null);

export interface SoIconProviderProps {
  /** 只覆盖写出的键，其余仍走全局表或 lucide 默认。 */
  icons?: SoIconRegistry;
  children?: ReactNode;
}

/** 子树级覆盖：嵌套时内层键胜出，未写的键沿用外层（不是整表替换）。 */
export function SoIconProvider({ icons, children }: SoIconProviderProps) {
  const outer = useContext(SoIconContext);
  const value = useMemo(
    () => (icons === undefined ? outer : { ...outer, ...icons }),
    [icons, outer]
  );
  return <SoIconContext.Provider value={value}>{children}</SoIconContext.Provider>;
}

/**
 * 取一个图标位当前生效的组件。三层兜底：子树 provider、全局表、lucide 默认。
 * 放在组件里调用（它读 context），命令式入口由自己的宿主组件负责包 provider。
 */
export function useIcon(name: SoIconName): SoIconComponent {
  const scoped = useContext(SoIconContext);
  return scoped?.[name] ?? resolveIcon(name);
}

/** 非 hook 场景（模块级渲染工具）读同一条兜底链，只是不看 context。 */
export function resolveIcon(name: SoIconName): SoIconComponent {
  return globalIcons[name] ?? DEFAULT_ICONS[name];
}

/** 调试与文档用：稳定的键序，方便对照 lucide 导出名。 */
export const SO_ICON_NAMES = Object.keys(DEFAULT_ICONS) as SoIconName[];
