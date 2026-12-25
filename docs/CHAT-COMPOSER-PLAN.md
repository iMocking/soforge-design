# SoChatComposer 附件展示 / 权限选择 / 发送按钮三态 —— 接口与改动定案

> **⚠️ 本件是「规划阶段」的快照件，不是现行接口文档。** 实现轮（2026-12-25 同日）推翻了本件最初的 **5 处**设计（拆独立权限选择器 / 逐行着色字段 / 新建图片预览件 / 库内不给 file input / `voiceMode` 默认取向），卡尺、prop 形制与总账计数也与本件草案不同——逐条推翻与差异登记在 **§11（共 9 条：11-1…11-9）**。本件的 §3 已按**落码实物**重写，凡标「规划当时」的行号、像素、色值都属当时的分析工作树，保留只为让复算路径可追，**不作现行取值**。要看现行接口，读 `src/components/SoChatComposer.tsx`、`src/components/SoAttachmentCard.tsx` 与 `CHANGELOG.md` 的 `[Unreleased]` 段（`:7` 起）——**那两个面才是现行真相**。

> 基线：工作区 `D:/code/github/soforge-design`，分支 `main`，`package.json` version `0.3.1`。⚠️ **本件写作期间 HEAD 动过**：规划当时是 `4e734cd`（0.3.1 集成发布），最后一次现读已是 `df6c17f`（表格滚动链修复，另一棒提交）——凡本文写「HEAD 侧对照」都以 `df6c17f` 为准，`git diff` 的差值也随之变小（见 §5 该列）。
> **发布态（0.4.0 发布轮加）**：本件随 **tag `v0.4.0`** 入库，`package.json` version 已是 **`0.4.0`**。上面那句 HEAD 对照属施工当时的快照——发布后做差请用两个标签对读（`git diff v0.3.1..v0.4.0`），不要把 `df6c17f` 当 HEAD。
> 性质：只读调研 + 本文档（本轮唯一新增文件）。未修改任何现有文件，未跑 `npm run build` / `npm test` / 任何写 `dist/` 的命令。
> 口径：所有 `file:line` 与计数均为 2026-12-25 现读（复算命令见附录 A）。**另一根棒正在改盘**，施工时须按附录 A 重跑一遍再落数——本文里的数字属于「写下即可能过期」的那一类。
> 编译面：**规划当时**§3 的接口块在仓库外的临时目录真跑过 `tsc --strict --noEmit`（配方与结论见 §3.3 末注 + 附录 A-18）。⚠️ §3 本轮已按落码实物重写，**没有再跑编译**（环约禁跑构建/门禁）——现在的 §3 是从 `src/components/*.tsx` 与 `src/index.ts` 逐字抄录，编译性由源文件本身担保，A-18 那条配方留作复算入口。本棒**没有**在仓内新建或改动任何其他文件。

**结论速览**（细节按编号查节；本段的每个数字都是**按落码实物**重算的，规划当时的草案值见 §11）

- **API 增量（落码后）**：新组件 **1**（`SoAttachmentCard` §3.2）、新导出类型 **2**、composer 新 prop **17**、附件项新字段 **4**、权限档位类型 **1**、新图标槽 **3**（`mic`/`paperclip`/`stop`，27 → **30**）、新 locale 键 **6**（74 → **80**）→ 总账见 §3.10。对外组件 44 → **45**、`ssr.test.tsx` 覆盖 45 → **46**、subpath **+1**（`./components/attachment-card`）。
- **权限选择器不是新组件**：它内建在 `SoChatComposer`（`accessOptions` / `accessMode` / `defaultAccessMode` / `onAccessModeChange` / `accessPlaceholder`），类名前缀 `.so-chat-composer__access*`，触发器发布 `data-access-mode` 与 `data-access-tone`。原「拆成独立组件」的方案**已被实现轮推翻**（§11-1）。
- **breaking 不再是 0 条**：`voiceMode` 默认翻向 `'toggle'`、action 常态图标改 ↑、`.so-chat-composer__attachment*` 无兼容层直接改名——三条都进 `CHANGELOG.md` 的 *Changed* / *Breaking changes*，逐条判定在 §3.8。
- **放大预览本轮不落库**：卡片只出 `onPreview?: () => void`，灯箱归消费者（§3.9）。这条与入库件 `docs/API-ERGONOMICS-GAPS.md` §7 的「Image 预览组…不做」**不再冲突**——实现轮按「不做」收口，原冲突项（旧 Q10）随之关闭。
- **卡尺落码为「默认 **64×64 方形** + `mediaSize` 传参」**（第 6 棒），不再是 §11-3 记的那档 96×64 宽幅；`object-fit: cover` 不变。参考图那两处边框坐标读数（§2.1/§2.2）**保留为当时的量测快照**，两次改判分别登记在 §11-3 与 §11-10。
- **两个机检门槛在落码后仍然成立**：`interactions.test.tsx` 的 `outline-offset` 声明数锁 **12**（§5.3，落盘后复测仍是 12）；裸 hex 锁 **0**、色函数字面量锁 **7+2**（§5.4）。三个新焦点载体是**并进**共享选择器组的，没有新增 `outline-offset` 声明；新组件 CSS 零颜色字面量。
- **点名更正（历史轮）**：本件第一版断言过「两张参考图都没有图片缩略图的实拍」——漏判，已推翻；工单说「没看到图标槽数断言」——有，在 `src/icon-registry.test.tsx:87`（现值 **30**）。

---

## §0 第一轮改判：把写死的交互拆成独立组件（**该判定已被实现轮推翻，仅权限那一条**）

> 本节记录的是**规划期**的取向变化，不是现行设计。现行设计见 §3.1 与 §11-1。

| # | 此前拍定 | 规划轮改判 | 落码结果 |
| --- | --- | --- | --- |
| 1 | 权限选择器**内建进** `SoChatComposer`（composer 提供档位 props，直接渲染在 `leading` 位） | 拆成独立组件，与 composer 组合达到图二效果；composer 不新增任何权限相关 props | ❌ **未采纳，回到「内建」**：档位 props 就在 `SoChatComposerProps` 上（`accessOptions` / `accessMode` / `defaultAccessMode` / `onAccessModeChange` / `accessPlaceholder`），选择器渲染在 `__leading` 内、`leading` 之后（`SoChatComposer.tsx:437-483`、`:552-556`）。**没有为它新增对外组件** |
| 2 | 附件：composer 预留插槽 + 另开缩略图组件组合 | 不变 | ✅ **照此落地**：新组件只有 `src/components/SoAttachmentCard.tsx` 一个，composer 的内置附件区委托给它，另有 `renderAttachment` 整体接管 |
| 3 | 语音：独立麦克风按钮 + action 两态，现有 `voice` 按住说话保留 | 不变 | ✅ 落地，但**默认取向与本件相反**：`voiceMode` 默认 **`'toggle'`**，`'hold'` 退回 0.3.1 形制（§11-5） |

「右侧模型选择也使用同样的拆解方式」这句在**分析当时**就已是既成事实：`SoModelPicker` 本来就是独立组件（`src/components/SoModelPicker.tsx`），0.3.1 起就通过 `trailing` 插槽与 composer 组合。所以这一句不产生改动。至于「新组件必须与 `SoModelPicker` 同形制」那条一致性要求，落码后**变成对内建触发器的要求**：`so-chat-composer__access-trigger` 照抄的正是 model-picker 触发器的形制（透明底、`--so-control-height-small`、12px 字号，实测规则在 `src/styles/styles.css:3511-3527`）。

---

## §0.1 第二轮改判（用户 2026-12-25 追加指示 → 本文已按此重写）

| # | 用户原话要点 | 本件的规划判定 | **落码结果** |
| --- | --- | --- | --- |
| 1 | 「缩略图就按照图中的形制大小就行」 | 附件卡定 **方形**、圆角 `--so-radius-card`、1px 描边、底 `--so-color-bg-muted`（§2.1/§2.2 给的是当时的可复算读数） | ⚠️ **形制按参考图的「格位」而非方形落地**：当轮卡是 **96×64 宽幅** + `object-fit: cover` 裁切（该轮读数 `styles.css:3729-3738` 含 96×64）。**第 6 棒改判**：默认回到 **64×64 方形**、卡尺做成 `mediaSize` prop，现读 `styles.css:3764-3773`（尺寸行 `:3766-3767` 的 `var(…, 64px)` 兜底）、`__img` 的 cover 在 `:3793-3798`。圆角/描边/底色三条**照案执行**（`:3734-3737` 逐字用 `--so-border-width-control` `--so-color-border` `--so-radius-card` `--so-color-bg-muted`）。落差见 §11-3，第 6 棒的改判见 §11-10 |
| 2 | 「并且缩略图支持**放大预览**、删除等操作」 | 新增能力 **D1 放大预览**（新建图片预览件）、**D2 删除**。删除 0.3.1 已有（`onRemoveAttachment`）；放大预览**库内当时无原语** | ⚠️ **只落了「可点」，没落「浮层」**：卡片出 `onPreview?: () => void`，传入即把媒体区变成真 `<button>`，**库内不渲染任何预览层**，灯箱归消费者（`SoAttachmentCard.tsx:37-38`、`:125-131`）。删除照案平移到 `SoAttachmentCard.onRemove`。本件据此草案的那个新组件**没有落码**，组件数因此是 **+1 而非 +3**。原入库件冲突项（旧 Q10）随「不做」收口而**关闭** |
| 3 | 「所有组件样式色调**始终跟随主题配色**」 | 定案：**新组件 CSS 里不得出现任何颜色字面量**，一律 `var(--so-*)` 或 `color-mix(...)`。实测这条**不只是约定，已有两道活门**：`src/contrast.test.ts` 的裸 hex 禁令（`:398-409`）与色函数配额（`:411-442`，7 shadow + 2 白色微光） | ✅ **完全照案落地，且落码后复测四个读数一字未变**：裸 hex **0**、色函数 **9**（=7+2）、`outline-offset` **12**、`.so-*` 类名四形制**闭合**（复算命令见附录 A-12/A-13/A-14）。高风险档改用既有 `danger: true` 走现成的 `--so-color-danger`，**没有新增令牌、没有新增色相档**（§11-2） |
| 4 | 「定位是自研通用 UI 组件框架，所有设计都要保证易用性和交互便利性，要保证使用者开发时省事、代码心智负担」 | 变成一条**贯穿性判据**，写进 §1.1 并逐条复核既有定案：①附件给 `{key,name,src}` 即自动出卡片；②不新造词汇；③`options` 仍必填 | ✅ 照案，且**比草案走得更远**：`onAddFiles` 成为**唯一开关**——给了它才同时出现回形针入口、隐藏 `input[type=file]` 与粘贴接管（§3.3），消费者不必自己拼 file input。权限档位表同样不内置（`accessOptions` 为空即整块不渲染） |
| 5 | 「类名问题统一遵循现有设计的组件类名拆分规则」 | 定案：**不留兼容别名**，新组件按库内 BEM 四形制命名。规划当时的普查：`styles.css` 里 **394 个 `.so-*` 类名 100% 落在四类**（57 base + 201 element + 110 mod + 26 partmod，无第五类；该读数的复算命令在附录 A-14），规则本身写在 `README.md` 的命名节 | ✅ **照案执行**。旧 `.so-chat-composer__attachment*` 四个类名**无兼容层**直接改名迁为 `.so-attachment-card*`，且在三处同步（基础规则 / `(pointer: coarse), (max-width: 640px)` 触摸带 / `prefers-reduced-motion` 收口），容器 `__attachments` 留在 composer。**落码后同一普查复算 = 410 个类名**（58 base + 212 element + 112 mod + 28 partmod，仍闭合无第五类；新出的 12 个 `.so-attachment-card*` 与 6 个 `.so-chat-composer__access*` 都在四类之内） |

---

## §1 需求 → 能力拆解（右列为**落码后的实际落点**）

| 需求（用户原话摘） | 拆出的能力 | 落点 |
| --- | --- | --- |
| 「支持粘贴截图/附件/图片选择后在输入框中的展示方式」 | A1 剪贴板文件入口（粘贴） | ✅ `SoChatComposer` 内部 `handlePaste`（`SoChatComposer.tsx:307-313`），对外走 **`onAddFiles(files, 'paste')`**——本件草案里那个只报粘贴的 `onPasteFiles` **未采用**（§11-4） |
| | A2 附件项的图片源与类型 | ✅ `SoChatComposerAttachment.src` / `.kind` / **`.bytes`** / **`.status`**（`:26-33`，四个新字段；原 `.size`，第 6 棒改名，§11-10） |
| | A3 缩略图卡片形态 | ✅ `SoAttachmentCard`（新组件，唯一的一个） |
| | A4 composer 预留插槽 | ✅ `renderAttachment?: (attachment) => ReactNode`（**不接第二个 index 参数**，§11-6） |
| | A5 「图片选择」（file input） | ⚠️ **改判：库内给**。回形针按钮 + 隐藏 `input[type=file]` 由 `onAddFiles` 这一条开关带出，另有 `attach`（换图标 / `false` 关入口）、`accept`、`multiple`（`:412-435`）。本件原先定的「不在库内」被推翻（§11-4） |
| 「参照图二实现访问权限交互行为，并且需要方便用户得到选择结果」 | B1 档位选择器 | ✅ **内建在 composer**：`accessOptions: SoChatComposerAccessOption[]`（`key` `label` `description` `icon` `danger` `divider`），`accessOptions` 非空即渲染（§3.1） |
| | B2 「得到选择结果」= 应用侧 | ✅ `onAccessModeChange(key, option)` **同时给 key 与整个档位对象**；`accessMode` / `defaultAccessMode` 是常规受控对 |
| | B3 「得到选择结果」= 终端用户侧 | ✅ 触发器镜像选中档位的图标 + 文案，并发布 **`data-access-mode={key}`** 与 `data-access-tone="danger"`（`:460-481`）——选择结果因此**可从 DOM 断言，不必匹配文案**；菜单内当前项由 `SoDropdown` 的 `checked` + `aria-checked` 提供 |
| | B4 图二那行的强调色 | ⚠️ **不新增着色字段**：高危档用 `SoDropdownItem` 早有的 `danger: true`（字段在 `src/components/SoDropdown.tsx:24-32`，渲染 `:344-371`）；触发器侧靠 `data-access-tone` 选中现成的 `--so-color-danger` 规则（`styles.css:3537-3538`）。本件草案里给 `SoDropdownItem` 加字段的做法**未落码**（§11-2） |
| 「修正发送按钮 icon：常态上箭头、语音输入时音浪、还有停止态」 | C1 action 常态 = ↑ | ✅ 默认路径即 ↑（`:380-391`）；`busy` → 停止图形（`:337-347`）；录音中 → 音浪（`:369-379`） |
| | C2 action 停止态 | ✅ 新 prop `busy` + `onStop` + 新图标槽 `stop`（默认图形取空心方块），`busy` 时 `canSubmit` 恒假 |
| | C3 独立麦克风按钮 | ✅ 新 prop `voiceMode`（默认 `'toggle'`）+ 新图标槽 `mic`，按钮在 `__trailing` 内、action **之前**（`:394-410`、`:557-561`） |
| 「缩略图支持放大预览」（追加指示） | **D1 放大预览** | ⚠️ **只到「可点」为止**：`onPreview` 回调 + 焦点可及的 `<button>`，**库内无浮层**（§3.9）。本件据此草案的多图组内切换（旧 D1b）**整条未落码** |
| 「删除等操作」（追加指示） | **D2 删除** | ✅ 0.3.1 已具备（`onRemoveAttachment`），本轮平移到 `SoAttachmentCard.onRemove`，无障碍名仍复用既有 `removeAttachment` 模板（`SoAttachmentCard.tsx:148-157`）——**不新造 API** |
| | D3 非图片附件的打开方式 | ✅ **不做**（无视觉依据、属应用域）。文件态改为显示**末段扩展名 + 格式化字节数**（`:41-62`、`:103-107`），这是本件草案里没有的形态 |
| （本件未拆出、实现轮新增） | **D4 上传态** | `status?: 'uploading' \| 'error' \| 'done'` → `aria-busy` + 复用 `.so-spinner` + 压暗媒体区 / danger 描边 + 警示图形。**本件原判定是「完全不管状态」**，落码超出草案（差异与影响登记在 §11-7） |

### 1.1 贯穿性判据（来自 §0.1-4，评审本方案每条 API 时按此打分）

1. **零配置即得参考图效果**：消费者写 `attachments={[{key,name,src}]}` + `onRemoveAttachment` 就应当得到卡片、移除钮与状态位，不必再写胶水。落码后这条**更严**：给一条 `onAddFiles` 就连同回形针入口、隐藏 file input、粘贴接管一起出现（`onAddFiles` 是唯一开关，`SoChatComposer.tsx:412`）。原草案里「点卡即出预览浮层、组内 ←/→ 与计数」那一档**未落码**——`onPreview` 要消费者自己接浮层，这条判据在预览面上**未达成**（登记 §11-3 末行）。
2. **不新造词汇**：回调名取自 README 的命名表；`onClose` 是被 `src/naming-vocabulary.test.tsx:30-38` 编译期锁死的拼法，不得复活。落码符合：受控对仍叫 `accessMode`/`onAccessModeChange`（同 `asideWidth`/`onAsideWidthChange` 一族）、录音态叫 `recording`/`onRecordingChange`（同 `onCheckedChange` 轴）。
3. **色调只走令牌**：见 §5.4。视觉稿里的具体色值**不进库**，只进 playground。
4. **类名按库内 BEM 四形制**：见 §0.1-5，不留兼容别名。
5. **状态归属清楚**：上传、ASR、剪贴板与**灯箱**所有权都在应用；库只持有卡片自身的「这张 `src` 加载失败过没有」这一条纯视图态（`SoAttachmentCard.tsx:87`）。

---

## §2 视觉基准实测（两张参考图）

> **快照口径**：本节全部读数都是 **2026-12-25 规划当时**对两张宿主截图做的像素量测（自写 PNG 解码 + 按行/列亮度找局部极大值），描述的是**参考图**而不是库内 CSS。落地尺寸与它不同（§11-3），这些读数不因此作废——它们是「为什么当时会推成方形档」的证据链，复算路径见附录 A-17。

图片在盘（宿主产品自己的 composer 截图）：
- 图一 `…/60c4e221-…/70d7602a-…-a967c4ca-….png`，实测 **1614×294**
- 图二 `…/60c4e221-…/48098661-…-b540e5db-….png`，实测 **1614×321**

### 2.1 与工单描述不符的地方（必须点名）

| 工单声称 | 实测 | 结论 |
| --- | --- | --- |
| 「图一是左上角一张约 100×64 的圆角缩略图卡，带边框」 | 图一左上那张卡实测 **x33..125 × y39..130 = 93×92**，内容是一个折叠的执行状态面板：标题行「正在执行中 · 3 秒」+ 两行「✓ 终端命令 已运行」+ 一行「○ 思考中 · Let m…」 | **宽度对上了（93 不是 100），但它不是附件缩略图**，而且高度是 92 不是 64 |
| 「图一展示附件缩略图形态」 | 图一那张卡是执行状态面板。**但图二同一格位是一张空的缩略图卡**（见下一行）——本棒第一版文档曾错误断言「两张图都没有缩略图实拍」，那是漏判，已更正 | 缩略图**有**视觉依据，来自图二；上传中/失败态仍**没有** |
| （工单未提，本棒补测）**图二左上同一格位有附件缩略图** | 边框线实测：左 `x=33`、右 `x=125`、上 `y=63`、下 `y=154` → 该格位 **93×92**；圆角拐点实测 `y=63→72` 收口 ⇒ **radius ≈ 9px**；卡内底色 `rgb(34,37,36)` 与 composer 内底 `rgb(34,37,35)` **同值**，描边 `rgb(54,60,55)`；卡距 composer 左边框 `33−13=20px`、上边框 `63−42=21px`；卡下方才是输入文字（`y≈186` 起） | **这是用户说的「图中的形制大小」**，本件当时据此把目标定成方形档（§9-Q1）。⚠️ **落码取的是宽幅 96×64**（`styles.css:3731-3732`）——即实现轮把「照图」读成「照图里那一格的位与比例家族」而非「照图的方形」，差异与后果登记在 §11-3 |
| 「图二是访问权限菜单」 | 成立。三档：`每次询问`（举手图标）/ `自动审批`（盾牌 i）/ `完全访问`（盾牌 !，**整行橙色** + 行末橙色勾） | 成立，且第 3 档的橙色**包含 check 图标**——这条决定了 §3.5 |

### 2.2 可复用的实测读数（1x 截图，未做 DPR 换算）

| 元素 | 实测 | 对照库内现状 |
| --- | --- | --- |
| composer 底 / 页面底 / 卡底 | `#222523` / `#191b1a` / `#2a2c29` | 库用 `--so-color-bg-input`、`--so-color-bg-muted` |
| 发送按钮（绿底方块） | bbox `x1546..1591 × y229..274` = **46×46**，底色 `#4d9c61`，圆角目测 10–12 | `.so-chat-composer__action { width: var(--so-control-height) }`（该轮读数 `styles.css:3529`；落码现读 `styles.css:3482-3486`，`width: var(--so-control-height)` 在 `:3483`，令牌值 `tokens.css:53` = 34px）= **34px**；`@media (pointer: coarse)` 段内同名选择器抬到 `--so-touch-target` = **44px**（本棒首读 `:3879`、复读 `:3886`，落码现读该段内同名选择器在 `:4039`） |
| 麦克风图标 | 纯图标、**无按钮外壳**，约 22×23，位于发送按钮左侧 | 现盘 `voice` 的音浪按钮是 `variant="primary"` 的实心方块——**形制完全不同** |
| 权限触发器 | 盾牌! + 「完全访问」+ chevron，文字高 21px（≈14px 字号），色 `#ef8965`；**无背景外壳** | `SoModelPicker` 触发器（该轮读数 `styles.css:3544-3559`）：`min-height: var(--so-control-height-small)`（=28px，`tokens.css:54`）、`font-size: 12px`、`background: transparent`、`padding: 0 8px` → **同一形制，可直接照抄**。**落码即照抄**：内建触发器 `.so-chat-composer__access-trigger` 在 `styles.css:3511-3527`（hover `:3528`、disabled `:3532`、色档 `:3537`），caret 规则在 `:3558`，展开时的翻转在 `:3564` |
| `</> Forge` 青绿胶囊 | 底色 `#12322e`，文字 `#4cd2c2` | 属另一档（模式 chip），本轮不做 |
| 附件/状态卡 | 该格位 **93×92**（图一 x33..125×y39..130、图二 x33..125×y63..154，**同一格位**）；圆角拐点实测 ≈**9px**；1px 描边 `rgb(54,60,55)`；底 `rgb(34,37,36)`＝composer 内底 | 规划当时 `.so-chat-composer__attachment` 是 **44×44**（`styles.css:3424-3435`，该轮读数）、`border-radius: var(--so-radius-control)` = 4/6/8px（三主题，`tokens.css:36/93/135`）。→ 本件当时推的目标形制取 **`--so-radius-card`**（实测 6/10/10px，`tokens.css:37/94/136`；该轮普查库内 7 处用它做卡片圆角）。**落码结果**：圆角/描边/底色三条照案（`styles.css:3729-3738`，落码后 `var(--so-radius-card)` 复算为 **8** 处），尺寸档当轮改为 **96×64 宽幅 + `object-fit: cover`**（§11-3），第 6 棒再改回**默认 64×64 方形**并把卡尺做成 `mediaSize`（§11-10） |
| 图二菜单 | 宽 ≈ **545px**（x135..679），三项各约 76px 高，图标在左、label 粗体、description 次行 | `SoDropdown` 已支持 `description` 两行布局（`SoDropdown.tsx:362-370`） |
| 图二橙色 | `#f68d67` / `#f88e68`（hue≈16，珊瑚橙） | `--so-color-warning` 实测三档：`#f39c12`（基础块 `tokens.css:31`）、`#f59e0b`（`nexus` `:88`）、`#92400e`（`daylight` `:130` 与两个 light 变体 `:176/:209`，棕）→ **同族不同色**（hue 38 vs 16，且 daylight 是深棕），见 §9-Q2 |

---

## §3 接口定案（逐字 TS，可直接粘进工单）

### 3.1 访问权限选择器：**内建在 `SoChatComposer`**（规划期的「拆独立组件」方案未采纳）

落码形态 = 一个档位类型 + 五个 props + 一段内建渲染。**没有为此新增对外组件**。逐字取自 `src/components/SoChatComposer.tsx:38-52` 与 `:108-116`：

```ts
/**
 * 访问权限档位。库**不内置任何档位内容**（「每次询问 / 自动审批 / 完全访问」都是消费者的文案与
 * 图标）——这里只规定一个档位长什么样，选择器本身在 composer 里。
 */
export interface SoChatComposerAccessOption {
  key: string;
  label: ReactNode;
  /** 第二行说明；`SoDropdown` 会把它排在 label 下面。 */
  description?: ReactNode;
  /** 档位的图标节点。触发器镜像它，所以「图标 + 文案」就是档位差的第一通道。 */
  icon?: ReactNode;
  /** 高危档：菜单项走既有 `danger` 红，触发器文字同色。不新增令牌。 */
  danger?: boolean;
  divider?: boolean;
}
```

```ts
  /** 访问权限档位表。非空即渲染内建选择器；库不内置档位，也不猜默认值。 */
  accessOptions?: SoChatComposerAccessOption[];
  /** Controlled selected access tier; pair with `onAccessModeChange`. */
  accessMode?: string;
  /** Initial access tier for uncontrolled use. */
  defaultAccessMode?: string;
  onAccessModeChange?: (key: string, option: SoChatComposerAccessOption) => void;
  /** 还没选中任何档位时触发器显示的字，缺省取 `strings.chatAccess`。 */
  accessPlaceholder?: ReactNode;
```

渲染骨架（实测 `:437-483`：`SoDropdown` 包一个自绘 `<button>`，`placement="top-start"`，挂在 `__leading` 内、消费者 `leading` 之后）：

```tsx
<SoDropdown items={…} value={accessKey} onSelect={handleAccessSelect} placement="top-start"
            disabled={disabled} label={strings.chatAccess} className="so-chat-composer__access">
  <button type="button" className="so-chat-composer__access-trigger" disabled={disabled}
          data-access-mode={accessKey}
          data-access-tone={selectedAccess?.danger ? 'danger' : undefined}>
    {selectedAccess?.icon != null && <span className="so-chat-composer__access-icon" aria-hidden="true">{selectedAccess.icon}</span>}
    <span className={cx('so-chat-composer__access-label', !selectedAccess && 'so-chat-composer__access-label--placeholder')}>
      {selectedAccess ? selectedAccess.label : (accessPlaceholder ?? strings.chatAccess)}
    </span>
    <ChevronDown className="so-chat-composer__access-caret" size={14} aria-hidden="true" />
  </button>
</SoDropdown>
```

**五条只在落码里、草案里没有的实现细节**（施工/复审都要知道）

| # | 细节 | 实物位置 | 为什么重要 |
| --- | --- | --- | --- |
| 1 | `divider` 的语义被**翻译**过 | `:440-452` 的 `flatMap`：档位项的 `divider` 指「这一档**上面**画一条线」，而 `SoDropdownItem.divider` 指「这一条**就是**分隔线」（渲染成 `role="separator"` 且不显示 label），所以拆成一条合成项，key 形如 `<档位 key>__so_access_divider__` | 直接透传会让那一档整条消失。反查 `accessList` 时该合成 key **命不中任何档位**，`handleAccessSelect`（`:328-333`）因此不会为分隔线发回调——这是刻意的，别把它当漏洞修掉 |
| 2 | 菜单行的着色只有 **danger** 一档 | `:449` `danger: option.danger` → 既有 `.so-dropdown__item--danger` 靠继承同时染 label / description / icon / check | 库内**没有**任意逐行色档。要高危红以外的颜色只能消费者自己覆写（§5.4 末段） |
| 3 | 触发器的色靠属性选择器 | `styles.css:3537-3538` `.so-chat-composer__access-trigger[data-access-tone='danger']:not(:disabled) { color: var(--so-color-danger); }` | 「选择结果可读」的第二通道；非 danger 档**不着色**，档位差由图标 + 文案承担 |
| 4 | 受控判定写在取值那一行 | `:324` `accessMode === undefined ? uncontrolledAccess : accessMode`；非受控态是 `useState(defaultAccessMode)`（`:199-201`） | 传 `accessMode=""` 是**受控且未选中**，与不传（非受控）不同。本库所有受控件同规 |
| 5 | 未选中时不猜默认 | `:472-479`：`selectedAccess` 为 `null` 出 `accessPlaceholder ?? strings.chatAccess`，并加 `--placeholder` 修饰类（着色走 `--so-color-text-tertiary`，`styles.css:3554-3556`） | 「库不内置档位、也不猜默认值」是这条 API 的核心约束，`CHANGELOG.md:80-87` 写的是同一句 |

**定案要点（含被推翻项的处置）**

| 项 | 落码判定 | 理由 |
| --- | --- | --- |
| 承载原语 | **`SoDropdown`**，不是 `SoSelect` | `SoDropdownItem` 已带 `description` 两行布局与 `checked`/`aria-checked`（`SoDropdown.tsx:344-355`、`:362-371`）；`SoSelect` 是 combobox 语义，会把搜索框与 `role="combobox"` 带进工具栏。两套「带说明的单选」的重叠仍是收敛候选（§9-Q6，**本轮未动**） |
| 档位内容归属 | 消费者全给；`accessOptions` 为空或省略即**整块不渲染**（`:438` 判 `accessList.length > 0`） | 「每次询问/自动审批/完全访问」是应用域语义，内置进通用库只会多出一套要本地化的默认文案 |
| 变更回调形制 | `onAccessModeChange(key, option)`，**两个参数都给** | 应用侧要能把整个档位对象（含图标、说明）存下来；只回 key 就得自己反查。命名跟着「组件已有的 `onChange` 槽位」走，`onChange` 在本组件已被输入框占用（`:57` 的 `Omit` 列表），所以是 `<字段名>Change` 形制 |
| 类名 | `.so-chat-composer__access*` 六段：`__access` / `__access-trigger` / `__access-icon` / `__access-label` / `__access-label--placeholder` / `__access-caret` | 内建件跟着**宿主组件**的命名面走，这是「类名统一遵循现有拆分规则」在这一点上的直接推论 |
| 与 `SoModelPicker` 的关系 | 形制同源、位置不同：model picker 仍由消费者放 `trailing`，权限选择器内建 | 本件原先要求两者「同为独立组件、同构」；落码只保留了**触发器形制同构**（`styles.css:3511-3527` 照抄 model-picker 触发器的 `min-height`/`font-size: 12px`/`background: transparent`/`padding: 0 8px`）。差异登记 §11-1 |

### 3.2 新组件 `SoAttachmentCard`（唯一落地的新组件）

新文件 `src/components/SoAttachmentCard.tsx`（219 行，第 6 棒现读）。接口**逐字**取自该文件 `:21-58`：

```ts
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
```

要点逐条：

1. **`children` 没有被 `Omit`，`onClick` 才是被去掉的那个**。理由句写在源码注释 `:16-19`：0.3.1 已发布的 `SoChatComposerAttachment.preview` 是「消费者自己给的缩略图节点」，内置附件区要能继续承接它——卡留标准槽位，写进去即**替换媒体区**，卡的名字、状态与移除钮仍由卡自己负责。本件草案里「`Omit<…, 'children'>`」的写法**不合法**，照抄会砍掉这条承接路径。
2. **字节数字段现名 `bytes`**（`:51`）。它草案期叫 `size`，与库内尺寸轴 `small | default | large`（README 命名节）撞词——§11-6-3 那条一词两义的裁决就是改名（§11-10）。卡尺如今**是 prop**：`mediaSize?: number | [number, number]`（`:41`，单值＝等边、成对＝宽×高），缺省 64×64 由样式表 `var(--so-attachment-card-w, 64px)` 兜住（现读 `styles.css:3766-3767`），JS 只在取值合法时（`mediaBox` `:74-83`）才下这两个自定义属性。
3. **回退形态改了**：不再是 0.3.1 的「首字母大写」，而是**回形针图标 + 末段扩展名 + 格式化字节数**（`SoAttachmentCard.tsx:41-48`、`:103-107`；样式 `styles.css:3781-3799`）。扩展名规则：取最后一个点后的串，**超过 4 字符就不当扩展名**（多半是文件名里还有点），点在最前或在最后也不取。
4. **图挂了不留碎图**：`:123` 按「哪一版 `src` 失败过」记状态（`failedSrc`），换 `src` 即自动回到图片形态，不需要复位型 effect。落码用例 `src/attachment-card.test.tsx:55`。
5. **`status` 的三条副作用**（`:191-204`、`:173`）：`uploading` → `aria-busy=true` + 复用既有 `.so-spinner` + 媒体区 `opacity: .55`（`styles.css:3789-3791`）；`error` → 描边换 `--so-color-danger`（`:3775-3777`）+ `circleAlert` 图形；两者都另出一条 `so-sr-only` 叙述（`attachmentUploading` / `attachmentFailed`）。**本件草案判定「完全不管状态」，落码超出草案**——差异与后果登记 §11-7。
6. **`onPreview` 只把媒体区变成真 `<button>`**（`:182-188`），类名 `so-attachment-card__preview`，库内**不渲染任何浮层**（§3.9）。
7. **不声明 `Part` 联合**，样式走那 12 个已发布类名——与 AI session 另两件同形制，因此**不触发** `src/part-dom-census.test.tsx` 的普查（§5.2 该行仍成立）。
8. **只出 `rootRef`、不 `forwardRef`**：卡里没有可聚焦的原生字段（注释 `:11-13`），所以 `README.md:499` 那句「Nine of them are also `forwardRef`」的数**不涨**；该行随组件数走的是另两个计数，现读作「All **45** components take `rootRef`」与「The other **36** render no focusable field」（44→45 时是 37→36）。

**命名候选（草案期结论，落码沿用了选定名）**

| 候选 | 判定 | 依据 |
| --- | --- | --- |
| **`SoAttachmentCard`** | ✅ **选定并落地** | 库内「数据类型 + 视图组件」的成对先例是 `SoModelOption` → `SoModelPicker`；视图后缀 `Card` 有 `SoCard` 作「卡片」词义锚点；与既有类型 `SoChatComposerAttachment` 不撞名 |
| `SoAttachment` | ❌ | 库内单词名词（`SoAvatar` `SoBadge` `SoTag`）都是**一个可视小部件**，而 `Attachment` 读起来是数据记录；与 `SoChatComposerAttachment` 只差一个前缀，subpath 与类型名会在 README/CHANGELOG 反复撞车 |
| `SoAttachmentPreview` | ❌ | `preview` 在本库**已同时是**附件项的插槽字段名与卡内的按钮类名后缀，再当组件名后缀会让「插槽」和「组件」混进同一个词 |
| `SoMediaCard` | ❌（登记为后备） | 卡片确实可被消息气泡复用，但「附件」是它的**契约核心**（名字、状态、移除钮都按附件语义写）；泛化成媒体卡会要求先补 `Part` 与状态中立化 |

### 3.3 `SoChatComposer` 新增 props：**17 个**（草案的 8 个已作废）

逐字取自 `src/components/SoChatComposer.tsx:85-132`（第 6 棒新增 `attachmentSize`，源码 `:104-109`；附件项字段见 §1/B 行与下面的第二段）：

```ts
  /* ── 语音两态 + 录音受控 ─────────────────────────────────── */
  /**
   * 语音的两种形制。`'toggle'`（本轮起的默认）＝独立麦克风钮切录音，发送位只表三态；
   * `'hold'`＝0.3.1 的形状：发送位自己就是「按住说话」的按钮。**这是行为破坏性变更**，
   * 依赖「空输入框时按住发送键说话」的消费者升级后会拿到一个麦克风钮 + 上箭头。
   */
  voiceMode?: 'toggle' | 'hold';
  /** Controlled recording state (toggle form); pair with `onRecordingChange`. */
  recording?: boolean;
  /** Initial recording state for uncontrolled use. */
  defaultRecording?: boolean;
  onRecordingChange?: (recording: boolean) => void;

  /* ── 附件区与文件入口 ───────────────────────────────────── */
  /**
   * 内置那一排卡片的卡尺（`SoAttachmentCard.mediaSize` 的透传）：单个数＝等边方形，成对＝
   * `[宽, 高]`，缺省即卡自己的 **64×64**。**`renderAttachment` 在场时它不生效**——那条路径
   * 整体接管渲染，尺寸归消费者自己定（与 `onPreviewAttachment` 同一归属规则）。
   */
  attachmentSize?: number | [number, number];
  /** 整体接管附件区的渲染（例如要画上传进度条）。给了它，内置卡片与 `preview` 都不再出现。 */
  renderAttachment?: (attachment: SoChatComposerAttachment) => ReactNode;
  /** 附件入口的图标节点，缺省取 `paperclip` 图标位；传 `false` 连入口一起关掉。 */
  attach?: ReactNode;
  /** 原生 file input 的 `accept`。 */
  accept?: string;
  /** 原生 file input 的 `multiple`，默认 `true`。 */
  multiple?: boolean;
  /** 传了它才有附件入口（回形针 + 粘贴识别）。`origin` 区分「点了选择器」与「粘了剪贴板」。 */
  onAddFiles?: (files: File[], origin: 'picker' | 'paste') => void;

  /* ── 权限档位选择器（§3.1）─────────────────────────────── */
  accessOptions?: SoChatComposerAccessOption[];
  accessMode?: string;
  defaultAccessMode?: string;
  onAccessModeChange?: (key: string, option: SoChatComposerAccessOption) => void;
  accessPlaceholder?: ReactNode;

  /* ── 生成中 ────────────────────────────────────────────── */
  /** 生成中：发送位换成停止形制，且不再可提交。 */
  busy?: boolean;
  /** 传入即让 busy 态的停止键可用。 */
  onStop?: () => void;
```

附件项 `SoChatComposerAttachment` 新增 **4** 个可选字段（`:26-33`）：`src?: string`、`kind?: SoAttachmentCardProps['kind']`、`bytes?: number`（第 6 棒前叫 `size`）、`status?: SoAttachmentCardProps['status']`。既有 `key` / `name` / `preview` 三个字段一字未改，所以 0.3.1 的记录仍类型兼容。

**与草案不同的四处，逐条写明**

| # | 草案 | 落码 | 影响 |
| --- | --- | --- | --- |
| 1 | `onPasteFiles(files, event)` | **`onAddFiles(files, origin)`**，`origin: 'picker' \| 'paste'` | 一个回调同时覆盖两条入口，消费者不必分别挂；代价是回调里**拿不到 event**，`preventDefault` 由库内做完（`:311`）。§7 里所有按草案命名的用例已改 |
| 2 | 库内不给 file input（旧 Q3 的推荐） | **给**：回形针按钮 + 隐藏 `<input type="file" class="so-chat-composer__file">`（`:413-435`；`display: none` 在 `styles.css:3501-3503`），并带 `accept` / `multiple` | 旧 Q3 的推荐被推翻（§11-4）。连带多出一个图标槽 `paperclip` 与一个 locale 键 `chatAttach` |
| 3 | `renderAttachment(attachment, index)` | **`renderAttachment(attachment)`**，不接 index | 需要序号的场景自己 `attachments.indexOf` 或 map 时带。落码用 `Fragment key` 保 React key（`:511`） |
| 4 | 布尔开关 `busy` 只在 action 位显示 | 一致，但**`busy` 还参与 `canSubmit`**（`:206-207` 多了 `!busy`）且 `showAction` 的挂载条件加了 `\|\| busy`（`:336`） | 「`busy` 时绝不提交」是落码补的第三条纪律，`chat-composer.test.tsx:375` 用例专门测 Enter 也不能提交 |

**粘贴与文件选择的可测性已在本轮被落码用例证明**（不是推测）：`src/chat-composer.test.tsx:392` 走 RTL 的 `fireEvent.paste` + 普通对象 `clipboardData` 路径断言 `onAddFiles(files, 'paste')` 与 `defaultPrevented`；`:429` 用 `fireEvent.change(fileInput, { target: { files: [file] } })` 断言 `origin: 'picker'`。jsdom 侧的机制与限制见 §7.1（那 7 条探针读数本轮**未复测**，属规划当时快照）。

**编译面**：草案期那条 `error TS2315: Type 'ClipboardEvent' is not generic.` 已被修掉——落码在 `SoChatComposer.tsx:2-9` 的 `from 'react'` type import 里补了 `ClipboardEvent`（`:4`）。该结论保留在此是因为它是**同类改动的固定坑**：漏这条 import 不会报「未导入」，而是撞上 `lib.dom` 那个非泛型同名类型，报错点落在使用处。

### 3.4 action 状态判定（**按落码分支重写，草案的 `resolveAction` 未采用**）

实测结构是 `SoChatComposer.tsx:335-392` 的一条 `if (showAction && (onSubmit !== undefined || voice || busy))` 加四路 `else if`，优先级自上而下短路：

```ts
const holdVoice = voiceMode === 'hold' && voice && !hasContent;   // :208

if (showAction && (onSubmit !== undefined || voice || busy)) {
  if (busy)               → <Stop  size={16}> aria-label=strings.chatStop   disabled={onStop === undefined}  onClick={onStop}
  else if (holdVoice)     → <AudioLines size={16}> aria-label=strings.chatVoice aria-pressed={voiceActive}   pointer/key 按住说话
  else if (displayRecording) → <AudioLines size={16}> aria-label=strings.chatStop disabled={disabled||readOnly} onClick={() => setRecording(false)}
  else                    → <ArrowUp size={16}> aria-label=strings.chatSend disabled={!canSubmit}  onClick={handleSubmit}
}
```

| 规则 | 落码判定 | 依据 |
| --- | --- | --- |
| 三态的图形分工 | ↑ = 可发、音浪 = 正在录、方块 = 正在生成/可中断 | `stop` 槽的注册注释自己写了：「`stop` 是『正在录音/生成，点一下中断』那一个视觉职责……三态靠**形状**而非颜色区分」 |
| `busy` 与 `recording` 同时为真 | **`busy` 赢**，出停止方块 | 优先级表第一行；落码用例 `chat-composer.test.tsx:355`（用例名「puts busy above recording and above submit, and gates stop on onStop」） |
| `busy` 时能否提交 | **不能**：`canSubmit` 里加了 `!busy`（`:206-207`），且 `busy` 下 action 走 `onStop` | Enter 同样被拦（`handleSubmit` 首行 `if (!canSubmit) return`）；用例 `:375` |
| `busy` 但没给 `onStop` | 仍渲染停止图形但 `disabled`（`:344`） | 与 `canSubmit` 要求 `onSubmit !== undefined` 同一条纪律 |
| 录音中的 action 是**音浪**不是方块 | 见上面第三路 | 语义是「停掉录音」而不是「停掉生成」，所以图形沿用音浪、`aria-label` 用 `chatStop`。草案把「停止」统一成一个方块，落码把两条中断**分了形制**（§11-6） |
| 独立麦克风按钮 | `voice && voiceMode === 'toggle'` 才渲染（`:394-410`），在 `__trailing` 内、action **之前**（`:557-561`）；`aria-pressed={displayRecording}`，`disabled = disabled \|\| readOnly \|\| busy` | `busy` 时麦克风**禁用**（草案定的是「不禁用」，落码相反）——录音与生成不能并行占同一个 action 位 |
| 录音态的强制释放 | `voice` 关、`disabled`、`readOnly`、或框内有内容 → 一律 `setRecording(false)`（`:240-242` 兜底 effect） | 与 0.3.1 的 `voiceAllowed` 同规。**且挂载时不空报**：`setRecording` 先比 `next === displayRecording`（`:233-238`），所以 `voice={false}` 的普通挂载不会发出 `onRecordingChange(false)` / `onVoiceEnd`（用例 `:306`） |
| `voiceMode='hold'` 时 `recording` 三兄弟 | `holdVoice` 排在 `displayRecording` **之前**，空框有内容后才会轮到录音分支 | 0.3.1 的按住说话状态机（`:192-193`、`:269-299`）一行未改，`aria-pressed` 走 `voiceActive` |

### 3.5 跨组件增量：**0 处**（草案的 `SoDropdownItem` 加字段未落码）

草案要求给 `SoDropdownItem` 加一个逐行着色字段，理由是需要橙而 `danger` 只给红。**落码没有动 `SoDropdown.tsx`**（实测 `git status --porcelain` 本轮改动清单**不含**该文件），做法是：

- 菜单行 → 透传既有 `danger: option.danger`（`SoChatComposer.tsx:449`），命中的是早有的 `.so-dropdown__item--danger`（现读 `styles.css:719-721`；本件草案记的是 `:717`，两次读数差 +2——同文件被追加过，行号会漂）；该字段在 `src/components/SoDropdown.tsx:24-32` 的 item 定义里早已存在，渲染逻辑 `:344-371`（`:353` 拼 class）。
- 触发器 → 属性选择器 `[data-access-tone='danger']` 取 `--so-color-danger`（`styles.css:3537-3538`）。

**因此草案里那 4 段 `.so-dropdown__item--{色档}` 规则与对应的样式段增量都不存在**，CSS 侧的段数账要按 §5.2 的落码读数算。代价如实登记：图二「完全访问」那行的橙色**没有被复刻**，落码给的是红。这条与 §11-2 是同一件事。

### 3.6 图标槽：**3 个**（27 → 30）

`src/icon-registry.tsx:61-96` 的 `DEFAULT_ICONS` 实测现 **30** 键。本轮新增三键，逐字对齐落码：

| 新槽 | lucide 导出 | 谁渲染它 | 注册位置 |
| --- | --- | --- | --- |
| `mic` | `Mic` | composer 的独立麦克风按钮（`voiceMode='toggle'`） | `SoChatComposer.tsx:179` |
| `paperclip` | `Paperclip` | 附件入口按钮的缺省图标（可被 `attach` 覆盖），以及卡片的文件态回退块 | `SoChatComposer.tsx:180`、`SoAttachmentCard.tsx:81` |
| `stop` | `Square` | action 的 `busy` 态 | `SoChatComposer.tsx:181` |

同步面（落码均已做，列出来是给复审的核对点）：

- `src/icon-registry.tsx` 的 lucide import 块加 `Mic`(`:24`) / `Paperclip`(`:26`) / `Square`(`:31`)（按字母序插入），注册表侧对应 `:90` / `:92` / `:99`。
- `src/icon-registry.tsx:52` 注释「库内图标位的稳定名（**30 个**）」——该注释已随改动更新（若没更新，机检不响但语句为假）。
- `src/icon-registry.test.tsx:87` `expect(SO_ICON_NAMES).toHaveLength(30)`（草案写的 27→29 已作废）。
- **仍然不需要**新增 `shieldCheck` / `shieldAlert` / `hand` / `image` / `fileText` 之类的档位图形：档位图标由 `accessOptions[].icon` 从应用侧传入（ReactNode 天然可替换，不违反 G1-13 的图标注入契约）。
- `src/icon-registry.test.tsx:176-181` 的 lucide 独占门只扫 `src/`，playground 不受管。

### 3.7 locale：**+6 键**（74 → **80**）

实测现盘 `src/locale.tsx` 的 `SoLocaleStrings` 有 **80** 个成员（78 条 `: string` + `weekdays` / `months` 两条 `readonly string[]`），`src/locale-parity.test.tsx:43` 断言 `toBe(80)`，`README.md` 的键数句写「80 keys」。本轮 composer 相关新增 **6** 键，逐字取自落码：

| 键 | zhCN | enUS | 用途 | 渲染点 |
| --- | --- | --- | --- | --- |
| `chatMic` | `语音输入` | `Voice input` | 独立麦克风按钮的 `aria-label` | `SoChatComposer.tsx:403` |
| `chatStop` | `停止` | `Stop` | action 的 `busy` 态与「录音中」态的 `aria-label` | `:342`、`:374` |
| `chatAttach` | `添加附件` | `Add attachment` | 附件入口按钮的 `aria-label` | `:418` |
| `chatAccess` | `访问权限` | `Access` | 无选中档位时触发器的兜底字，兼 `SoDropdown` 的 `label`（菜单 `aria-label`） | `:457`、`:478` |
| `attachmentUploading` | `上传中` | `Uploading` | `status='uploading'` 的 `so-sr-only` 叙述 | `SoAttachmentCard.tsx:137` |
| `attachmentFailed` | `上传失败` | `Upload failed` | `status='error'` 的 `so-sr-only` 叙述 | `:145` |

草案里为图片预览层准备的三个键（关闭 / 上一张 / 下一张）**没有落码**，因为预览层整块没做（§3.9）。同步面三处（`src/locale.tsx` 的接口 + zhCN + enUS）、`locale-parity.test.tsx:43`、README 的键数句——落码均已完成。

**不进 locale 的两类文案**（草案与落码一致）：①权限档位名与说明行（应用域语义，库只给 `accessOptions` 插槽）；②非可见文本的 `data-access-mode` 属性值（它是 key，不是文案）。另外 `removeAttachment` 的 `{name}` 插值**未改**，只是使用者从 composer 变成了卡片（`SoAttachmentCard.tsx:152`）——这条在 `CHANGELOG.md:96-98` 有对应句子。

### 3.8 增量性质与 breaking 判定（**落码后：3 条 breaking，不再是「0 条」**）

草案那一节判的是「本方案会不会破坏」，落码的答复写在 `CHANGELOG.md:147-157`（*Breaking changes*；该节 12-25 因另一棒的 `### Fixed` 插在 `:133-145` 而后移了 14 行），逐条对齐：

| 改动面 | 性质 | 是否改变现有渲染结果（不传新 props 时） | 落码判定 |
| --- | --- | --- | --- |
| `SoAttachmentCard` + 2 个新导出类型 | 纯增量 | 否 | 非 breaking |
| composer 的 **16** 个新 prop | 纯增量，全部可选 | 否 | 非 breaking |
| `SoChatComposerAttachment` 的 `src` / `kind` / `bytes` / `status` | 纯增量可选字段 | 否（0.3.1 的记录仍类型兼容） | 非 breaking |
| 图标槽 `mic` / `paperclip` / `stop`（27→30） | 纯增量键；`SO_ICON_NAMES` 长度变化 | 否（默认图形不变） | 非 breaking，**但必须同步 `src/icon-registry.test.tsx:87` 的 `toHaveLength(30)`**（落码已改） |
| locale **+6** 键（74→80） | 纯增量 | 否 | 非 breaking，须同步 `locale-parity.test.tsx:43` 与 README 键数句 |
| **`voice` 的默认形制翻向 `voiceMode='toggle'`** | **默认值翻转** | **是**：只写 `voice` 的消费者，升级后拿到「麦克风钮 + ↑」而不是「按住发送键说话」 | 🔴 **行为 breaking**（`CHANGELOG.md:149-151`）。退路是显式传 `voiceMode="hold"`，该路径的 DOM 与 `.so-chat-composer__action--active` 逐字保持 0.3.1。**草案选的「默认 `'hold'`、0.4.0 再翻」被实现轮否掉**（§11-5） |
| **action 常态图标：空框 + `voice` 时由音浪改成 ↑** | 改变现有渲染结果 | **是**（同一个 prop 组合，`aria-label` 与图形都换） | 🔴 与上一条是**同一次翻转的两面**，`CHANGELOG.md:108-111` 把它写在 *Changed*：「0.3.1 drew `audioLines` whenever an empty composer had `voice` on; the wave now appears only while a recording is live or a generation is running」（引文按原文，`:108-109`）。草案里「默认不翻 → 本行不改变任何消费者」的推论**随之作废** |
| **`.so-chat-composer__attachment*` → `.so-attachment-card*`，且卡从 44×44 变 **64×64（默认，卡尺可传参）** | 改变 CSS 契约，不改变 prop 契约 | 类名与尺寸都变 | 🔴 **CSS-side breaking**（`CHANGELOG.md` *Breaking changes* 第 2 条）：prop 全兼容、没有调用点会停止编译，但覆写过这些类的消费者**不会被 codemod 命中**——`scripts/deprecations.mjs` 只有 `jsx-prop` 与 `item-field` 两类机制（实测 `:28`），**库里不存在类名废弃通道**。改名在三处同步（基础规则 / 触摸带 / `prefers-reduced-motion`） |
| **`showAction={false}` 的语义收窄** | 改变现有渲染结果 | **是**：它现在只关发送位，不再连带独立麦克风 | 🔴 行为 breaking（`CHANGELOG.md:155-157`）。原先用 `showAction` 独占右侧的消费者要再加 `voice={false}` 或 `voiceMode="hold"`。落码侧的强制点：`micButton` 只看 `voice && voiceMode === 'toggle'`（`:394-395`），**不读 `showAction`** |
| 既有字段 `preview`（节点）× 卡片 `onPreview`（回调） | **同名词两条轴**——落码用「`children` 承接 `preview` 节点」+「`onPreview` 只在传了回调时把媒体区变按钮」把两条轴**分开**，不再有优先级问题 | 传过 `preview` 节点的消费者渲染结果不变（节点进 `children`，`SoChatComposer.tsx:527`） | 非 breaking。草案里「插槽赢 / 不出预览按钮」那条优先级**不再需要**（§11-6） |

**结论（落码口径）**：本项改动**不是纯增量**，四条 breaking 里有三条来自「默认取向」而不是「新增表面」。`CHANGELOG.md:7-15` 的 Unreleased 段头自己写了「Three things here are **not** additive」，并把版本归属留在 0.3.x 序列内的决定权交给人（该段末句「`0.4.0` remains the target for the announced breaking renames」指的是**已公告的重命名**，与本节的四条不是同一批）。

### 3.9 放大预览：**本轮不落库**（草案新建图片预览件整节作废）

草案曾为「缩略图支持放大预览」设计过一个新导出组件、一套预览浮层 CSS、三个 locale 键与若干图标位。**落码全部没有做**，现行形制只有一条：

```ts
/** 传入则图区可点（`<button>` 形制、进焦点序）。**浮层不在库里**：放大预览归消费者。 */
onPreview?: () => void;
```

`SoAttachmentCard.tsx:182-188` 的实现就是「有 `onPreview` 就把 `media` 包进一个 `<button type="button" class="so-attachment-card__preview">`，否则原样渲染」。落码用例在 `src/attachment-card.test.tsx:108`（用例名「makes the media clickable as a real button when `onPreview` is given」）。

**为什么这条改判是对的（三条现盘依据）**

1. 用户需求的原文是「支持粘贴截图/附件/图片选择后在输入框中的**展示方式**」+「缩略图支持放大预览、删除等操作」。「可点、能被接进消费者的灯箱」满足了后半句的**接口**部分，而浮层是**另一件产品**。
2. 入库件 `docs/API-ERGONOMICS-GAPS.md` §7 把「Image 预览组」列在**不做清单**里（实测该行在 `:157`，判定「缺 / 中摩擦」，代偿方案是引外部件）。草案与它正面冲突并登记为待拍板项；实现轮**按该入库件收口**，冲突因此消解，不需要再改那份历史快照件。
3. 预览浮层是独立的一份交互债（滚动锁、焦点陷阱、`inert`、手势、缩放语义），塞进 0.3.x 的一轮里做，风险面比本轮三项需求加起来还大。

**因此下面的账要按「没有这些」算**：无新增预览类段、无预览层相关 locale 键、无预览层用的图标位增量（`close` / `chevronLeft` / `chevronRight` / `fileQuestion` 仍是既有槽，本轮没有新消费者）、`EMPTY_ON_SERVER`（`src/ssr.test.tsx:199`；草案记 `:175`，+24 漂移）仍是 Modal / Drawer / MessageHost 三项、`contrast.test.ts` 的 reduced-motion `required` 数组**未扩充**。后续若要做，起点写在 §8 的 M2。

### 3.10 三项需求 + 追加指示的 API 总账（**落码复算**）

| 面 | 数量 | 明细（可复算） |
| --- | --- | --- |
| 新导出组件 | **1** | `SoAttachmentCard`（`src/index.ts:57`） |
| 新导出类型 | **2** | `SoAttachmentCardProps`（`src/index.ts:58`）、`SoChatComposerAccessOption`（`src/index.ts:53`） |
| composer 新 prop | **17** | §3.3：`voiceMode` `recording` `defaultRecording` `onRecordingChange` `renderAttachment` `attach` `accept` `multiple` `onAddFiles` `accessOptions` `accessMode` `defaultAccessMode` `onAccessModeChange` `accessPlaceholder` `busy` `onStop` `attachmentSize` |
| 附件项新字段 | **4** | `src` `kind` `bytes` `status`（`SoChatComposer.tsx:26-33`；第 6 棒把 `size` 改名 `bytes`，字段数不变） |
| 新档位类型字段 | 6 | `SoChatComposerAccessOption` 的 `key` `label` `description` `icon` `danger` `divider` |
| 共享组件增量 | **0** | `src/components/SoDropdown.tsx` 本轮**未被修改**（§3.5） |
| 新图标槽 | **3** | `mic` `paperclip` `stop`，27 → **30** |
| 新 locale 键 | **6** | `chatMic` `chatStop` `chatAttach` `chatAccess` `attachmentUploading` `attachmentFailed` → 74 → **80** |
| 新组件类名 | **20 个新增 / 4 个删除** | 新增 = 卡 12（`.so-attachment-card` `--uploading` `--error` `__media` `__preview` `__remove` `__img` `__fallback` `__ext` `__bytes` `__spinner` `__status`）+ composer 内建选择器 6（`__access` `__access-trigger` `__access-icon` `__access-label` `__access-label--placeholder` `__access-caret`）+ `__mic--active` + `__file`；删除 = 4 个旧 `.so-chat-composer__attachment*`（容器 `__attachments` 保留）。⚠️ **`__mic` 与 `__attach` 只出现在 markup，没有各自的样式规则**（分别复用 `.so-icon-button` 与 `--active` 那条）——这是 markup 类名集 ⊃ 样式类名集的一处实例，复算命令见附录 A-19 |
| 包对外面 | 组件 **44 → 45**；subpath **+1** | `package.json` description 写 **45**、`exports` 新增 `./components/attachment-card`；`ssr.test.tsx:227` 覆盖数 **45 → 46** |
| 全库类名普查 | HEAD 干净树 **387** → 落码后 **410** | 落码后构成：58 base + 212 element + 112 mod + 28 partmod（四类闭合，无第五类）。按 blob 对做差：本轮 composer 相关 **+20 / −4**，同工作树里的 worktable 相关 **+7**。**本件草案当时记的 394 是「worktable 部分落盘的脏盘」读数**，与 387 不是一回事（§11-8） |
| CSS 段数普查 | 749 → **773**（namespaced 741 → **765**） | `src/style-scope.test.ts:381-382` 两行数（本件草案记录的是更早一轮的 748/740，见 §5.2 与 §11-8） |

## §4 组合范式（图二的整框效果，**按落码 API**）

```tsx
<SoChatComposer
  voice                                    // voiceMode 默认 'toggle'：麦克风是独立按钮
  busy={generating}
  onStop={stopGeneration}
  attachments={attachments}                // [{ key, name, src, kind, bytes, status }]
  onRemoveAttachment={remove}
  onAddFiles={(files, origin) => intake(files, origin)}   // 唯一开关：回形针 + 隐藏 file input + 粘贴接管
  accept="image/*"
  accessOptions={tiers}                    // 非空才渲染内建选择器
  accessMode={tier}
  onAccessModeChange={(key, option) => setTier(key, option)}
  leading={
    <SoButton variant="ghost" size="small" aria-label="添加内容" icon={<Plus size={16} />} onClick={openAddMenu} />
  }
  trailing={<SoModelPicker options={modelOptions} value={model} onValueChange={(o) => setModel(o.key)} />}
  onSubmit={send}
/>
```

要点（逐条对落码）：

1. **麦克风不用手写**：`voice` + 默认 `voiceMode='toggle'` 就让 composer 自己在 `__trailing` 内、action 之前渲染它（`SoChatComposer.tsx:394-410`、`:557-561`）。
2. **附件入口不用手写**：`onAddFiles` 一给，回形针按钮 + 隐藏 `<input type="file">` 就一起出现，粘贴也一起接管；不想出现写 `attach={false}`，想换图形写 `attach={<SomeNode/>}`。
3. **权限选择器内建**，不再是消费者的插槽兄弟：`accessOptions` 非空即渲染，位置在 `__leading` 内、消费者的 `leading` **之后**（`:552-556`）。`SoModelPicker` 仍然由消费者放 `trailing`——两者**平级但不同实现路径**（§11-1）。
4. **附件区默认就是 `SoAttachmentCard`**：`renderAttachment` 不传时每一项由内置卡片渲染（`:509-530`），传了则整行接管、内置卡与 `preview` 都不再出现。消费者要「自己画进度条」这类形态走这条。
5. **放大预览要自己接**：内置区**不传** `onPreview`（`:513-526` 的调用里没有它），所以默认形态下卡面不可点。要「点卡看大图」，就用 `renderAttachment` 自己渲染 `SoAttachmentCard` 并传 `onPreview`，浮层由应用侧提供（§3.9）。⚠️ 这是本件草案「零配置即得放大预览」那条**未达成**的确切位置。
6. 「选择结果」可以从 DOM 读：触发器带 `data-access-mode={key}`（高危档另有 `data-access-tone="danger"`），测试断言它比匹配文案稳（`:464-465`）。
7. 图一里 `</> Forge` 那个青绿 chip 属应用的自定义控件，本轮不做（结论未变）。

## §5 改动落点与门禁账（**逐文件按落码核对**）

### 5.1 逐文件改动清单（**落码实际改了这些**；草案那张「要改什么」表已按实物重写）

| 文件 | 本轮实际改动 | 与草案的差 | 依据（本轮现读） |
| --- | --- | --- | --- |
| `src/components/SoAttachmentCard.tsx` | **新建，219 行（第 6 棒现读）**：`<img>` + `object-fit: cover`、回形针/扩展名/字节数回退块、`status` 三态、右上角移除钮、`onPreview` 把媒体区变按钮 | 草案写「约 90 行、内部渲染那个草案图片件」——**卡片不渲染任何图片组件**，图是它自己画的 `<img>`；且卡片**接管了上传态与字节数**（草案明确拒绝） | `SoAttachmentCard.tsx:21-58` 接口、`:61-97` 扩展名 / `mediaBox` / `formatBytes`；用例 `src/attachment-card.test.tsx:9`–`:203`（12 条 → 第 7 棒现读 13 条，区间到 `:229`） |
| `src/components/SoChatComposer.tsx` | 312 → **569 行**：附件项 +4 字段（`:26-33`）、props +16（`:85-121`）、action 四路分支（`:335-392`）、独立麦克风（`:394-410`）、附件入口 + 隐藏 file input（`:412-435`）、内建权限选择器（`:437-483`）、附件区委托卡片（`:509-530`）、工具栏挂载条件扩到 6 项（`:485-491`） | 草案只列了 6 步、8 个新 prop；实际 16 个 prop 且**新建组件只有一个** | 上面各锚点 |
| 草案 §3.1 那个**独立权限选择组件**（文件与导出名都未采用，见 §11-1） | **未创建** | 推翻草案 §3.1 的独立组件形制（权限选择器改为内建） | `git status --porcelain` 无该路径；实现在 `SoChatComposer.tsx:437-483` |
| 草案 §3.9 的图片件 + 预览浮层（两个新文件） | **未创建** | 推翻草案 §3.9 整节 | 同上；只留 `onPreview?: () => void`（`SoAttachmentCard.tsx:38`） |
| `src/components/SoDropdown.tsx` | **未修改**（不在本轮改动清单里） | 草案要的逐行着色字段没做，改用既有 `danger` 透传 | `SoChatComposer.tsx:449`；`styles.css:719-721` 的 `.so-dropdown__item--danger` |
| `src/icon-registry.tsx` | `DEFAULT_ICONS` **+3** 键（`:90` `mic` / `:92` `paperclip` / `:99` `stop`）、lucide import `:24`/`:26`/`:31`、`:52` 注释「27 个」→「**30 个**」 | 草案要 2 键 → 实际 3 键（附件入口带来 `paperclip`） | `src/icon-registry.test.tsx:87` `toHaveLength(30)` |
| `src/locale.tsx` | **+6** 键（接口 + zhCN + enUS 三处，`git diff --numstat` = +25/−3）：HEAD **326 行 / 73 键** → 落码 **348 行 / 80 键**（草案当时读到 330 行 / 74 键，属那棵脏盘） | 草案要 5 键，其中预览层三键（关闭 / 上一张 / 下一张）**未落** | `src/locale-parity.test.tsx:43` `toBe(80)` |
| `src/index.ts` | **新增 5 行**（是行数，勿与 locale 的「+6 键」混）：`SoChatComposerAccessOption`（`:53`）、`SoAttachmentCard`（`:57`）、`SoAttachmentCardProps`（`:58`）（同文件另有 worktable 棒的 `SoWorktable` / `SoWorktablePart` / `SoWorktableProps`，在 `:182-183`） | 草案要 3 组导出 / 7 个类型 → 实际 **2 组值导出 / 3 个类型** | `src/index.ts:52-58`、`:182-183` |
| `src/styles/styles.css` | HEAD（`df6c17f`）**3926 行** → 落码 **4220 行**（该轮读数；发布态现读 **4281 行**）（`git diff --numstat` = **+354/−60**，含 worktable 棒的量；对 `4e734cd` 那版基线曾是 +357/−61）；草案当时那棵脏盘读到 4054。本轮新增：卡片 **14 段**（`:3727-3844` → 现读 `:3764-3887`）、内建选择器 **10 段**（`:3507-3566` → 现读 `:3536-3595`，段前注释 `:3534-3535`）、`__mic--active`（`:3495-3498` → 现读起 `:3524`）、`__file`（`:3501-3503` → 现读起 `:3530`）；删除：4 段旧 `.so-chat-composer__attachment*`，并在 `:3428-3429` 留一条「不保留旧类名做兼容」的注释；共享焦点组追加 3 个选择器（`:105` / `:106` / `:112`）；触摸段（`:4134` / `:4138`）与 reduced-motion 段（`:4208` / `:4209`）同步改名/扩列 | 草案点名的 **四组类段都不存在**（独立选择器前缀 / 图片件前缀 / 预览浮层前缀 / 逐行色档修饰符 `.so-dropdown__item--{色档}`）；段数 748/740 → **773/765** | `src/style-scope.test.ts:381-382` |
| `package.json` | `description` 43 → **45**；`exports` 加 `./components/attachment-card`（`:44`） | 草案要 `exports` **+3** → 实际 **+1** | 现读组件子路径 **44** 个 |
| `scripts/check-package.mjs` | `runtimeExports` 加 `'SoAttachmentCard'`（`:231`） | 草案要 +3 → 实际 +1 | 名单起 `:224`、`];` 在 `:298` |
| `README.md` | 6 面同步：`:3` 45、`:133` AI session 行加 `SoAttachmentCard`、`:141` 起该组散文、`:221-229` composer/卡片三条要点重写（当轮写的是 96×64，第 6 棒改成默认 64×64 + `mediaSize` / `attachmentSize`，§11-10）、`onAddFiles`、`status`、`onPreview` 不开任何东西、`:499` rootRef 段 45、`:540` 「80 keys」 | 草案预想的「把那个通用图片件加进 Data display 行」**没发生**（§11-9）（`:131` 仍是那 11 件），`Form` 行（`:128`）也未加件 | 现读 |
| `CHANGELOG.md` | 顶部 `## [Unreleased]` 段（现读 `:7-158`）对 `df6c17f` 的 `git diff --numstat` = **+136/−0**（`### Fixed` `:133-145` 那 16 行已随该提交入库）；本件对应的条目在 `:80-87`（内建选择器）、`:96-98`（六个 locale 键）、`:99-101`（三个图标槽）、`:108-110`（常态图标）、`:111-131`（类名迁移表）、`:149-157`（三条 breaking）。⚠️ 该段是**共写面**：`:133-145` 的 `### Fixed` 属另一棒（table scroll chain），行数每轮都在动 | 草案只写「该段现属 SoWorktable，两棒共写」→ 实际两棒的条目都进了同一段 | §3.8 |
| `src/components/SoButton.tsx` | 只改注释：`:14`「全库 43 个组件」→ **45** | 草案把这条记成「已过期，登记不代改」→ 实现轮顺手改了 | `SoButton.tsx:14` |
| `playground/src/main.tsx` | 05 段重写：`voiceMode="toggle"`（`:565`）、`accessOptions={accessTiers}`（`:576`，档位 `icon` 由应用侧传 `ShieldCheck` 等）、`onAddFiles`（`:583`）、`SoAttachmentCard` 独立示例 4 张（`:625-634`，`:634` 演示 `onPreview` 交给消费者） | 草案只要求「换掉那个假权限按钮」→ 实际连附件卡展示区一起加了 | `playground/src/main.tsx:561-634`；`playground.css` 反而 **−13 行**（假样式删掉了） |
| 测试 | `src/chat-composer.test.tsx` 用例 **21 → 38**（新增 `describe('built-in access selector')` 在 `:455`）；新建 `src/attachment-card.test.tsx`（8 条）；`root-ref.test.tsx` 加卡片 rootCase（`:74`）+ 注释 45（`:57`）；`ssr.test.tsx` 加卡片 smoke（`:128`）+ `toBe(46)`（`:227`）；`part-dom-census.test.tsx` 只随 worktable 变（50 → **55**）；`style-scope.test.ts` / `icon-registry.test.tsx` / `locale-parity.test.tsx` 改计数；`contrast.test.ts` 只改 3 处注释锚点（色配额 7/2 未动） | 草案说会新建 **3** 个测试文件 → 实际 **1** 个 | §7 |

> **行号口径（本轮复核后的更正）**：草案当时给的 `styles.css:3418-3560` / `:91-117` 等锚点属于**规划当时的脏工作树**，worktable 棒与本轮实现都往同一文件追加过内容。落码后那批锚点属于第 5 棒；**发布态现读**（`styles.css` 4281 行）是：焦点共享组 `:91-123`（选择器 `:91-120`，声明 `:121-122`）、composer 块 `:3434-3595`（根 `:3434`）、卡片块 `:3764-3887`、`@media (pointer: coarse), (max-width: 640px)`（起 `:4072`）内的落点 `:4082`/`:4086`/`:4177`/`:4184`（触控带声明 `:4201`）、reduced-motion 段（起 `:4250`）`:4269`/`:4270`。**结论一条未变**：这类锚点会漂，施工与复审都按选择器定位，不按行号。

### 5.2 硬编码门全列（**落码后逐门复算**；末列是本件规划当时的读数，保留为快照）

| 门 | 落码现读 | 同步状态 | 规划当时的读数（2026-12-25 上午快照） |
| --- | --- | --- | --- |
| `src/ssr.test.tsx` `covered.size` | 断言 `:227` `toBe(46)`；`:224` 注释同步成「46 = 45 个对外组件 + SoIconProvider」 | ✅ 已改（草案特别点名过「注释里那两句现在时计数机检不响、写下即假」——落码连注释一起改了） | 当时读 195-203、值 45（工单给的 194-198 已漂） |
| `src/ssr.test.tsx` smoke 条目 + `EMPTY_ON_SERVER` | 卡片 smoke 在 `:128`（`<SoAttachmentCard name src onRemove/>`）；`EMPTY_ON_SERVER` 现在 **`:199`**，仍是 `['SoModal','SoDrawer','SoMessageHost']` | ✅ 草案「新组件不进 `EMPTY_ON_SERVER`」的判断成立（卡片根是文档流 `div`） | 当时读 `EMPTY_ON_SERVER` 在 `:175` → 现 `:199`（+24，同文件被追加） |
| `src/part-dom-census.test.tsx` | `:118` 名单 = 六件（含 `SoWorktable`），`:127` `declaredTotal` **55**，`:274/:275` 两道 census | ✅ **本方案未触碰它**——卡片不声明 `Part`，50 → 55 那 5 个键全属 worktable。草案「不会触发」的结论成立 | 当时读 `:118` 已含 `SoWorktable`、`declaredTotal` 54（脏盘中间值） |
| `scripts/check-package.mjs` 子路径契约 | 组件子路径现 **44** 个，新增 `./components/attachment-card`（`package.json:44`） | ✅ +1（草案要 +3） | 门体在 170-172 / 174-179 / 180-183 |
| `scripts/check-package.mjs` 导出契约 | `runtimeExports` 现含 `'SoAttachmentCard'`（`:231`） | ✅ +1 | 名单 224-298、双向差集 299-308 |
| `scripts/check-package.mjs` 「N accessible components」 | `package.json` description 与 `README.md:3` 都写 **45** | ✅（HEAD 是 43；worktable +1、本棒 +1） | 草案按「44 → 47」预估（作废：实际 45，§11-8⑤） |
| `src/icon-registry.test.tsx` 槽数锁 | `:87` `expect(SO_ICON_NAMES).toHaveLength(30)`，同文件用例标题也改成「注册表覆盖 30 个图标位」 | ✅ 标题与断言同改（草案提醒过：只改数不改标题会留下假语句） | 当时 27 |
| `src/icon-registry.test.tsx` lucide 独占 | 门体仍只扫 `src/`（`icon-registry.test.tsx` 末段），`playground/src/main.tsx:18` 直接 import `ShieldCheck` 不受管 | ✅ 无新增违规 | 工单说「没看到槽数断言」→ 实测有（用 `toHaveLength(`） |
| `src/locale-parity.test.tsx` 键数 | `:43` `expect(enKeys.length).toBe(80)` | ✅ HEAD 73 → worktable 74 → 本轮 80（+6） | 当时 74，草案预估 **79**（少算一键） |
| `README.md` 键数句 | `:540`「80 keys」 | ✅ | 当时在 `:497` 写 74；草案预估 79 |
| `README.md` 组件清单 | `:128-133` 六行；`:133` AI session = `SoChatComposer` `SoAttachmentCard` `SoModelPicker` `SoSessionStatus` | ✅ 只进了一件 | 当时 `:128-133`，AI session 在 `:133` |
| `README.md` rootRef 段 | **`:499`**「All 45 components take `rootRef` … Nine … The other 36」 | ✅ 44→45、nine 不变（卡片只出 `rootRef`，`SoAttachmentCard.tsx:11-13` 注释自证） | 当时在 `:456` 写 44 / the other 35；草案预估「45 / nine / 38」 |
| `src/root-ref.test.tsx` | `:57` 注释「全库 45 个组件」；`:74` 卡片**已进** `rootCases` | ✅ 草案的「建议加一条 rootCase」已做 | 当时 `:56` 写 44、`rootCases` 21 条 |
| `src/public-types.test.ts` | 双向差集仍绿（2 个值导出 + 3 个类型导出都进了 `src/index.ts:52-58`） | ✅ | 门体 `:53-61`、禁别名 `:80-85` |
| `src/style-scope.test.ts` CSS 段数 | **`:381-382`** `SRC/DIST_STYLESHEET_CENSUS = { segments: 773, namespaced: 765, themeGated: 32, hostPainting: 9, leaks: 0 }` | ✅ 两行数重算，沿革注释续写了本轮条目（`:376-380`：「SoChatComposer 三项完全体轮 +24 段 → 773 / 765」，并给出 15 − 7 = 净 +8 的拆账） | 当时 748/740（更早已记 748/740 与 749/741 两个数——同一文件两次脏盘读数，见 §11-8） |
| `src/style-scope.test.ts` host 绘制基线 | `:559` `toBe(9)` **未变** | ✅ 新段全部带 `.so-` 前缀 | 工单未提 |
| `src/style-scope.test.ts` `:root` 令牌数 | **`:508`** `toBe(52)` **未变** | ✅ 本轮**没有加任何 token** | 草案记的是 `:503` |
| `src/interactions.test.tsx` 焦点载体 | `:146` `toHaveLength(12)` **未变**；`:103/:107-108/:110-111/:153-155` 四条判据同前 | ✅ 新选择器并进共享组，未新增 `outline-offset` 声明 | 工单未提；草案已补 |
| `src/contrast.test.ts` 裸 hex 禁令 | 用例 `:398`「ships no bare hex color literal in styles.css」，谓词 `:401`；断言 **0 命中** | ✅ 新段一个色字面量都没写 | 草案记 `:396-407` |
| `src/contrast.test.ts` 色函数配额 | 用例 `:411`，断言 `:439` `shadow=7` / `:440` `sheen=2` / `:441` `violations=[]` | ✅ **7/2 未动**（草案把它列为「两个数不许动」的验收面） | 草案记断言在 `:436/:437`（+3 漂移，同文件的注释改动挤下去的） |
| `src/contrast.test.ts` `.so-space` 间距门 | `:444`；`styles.css:3423` 的 `gap: 8px`（`__attachments` 容器）**仍是不受管的硬编码** | ⚠️ 未处理，与草案结论一致：这条门只管 `.so-space`，附件区间距没有门 | 草案记 `:441-445` + 附录 A-12 |
| `src/contrast.test.ts` reduced-motion 清单 | 用例 `:451`，`required` 数组 `:459`（**仍是原 10 项**，`:472` 只查「必须在场」） | ✅ 未扩充——本轮没有新浮层可加。实况：reduce 块里多了 `.so-chat-composer__access-caret`（`styles.css:4208`）与 `.so-attachment-card__remove`（`:4209`），但它们在 `required` 之外，**门不会响** | 草案记 `:447-470`、`required` 在 `:454-465`，并建议把预览层两个选择器加进去——预览层没做，该建议作废 |
| `src/naming-vocabulary.test.tsx` | 该文件**不在本轮改动清单**（`git status` 无它），`:17-39` 的 `@ts-expect-error` 词汇锁仍绿 | ✅ 无违规；但见下方「`size` 词形冲突」一条 | 草案用它挡「给预览层加 `onClose`」的顺手做法 |
| `src/overlay-close-channel.test.tsx` | 仍只覆盖 `SoModal` / `SoDrawer`；本轮无新浮层 ⇒ 无影响 | ✅ | 草案按「预览层不提供 `onCancel`」写的约束已无对象 |
| `src/preset-tokens.test.ts` | 未触发：`tokens.css` 本轮只改了一段**注释**（现读 `:154-156`，把 `styles.css:287` 换成按选择器指代），token 条数未变 | ✅ | 草案写「只有动 tokens.css 才会触发」 |
| `scripts/check-tree-shaking.mjs` | `:65` `BUDGET = 12_000`；卡片只依赖 `utils`/`locale`/`icon-registry`，被 `SoChatComposer` 引入不扩 SoButton 的图 | ✅ 无影响（本轮未跑构建，属推断＋依赖清单核对，见 §11-8 的读数口径） | 草案同 |
| `docs/DOCSITE-PLAN.md` 图标数 | `:257` / `:329` 仍写「实测 23 个」 | ❌ **既有漂移未修**（现盘 30），改它超出本棒范围 | 草案已登记 |
| `src/components/SoButton.tsx:14` | 注释已改「全库 **45** 个组件」 | ✅ 草案登记的那处过期计数被实现轮顺手修掉 | 草案记「已过期（现 44），登记不代改」 |
| `CHANGELOG.md` 顶部 | `:7-158` Unreleased 段（最后一次现读对 `df6c17f` 是 +136/−0；其中 `### Fixed` `:133-145` 属另一棒且已入库） | ⚠️ 两棒共写同一段，条目已分列 | 草案记 `:7-34` 属 SoWorktable |

**落码新增的一条自我护栏**（不在草案门表里）：`src/chat-composer.test.tsx:574-585` 直接 `readFileSync('src/styles/styles.css')`，用正则 `/([^}]*outline-offset: -2px;)\n\}/` 抓共享组，断言三个新载体都在组内、且旧类名 `.so-chat-composer__attachment-remove` **不在**组内。这条用例把 §5.3 的「并进去、别另起一条」的纪律钉成了机检——但它是**文本锁**，改类名时必须同步改它。

### 5.3 焦点环（**落码形制**）

载体仍然只有那一条共享组，位置现在在 `src/styles/styles.css:91-119`（选择器表 `:91-116`，声明 `:117-118`）：

```css
.so-button:focus-visible,
…
.so-attachment-card__remove:focus-visible,      /* :105 本轮加入 */
.so-attachment-card__preview:focus-visible,     /* :106 本轮加入 */
…
.so-chat-composer__access-trigger:focus-visible,/* :112 本轮加入 */
…
.so-worktable__resizer:focus-visible {
  outline: 2px solid var(--so-color-focus);
  outline-offset: -2px;
}
```

逐条对落码：

1. **三个新载体都并进了共享组**，没有各自起一条带 `outline-offset` 的规则 ⇒ `src/interactions.test.tsx:146` 的 `toHaveLength(12)` **一字未动**（本轮现读仍是 12 条声明，剥注释口径见附录 A-13）。
2. **独立麦克风没有自己的焦点规则**：按钮同时带 `so-icon-button`（`SoChatComposer.tsx:399`），复用组里 `:93` 那条。这也解释了为什么 markup 里有 `.so-chat-composer__mic` 而样式段只多出 `.so-chat-composer__mic--active`（§3.10 的「markup 类名集 ⊃ 样式类名集」）。
3. **旧类名整条消失**：`.so-chat-composer__attachment-remove:focus-visible` 不在组内了，`src/chat-composer.test.tsx:584` 用 `not.toContain` 把它钉住——改名漏一半会立刻红。
4. 附件入口按钮（`.so-chat-composer__attach`）同理复用 `so-icon-button`；隐藏 `<input type="file">` 带 `tabIndex={-1}` + `aria-hidden`（`SoChatComposer.tsx:430-431`），`display: none`（`styles.css:3501-3503`），**不需要也不应该**有焦点载体。
5. `__preview` 段把 `border: 0` / `background: none` 去掉的是**边框**不是 outline（`styles.css:3800-3812`；该锚点本棒之前就已偏着，按现读更正，见 §11-11），并给 `cursor: zoom-in` ⇒ `interactions.test.tsx:110-111`（G5：只有 `outline: none` 而无别的可见载体）不被触发。

同文件其余四条判据对落码仍然成立（草案那张表未过时，只是位置行号有漂移）：

| 判据 | 落码位置 | 谓词 | 本轮实况 |
| --- | --- | --- | --- |
| G1 | `interactions.test.tsx:103` | `box-shadow:…var(--so-focus-ring)` = 0 | 成立（`tokens.css` 里 `--so-focus-ring:` 仍 4 处声明：`:52/:105/:148/:219`，**没被顺手删**） |
| G4 | `:107-108` | 焦点块里「有 `box-shadow` 且无 `outline:\s*\d`」= 0 | 成立（新增三个选择器只在共享组内） |
| G5 | `:110-111` | 「只有 `outline: none`、既无 `box-shadow` 又无 `border-color`」= 0 | 成立 |
| R2 | `:153-155` | `0 0 0 Npx var(--so-color-focus)` = 0；`styles.css` 内 `var(--so-focus-ring)` = 0；`tokens.css` 内该令牌声明数 **恰 4** | 成立（本轮现读 `styles.css` 内 `so-focus-ring` **0 命中**） |

> 草案那句判断仍然有效：**这不是风格选择，是一道计数门**。给每个新部件各写一条带 `outline-offset` 的规则 ⇒ `:146` 直接红。落码还额外加了一条文本锁（本节第 3 点），改类名时要连 `chat-composer.test.tsx:578-580` 一起改。

### 5.4 主题跟随不变量（**落码实况**：不加 token 这条守住了，橙那档没有复刻）

用户要求「所有组件样式色调始终跟随主题配色」。落码侧这道约束由两道活门管着，本轮读数与草案当时**一字不差**：

| 门 | 落码位置 | 谓词 | 落码读数 |
| --- | --- | --- | --- |
| 裸 hex 禁令 | `src/contrast.test.ts:398`（用例名「ships no bare hex color literal in styles.css」，谓词 `:401`，唯一豁免是 `url(#` 片段引用） | `/#[0-9a-f]{3,8}\b/gi` 扫 `stylesSource()` | **0 命中** |
| 色函数配额 | 同文件 `:411`，断言 `:439` `shadow=7` / `:440` `sheen=2` / `:441` `violations=[]` | 按所属属性分三桶 | **7 + 2 未动**（同文件的注释改动把行号从 `:436/:437` 顶到 `:439/:440`；配额数值没变，`:432-438` 那段注释这轮改成**按选择器指代**那两处 sheen，不再给行号） |
| `:root` 令牌条数 | `src/style-scope.test.ts:508` `toBe(52)` | 只数 `:root` 块 | **未变** ⇒ 本轮**没有加任何 token** |
| 每皮条数 / drift | `src/preset-tokens.test.ts:86`、`:106-115` | 只有动 `tokens.css` 的**声明**才触发 | `tokens.css` 本轮只有一个注释 hunk（现读 `:154-156`），不触发 |

**本轮新增样式的取色逐条现读**（全部走令牌，没有一个色字面量）：

| 用途 | 落码取值 | 位置 |
| --- | --- | --- |
| 卡片描边 / 圆角 / 底 / 字 | `var(--so-border-width-control) solid var(--so-color-border)`、`var(--so-radius-card)`、`var(--so-color-bg-muted)`、`var(--so-color-text-secondary)` | `styles.css:3734-3737` |
| 失败态描边 | `var(--so-color-danger)` | `:3740-3742` |
| 上传中压暗 | `opacity: 0.55`（数值，不是颜色） | `:3754-3756` |
| 回退块的扩展名 / 字节数 | `--so-color-text-secondary` / `--so-color-text-tertiary` | `:3787-3797` |
| 转圈与状态角标 | `--so-color-text-secondary` / `--so-color-danger` | `:3799-3815` |
| 移除钮 | `--so-color-bg-popover` 底 + `--so-color-text-secondary`，hover 换 `--so-color-text` / `--so-color-bg-muted` | `:3815-3842` |
| 权限触发器 | `--so-color-text` + hover `--so-color-hover-overlay` + disabled `--so-color-disabled-text` | disabled `:3532-3536`，整块 `:3511-3536` |
| **高危档触发器（图二那行的强调位）** | `[data-access-tone='danger']:not(:disabled) { color: var(--so-color-danger) }` | `:3537-3539` |
| 麦克风按下态 | `color: var(--so-color-primary)` + `background: color-mix(in srgb, var(--so-color-primary) 18%, transparent)` | `:3495-3498` |

三条要点：

1. **`color-mix()` 不撞配额**：`contrast.test.ts:411` 那条门的谓词只匹配 `rgba?`/`hsla?`，`color-mix(in srgb, …)` 自由。这就是落码能给 `__mic--active` 加半透明底、而 7/2 两个数不动的原因。先例早已在场：`--so-color-hover-overlay` 本身就是 `color-mix`（`tokens.css:49`）。
2. **图二那抹橙没有被复刻**——落码走的是 `--so-color-danger`（红）。草案 §3.5 想加的逐行着色字段**没做**（§11-2）。风险语义的第二通道由三件事承担：档位自带的 `icon`（应用侧传盾牌形状）、`label` 文案、以及 `--active` 态的**填充底**（`styles.css:3493-3494` 那条注释自己交代了原因：「默认橙皮下 primary 本身就是橙，只改 `color` 读不出『已按下』」）。⇒ 草案里「三皮实测 warning 不一致、所以必须有色相以外的通道」这条**判断成立**，只是落码选了 danger 而不是 warning。三皮取值现读仍为 `--so-color-warning` `#f39c12`(`:31`) / `#f59e0b`(`:88`) / `#92400e`(`:130/:176/:209`)；`--so-color-danger` 是 `#ff8f8f`(`:32`) / `#f87171`(`:89`) / `#991b1b`(`:131/:177/:210`)——**light 皮下它也是深色，不是亮红**，同一结论。
3. **草案取色表里那些行作废**：预览遮罩、预览层叠、工具条底/阴影三行是为一个没落库的浮层准备的，现行 CSS 里不存在这些段。仍然有效的是「合法落点是 `tokens.css` 而不是组件 CSS」这条（`stylesSource()` 只读组件样式表）。

**「尺寸照图、圆角照主题」的落差（照落码更正）**：参考图那格实测 93×92、圆角拐点 ≈9px（§2.1 的梯度探针，规划当时读数）。第 5 棒把卡定成 **96×64 宽幅**，第 6 棒又改回**默认 64×64 方形**且卡尺成了 `mediaSize` prop（现读 `styles.css:3766-3767` = `var(…, 64px)` 兜底），圆角始终走 `--so-radius-card`——该令牌只在三处声明：`:root` **6px**（`:37`，ironcore 的 dark/light 两套 mode 都吃它，light 块未重声明）、nexus **10px**（`:94`）、daylight **10px**（`:136`）。所以默认皮下卡角比图二小约 3px、nexus/daylight 皮下反而接近图二。草案那句「nexus 皮会是 6px」把皮名搞反了，按上句更正。

**风险登记（仍然成立，未改）**：`contrast.test.ts:439/440` 是**计数锁**而非谓词锁，`style-scope.test.ts:381-382` 是另一处独立计数。本轮两处都没动，但下一次任何人新增阴影或新 CSS 段都要同时改它们——两道门各数各的，极易只改一处。自查配方见附录 A-12。


---

## §6 与 worktable 棒的冲突面（**落码后回顾：两棒内容已在同一工作树里**）

### 6.1 本轮现读 `git status --porcelain`

本件**最后一次**现读（**不是口径，只是当时快照**）：**21 个 `M` + 6 个 `??`（`--porcelain` 共 27 行）**。⚠️ 这个数每轮都在变：本件改到这轮之间，`src/table-scroll-chain.test.ts` 与它的 `CHANGELOG`/`styles.css` 条目已经随 **`df6c17f`** 提交，于是从 `??` 变成入库。要复算请按附录 A-1 重跑，别拿本节当基线。**发布态**：本块之后工作树按三个提交收口，tag `v0.4.0` 处 `git status --porcelain` **为空**——发布轮开工实测 **32 行（24 `M` + 8 `??`）**，比第 6 棒那 27 行多出 `package-lock.json`（版本体）与本轮入库的 `docs/test-report-attachment-0.4.0.md`，32 行全部随三个提交进仓。

```
 M CHANGELOG.md          M src/components/SoChatComposer.tsx  M src/part-dom-census.test.tsx
 M README.md             M src/components/SoButton.tsx        M src/root-ref.test.tsx
 M package.json          M src/contrast.test.ts               M src/ssr.test.tsx
 M playground/src/main.tsx  M src/icon-registry.tsx           M src/style-scope.test.ts
 M playground/src/playground.css  M src/icon-registry.test.tsx  M src/styles/styles.css
 M scripts/check-package.mjs  M src/index.ts                  M src/styles/tokens.css
 M src/chat-composer.test.tsx   M src/locale.tsx              M src/locale-parity.test.tsx
?? docs/CHAT-COMPOSER-PLAN.md  ?? docs/test-report-worktable-0.3.1.md
?? src/attachment-card.test.tsx ?? src/components/SoAttachmentCard.tsx
?? src/components/SoWorktable.tsx ?? src/worktable.test.tsx
# （src/table-scroll-chain.test.ts 已随 df6c17f 入库，不再是 ??）
```

与草案当时那份「13 改 2 新」相比，**本方案落码新 touched 的面**：`src/components/SoChatComposer.tsx`、`src/components/SoButton.tsx`、`src/chat-composer.test.tsx`、`src/contrast.test.ts`（只改注释锚点）、`src/styles/tokens.css`（只改注释）、`playground/*`，以及两个未跟踪新件 `src/components/SoAttachmentCard.tsx` / `src/attachment-card.test.tsx`。草案预测会改但**没改**的：`src/components/SoDropdown.tsx`。

> 注意 `src/styles/tokens.css` 与 `src/contrast.test.ts` 出现在改动清单里**不等于**加了令牌或改了配额——两处都是注释里的 `styles.css:NNN` 锚点被换成「按选择器指代」。读本节要按 hunk 内容判断，别按文件名列判断。

### 6.2 草案那张「两棒都会写的文件」表现在的实况

12 个共享文件两棒都写了，且**没有分次提交**——工作树里只有一个未提交状态，所以从 `git` 面**无法证明**是否真按草案 §6.3 的串行纪律做过（这条只能登记为未验证面；要证得看提交历史，而本轮没有提交）。能证明的是最终读数是**两段累加**的结果：

| 计数面 | HEAD | + worktable | + 本轮（本方案） | 现读位置 |
| --- | --- | --- | --- | --- |
| 对外组件数 | 43 | 44 | **45** | `package.json` description、`README.md:3` |
| 组件子路径 | 42 | 43 | **44**（本轮 +1，`./components/attachment-card` 在 `package.json:44`） | 见下方那条口径提醒 |
| locale 键 | 73 | 74 | **80** | `src/locale-parity.test.tsx:43`、`README.md:540` |
| 图标槽 | 27 | 27 | **30** | `src/icon-registry.test.tsx:87` |
| `ssr` `covered.size` | 44 | 45 | **46** | `src/ssr.test.tsx:227`（注释 `:224` 同步） |
| `part-dom-census` `declaredTotal` | 50 | 55 | 55（本方案 **0**） | `src/part-dom-census.test.tsx:127` |
| CSS 段数 / namespaced | 727 / 719 | 749 / 741 | **773 / 765** | `src/style-scope.test.ts:381-382`（`:368-380` 是两轮各自的拆账注释） |
| 全库类名普查 | 387 | — | **410** | 附录 A-14（同一 Node 脚本，剥 JS 侧类名只算样式表） |
| `outline-offset` 声明数 | 12 | 12 | **12** | `src/interactions.test.tsx:146` |
| 裸 hex / 色函数配额 | 0 / 7+2 | 0 / 7+2 | **0 / 7+2** | `src/contrast.test.ts:398`、`:439-440` |
| `:root` 令牌条数 | 52 | 52 | **52** | `src/style-scope.test.ts:508` |

⚠️ **两条口径提醒**（草案在第一条上算错过一次）：①子路径本轮只 **+1**（草案预估 +3，因为草案按「三个新组件」算）；②「组件 45 / 子路径 44」这 1 的差额**不是漏登记**——`SoRadioGroup` 与 `SoRadio` 同出 `src/components/SoRadio.tsx`，`check-package.mjs` 的门按 `dist/components/*.js` 文件对，所以它不红。草案附录 A-16 那条「文件数 ≠ 组件数」的提醒在这里成立，别拿 44 当组件数。

### 6.3 版本归属

草案建议落 `0.3.2`（若翻默认或硬迁类名则应 `0.4.0`）。落码把这两件「若」都做了：默认翻了、类名硬迁了，而 **CHANGELOG 没有替人拍版本号**——`CHANGELOG.md:7-15` 的 Unreleased 段自己写了「Three things here are **not** additive」，段末保留「`0.4.0` remains the target for the announced breaking renames」（那是**已公告的重命名**，与本节三条不是同一批）。⇒ 版本归属仍是人的决定，本件不代猜。

---

## §7 测试配方（**落码对照**：草案 25 条 → 第 5 棒的 38 + 8 条 → 第 6 棒后 **44 + 12** 条）

落码测试面：`src/chat-composer.test.tsx` **38** 条用例（HEAD 21 条，`describe('SoChatComposer')` `:9` / `describe('built-in access selector')` `:455` / `describe('SoModelPicker')` `:588`），新建 `src/attachment-card.test.tsx` **8** 条。草案预测会新建 **3** 个测试文件 → 实际 **1** 个（另两个的组件没落库）。

### 7.1 草案 25 条逐条对落码

| 草案 # | 要测什么 | 落码对应（文件:行 · 用例名缩写） | 状态 |
| --- | --- | --- | --- |
| 1 | action 常态是 ↑ | `chat-composer.test.tsx:259`「shows an up-arrow send action in the default form, with the mic split out」 | ✅ |
| 2 | `voiceMode='hold'` 保持 0.3.1 | `:145`「keeps the 0.3.1 hold-to-talk action under `voiceMode="hold"`, and drops it on content」 | ✅（草案里说会撞的 `:140`/`:182` 两条既有用例，落码是把 `:140` 那条**改名重写**成 `:145`，`voice` 的 `__action--active` 断言保留在 `:169`） |
| 3 | `busy` 出 ■ 且优先 | `:355`「puts busy above recording and above submit, and gates stop on `onStop`」 | ✅（合并了草案 4） |
| 4 | `busy` 无 `onStop` → 禁用 | 同上（`gates stop on onStop`） | ✅ 合条 |
| 5 | 独立麦克风的位置/类名 | `:214`（`showAction={false}` 时 `__mic` 仍在）+ `:269`（`toHaveClass('so-icon-button','so-chat-composer__mic')`）+ `:288`/`:302`（`--active` 进出） | ✅ 且**比草案更严**：`showAction={false}` 不再连带关麦克风，正是 §3.8 那条语义收窄的强制点 |
| 6 | `recording` 受控/非受控 | `:272`（非受控：点一次出音浪 action、每次意图只报一次）+ `:315`（受控：只回调不改 DOM、每次都重报） | ✅ |
| 7 | 粘贴文件 | `:392`「routes pasted files through `onAddFiles` with origin `"paste"` and takes over the event」 | ✅（改名，见 §3.3-1） |
| 8 | 纯文本粘贴不误报 | `:410` 用 `pasteWith([])` 断言未调用且未 `preventDefault`；`:415` 断言不给 `onAddFiles` 时完全不接管、且 `attach={false}` 能单独关入口 | ✅ |
| 9 | 附件区委托给卡片 | `:558`「hands the attachment row over to `renderAttachment`」（`:568` 断言 `.so-attachment-card` 为 null） | ✅ |
| 10 | 选择器受控 | `:539`「keeps a controlled tier until the parent moves it」 | ✅ 内建形态 |
| 11 | 回调给整个 option | `:517`「reports the choice as `(key, option)` and repaints the trigger」 | ✅ |
| 12 | 逐行着色字段落到菜单行 | ❌ 无对应（字段未落码） | **作废**。替代断言在 DOM 属性面：`:477`（非高危档时 `data-access-tone` 为 null）+ `:535`（高危档 = `danger`） |
| 13 | 图标注入对 `mic`/`stop` 生效 | ❌ **无用例**（`chat-composer.test.tsx` 里 0 处 `SoIconProvider`） | **欠账**：只能靠 `icon-registry.test.tsx` 的通用注入面 + lucide 独占门间接成立。见 §7.4 |
| 14 | SSR 不炸 | `ssr.test.tsx:128` 一条 smoke（`<SoAttachmentCard name src onRemove/>`）+ `:227` `toBe(46)` | ✅ 缩到一件；`EMPTY_ON_SERVER`（`:199`）未扩 |
| 15 | 无障碍叙述 | 卡片 `:90`（`onRemove` 才出钮、名走 `removeAttachment` 模板）、`:72`（uploading 出 `aria-busy`+转圈、error 出 danger 图形）、composer `:236`（英文文案与附件名过 `LocaleProvider`） | ✅ |
| 16 | 卡面默认 64×64 + 卡尺可传参 | ⚠️ **第 6 棒补上形制锁**：文本锁 `attachment-card.test.tsx:159`「keeps the documented 64×64 default in the stylesheet」读样式表 fallback，行为锁 `:204`「passes the media box through custom properties」+ `:229`「treats a malformed mediaSize as "not given"」（第 7 棒在 `:183` 又插了一条命中测试锁，其后各条顺延）读内联自定义属性，`:29` 仍钉「无参即不下 `style`」 | 锁的是**形制**、不是渲染像素（jsdom 读不到未注入的样式表），见 §7.4-1 |
| 17 | `listitem` 与 `button` 不撞同一节点 | `:93`（既有用例）`:109` `within(list).getByRole('listitem')` + `item.querySelector('img')` | ✅ 由既有用例继续守 |
| 18–21 | 预览浮层（开层 / 三条关闭 / 组内回绕 / 序号串联） | ❌ 整组作废（浮层不在库里） | 卡片 `:108` 只测「传 `onPreview` 时媒体区是真 `<button>`」 |
| 22 | 图片失败与占位 | 卡片 `:48`「degrades a broken image to the fallback block instead of a torn icon」+ `:57`（扩展名规则含带点/无点两种文件名） | ✅ 落在卡片内，不是独立组件 |
| 23 | 色调跟随主题 | 未新写断言；靠 `contrast.test.ts` 的 0 / 7+2 与 `interactions.test.tsx:146` 的 12 三个读数不变 | ✅ 草案那条「切换 `data-theme-style` 后遮罩色随之变化」**没有对象**（无遮罩） |
| 24 | 停止态优先于一切 | `:355` + `:375`「cannot submit while busy even from Enter」 | ✅ |
| 25 | `preview` 插槽与 `src` 的优先级 | ❌ 作废（两条轴已合并：`preview` 节点走 `children`，见 §3.8 末行）。替代：用例标题在 `src/attachment-card.test.tsx:123`「lets consumer children replace the media area and spreads the rest」（该句**不是**组件里的注释，仓内无此注释；卡片侧的承接口径写在 `SoAttachmentCard.tsx:15-18`，生效处在 `:102`） | ⚠️ 该用例是**无 `src` 的文件态**——图片态下 `children` 被丢弃这条行为**未被测**，见 §7.4 |

### 7.2 落码新增、草案没预见的用例

`chat-composer.test.tsx:306`（`voice={false}` 挂载不得空报录音结束）、`:335`（toggle 形态下内容到达要强制停录音）、`:429`（点回形针 → `origin:'picker'`）、`:462`（无档位时整块不渲染）、`:470`（触发器镜像图标的文案与 `data-access-mode`）、`:499`（未选档位时出 placeholder 字）、`:574`（三个焦点载体在共享组内 + 旧类名不在）、`:201`（`showAction={false}` 只关发送位）；`attachment-card.test.tsx:33`（非图片回退块含扩展名与体积、图态不显示体积）。

### 7.3 粘贴/文件选择的可测性（**规划当时的 jsdom 探针，本轮未复测**）

草案那 7 条探针读数（`window.ClipboardEvent`/`DataTransfer`/`PointerEvent` 均 `undefined`、`File` 可构造、`URL.createObjectURL` 不存在、`createEvent('ClipboardEvent')` 抛错、RTL 回落到 `window.Event` 并把 `clipboardData` `defineProperty` 成普通对象、端到端触发 1 次）**属于 2026-12-25 上午那次实测**，本棒按环约没有跑任何套件，故只作历史依据保留。

落码用例走的**不是**草案推荐的 `fireEvent.paste`，而是更裸的一条路径（`chat-composer.test.tsx:385-391`）：

```tsx
const event = new Event('paste', { bubbles: true, cancelable: true });
Object.defineProperty(event, 'clipboardData', { value: { files } });
textarea.dispatchEvent(event);
```

两种写法都能抵达库内 `handlePaste`（`SoChatComposer.tsx:548` 挂 `onPaste`），裸 `Event` 的好处是不依赖 RTL 的 `window[EventType]` 回落逻辑。**草案那条纪律仍然有效且被落码遵守**：库内只读 `clipboardData.files`（`SoChatComposer.tsx:307-313`，`Array.from(event.clipboardData?.files ?? [])` 在 `:309`），不碰 `items`/`webkitGetAsEntry`，所以「测试永远绿而真浏览器炸」的坑没踩。Safari 只填 `items` 的情形仍是**未验证面**。

### 7.4 测试面欠账（本件**只登记不代补**）

1. **卡尺的机检在第 6 棒补上了，但只到形制层**。默认值现住样式表 fallback（现读 `styles.css:3766-3767` = `var(--so-attachment-card-w, 64px)`），而 jsdom 的 computed style 读不到未注入的样式表，所以补的是**两条通道各一锁**（文本锁 `attachment-card.test.tsx:159`、行为锁 `:204` + 非法形制 `:229`）。仍未覆盖的是**渲染像素**：64×64 在浏览器里画成什么样，只有文案 + playground 肉眼。两条反向注入已验锁是活的（改 fallback 字面 → 文本锁红；删组件写属性那行 → 行为锁红），台账在工单回报里。
2. **`mic` / `stop` / `paperclip` 三个槽的可注入性没有 composer 侧用例**（草案 13）。默认图形由注册表给，替换面靠 `icon-registry.test.tsx` 的通用契约间接保证。
3. **图片态下 `children` 被静默丢弃** → ✅ **已消解（第 5 棒落码）**：`SoAttachmentCard.tsx:150-165` 现在是 `children ?? (showImage ? <img/> : fallback)`，children 在最外层取胜；新增用例 `attachment-card.test.tsx:145`「lets children win when src is also given」正对 `src` + `children` 同时给的那一半。`README.md:229` 那句无条件表述与代码一致。
4. **`onPreview` 不区分 `kind`**：给了回调，文件态的回退块也会被包进 `<button>`（`:182-188`）。与草案 Q12 推荐的「非图片什么都不做」相反——落码把决定权交给消费者传不传。用例 `:115` 用的是图片 fixture，文件态可点这条行为也未测。
5. 拖放（`onDropFiles`）、附件数量/体积上限、类型白名单仍无实现亦无用例（M2）。

---

## §8 分期（**M1 已交付；下面按落码后的现实重排**）

| 期 | 范围 | 可观察验收 | 状态 |
| --- | --- | --- | --- |
| **M1** | `SoAttachmentCard`（1 件新组件）＋ composer 16 个新 prop（第 6 棒后 **17**，§11-10）＋ 附件项 4 字段（其中一项改名 `bytes`） ＋ `SoChatComposerAccessOption` ＋ 内建权限选择器 ＋ 独立麦克风与 `voiceMode` 两形态 ＋ `busy`/`onStop` 三态 action ＋ 附件入口（回形针 + 隐藏 file input + 粘贴）＋ 3 图标槽 ＋ 6 locale 键 ＋ 全部硬编码门同步 ＋ playground 05 段重写 | 用例面 `chat-composer.test.tsx` 38 条 + `attachment-card.test.tsx` 8 条（第 6 棒后 44 + 12，第 7 棒后 44 + 13）；门面 `covered.size` 46、`declaredTotal` 55（未变）、段数 773/765、图标 30、键 80、组件 45、`outline-offset` 12、hex 0、色函数 7+2、`:root` 令牌 52；playground `:561-634` 是活样例 | ✅ **已落码并发布**（随 tag `v0.4.0` 入库；本行数字属那一轮的快照，发布轮六闸门全绿）。⚠️ 本棒**没跑过任何套件**（环约：评审棒与验收棒在跑），所以「以上全绿」不是本件的结论——`docs/test-report-worktable-0.3.1.md` 那类验收件才是 |
| **M2（最小可用的下一步）** | **放大预览浮层**——这是三项需求里唯一没被满足原句的部分（用户原话「缩略图支持放大预览」）。接口位已经留好（`SoAttachmentCard.onPreview`），只差浮层本体 + 焦点归还 + `Esc`/遮罩走 `onOpenChange(false)` + reduced-motion 白名单同步。顺带清 §7.4 的五条欠账（卡尺机检、图标注入用例、`children` 与 `src` 的相互作用、文件态可点语义、`accept`/上限/白名单） | 一个消费者**零配置**也能「点卡看大图」；灯箱可选覆盖 | ❌ 未做（本轮有意不做，理由见 §3.9） |
| **M3（0.4.0 收敛候选）** | `SoModelPicker` 与内建权限触发器的公共底座（两份触发器 CSS 与两套 `options`+受控组装现在是**同一文件里的两段复制**：`styles.css:3507-3566` vs `:3568+`）；`SoSelect` 与 `SoDropdown` 两套「带说明单选」的收敛；草案那个通用图片件是否立项（要与入库件 `docs/API-ERGONOMICS-GAPS.md` §7 的「不做」判定一起谈）；`voiceMode` 默认值翻向**已在 M1 完成**，草案那条「0.4.0 再翻」作废 | — | ❌ 未做 |

---

## §9 待拍板项（**14 条已全部收口：草案推荐 vs 落码结论**）

| # | 问题 | 草案推荐 | **落码结论** | 依据 / 备注 |
| --- | --- | --- | --- | --- |
| Q1 | 缩略图卡形制 | 用户指示「照图」→ 规划轮定 **方形档**（边长取 §2.1 那组像素读数） | ✅ **第 6 棒回到方形且不再是写死**：默认 **64×64**，卡尺是 `mediaSize` prop（composer 侧 `attachmentSize` 透传） | 现读 `styles.css:3766-3767`、`SoAttachmentCard.tsx:41`。规划轮那条「图二 x33..125×y63..154 = 93×92」的像素读数照旧保留在 §2.1。**§11-3 那条未消解 gap 由用户 2026-12-25「可由使用者自行传参设置大小，默认为 64*64 正方形」收口**（§11-10） |
| Q2 | 图二那抹橙怎么表达 | 复用 `--so-color-warning`，并给菜单行加逐行着色字段 | ❌ **两半都没落**：不加令牌成立，但改用既有 `danger` 染红，菜单行不加字段 | `SoChatComposer.tsx:449`、`styles.css:3537-3539`、`:719-721`（§11-2）。橙色语义现由「图标形状 + 文案」承载 |
| Q3 | 库内要不要给 attach 按钮 + `<input type="file">` | **不给**，留在 `leading` 插槽 | ❌ **推翻**：给了。`onAddFiles` 是唯一开关，`attach` 只换图形，`attach={false}` 才关 | `SoChatComposer.tsx:412-435`、用例 `:429`/`:415`。连带多出 `paperclip` 槽与 `chatAttach` 键（§11-4） |
| Q4 | 「方便用户得到选择结果」指谁 | 按**两者**实现 | ✅ 采纳，且落进 DOM 面：回调给 `(key, option)`，触发器另出 `data-access-mode` | `:464-465`、用例 `:517`/`:476`。测试不必匹配文案 |
| Q5 | `voiceMode` 默认值 | 默认 `'hold'`，0.4.0 再翻 | ❌ **推翻**：默认直接 `'toggle'`，判定为行为 breaking 并写进 CHANGELOG | `SoChatComposer.tsx:86-90`、`CHANGELOG.md:149-151`（§11-5）。草案担心的「默认路径上缺陷没被修掉」是实现轮翻默认的理由 |
| Q6 | 两个 picker 的重复度 | 接受重复，登记 M3 | ✅ 采纳，但重复形态变了：从「两个组件」变成「同一组件内两套触发器 CSS + 两套组装」 | `styles.css:3507-3566` vs `.so-model-picker`（`:3568` 起）；`SoChatComposer.tsx:437-483` vs `SoModelPicker`（§11-1） |
| Q7 | `busy` 这个名字 | 用 `busy`，不用 `loading` | ✅ 采纳 | `SoChatComposer.tsx:118`。理由原样成立（`SoButton.loading` 是「spinner+禁用」） |
| Q8 | 卡从 44×44 变 96×64（第 6 棒又改成默认 64×64 + 传参）算不算 breaking | 不算（纯视觉），但依赖 Q9 | ⚠️ **落码判为 CSS-side breaking**（类名同时硬迁） | `CHANGELOG.md` *Breaking changes* 第 2 条。草案那句「这条结论依赖 Q9 的答复」被兑现：Q9 选了不留兼容类。第 6 棒把默认改成 64×64 方形，**判定不变**（仍是 CSS-side breaking，且同样没有工具通道） |
| Q9 | 旧类名要不要留兼容层 | ✅ 已定：不留，按 BEM 四形制改名 | ✅ 采纳，三处同步（基础规则 / coarse 触摸块 / reduced-motion） | `styles.css:3428-3429` 注释、`:4134`、`:4209`；`chat-composer.test.tsx:584` 断言旧类名已消失。库里确实没有类名废弃通道（`scripts/deprecations.mjs:28`） |
| Q10 | 与入库件 `docs/API-ERGONOMICS-GAPS.md` §7「Image 预览组不做」的冲突 | 建议随本轮更正该入库件 | ✅ **冲突消解**：预览层整块没做，入库件的判定未被违反 | 该文件本轮未被修改（`git status` 无它），也不需要修改（§3.9 第 2 条） |
| Q11 | 图片组件是否同批发 | 同批发为公开导出 | ❌ **作废**：没发。对外组件 44 → **45**（不是 47），`ssr` 45 → **46**（不是 48） | §3.10、`package.json` description、`ssr.test.tsx:227` |
| Q12 | 非图片附件点卡面做什么 | 什么都不做、不渲染预览按钮 | ⚠️ **落码不区分 `kind`**：只要传了 `onPreview`，文件态回退块也变按钮 | `SoAttachmentCard.tsx:125-131`（§7.4-4）。决定权移到「消费者传不传」 |
| Q13 | 预览层要不要缩放/手势 | 本轮不做，进 M2 | ✅ 采纳（且预览层本身也没做，整块进 M2） | §8 M2 |
| Q14 | 卡尺写死还是进令牌 | 写死在 `size` 三档里，不加令牌 | ⚠️ **第 6 棒再改判**：不加令牌仍成立，但卡尺既不写死也没有三档——它是 `mediaSize`（缺省 64×64 走样式表 `var(…, 64px)` 兜底）；字节字段改名 `bytes`，§11-6-3 那条一词两义随之消解 | `SoAttachmentCard.tsx:41`、`:51`、`styles.css:3766-3767`（§11-10） |

**表末注**：草案这里给每条留的是「推荐 + 取舍」，本表换成了「落码结论 + 可复算依据」。凡是结论为 ❌/⚠️ 的行，都指向 §11 的对应条目；Q1 与 Q14 那两格原本各含一条**本棒无权消解的 gap**（用户指示 vs 实现取向、`size` 一词两义）——两条都在第 6 棒由用户拍板消解，落码与后果见 §11-10。

---

## §10 对上游工单事实声称的复核

> 口径：下表审的是**上游工单**当时的声称，「实测」列属规划那棵工作树的读数，其中若干 `file:line` 与数字在落码后已漂移（逐条对照见 **§10.1**）。判定对象没有变，所以原句照留。

| 工单声称 | 实测 | 定性 |
| --- | --- | --- |
| `SoChatComposer.tsx` 共 312 行 | ✅ 312 | 成立 |
| `:20-24` 附件类型三字段 | ✅ | 成立 |
| `:98-100` 三个图标槽 | ✅ | 成立 |
| `:199-232` action 分支 + 「空框常态显示音浪」+「停止态完全不存在」 | ✅ `:200` 就是 `if (voice && !hasContent)`；`:202-220` 音浪、`:221-232` 上箭头；无停止态 | 成立，**这就是缺陷本体** |
| `:114-116` 三个派生量、`canSubmit` 要求 `onSubmit !== undefined` | ✅ | 成立 |
| `:247-281` 内置附件区与四个类名 | ✅ | 成立 |
| `:48-51` leading/trailing 注释 | ✅ | 成立 |
| `forwardRef<HTMLTextAreaElement>` + `rootRef` | ✅ `:65`、`:31` | 成立 |
| `SoDropdownItem` 已有 `key/label/description/icon/disabled/danger/divider/checked`；渲染侧 `:344-367` 的 checkbox 判定 | ✅ **逐字成立**（`:344` `const checkbox = item.checked !== undefined`、`:345` `showCheck`、`:355` `aria-checked`、`:371` check） | 成立 → 需求 2 确实不是换原语 |
| `SoDropdown` 有 `value`/`onSelect`/`onOpenChange` 受控出口 | ✅ `:52-64`：`value`、`onSelect`、`onValueChange` 别名、`open`/`defaultOpen`/`onOpenChange`、`placement`、`container` | 成立 |
| 「`danger` 正好能表达图二那行橙色」 | ❌ **不成立**。`danger` 走 `--so-color-danger`（现读 `styles.css:719-721`，草案记 `:717`），dark 主题实测 `#ff8f8f`/`#f87171` = **红**，图二是 `#f88e68` = **橙**。机制对（一行 class 靠继承染全行含 check），色不对 | **当时据此提「§3.5 的逐行着色增量」——该增量未落码**，改用既有 `danger` 承语义、色不对这条按现状保留（§3.5、§11-2） |
| `SoSelect.tsx:62-69` option 带 `description`，`:662-676` 有 `optionDescription`/`optionCheck` part 键 | ✅ 成立（未逐行复读，与 `SoSelect` 的 `Part` 联合实测存在一致） | 成立，两套实现的重叠属实 |
| `icon-registry.tsx:56` `SoIconName = keyof typeof DEFAULT_ICONS`，表在 `:61-92`，27 槽 | ✅ 27 键实测（`:61-93`，末键 `triangleAlert`） | 成立 |
| 「grep `toBe(` 没看到槽数断言，请复核」 | ❌ **有**：`src/icon-registry.test.tsx:87` `expect(SO_ICON_NAMES).toHaveLength(27)`。用 `toBe(` 搜不到是因为它用 `toHaveLength(` | **工单此条需更正**，加图标必须同步它 |
| 图一/图二需要 `Square`/`Mic`/`Paperclip`/`ShieldCheck`/`ShieldAlert`/`Hand`/`Image`/`FileText` 八个槽 | ⚠️ **只需 2 个**（`mic`、`stop`）。其余由应用侧传 ReactNode，不违反图标注入契约 | 见 §3.6 |
| `locale.tsx` 330 行 / 73 键；`locale-parity.test.tsx:43` 硬编码 73；`README.md:472` 有「(73 keys…)」 | ⚠️ 330 行成立（HEAD 实为 326）；键数在草案当时是 74（worktable 棒 +1），本棒再 +6 → 现读 **80**（`src/locale-parity.test.tsx:43` 已是 `toBe(80)`）；README 的键数句现读在 **`:540`**（草案写 472、我上一版复核写 497，都已被同一文件的追加推过），句里写「80 keys」 | worktable 棒 + 本棒 |
| CSS `.so-chat-composer*` 在 `:3401-3540`，各子块行号 | ✅ 全部成立（`:3418/3424/3431/3444/3449/3529/3535`） | 成立 |
| 粗指针/窄屏/reduced-motion 段在 `:3879`、`:3962`、`:4035` | ⚠️ 本棒**第一次**读时成立，**最后一次**复读已整体 **+7**（`:3886` action 触摸宽 / `:3969` remove 常显 / `:4024`+`:4043` reduced-motion，文件行数 4047→4054） | 这是 worktable 棒还在往 `styles.css` 追加造成的**行号漂移**，不是工单读错。**施工按选择器定位，不要按行号**（§5.1 末行已把这条列为纪律） |
| 「`--so-focus-ring` 是外扩 box-shadow」 | ❌ **`src/styles/styles.css` 里 `--so-focus-ring` 0 命中**。现盘形制是 `outline: 2px solid var(--so-color-focus); outline-offset: -2px`（`:91-117` 共享组） | 约束方向对，依据要换 |
| jsdom 发 pointer 的先例在 `chat-composer.test.tsx:156-158` | ✅ 成立，且**根因实测**：`window.PointerEvent === undefined` | 成立 |
| 「`ssr.test.tsx:194-198` 的 `covered.size`」 | ⚠️ 行号漂到 **195-203**，值已是 **45**（不是 44） | 已按实测改写 |
| 「`part-dom-census.test.tsx:33,118-119`」 | ⚠️ `:33-37` 成立；`:118` 名单已含 `SoWorktable`、`:127` `declaredTotal` 已是 54。**本棒不会触发它**（新组件不声明 `Part`） | 已按实测改写 |
| 「`check-package.mjs:170-182,301-333`」 | ⚠️ 实际：子路径门 **170-172 / 174-179 / 180-183**；导出契约名单 **224-298** + 双向差集 **299-308**；组件数门 **315-336**（注释 310-314） | 已按实测改写 |
| 「`README.md:3/:129-133/:431/:472`」 | ⚠️ `:3` ✅；组件清单 `:128-133` ✅（AI session 在 `:133`）；rootRef 计数现读 **`:499`**（草案写 431）；键数句现读 **`:540`**（草案写 472） | 已按实测改写；⚠️ README 每轮都在长，本行两个锚点只是**本件最后一次现读**（§10.1 口径，复算命令见附录 A-5） |
| 「`git status` 现读是 5 改 1 新」 | ❌ 本棒最后一次读数 **13 改 2 新**，且工单点名的 8 个文件已全部落盘（含 `README.md`/`CHANGELOG.md`）（§6.1） | 已按实测改写；该数会随 worktable 继续写盘漂移，施工前须重跑 |
| 工单没提但会拦你的门 | `src/style-scope.test.ts:381-382`（CSS 段数 773/765；`:376-380` 是本轮的拆账注释）、`:536`（host-painting 9）、`:508`（token 声明 52）；`src/public-types.test.ts:53-61`；`scripts/check-tree-shaking.mjs:65`；`src/root-ref.test.tsx:56` | 已补进 §5.2 |
| **本棒第一版自己的结论**：「两张图都没有给出图片附件缩略图的实拍」 | ❌ **被本轮推翻**（用户指示「按图中的形制大小」后重做像素探针）。图二 x33..125 × y63..154 就是一张 **93×92** 的空缩略图卡：边框线在 x=33/125、y=63/154（亮度梯度局部极大值），描边 rgb(54,60,55)，内底 rgb(34,37,36)＝composer 内底 rgb(34,37,35)（差 1，同一 token），距 composer 左边框 20px、上边框 21px；圆角拐点 y=63→72 ⇒ r≈9px | **已按实测改写 §2.1/§2.2/§3.2 并关闭 Q1**。教训登记在此，不抹掉原句 |
| **本棒上一轮回报里的说法**：「`styles.css` 0 个 hex 字面量，但**无机检守护**（`style-scope.test.ts` 无 hex 检查）」 | ⚠️ 前半句成立（现读 0），**后半句错**：门在 `src/contrast.test.ts:398-409`（裸 hex）与 `:411-442`（色函数配额 7+2），我只搜了 `style-scope.test.ts` 就下了「无门」结论 | **已更正 §0.1-3 与新 §5.4**。附带实测：`prepublishOnly` 链含 `npm test` ⇒ 这两道门在发布路径上是活的，无须另接 runner |
| 本轮**新查出的门**（工单没提、我第一版也没提） | `src/interactions.test.tsx:146`（`outline-offset` 声明数锁 12）、`:103/:107-108/:110-111/:153-155`（焦点载体四条）、`src/contrast.test.ts:398-409`＋`:411-442`（色字面量两道）、`src/preset-tokens.test.ts:86`＋`:106-115`（改 `tokens.css` 才触发）、`src/naming-vocabulary.test.tsx:17-39`（`@ts-expect-error` 型词汇锁） | 全部已落进 §5.2/§5.3/§5.4 |

### 10.1 本轮再复核（上面那张表的锚点在**落码后**的位置）

上表审的是**上游工单**的事实声称，其判定对象没有变；这里只补一列「本件当时现读的锚点现在在哪」，区分**行号漂移**与**结论变化**两种情形（后者才需要改判）：

| 本件草案记录的锚点 | 落码现读 | 定性 |
| --- | --- | --- |
| `SoChatComposer.tsx` 共 312 行 | **569 行** | 本方案自己写进去的（非漂移） |
| 附件类型三字段在 `:20-24` | 接口现在 `:23-36`，字段 **7** 个（新增 `src` `:27` / `kind` `:29` / `size` `:31` / `status` `:33`） | **结论变化** → §3.3、§11-4 |
| 三个图标槽 `:98-100` | 现 `:179-181`（`mic` / `paperclip` / `stop`，**3 个**） | 结论变化 → §3.6 |
| action 分支 `:199-232`（`if (voice && !hasContent)` 开头） | 现 `:335-392`，四路 `if / else if`，`busy` 在首 | **结论变化** → §3.4（草案的 `resolveAction` 抽象未采用） |
| 三个派生量 / `canSubmit` 在 `:114-116` | 现 `:205-207`（`voiceAllowed` `:205`、`canSubmit` `:206`，且新增 `!busy`） | 位置 + 语义变化（§3.3-4） |
| 内置附件区 `:247-281` 四个类名 | 现 `:509-530`，且它不再自己画附件——**委托给 `SoAttachmentCard`** | **结论变化** → §3.2 |
| `forwardRef<HTMLTextAreaElement>` + `rootRef` | `:127`、`:496` | ✅ 仍成立 |
| `SoDropdownItem` 渲染侧 `:344-367` | `:344-371`（`:353` 拼 `--danger`、`:355` `aria-checked`、`:371` check） | 范围口径变化，**判定不变** |
| `.so-dropdown__item--danger` 在 `styles.css:717` | **`:719-721`** | 行号漂移 +2（同文件被追加过） |
| `icon-registry.tsx` 表 `:61-92`、27 槽 | `:61-96`、**30 槽** | 结论变化 → §3.6 |
| `locale.tsx` 330 行 / 74 键 | **348 行 / 80 键**（HEAD 实为 326 行 / 73 键，草案那两数是当时脏盘读数） | 结论变化 → §3.7 |
| `chat-composer.test.tsx` 21 条用例 | **38 条** + 新文件 `attachment-card.test.tsx` 8 条 | 结论变化 → §7 |
| `ssr.test.tsx` 值 45（`:203`） | **46**（断言 `:227`） | 结论变化 → §5.2 |
| `README.md` rootRef 句 `:456`、键数句 `:497` | **`:499`**、**`:540`** | 行号漂移 +42/+43 |
| `git status` 13 改 2 新 | 本件最后一次现读 **21 改 + 6 新**（含本件与 worktable 侧的四个未跟踪件） | 快照，非结论（§6.1） |

---

## §11 推翻清单（实现轮对本件设计的全部偏离，正文各处引用的「§11-N」就是这里）

编号口径：**1–9 条**是本件草案与落码之间的设计推翻；每条给「草案原案 / 落码实物 / 后果 / 复算路径」。这不是缺陷清单，是版本间的设计差异登记——**代码实物与本文件冲突时以代码为准**。

### 11-1 权限选择器：**没有独立组件**，回到 composer 内建
草案 §3.1（以及 §0 那张「第一轮改判」整表）把权限选择器拆成对外新组件 `So*Picker`，理由是「底部两侧都应是插槽」。落码**否掉了这一条**：选择器整块在 `SoChatComposer.tsx:437-483`，类名前缀 `.so-chat-composer__access*`，props 是 `accessOptions` / `accessMode` / `defaultAccessMode` / `onAccessModeChange` / `accessPlaceholder` 五个。
**后果**：对外组件数 +1 而不是 +3（§3.10）；`README.md:128` 的 Form 行没多一件；`SoModelPicker` 仍在 `trailing` 由消费者放——**同一排里两个下拉，一个是内建实现、一个是插槽兄弟**，这个不对称是本条留下的唯一形状（收敛项在 §8 M3）。
**复算**：`git status --porcelain` 里没有 `src/components/So*Picker.tsx`；`grep -n "accessOptions" src/components/SoChatComposer.tsx`。

### 11-2 菜单行**没有新增着色字段**，橙档降级成既有 `danger`（红）
草案 §3.5 要给 `SoDropdownItem` 加一个逐行着色字段（4 段新 CSS + 一个字段），因为图二第 3 档是橙而 `danger` 是红。**落码未动 `src/components/SoDropdown.tsx`**：透传既有 `danger`（`:449`），触发器侧靠 `[data-access-tone='danger']` 取 `--so-color-danger`（`styles.css:3537-3539`）。
**后果**：图二那抹橙**没有被复刻**；风险语义第二通道改为「图标形状 + 文案 + `--active` 填充底」；§9-Q2 的推荐被部分推翻。
**复算**：`git diff --name-only HEAD | grep SoDropdown` 为空；`grep -n "danger" src/components/SoChatComposer.tsx`。

### 11-3 卡尺落 **96×64 宽幅 + `object-fit: cover`**，不是 §2.1 推的方形档
规划轮按用户「照图中的形制大小」量出图二那格 93×92，据此定了方形档；第 5 棒落码定的是 **96×64**（当时读数 `styles.css:3731-3732`）并配 `object-fit: cover`（`:3758-3763`），即「宽幅缩略」家族（README `:227`/`:229` 也按 96×64 写）。
**后果（这是本件留下的一条未消解 gap）**：与用户指示的字面读法不同。§2.1 的像素读数照旧有效（它描述的是截图，不是 CSS），但**照图那条指示到底被满足到什么程度，需要人确认**。另外卡尺**没有任何机检**（§7.4-1），改回方形不会让测试变红。
**复算**：当时 `grep -n "width: 96px" src/styles/styles.css` 命中两条。**状态（第 6 棒）**：本条已被 §11-10 取代——默认回到 64×64 方形、卡尺成了 `mediaSize`，上面「README `:227`/`:229` 也按 96×64 写」与这条复算命令在现盘都不再成立（后者 **0 命中**）。本条正文按当轮快照读。

### 11-4 文件入口**库内给了**：回形针 + 隐藏 `<input type="file">`，回调改名 `onAddFiles(files, origin)`
草案 §9-Q3 的推荐是「不给，留在 `leading` 插槽」，粘贴回调叫 `onPasteFiles(files, event)`。落码相反：`onAddFiles` 一个回调同时覆盖两条入口，`origin: 'picker' | 'paste'` 区分，另带 `accept` / `multiple` / `attach` 三个配套 prop（`SoChatComposer.tsx:412-435`）。
**后果**：多一个图标槽（`paperclip`）与一个 locale 键（`chatAttach`）；回调里**拿不到原生 event**（`preventDefault` 由库内做完，`:311`）；`attach` 是 `ReactNode` 而非布尔，关入口要传 `false`。
**复算**：`grep -n "onAddFiles\|so-chat-composer__file" src/components/SoChatComposer.tsx`。

### 11-5 `voiceMode` 默认**直接翻到 `'toggle'`**，没有渐进
草案 §9-Q5 选「默认仍 `'hold'`，0.4.0 再翻」。落码翻了，并把它写成行为 breaking（`CHANGELOG.md:149-151`），连带 action 常态图标从音浪改成 ↑（`:108-111`）。
**后果**：本件草案「只写 `voice` 的老消费者不受影响」这条推论**作废**；升级即拿到麦克风钮 + ↑。退路是显式 `voiceMode="hold"`（该路径 DOM 与 `__action--active` 逐字保持 0.3.1）。
**复算**：`SoChatComposer.tsx:86-90` 的注释与 `:151` 的 `voiceMode = 'toggle'` 默认形参。

### 11-6 prop 形制的四处差异（含两个词形冲突）
1. `attach?: ReactNode`（不是布尔）；`accessPlaceholder?: ReactNode`；`renderAttachment(attachment)` **不接 index**。
2. `SoAttachmentCardProps` **没有** `Omit` 掉 `children`（有意，理由句在 `SoAttachmentCard.tsx:15-18`：内置附件区要用它承接 0.3.1 已发布的 `preview` 节点）；`Omit` 的是 `onClick`。
3. **`size` 一词两义**：库里 17 个 `size?:` prop 中 15 个是尺度轴（`'small'|'default'|'large'`），而卡片与附件项的 `size` 是**字节数**（`SoAttachmentCard.tsx:31-32`、`SoChatComposer.tsx:31`，均为改名前）。已有数字先例（`SoSpace.tsx:9` 的 `size` 可接 number、`SoIconProps.size` 是数字），但这条与 `naming-vocabulary` 那套词汇锁的取向相反，登记给人裁决。**裁决已落码（第 6 棒）**：两处字段改名 `bytes`、展示类改名 `__bytes`，一词两义消解（§11-10）；「库里 17 个 `size?:`」是当时的普查数，本棒不重算。
4. 「停止」被拆成两个图形：`busy` → `Square`（`stop` 槽），录音中 → 仍是音浪 + `chatStop` 文案（`SoChatComposer.tsx:369-379`）。草案把两者统一成一个方块。

### 11-7 附件卡**接管了上传态**（`status` 三态 + `bytes` 展示），超出草案范围
草案 §1.1 用「参考图里没有上传中/失败态的视觉依据」这条判据，明确拒绝凭空增加状态机；落码加了 `status?: 'uploading' | 'error' | 'done'`（默认 `'done'`）+ 转圈 + danger 描边 + 两条 `so-sr-only` 叙述（`SoAttachmentCard.tsx:116`、`:134-147`），并为此新增 2 个 locale 键。
**后果**：卡片不再是「纯展示缩略图」，而是半个上传状态容器；API 面变大，`CHANGELOG` 里它是非 breaking（新字段可选）。这条与本节其它条不同——**它不是推翻草案的措辞，是做了草案拒绝做的事**，所以要在验收时确认「状态归谁」没有被误读成「库内置了上传逻辑」（并没有：库只显示消费者给的 `status`）。

### 11-8 计数与行号快照的漂移（**同一份文件两次读数不同**）
草案里大量「实测」数字是**规划当时那棵脏工作树**的读数，与 HEAD 及落码终态都不相同。已知并更正的六例：①全库类名普查 394（脏盘）vs 387（HEAD）vs **410**（落码）；②CSS 段数 748/740 vs 749/741 vs **773/765**；③`part-dom-census` 54 vs 50（HEAD）vs **55**；④locale 键预估 79 vs 实际 **80**；⑤组件数预估 47 vs 实际 **45**、ssr 48 vs **46**；⑥`EMPTY_ON_SERVER` 从 `ssr.test.tsx:175` 漂到 `:199`。
**纪律**：本件凡未标「落码现读」的读数都按**日期快照**理解；引用行号前先 `grep -n` 现读。本棒本轮**没有跑任何套件或构建**，所有落码数字都来自直接读盘（Node 读文件 + `git diff`），不是门禁运行结果。

### 11-9 草案 §3.9 那件「图片 + 放大预览浮层」整节未落码，只留一个回调
规划轮据用户「缩略图支持放大预览」定了两个新面：一个通用图片件（含加载失败回退）和一个库内灯箱（组内切换 / `Esc` / 遮罩关闭 / 焦点归还），并为此预备了 3 个 locale 键与 `close`/`chevronLeft`/`chevronRight` 的图标消费者。
**落码实物**：卡片只出 `onPreview?: () => void`（`SoAttachmentCard.tsx:57`，生效于 `:182-188`——传入即把媒体区包成真 `<button class="so-attachment-card__preview">`），**库内不渲染任何浮层**。连带作废的四项：①无该组件的 CSS 段（样式表里搜不到对应前缀，复算见附录 A-19）；②预览相关 3 个 locale 键**没加**（所以本轮是 +6 键不是草案预估的更多）；③`contrast.test.ts` 的 reduced-motion `required` 数组**未扩充**；④`EMPTY_ON_SERVER` 仍是三项（`src/ssr.test.tsx:199`）。
**后果（含一条本件无权消解的 gap）**：接口面收得很小，灯箱归消费者，这与入库件 `docs/API-ERGONOMICS-GAPS.md` §7 的「不做」判定一致，原冲突项关闭。但**零配置路径拿不到「可点」**：composer 内置的那排卡片（`SoChatComposer.tsx:513-528`）根本不传 `onPreview`，`SoChatComposerProps` 也没有透传位；只用 `attachments` + `onRemoveAttachment` 的消费者看不到任何放大入口，必须自己用 `renderAttachment` 或直接用 `SoAttachmentCard` 才能接上灯箱。这条与「易用性优先」（§0.1-4）方向相反，**已登记为 §8 的 M2 首选，不在本件代猜修法**。
**复算**：`grep -n "onPreview" src/components/SoChatComposer.tsx` 为空、`grep -n "onPreview" src/components/SoAttachmentCard.tsx` 有 4 处。

### 11-10 第 6 棒：卡尺做成 **`mediaSize` prop**、默认回到 **64×64 方形**，字节字段改名 `bytes`
用户 2026-12-25 原话：「期望此处可由使用者（用户自行传参设置大小），默认为 64*64 正方形。」⇒ §11-3 那条「与用户指示之间未消解的 gap」与 §11-6-3 那条「`size` 一词两义」**同批收口**——本条就是 §9-Q1 / Q8 / Q14 三格的裁决落码。
**落码实物**：`SoAttachmentCardProps.mediaSize?: number | [number, number]`（`:41`，单值＝等边方形、成对＝宽×高）；composer 侧新增透传位 `SoChatComposerProps.attachmentSize`（`:109`），**只喂内置那一排**——`renderAttachment` 在场即整条渲染归消费者，尺寸随之归他（与 `onPreviewAttachment` 同一归属规则）。卡尺走根节点两个自定义属性 `--so-attachment-card-w` / `-h`（`SoAttachmentCard.tsx:136-143`），**默认值留在样式表的 `var(…, 64px)` 兜底**（`styles.css:3766-3767`）而不是 JS 默认参：消费者的 class / `partStyle` 排在样式表之后，写成无条件内联就会稳压他们（G0-3 的次序约定）。非法形制（非有限数、`<= 0`、数组长度不是 2、成员非法）按**未传**处理，不夹取也不告警——与本件 `formatBytes` 对负数/非有限数给空串是同一静默回落形制。字节字段 `size` → `bytes`（`SoAttachmentCard.tsx:51`、`SoChatComposer.tsx:31`），展示类 `__size` → `__bytes`（`styles.css:3831`），**不留别名**。
**后果**：① 默认卡从宽幅变方形是 CSS 可见的 breaking，与 `.so-chat-composer__attachment*` 硬迁同批，`0.4.0` 是本批**最低**目标版本（`CHANGELOG.md` 顶部句 + *Breaking changes* 第 2 条）；② 新增两个未发布 prop（`mediaSize` / `attachmentSize`）+ 一处改名，同步面：README `:227`/`:229`、playground 四处 `bytes=`/`mediaSize=`、本件 §0.1/§1/§2.2/§3.2/§3.8/§3.10/§4/§5/§7/§9/§10.1/§11/附录 A；③ §7.4-1 那条「像素面无机检」只收口到**形制锁**（文本锁 + 行为锁 + 非法形制锁），渲染读数仍只有 playground；④ §3.10 的「composer 新 prop 16」按本棒 +1 记为 **17**，但现读 `SoChatComposerProps` 里 `onPreviewAttachment` 也不在 `v0.3.1` 接口中——该表原本就少计一条，本棒不代改口径，登记给人复核。
**本棒造成的行锚位移**（本件引用旧值处已就地更正，其余按 §11-8 的纪律现读）：`SoAttachmentCard.tsx` 接口 `:20-39` → **`:21-58`**，`children` 理由句 `:15-18` → **`:16-19`**，媒体回落链 `:94-109` → **`:150-165`**，`onPreview` 包按钮 `:125-131` → **`:182-188`**，`status` 两条副作用 `:134-147` → **`:191-204`**；`styles.css` 卡片基础规则 `:3729-3738` → **`:3762-3771`**，`__img` cover `:3758-3763` → **`:3791-3796`**，`__fallback` 段 `:3779-3797` → **`:3812-3832`**。
**复算**：`grep -n "width: var(--so-attachment-card-w" src/styles/styles.css` → `:3766`；`grep -c "mediaSize" src/components/SoAttachmentCard.tsx` → **11**；`grep -rn "so-attachment-card__size" src/` → 3 处，全是否定式断言（`attachment-card.test.tsx:178`、`chat-composer.test.tsx:159`）与改名说明注释（`SoAttachmentCard.tsx:46`），**无活类名**；`npx vitest run src/attachment-card.test.tsx src/chat-composer.test.tsx` → **13 + 44 条**（第 7 棒 +1 条命中测试锁）。

### 11-11 第 7 棒（发布前最后一轮代码改动）：✕ 的「看不见」与「点不到」成对写、44×44 触控带改成**只向右**凑，≤5% 那档 BLOCKED

用户 2026-12-25 工单原话：「这两条误删风险必须在 0.4.0 之前修。」三条缺陷由只读浏览器验收腿在盘上验真；本棒按工单 §4 换原语复测（`hasTouch:true` 那条真臂，不用 `setEmulatedMedia` 死探针），未沿用它的读数。改动全在 `src/styles/styles.css`（4258 → 4281 行，净 +23，其中 18 行是本棒写下的算式注释）；`src/components/SoAttachmentCard.tsx`、`SoChatComposer.tsx`、`tokens.css`、卡尺默认值一字未动。

**落点（现读）**

| 项 | 位置 | 改前 → 改后 |
| --- | --- | --- |
| H-1 基础规则 | `styles.css:3854-3876`（`opacity: 0` 在 `:3869`，理由注释 `:3870-3873`） | 只写 `opacity: 0` → 成对补 `pointer-events: none;`（`:3874`） |
| H-1 可见组 | `styles.css:3878-3882`（`:hover` 与 `:focus-within` 同组） | `opacity: 1` → 再加 `pointer-events: auto;`（`:3881`） |
| H-1 coarse 腿 | `styles.css:4177-4182` | `opacity: 1` → 再加 `pointer-events: auto;`（`:4181`），否则常显却按不动 |
| H-2 触控带 | `styles.css:4184-4203`，声明在 `:4201` | `inset: -14px;` → `inset: -14px -28px -14px 0;` |
| H-3 注释 | `styles.css:3760-3763` | 「✕ 画在盒子外 6px」→ 出盒量 = `6 − 边框宽`，逐皮 ironcore 4px（2px）、nexus / daylight 5px（1px） |

选 `pointer-events` 而不是 `visibility: hidden` / `display: none`：只关命中测试、不动布局与 120ms transition，且**不影响 Tab 可达性**——钮仍在 `styles.css:91-123` 那条共享焦点载体组里（选择器行 `:109`，声明 `:121-122`），真 `Tab` 键实测 `document.activeElement` 即该钮、computed `outline-width: 2px`（`outline-offset: -2px`），载体组没被拆。

**真浏览器读数**（headless Chrome + CDP，`deviceScaleFactor: 2`；改盘后 `tab.reload`；点阵 = 缩略图矩形按 2px 步长取心，30×30 = 900 格）

| 档 | 命中删除钮的格数 | 算式侧 |
| --- | --- | --- |
| fine 1280 落码 | **0 / 900** | fine 档没有 `::before` 规则；钮边盒压图 14×14 = 196/3600 = 5.44% 只是可见性账，不再参与命中 |
| fine + 注回 `pointer-events:auto` | **46 / 900 = 5.11%** | DEF-2 复现臂（工单 §0 那句「sampled 5.1%」对得上） |
| coarse 1280 落码 | **83 / 900 = 9.22%** | 带子 computed **44×44**，压图 12×26 = 312/3600 = **8.67%** |
| coarse + 注回等边 `-14px` | **169 / 900 = 18.78%** | 压图 26×26 = 676/3600 = **18.78%**（工单 §0 的 18.8%） |

六皮（coarse 真臂，同一 harness / 同一点阵；截图在 `D:/tmp/so-chat/r5/shots/`）：

| 皮 / mode | 边框宽 | 包含块 | 带子 | 压图 | 网格 | ✕ 出盒（卡右沿 − 钮右沿） |
| --- | --- | --- | --- | --- | --- | --- |
| ironcore dark | 2px | 16×16 | 44×44 | 12×26 = 8.67% | 83/900 | **4px** |
| ironcore light | 2px | 16×16 | 44×44 | 8.67% | 83/900 | **4px** |
| nexus dark | 1px | 18×18 | 46×46 | 13×27 = 9.13% | 91/961 | **5px** |
| nexus light | 1px | 18×18 | 46×46 | 9.13% | 91/961 | **5px** |
| daylight light | 1px | 18×18 | 46×46 | 9.13% | 91/961 | **5px** |
| daylight dark | — | — | — | — | — | **BLOCKED**：该皮无暗档，mode 按钮 `disabled=true`，切档后页面仍停在 `data-theme-mode="light"`（按工单记 BLOCKED，不记 PASS） |

最后一列就是 H-3 那条算式的复验：`top/right: -6px` 的包含块是卡片的**填充盒**，可见边框盒外面还套一圈 `--so-border-width-control` ⇒ 2px 皮得 4、1px 皮得 5，声明里的 6 不是可见量。

**H-2 的「≤5%」未落，按工单停手条件登记为 BLOCKED**（工单：「若你判定必须牺牲一部分带面积才能不压图，不要自行牺牲，停下来登记为 BLOCKED」）

- 带子必须包住 16px 填充盒，而填充盒自己就压在图上 12×12 = **144 px²**，占 60×60 的 **4.00%** ⇒ 这是任何形制的几何下限。要 ≤5% 就得把 44 的余量几乎全给**上方**（`inset: -28px -28px 0 0`）。实测该档压图 = 144 = 4.00%、网格 46/900 = 5.11%（建议量级达成），**但**带子顶到 composer 边框盒上方 **16px**，且 composer 外 4 / 8 / 12 / 16px 处 `elementFromPoint` 仍返回这张卡的删除钮 ⇒ 抢的是消费者 UI 而不是自己的地盘；换行宿主下该档网格升到 106/900，比落码档（101/900）更差。
- 第二条出路是牺牲带面积（回 `40×40` 或纵向不等边），与工单「44×44 下限不得缩小」直接冲突，未采纳。
- ⇒ 落码取 **8.67%**（18.78% → 8.67%，降幅 53.9%）。剩下 8.67% → 5% 的落差要动卡尺、✕ 的锚位或附件行的溢出形制才能消，属 0.4.0 之后的设计改动，本棒不自行取舍。

**代价（DEF-4 与 H-2 同源，同批处置）**：452px 宿主 / 6 张卡下附件行 `scrollWidth − clientWidth` 由 **+16**（等边注回臂）抬到 **+30**（落码），fine 档 **+4** 不变；换行宿主 180px 下 **0 → +14**。composer 自身 `scrollWidth − clientWidth` 由 +4 抬到 **+18**。带子顶出 composer 边框盒仍是 **2px**（纵向两个 `-14px` 原样保留）⇒ r4 那句「band tops out 2px above the composer」现读成立。

**换行时的邻卡归属**（1px 网格，命中记到别卡的 `__remove` 子树；`off` = 落码形制，`band` = 等边注回臂）：

| 被占的卡 | 落码 | 等边 |
| --- | --- | --- |
| 正上方那张 | 135 格 | 261 格 |
| 上一行右移一格的斜角卡 | 198 格 | 72 格 |
| 同一张卡的总被占 | **334 格** | **334 格** |
| 同排后继卡 | 1 格（圆角缺口） | 1 格 |

⇒ 本棒改的是**方向**、不是总量：向右那截抢不到同排后继卡（后继卡在同一堆叠上下文里后画在上，实测只剩圆角处 1 格），但换行时会吃到上一行的斜角卡。这条在落码当时被我写成了「带子抢不到邻卡」，按实测更正——`styles.css:4192-4195` 的注释已是更正后的说法。

**本棒造成的行锚位移**（引用旧值处已就地更正；§11-10 那张「上一棒位移表」按快照保留、不改写）：卡片基础规则 `:3762-3771` → **`:3764-3773`**，尺寸兜底 `:3764-3765` → **`:3766-3767`**，`__img` cover `:3791-3796` → **`:3793-3798`**，`__fallback` 段 `:3812-3832` → **`:3814-3834`**，`__bytes` `:3829` → **`:3831`**，`__remove` 基础段 `:3852` → **`:3854`**，可见组 `:3872` → **`:3878-3882`**，`__remove:hover` `:3876` → **`:3884`**，coarse 块起 `:4064` → **`:4072`**，coarse 内 `__remove` `:4169` → **`:4177`**、`::before` `:4173` → **`:4184`**（声明 `:4196` → **`:4201`**），reduced-motion 段起 `:4227` → **`:4250`**（段内 `.so-chat-composer__access-caret` `:4269`、`.so-attachment-card__remove` `:4270`）。

**发布轮就地更正的锚点族**（上一段那批「本棒之前就偏着」的锚点，0.4.0 发布轮已按现读改写，旧值保留在括号里供对读；带日期冠名的量测快照一律未动）：§5.1 卡片块 `:3727-3844` → **`:3764-3887`**（起点 −37、终点 −43）、内建选择器段 `:3507-3566` → **`:3536-3595`**（注释 `:3505` → `:3534-3535`）、`__mic--active` `:3495-3498` → 起 **`:3524`**、`__file` `:3501-3503` → 起 **`:3530`**、`styles.css` 行数「落码 4220」→ 现读 **4281**；§5.1 行号口径里的 coarse 段起 `:4029` → **`:4072`**（段内 `:4039` / `:4043` / `:4134` / `:4138` → **`:4082` / `:4086` / `:4177` / `:4184`**，带子声明 `:4201`）、reduced-motion 段起 `:4189` → **`:4250`**（`:4208` / `:4209` → **`:4269` / `:4270`**）；另有 §6.1 的 21+6 快照、§7 M1 的「未提交、未发布」与 §0 的 version/HEAD 基线句三处现在时改成发布态（用 tag `v0.4.0` 指代，不写提交 SHA——写那句话时它还不存在）。附录 A-11 的旧读数同样保留，那里已在第 7 棒补了现读行。 **本段指代就地更正**：上一版这里写的是「§10 表内的 coarse 段起」，实测 §10.1 那张表只列组件文件锚点与 `styles.css:717` 那一类，不含 media 段行锚；这批 coarse / reduced-motion 锚点的实际落点是 **§5.1 的行号口径**（本轮改写）与 **附录 A-11**（`:1020-1021` 旧读数原样留着，`:1022-1023` 是第 7 棒补的现读行）。

**反向注入台账**（5 臂各恰 1 条红；注前 `cp` 副本、还原按 md5 逐字节吻合，未用 `git checkout --`；靶件 `src/attachment-card.test.tsx`，13 条）：

| 臂 | 注入 | 变红的那一条 |
| --- | --- | --- |
| A1 | 删基线 `pointer-events: none;` | `pairs the ✕ visibility with hit-testing in both pointer regimes (text lock)` |
| A2 | 带子写回等边 `inset: -14px;` | `keeps the documented 64×64 default in the stylesheet (text lock)` |
| A3 | 带子写回 `inset: -12px;` | 同上（下限与形制同条锁） |
| A4 | 删 coarse 腿 `pointer-events: auto;` | `pairs the ✕ visibility…` |
| A5 | 删 hover / `:focus-within` 组 `pointer-events: auto;` | `pairs the ✕ visibility…` |

**复算**（本棒真跑过，括号内是应当读数）：

```bash
grep -n "inset: -14px -28px -14px 0;" src/styles/styles.css        # :4201，且全文件仅此 1 处
grep -n "so-attachment-card__remove {" src/styles/styles.css       # 3 处：:3854 基础 / :3879 可见组的第二条选择器 / :4177 coarse
grep -n "pointer-events: auto;" src/styles/styles.css              # 3 处：:3881 可见组 / :4181 coarse / :2030 属 `.so-message`，与本件无关
npx vitest run src/attachment-card.test.tsx                        # 13 passed (13)
node -p "require('fs').readFileSync('src/styles/styles.css','utf8').split('\n').length"  # 4282（含尾空元素）= 4281 行
```

**未收口 / 下棒需要知道的**：① ≤5% 那条仍开着（上面三选一的取舍没有落码，需要设计改动）；② 附件行溢出 +30 是 `overflow-x: auto` 把带子计入 `scrollWidth` 的直接后果——若要既留 44 下限又不抬溢出，得让附件行的滚动盒留出右侧内边距，属 composer 布局改动；③ 命中面结论只在真浏览器成立，jsdom 读不到未注入样式表也不解析 `@layer`，机检只钉了形制锁；④ daylight 暗档那一格是 BLOCKED 而非 PASS，将来若有第四皮同理。

---

## 附录 A 复算命令（**落码后可直接跑；每条后面注明它应当给出的读数**）

> 口径：本棒**没有跑任何套件、构建或门禁**（环约：评审棒与验收棒在跑）。下面全部是只读的文本/AST 级复算——`grep`、`node -e`、`git show`。它们能核对**落盘的数字**，不能替代门禁运行结果。标注「当时」的条目属规划轮快照，标注「落码」的是本轮现读。

```bash
# A-1 基线
git rev-parse --short HEAD && node -p "require('./package.json').version"
git status --porcelain                       # 最后一次现读：21 M + 6 ??；HEAD 已是 df6c17f；每轮都变，只作快照（§6.1）

# A-2 行数（落码现读）
wc -l src/components/SoChatComposer.tsx src/components/SoAttachmentCard.tsx \
      src/locale.tsx src/styles/styles.css src/index.ts
# 本件最后一次现读：569 / 162 / 348 / 4220 / 183。HEAD(`df6c17f`) 侧对照：312 / 不存在 / 326 / 3926 / 178；草案当时记的 330 / 4054 属那棵脏盘，规划基线是 4e734cd。

# A-3 locale 键数（zhCN 块内两空格缩进的键）
node -e "const s=require('fs').readFileSync('src/locale.tsx','utf8').replace(/\r/g,'');
const m=s.match(/export const zhCN: SoLocaleStrings = \{([\s\S]*?)\n\};/);
console.log([...m[1].matchAll(/^\s{2}([A-Za-z0-9_]+):/gm)].length)"
grep -n "enKeys.length" src/locale-parity.test.tsx      # 落码 :43 → toBe(80)

# A-4 图标槽数（当时 27 → 落码 30）
node -e "const s=require('fs').readFileSync('src/icon-registry.tsx','utf8');
const b=s.match(/const DEFAULT_ICONS = \{([\s\S]*?)\} satisfies/)[1];
console.log([...b.matchAll(/^\s{2}([A-Za-z0-9_]+):/gm)].map(x=>x[1]).length)"
grep -n "toHaveLength(30)\|注册表覆盖" src/icon-registry.test.tsx    # 落码 :87；用例标题同轮改成 30

# A-5 硬编码门行号（落码位置）
grep -n "covered.size\|smokeCases\|EMPTY_ON_SERVER" src/ssr.test.tsx      # :227 / :100+ / :199
grep -n "expect(components).toEqual\|declaredTotal).toBe" src/part-dom-census.test.tsx  # :118 / :127 → 55
grep -n "STYLESHEET_CENSUS\|token declarations\|host-painting segments" src/style-scope.test.ts  # :381-382 / :508 / :559
grep -n "runtimeExports = \|'SoAttachmentCard'" scripts/check-package.mjs # 现读 :224 / :231
grep -n "a11y-aware components\|accessible components" README.md package.json  # README:3 / description
grep -n "keys," README.md                                                # :540
grep -n "rootRef is the node the library registers" README.md      # :499（同句内含 45 / 36 两个计数）

# A-6 声明了 Part 的组件（决定 part-dom-census 是否被触发）
for f in src/components/So*.tsx; do grep -q "Part =" "$f" && echo "$f"; done
# 落码 6 件：SoButton SoInput SoModal SoSelect SoTable SoWorktable —— SoAttachmentCard 不在内（§3.2）

# A-7 jsdom 剪贴板面（当时实测依据，本轮未复测）
node -e "const {JSDOM}=require('jsdom');const w=new JSDOM('').window;
console.log('ClipboardEvent',typeof w.ClipboardEvent,'DataTransfer',typeof w.DataTransfer,
'PointerEvent',typeof w.PointerEvent,'createObjectURL',typeof w.URL.createObjectURL,'File',typeof w.File)"
grep -n "window\[EventType\] || window.Event" node_modules/@testing-library/dom/dist/events.js
# 落码用例没走 RTL 那条路径，见 §7.3 的 new Event('paste') 写法

# A-8 焦点环形制（落码）
grep -c "so-focus-ring" src/styles/styles.css                     # 0
grep -n -- "--so-focus-ring:" src/styles/tokens.css               # 4 处：:52/:105/:148/:219
sed -n '91,119p' src/styles/styles.css                            # 共享组（选择器 :91-116，声明 :117-118）

# A-9 附件卡落码形制
sed -n '3762,3771p' src/styles/styles.css                          # 默认 64×64（var 兜底）+ 描边/圆角/底/字
sed -n '3791,3796p' src/styles/styles.css                          # __img 的 object-fit: cover
sed -n '3758,3763p' src/styles/styles.css                          # __img 的 object-fit: cover
grep -n -- "--so-control-height:\|--so-control-height-small:\|--so-touch-target:" src/styles/tokens.css   # 34 / 28 / 44

# A-10 旧类名迁移是否真的没留兼容层（落码：CSS 与组件侧都只剩 __attachments）
grep -o "so-chat-composer__attachment[a-z-]*" src/styles/styles.css | sort | uniq -c
grep -o "so-chat-composer__attachment[a-z-]*" src/components/SoChatComposer.tsx | sort | uniq -c
git show HEAD:src/styles/styles.css | grep -o "so-chat-composer__attachment[a-z-]*" | sort | uniq -c
# HEAD：__attachment-remove 8 / __attachment 3 / __attachments 1 / -preview 1 / -fallback 1（出现次数口径，非段数）
# 落码：只剩 __attachments 1 处。测试面只剩反向断言字面（chat-composer.test.tsx:124/125/584）
grep -n "'jsx-prop'\|'item-field'" scripts/deprecations.mjs        # 只有两类，无类名通道

# A-11 media 段锚点（落码现读；本棒两次读数差 +7，施工按选择器定位）
grep -n "^@media (pointer: coarse)\|^@media (prefers-reduced-motion: reduce)" src/styles/styles.css
grep -n "so-attachment-card__remove\|so-chat-composer__access-trigger\|so-chat-composer__access-caret" \
    src/styles/styles.css | sed -n '1,40p'
# 落码：coarse 段（起 :4029）内 :4039 __action / :4043 __access-trigger / :4134+4138 __remove(::before)；
#       reduced-motion 段（起 :4189）的选择器列表项：:4208 __access-caret、:4209 __attachment-card__remove
# 第 7 棒现读（上一行的旧读数属 §3.8 那轮）：coarse 段起 :4072，段内 :4082 __action / :4086 __access-trigger /
#       :4177+4184 __remove(::before)，触控带声明在 :4201；reduced-motion 段起 :4250，列表项 :4269 / :4270

# A-12 色字面量配额（照 contrast.test.ts 的谓词，别用 grep -c 近似）
node -e 'const s=require("fs").readFileSync("src/styles/styles.css","utf8");
console.log("hex",(s.match(/#[0-9a-f]{3,8}\b/gi)||[]).length,"colorfns",(s.match(/(?:rgba?|hsla?)\([^)]*\)/gi)||[]).length)'
# 落码 0 / 9（= 7 box-shadow + 2 ::after 白微光）；color-mix() 不在这个谓词里，所以 __mic--active 不占配额
grep -n "toHaveLength(7)\|toHaveLength(2)" src/contrast.test.ts    # 落码 :439 / :440（当时 :436/:437）
grep -n "gap: 8px" src/styles/styles.css                          # 全表 21 处；composer 块内 4 处：:3400 / :3408 / :3425 / :3463 —— 仍无门覆盖（§5.2）

# A-13 outline-offset 声明数（门口径 = 剥注释后计数；grep -n 会多算注释里那条散文）
node -e 'const s=require("fs").readFileSync("src/styles/styles.css","utf8").replace(/\/\*[\s\S]*?\*\//g,"");
console.log((s.match(/outline-offset:/g)||[]).length)'              # 12（落码未变）

# A-14 类名四形制 census（§0.1-5 的可机检表述）
node -e 'const css=require("fs").readFileSync("src/styles/styles.css","utf8");
const names=new Set(css.match(/\.so-[A-Za-z0-9_-]+/g)||[]);
const c={base:0,element:0,mod:0,partmod:0};
for(const r of names){const n=r.slice(1),u=n.indexOf("__"),d=n.indexOf("--");
  if(u<0&&d<0)c.base++; else if(u<0)c.mod++; else if(d<0||d<u)c.element++; else c.partmod++;}
console.log(names.size,c);'
# 落码 410 = 58 base + 212 element + 112 mod + 28 partmod（58+212+112+28=410，四类闭合）
# HEAD 387；本件当时那棵脏盘读到 394（§11-8）。形制变体提醒同前：mod 桶含 so-result--500/--403/--404，
# 组件段本身可带连字符（so-chat-composer、so-attachment-card），别用 [a-z]+ 切第一段。

# A-15 本轮实际用到的令牌（落码逐条现读）
grep -n -- "--so-color-border:\|--so-color-bg-muted:\|--so-color-bg-popover:\|--so-radius-card:\|--so-color-danger:\|--so-color-hover-overlay:\|--so-border-width-control:" src/styles/tokens.css
# --so-radius-card 只声明 3 次：:37(:root 6px) / :94(nexus 10px) / :136(daylight 10px)；light 块不重声明
# styles.css 里 var(--so-radius-card) 共 8 处引用（含本轮 .so-attachment-card 那 1 处）

# A-16 组件数的四个口径别混用（落码复算）
node -e 'console.log(require("./package.json").description.match(/\d+ a11y-aware/)[0])'   # 45
grep -n "covered.size" src/ssr.test.tsx                                                    # :227 → 46（= 45 + SoIconProvider）
ls src/components/So*.tsx | wc -l                                                          # 文件数 ≠ 组件数
grep -o "\"./components/[a-z-]*\"" package.json | wc -l                                     # 44
# 45 组件 / 44 子路径的差额是 SoRadioGroup（与 SoRadio 同文件导出），HEAD 起就如此，不是本轮漏登记
node -e 'const l=require("fs").readFileSync("src/index.ts","utf8").replace(/\r/g,"");const names=new Set();
for(const m of l.matchAll(/^export \{([^}]*)\} from/gm)){for(const t of m[1].split(",")){const n=t.trim().split(/\s+as\s+/)[0];if(/^So[A-Z]/.test(n))names.add(n);}}
console.log("对外组件", [...names].filter(n=>!/(Props|Provider)$/.test(n)).length, "含 Provider", names.size)'   # 45 / 46

# A-17 缩略图形制探针（本棒依据，脚本不在仓内）
# PNG 解码 + 按行/列亮度局部极大值 → 图二 x=33/125、y=63/154。探针落在本机临时目录（soforge-crops/），
# 属取证工具而非交付件，因此不入库；复核最省事的路径是用 Read 直接看放大裁剪图。
# ⚠️ 这组读数描述的是**参考图**，与落码的默认 64×64（§11-10）或第 5 棒的 96×64（§11-3）都不是同一件事。

# A-18 §3 接口块的编译自证（当时配方，本轮未重跑——本棒不跑编译）
# 落码事实：草案期那条 error TS2315: Type 'ClipboardEvent' is not generic 已在
# src/components/SoChatComposer.tsx:4 的 type import 里补上 ClipboardEvent 而消解。
# 该坑仍然值得留着：漏这条 import 不报「未导入」，而是撞上 lib.dom 的非泛型同名类型，报错点在使用处。

# A-19 markup 类名集 ⊃ / ⊂ 样式类名集（本轮新探针；§3.10 那行的复算路径）
node -e 'const fs=require("fs");const read=(f)=>fs.readFileSync(f,"utf8").replace(/\r/g,"");
const SCOPE=/^so-(chat-composer|attachment-card)/;
const css=new Set((read("src/styles/styles.css").match(/\.so-[A-Za-z0-9_-]+/g)||[]).map(x=>x.slice(1)).filter((n)=>SCOPE.test(n)));
const src=read("src/components/SoChatComposer.tsx")+read("src/components/SoAttachmentCard.tsx");
const markup=new Set();
for(const m of src.match(/([^\x27"])[^\x27"]*\1/g)||[]){for(const tok of m.slice(1,-1).split(/\s+/)){if(SCOPE.test(tok))markup.add(tok);}}
console.log("CSS",css.size,"/ MARKUP",markup.size);
console.log("MARKUP-only:",[...markup].filter((n)=>!css.has(n)).join(" "));
console.log("CSS-only:",[...css].filter((c)=>!markup.has(c)).join(" ")||"(none)");'
# 落码读数：CSS 29 / MARKUP 31；MARKUP-only = so-chat-composer__mic、so-chat-composer__attach
#   ⇒ 这两个类名进 DOM 但样式表没有自己的规则（麦克风复用 .so-icon-button 与 .so-chat-composer__mic--active 之外无基础规则；
#      附件入口复用 .so-icon-button）。改这两个部件的样式时别去样式表找基础规则——它不存在。
#   CSS-only = (none) ⇒ 样式表里没有「写了但组件不再输出」的悬空类。
# ⚠️ 探针口径坑（本棒踩过）：只匹配单引号字面量会漏掉 JSX 的 className="…"，读数从 31 掉到 12；
#    也不得按整串匹配（"so-spinner so-attachment-card__spinner" 这种多类名字符串要先 split 空格）。

# A-20 一次性取本轮全部落码计数（评审/验收棒可直接对照本件 §3.10 与 §5.2）
node -e 'const fs=require("fs");const g=(f,re)=>((fs.readFileSync(f,"utf8").replace(/\r/g,"").match(re)||[]).length);
console.log("iconSlots", g("src/icon-registry.tsx",/^ {2}[A-Za-z0-9]+: /gm) - 0, "  // 见 A-4 的精确版");
console.log("localeKeys(见 A-3)"); console.log("cssSegments(见 A-14 / style-scope:381)");
console.log("oldAttachmentClassesInCSS", g("src/styles/styles.css",/so-chat-composer__attachment(?!s)/g));   // 0
console.log("accessClassesInCSS", g("src/styles/styles.css",/so-chat-composer__access/g));                     // 14 次出现 / 11 条规则行（:3507-3564 十条 + coarse :4043）+ reduced-motion 列表项 :4208
console.log("cardClassesInCSS", g("src/styles/styles.css",/so-attachment-card/g));                             // 24 次出现 / 16 条规则行（:3729-3841 十四条 + coarse :4134/:4138）+ reduced-motion 列表项 :4209'
# 上面三个数字是「出现次数」口径（一条规则里同一类名可出现两次，如组合选择器），段数请按 A-14 与 style-scope 的普查口径读。
```
