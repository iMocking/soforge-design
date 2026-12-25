> 验收对象：`D:\code\github\soforge-design` 工作树（未提交），起点 HEAD `4e734cd`；本轮期间 HEAD 变为 `df6c17f`（17:37:02，表格滚动链修复：`CHANGELOG.md` +20、`styles.css` +3/−1、新增 `src/table-scroll-chain.test.ts`）。`version` 仍 0.3.1，dirty 面 = 21 个已跟踪改动 + 6 个未跟踪外来文件（收口时未跟踪数增至 7，多出的那一个即本报告）。
> 被测文件 md5（终盘现读）：`src/components/SoChatComposer.tsx 32e8fb69928612abd8c28b8df539208a`／19,811 B、`src/components/SoAttachmentCard.tsx 17e8d84eeb4f2b4f14b87155147f043b`／6,074 B、`src/styles/styles.css fe774980e6e7613161e32686357cbd25`／90,832 B／4,220 换行、`src/locale.tsx e0aaa167da4f0ecdda19b4ccd8f33b2d`、`src/index.ts 9733b39bd00228c6b104b595ccc8a813`、`src/icon-registry.tsx 69add1461439ff03279088a03d6c16d2`、`playground/src/main.tsx 3b5716d72378d62c4469de3c30849dcb`。
> 三条受保护基线全程未动（终盘复测一致）：`src/components/SoWorktable.tsx 117e80eaa4e1d58e6166b1f83574e5ac`、`src/worktable.test.tsx e4c73c86f31a37878e82ba1d0be09a26`、`src/styles/tokens.css abc8d8a53607fef2d42b08ca819436b2`。
> `styles.css` 在本轮被外来写入两次（17:26:30 → 已入 `df6c17f`；17:36:21 → 仍未提交，相对我 17:31 的 `ae630518`／90,802 B 为 +30 B／0 行）；本报告所有 CSS 行锚与色值均在终盘 `fe774980` 上重读，浏览器腿执行窗口 17:05–17:48。
> 读数属当轮工作树、随后续施工即失效。
> 我只新增本文件；未改任何代码／测试／README／CHANGELOG／样式，未 `git add`／`commit`／`push`／`publish`，未改 `version`。全程未用 `git checkout --`；注入红证未做（见第八节欠账）。

# SoChatComposer 0.3.1 视觉验收 + 机检复算

> **发布态注记（0.4.0 发布轮所加，正文一字未改）**：本件是 **2026-12-25 那次工作树字节上的快照**，以下现状断言已被后续棒推翻——① 卡片 **96×64 宽幅**（`:22`／`:47`）：第 6 棒把默认改回 **64×64 方形**并做成 `mediaSize` 传参；② `styles.css:4138-4142` 的 ✕ 触控带 `inset: -12px`（`:36`）：现读该声明在 `styles.css:4201`，形制已是 `inset: -14px -28px -14px 0`；③ 本件所有 `styles.css:NNNN` 行锚随后续轮的注释与声明增删整体漂移（该轮的 coarse 段起 `:4029` 现读只剩一行 `}`，coarse 段现起 `:4072`；`:3731` 现读是 `min-width: 0;`）；④「注入红证未做」（`:140`）只对那一轮成立，收尾轮的五臂台账见下件。现读入口：`docs/test-report-attachment-0.4.0.md`、`docs/CHAT-COMPOSER-PLAN.md §11-10 / §11-11`。

## 一、判定

**有条件通过。**

三条用户诉求在真实浏览器（playwright-core + Chromium 1248，playground 真组件 + 页内 fixture 挂载）上都有落地证据，六道闸门在终盘三次全绿、无跳闸；缺陷集中在**与图一/图二的肉眼对照面**——工具条次序、缺省占位文案、选中高危行的色彩归属、默认皮肤的一处 AA 对比度不足——均为可一行改掉的样式／次序／文案项，不涉及接口形态或功能失效。施工方自陈欠做的「图一/图二肉眼对照」已由本棒补齐，据此新增三条缺陷（D-1、D-3 出自肉眼对照，D-4 出自无障碍色值复算）。

放行条件（建议按序）：D-1、D-2、D-3、D-4 修掉即可转「通过」；D-5～D-8 与施工方自行取舍；D-9～D-12 只需登记。

## 二、需求逐条

| 需求 | 结论 | 关键实测 |
| --- | --- | --- |
| 1 粘贴截图／附件／图片选择后在输入框中的展示方式，参考图一 | 达成，次序有偏差（D-1） | 卡片面 96×64 精确（六档皮肤 + 终盘复测），`object-fit: cover` 真裁切（自然 120×80 → 92×60，无留白），非图片走「扩展名 + 回形针」兜底且体积格式化正确（PDF 1.5 MB／ZIP 79 MB／FBX 23 MB／DAT 16 B），上传中 = 媒体 0.55 透明 + 转圈 + `aria-busy` + 「上传中」，失败 = 状态图标 `#ff8f8f`／`#991b1b` + 「上传失败」，坏 `src` 自动退回兜底卡（无破图字形） |
| 2 参照图二实现访问权限交互，且便于得到选择结果 | 达成，高危色归属／排版／对比度有偏差（D-3、D-4、D-5、D-6） | 菜单 `role=menu` `aria-label=访问权限`，3 个 `menuitemcheckbox` 带 `aria-checked`，每行「图标 + 标签 + 第二行描述」，行 188×50，`placement=top-start`（浮在触发器上方，与图二同向），选中行右侧 ✓ 存在（`svg.lucide-check.so-dropdown__check` 14×14），Esc 关闭、`aria-expanded` 跟随、Tab 可达触发器、ArrowDown×2 + Enter 选中；选择后触发器就地显示「图标 + 完全访问 + caret」并带 `data-access-mode=full`／`data-access-tone=danger`，另有 toast「访问权限已设为：完全访问」 |
| 3 修正发送按钮 icon：常态上箭头、语音输入时音浪、另有停止 | 达成 | 常态 `lucide-arrow-up`（2 path）；录音态 `lucide-audio-lines`（6 path）；busy 态 `lucide-square`（1 rect 18×18 rx2）；三态几何互不相同 ⇒ 不依赖颜色即可区分；16 px 实形截图 `action-1x-*.png`；`busy` 压过 `recording`（fixture `busy+recording` → square，麦克风 `aria-pressed=true` 且 disabled）；`busy` 无 `onStop` 时动作按钮 disabled；busy 期间 Enter 不能提交 |

拍板口径按约定不算缺陷：卡片 96×64 + cover、非图片走扩展名／回形针兜底、高危档沿用既有 `danger` 红（图二为橙，故「不是橙色」不登记）、麦克风独立按钮、`voiceMode` 缺省 `toggle`。

## 三、缺陷清单

1. **D-1（中）工具条次序与图一不符。** 实测 `.so-chat-composer__leading` 子项按 x 坐标：`so-button@x84 →（访问权限下拉）so-dropdown@x118 →（回形针）so-icon-button@x228`（`legH2 S0`）。图一是 `+ , 📎 , 🛡 完全访问▾`，即附件入口在权限选择器**之前**。源码 `src/components/SoChatComposer.tsx:553-555`（`{leading}{accessSelector}{attachEntry}`）。交换两行即可。
2. **D-2（中）缺省占位文案与新缺省交互自相矛盾。** `src/locale.tsx:179` zhCN `'长按鼠标说话 · / 查命令，@ 添加上下文'`、`:281` enUS `'Hold to talk · / commands, @ context'`，而 `SoChatComposer.tsx:540` 无条件取用该文案；`voiceMode` 缺省已是 `toggle`（独立麦克风按钮 `:395-410`），「长按」不再成立。双语均在真机读到（fixture `enUS` 用例 placeholder 实测为英文原句）。
3. **D-3（中）选中的高危行在菜单里丢掉危险色。** `src/styles/styles.css:686-690` 的 `.so-dropdown__item[aria-checked='true'] { color: var(--so-color-primary) }` 特异性 (0,2,0) 压过 `:719-721` 的 `.so-dropdown__item--danger` (0,1,0)。实测（选中「完全访问」后重开菜单）：nexus-dark 行色／图标／✓ = `rgb(0,240,255)`（primary `#00f0ff`），danger `#f87171` 未出现；daylight-light = `rgb(21,94,117)` vs danger `#991b1b`；ironcore-dark = `rgb(240,160,48)`——该档 primary 本身是琥珀，**恰好**与图二的橙一致，属巧合而非设计。图二要求选中行保持高危色。触发器侧不受影响（五档实测仍为红，见第 3 项读数）。
4. **D-4（中）默认皮肤暗档里，菜单描述行低于 AA 正文门槛。** 实测（背景链合成后按 WCAG 相对亮度式 `(L1+0.05)/(L2+0.05)` 计算，`legK`，五档 × 三行）：ironcore-dark 描述 `#8a8478` on 菜单底 `rgb(48,48,48)` = **3.552**；其余四档 4.616／5.317／4.969／5.470 均 ≥4.5。字号 10 px 属正文档，需 4.5:1。规则 `styles.css:704-709`（`.so-option__description, .so-dropdown__description`）在 `4e734cd` 即存在（base 副本 :701-706），本轮是首次把描述行推到使用者面上（访问权限选择器）；`src/contrast.test.ts:29-35` 的 `SEMANTIC_INKS` 不含 `--so-color-text-tertiary`，故既有闸门盖不到这一对。
5. **D-5（轻）高危行第二行描述永不变色。** `styles.css:704-709` 显式 `color: var(--so-color-text-tertiary)`，行色继承被切断；五档实测 descColor 恒为三级色（`rgb(138,132,120)`／`rgb(104,119,130)`／`rgb(136,136,187)`／`rgb(100,112,138)`／`rgb(91,107,124)`，均 10 px），而图二整行同色。
6. **D-6（轻）菜单标签未加粗。** `styles.css:698-702` 的 `.so-option__label, .so-dropdown__label` 只给 `flex/min-width`，无 `font-weight` ⇒ 五档实测 labelWeight 均 400；图二标签为粗体。D-5 与 D-6 两条规则与 SoSelect 共用（同选择器组），改动触共享面，需编码棒自行权衡。
7. **D-7（轻）✕ 触控带低于本仓自身约定。** `styles.css:4138-4142` `.so-attachment-card__remove::before { inset: -12px }` ⇒ 绝对定位伪元素按 padding box 计算：20 px 按钮 − 2 px 边框 = 16 px，加 2×12 ⇒ 实测 `::before` 为 **40×40**（`getComputedStyle` 读数，`legD G1`；边框 1 px 皮肤 42）。同块 `:4127-4131` 的 `.so-tag__close::before, .so-control__clear::before { inset: -14px }` 作用在 16 px／无边框的按钮上 ⇒ 44×44。
8. **D-8（观察）同一名承担两个动作。** `SoChatComposer.tsx:342`（busy → 中断生成）与 `:374`（recording → 停止录音）都用 `strings.chatStop`（zh「停止」／en「Stop」）；形状不同（square vs audio-lines）但读屏名相同。
9. **D-9（观察）计数文案落后。** `README.md:627`「43 component modules in total … the other 42」vs 实测 `./components/*` 子路径 **44**（`package.json` 现读、`bundle:check` 44/44、pack 44）；`playground/src/main.tsx:299` 徽标 `COMPONENTS 43` vs pack 报的 **45** 个导出组件。
10. **D-10（观察）CHANGELOG 的基线数不可复现。** `CHANGELOG.md` 称 reduced-motion「from 25 to 26」；三态实测：`4e734cd` = 24、`df6c17f` = 24、终盘工作树 = 26（新增 `.so-chat-composer__access-caret`／`.so-attachment-card__remove`／`.so-worktable__resizer::after`，删除 `.so-chat-composer__attachment-remove`）。「25」只存在于中间脏树。
11. **D-11（未结）每次页面加载稳定 1 条 console 404**，URL 未定位：`page.on('response')` 的 4xx 监听与 favicon 监听均回空，故无法归因，不作缺陷定性。
12. **D-12（环境，非缺陷）pack 字节是移动数。** 声明 849,211 B → 我 17:01 实测 849,259 B → 终盘 851,038 B；差异由 17:26:30／17:36:21 两次 `styles.css` 外来写入解释，文件数与导出数三读一致（174 文件／45 组件／73 运行期导出／44 子路径）。

## 四、七项实测读数

### 1 附件卡 vs 图一（六档皮肤 × 明暗）

- 卡片面：`96x64` 精确命中，ironcore／nexus／daylight × dark／light 六格全一致（`legA`），终盘复测仍 `96x64`（`legI T3`）。截图 `cards-ironcore-dark.png`、`cards-ironcore-light.png`、`cards-nexus-dark.png`、`cards-nexus-light.png`、`cards-daylight-light.png`、`cards-final-bytes.png`。
- cover 真裁切：自然 160×96 → 渲染 92×60；自然 120×80 → 92×60；`object-fit: cover`，无 letterbox、无破图。
- 兜底：非图片走扩展名 + 回形针，体积格式化 `PDF 1.5 MB`／`ZIP 79 MB`／`FBX 23 MB`／`DAT 16 B`／`TXT 15 B`；`src` 指向不存在文件时退回兜底卡（卡内已无 `<img>`）。
- 状态：uploading = 媒体 opacity 0.55 + spinner + `aria-busy` + 「上传中」；error = 状态图标色 `#ff8f8f`（暗）／`#991b1b`（亮）+ 「上传失败」，卡框同色描边（见 `cards-ironcore-dark.png` 第三格）。
- ✕：桌面 20×20、`opacity 0`，hover／focus-within → `1`；`aria-label="移除 <name>"`；点击后卡消失且焦点回到 textarea；键盘 Shift+Tab 可达，Enter 即移除（`legG R1/R2`：t=0/150/400 ms 采样 opacity `0/1/1`，`:focus-visible` 为真，环为 `2px`）。
- 窄屏／触控：`@media (pointer: coarse), (max-width: 640px)`（`styles.css:4029`）下 ✕ 常驻可见，`::before` 撑出 40×40 命中带（`cards-narrow-600-remove-always.png`）；纯 coarse 上下文同样生效。差 4 px 见 D-7。

### 2 三态图标 vs 需求 3

- 常态 `lucide-arrow-up`（2 path：`m5 12 7-7 7 7` + `M12 19V5`），16×16 装在 34×34 按钮内；空值时 disabled。
- 录音 `lucide-audio-lines`（6 path），`aria-label` 转为「停止」；busy `lucide-square`（1 rect 18×18 rx2），`aria-label` 亦「停止」（D-8）。
- 优先级实测（fixture）：`busy+recording` → square，且麦克风 `aria-pressed=true`／`disabled=true`；`busy` 无 `onStop` → 动作按钮 `disabled=true`；`voiceMode="hold"` 且空值 → 动作按钮为 audio-lines、`aria-pressed=false`、无独立麦克风。
- Enter 在 busy 期间不提交：textarea 聚焦、输入「第二次」→ Enter 后值未变、toast 数 3→3、按钮仍为停止／square；busy 结束后同键提交成功（「已发送：第二次」，值清空）——同臂对照成立。
- 1× 实形：`action-1x-normal.png`、`action-1x-filled.png`、`action-1x-recording.png`、`action-1x-busy.png`；2× 版 `action-1-normal-arrowup.png`、`action-2-recording-audiolines.png`、`action-3-busy-stop.png`。三态几何互异 ⇒ 非色通道满足。

### 3 访问权限选择器 vs 图二

- 结构：3 行 `menuitemcheckbox`，每行「图标 + 标签 + 第二行描述」，行 188×50，菜单 202×173（未选中态）／224×173（选中态），`divider:true` 渲染为 `role=separator` 的独立子节点，浮层在触发器上方。
- 选中指示：✓ 存在（撤回首轮「缺 ✓」的误判，见第七节）。`styles.css:1154-1156` 把选中行 ✓ 定为 `--so-color-primary`。
- 键盘：Tab 到触发器 → Enter/Space 展开 → ArrowDown×2 到高危行 → Enter 选中 → Esc 收起；`aria-expanded` 与实际一致。
- 结果可得性：触发器就地显示「图标 + 完全访问 + caret」，`data-access-mode=full`、`data-access-tone=danger`，并弹 toast；caret 在 `aria-expanded='true'` 时旋转（`styles.css:3564` 一带）。
- 红色显著性与对比度（背景链合成后按 WCAG 亮度式算，`legC`+`legK`）：触发器 ironcore 暗档 **5.142**、亮档 **7.428**；菜单内三行的标签比 ironcore-dark = 选中行 6.144／普通行 8.582／高危行 6.019，nexus-dark = 12.609／13.766／6.421，其余三档标签最低 6.851 —— 标签全部 ≥4.5。描述行五档 = 3.552／4.616／5.317／4.969／5.470，**仅 ironcore-dark 不过线**（D-4）。五档实测触发器／行色 `#ff8f8f`／`#991b1b`／`#f87171`／`#991b1b`／`#991b1b`。非色通道：`data-access-tone` + 文字标签 + 盾牌图标，成立。
- 偏差：D-3（选中行变 primary 色）、D-5（描述不变色）、D-6（标签不加粗）、D-4（描述对比度）。截图 `access-menu-ironcore-dark.png`、`access-menu-danger-selected.png`、`access-menu-danger-checked-nexus-dark.png`、`access-menu-danger-checked-daylight-light.png`、`composer-danger-*.png`（5 档）。

### 4 粘贴与回形针两通道

- 粘贴：合成 `ClipboardEvent`（真 `DataTransfer`，2 个 File）→ 处理器收到 2 个、`defaultPrevented=true`、toast「已粘贴 2 个文件」⇒ `origin='paste'`；两张卡出现在输入框**上方**（`rowRect.bottom 502 ≤ fieldTop 510`）；图卡 blob 自然 160×96 → 92×60 cover，txt 卡走兜底（`attachments-in-composer-paste.png`）。
- 回形针：点击触发 `filechooser`，`chooser.isMultiple() === true`；提交 2 个文件 → toast「已选择 2 个文件」⇒ `origin='picker'`；**重复选同一批文件仍新增 2 张**（`SoChatComposer.tsx:318` 的 `value=''` 复位生效）。
- 纯文本粘贴：`defaultPrevented=false`、0 文件 ⇒ 不劫持文本粘贴。
- 无 `onAddFiles` 时：`defaultPrevented=false`、无附件入口、无 file input（fixture `paste-no-handler`）。
- `attach={false}` → 无入口；`renderAttachment` → 1 个自定义节点、0 张内置卡；无 `onRemoveAttachment` → 无 ✕ 也无预览。

### 5 无障碍与文案

- 隐藏 file input：`aria-hidden=true` + `tabindex=-1` + `display:none`（`styles.css:3501`）。
- 麦克风 `aria-pressed` 随状态；实读到的名字：添加附件／语音输入／发送／停止／访问权限／移除 <name>。
- enUS（fixture 内 `LocaleProvider`）：`Access`／`Add attachment`／`Voice input`／`Send`／`Stop`，附件行 `aria-label="Attachments"`，placeholder 为英文原句；无 tier 时触发器显示 `Access`。
- 口径限制：playwright-core 无 `page.accessibility`，故用 Tab／Shift+Tab 走查 + 属性快照替代，未做 AT 真机验证。

### 6 六道闸门（退出码单取，命令本身不接管道）

| 闸门 | 17:00 pass1 | 17:31 pass2 | 17:39 pass3（终盘） |
| --- | --- | --- | --- |
| `typecheck` | 0 | 0 | 0 |
| `typecheck:playground` | 0 | 0 | 0 |
| `test` | 0（40 文件／559 用例） | 0（41／561） | 0（41／561） |
| `build` | 0 | 0 | 0 |
| `bundle:check` | 0 | 0 | 0 |
| `pack:check --skip-registry`（`ALLOW_DIRTY=1`） | 0 | 0 | 0 |

pass3 前后 `styles.css` md5 与 `git rev-parse HEAD` 均未变（`fe774980…`／`df6c17f`）⇒ 该轮读数对应单一树态。`bundle:check`：`subpaths 44/44`、单组件预算 12,000 B 通过、`vite.all 263,553 B`。`pack:check`：174 文件／851,038 B／45 组件／73 运行期导出／44 子路径／barrel 4,188 B of 278,581 B。

### 6b 删掉 dist 再跑 style-scope

`rm -rf dist` 后 `npx vitest run src/style-scope.test.ts` → **rc=0，1 文件／7 用例全绿**（`logs/gate-style-scope-nodist.log`）。⇒ 本批新增的 46 个选择器段（我的解析器现算：4e734cd 727 → df6c17f 727 → 工作树 773）是由 **SRC 读盘臂**锁住的，DIST 臂缺失时静默跳过（r6 已登记的 skip-guard，本轮复现）。随后 `npm run build` 重建，`dist/index.js` md5 与删前一致（`8bf97ef2…`），`dist/styles.css` 与源文件逐字节相同（均 `fe774980…`）；17:28 那次 `DIST-DRIFT` 由 17:26:30 的外来写入解释，非构建不确定性。

### 7 `playground/src/playground.css` 的 −13 行

删除的是 `.playground__attachment-preview` 规则块。真机 DOM 普查（8 个 section，含「AI 会话与工作区」「移动触控」）：类名精确命中 0、子串命中 0；全仓源码引用 0 ⇒ 死 CSS 清理，不是回归。整页截图 `playground-fullpage-ironcore-dark.png`、`playground-fullpage-daylight-light.png` 留档。

## 五、施工方报值 vs 我的实测值

| 报值 | 我的实测（终盘） | 结论 |
| --- | --- | --- |
| 测试 40 文件／559 用例 | 17:00 40／559；17:31 与 17:39 41／561 | 一致；增量属外来 `table-scroll-chain.test.ts`（+2 用例） |
| 图标槽 30（新增 mic／paperclip／stop） | 30；HEAD 27；新增集正是这三个 | 一致 |
| locale 顶层键 80（zhCN／enUS） | zhCN 80／enUS 80／接口 80，双向差集为空，HEAD zhCN 73 | 一致 |
| 导出组件 45 | pack 45 | 一致 |
| 子路径 44 | `package.json` `./components/*` 44；bundle 44/44；pack 44 | 一致 |
| pack 174 文件／849,211 B／73 运行期导出 | 174 ✓／73 ✓；字节 849,259（17:01）→ 851,038（终盘） | 结构一致，字节为移动数（D-12） |
| style-scope 普查 773／765／32／9／0 | 我的解析器 773／765 复现；32／9／0 由测试内字面断言 + `npm test` 终盘 rc=0 成立（我的解析器对 `:where`/`:is` 处理不同，不作对照） | 一致 |
| part-dom `declaredTotal` 55 | `src/part-dom-census.test.tsx:127` 字面断言 55，终盘 rc=0 | 一致（非另算） |
| ssr `covered.size` 46 | `src/ssr.test.tsx:227` 字面断言 46；我另解析 smokeCases 得 46 个名称且全部存在于 `src/index.ts` | 一致 |
| `styles.css` 4,219 行／90,514 B | 4,220 换行／90,832 B（LF；`dist/styles.css` 同字节） | 报值过期（两次外来写入） |
| `SoChatComposer.tsx` 570 行 | 569 换行（`wc -l`）／19,811 B；570 = `split('\n').length` 的尾部空元素 | 口径差，非缺陷 |
| `outline-offset` 声明 12 | 12（HEAD 亦 12） | 一致 |
| reduced-motion 选择器 25 → 26 | 4e734cd 24／df6c17f 24／终盘 26 | 「26」✓，「25」不可复现（D-10） |
| 「图一/图二的肉眼对照没做」 | 已由本棒补齐 | 据此新增 D-1、D-3、D-4 |

## 六、截图与日志

截图 50 张（仓外，本轮约定目录）：`D:\tmp\so-chat\r2\shots\`，按前缀分组：`cards-*`（8）、`composer-*`（13）、`access-menu-*`（11）、`access-trigger-*`（3）、`action-*`（8）、`card-*`（2）、`attachments-*`（2）、`mic-active.png`（1）、`playground-fullpage-*`（2）（组内计数现读，相加 = 50）。机检日志与页内读数：`D:\tmp\so-chat\r2\logs\*.jsonl`、`gate*.log`、`gates-rc{,2,3}.txt`、`dist-{before,after}.txt`；探针脚本 `D:\tmp\so-chat\r2\leg{A..K}.cjs`、`count1.cjs`、`census3.cjs`、`anchors.cjs`。截图未入库（本轮要求仓外落盘），故正文按文件名引用。

## 七、撤回与更正（对本棒早先读数的自我推翻）

1. 撤回「选中行缺 ✓」：首轮 `A1-item-structure` 报出的 `so-dropdown__body`／`so-dropdown__title` 等类名在仓内 0 命中，该次回显不可信；按 outerHTML 逐字重读（`Q1`）确认 ✓ 存在。该轮相关字段一律不作引用。
2. 撤回「键盘聚焦的 ✕ 不可见」：`Q3` 读到 `opacity 0` 是过渡未落定；`R1` 按 t=0/150/400 ms 采样得 `0/1/1`（transition 0.12 s），✕ 确实显现且带环。
3. 撤回首轮高危色对比度读数：`color(srgb …)` 分量被当成 0-255 解析，得出 9.53 的假值；换「背景链合成为不透明底」的重算后得触发器 5.142（暗）／7.428（亮）。
4. 撤回首轮引用的三个对比度读数（6.081／5.095／8.89）：在 `logs/*.jsonl` 全量检索 0 命中，属无件读数，已换成 `legK` 现测集重算。**换数后结论反转**——描述行在 ironcore-dark 只有 3.552:1，据此新增 D-4。
5. 撤回首轮「busy 时 Enter 仍能提交」：那次键击落在仍持有焦点的 Stop 按钮上（触发「已中断生成」）；改为 textarea 聚焦后重做（`C2`/`C3`），结论是 Enter 被正确拦住。

## 八、未证与欠账

- **注入红证未做**：本轮靶是「肉眼对照 + 机检复算」，未对本批新锁做反向注入；`style-scope`／`part-dom`／`ssr` 的字面断言灵敏度沿用 r6 结论，未在本树重咬。
- **AT 真机未做**：playwright-core 无 `page.accessibility`，读屏行为以属性与 Tab 走查替代。
- **合成粘贴的插入侧**：文本粘贴的「实际插入」无法从合成事件观测，只证明了不被劫持（`defaultPrevented=false`、0 文件）。
- **D-11 的 404** 未定位到 URL。
- **浏览器腿与终盘 CSS 的时间交叠**：腿 A–H 在 17:05–17:36 执行，`styles.css` 在 17:36:21 又动过一次；腿 I/J/K（17:40、17:41、17:48）已是终盘字节上的复测（卡片 96×64／cover 92×60／✕ 20×20、以及 ironcore-dark／nexus-dark／daylight-light 三档的选中态菜单色值），本报告引用的 CSS 行锚也全部在终盘重读。未覆盖的是六档皮肤截图的像素本身（`cards-*`／`composer-*` 对应 17:16 的字节）。
- **HEAD 与脏树的双重移动**：`df6c17f` 在 17:37:02 提交了我读数期间的外来改动，本报告的头信息以「工作树 + 两个 HEAD」双坐标表述，避免被后续施工误读为单一提交态。
