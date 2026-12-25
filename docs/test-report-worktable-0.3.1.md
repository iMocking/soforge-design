<!-- 来源声明：本文件正文由仓外快照 `D:/tmp/so-worktable/r6/test-report6.md`（30950 B / 229 行 / md5 `0da2317de00020b79930fb0c2f0432c5`）逐字 cp 而来，只在本行之下追加，未改写正文。
     文中所有 md5、行号、字节数、帧号都是 **2026-12-25 那次工作树**（HEAD `4e734cd` + 未提交改动）的读数，随后续施工即失效——以重新运行为准，不要当现状。
     取证脚本与日志留在仓外：`D:/tmp/so-worktable/r6/`（`gates2.sh`、`rb6[a-g].cjs`、`inject.cjs`、`logs/*.jsonl`、`backup/*.b6`）。
     本轮未 commit / push / publish，未改 version，未改 src / README.md / CHANGELOG.md。
     本报告不写进 `docs/test-report.md`：那个文件的标题自限「0.1.0 §1–§8 / 0.2.0 §9」，0.3.0 另立了 `docs/test-report-0.3.0.md`，本轮按同一惯例单列文件。 -->

# SoWorktable 收尾轮聚焦复验报告（r6）

> **发布态注记（0.4.0 发布轮所加，正文一字未改）**：本件是 **2026-12-25 那次工作树字节上的快照**，凡引用 `styles.css:NNNN` 处（如 `:3719-3723`、`:4037`、`:3857-3870`、`:4062`）现读已漂——实测现盘 `:4037` 是 `padding: 24px 16px;`、`:3857` 是附件卡 `__remove` 的 `right: -6px`。本件的网格／sash 形制结论未被推翻，只登记锚点落差。现读入口：`docs/test-report-attachment-0.4.0.md`、`docs/CHAT-COMPOSER-PLAN.md §11-10 / §11-11`。

- 仓库 / 版本 / 提交：`D:\code\github\soforge-design`，`soforge-design 0.3.1`，`HEAD = 4e734cd`（工作树含本批未提交改动）
- 本轮性质：聚焦复验（只读 + 可还原注入红证），不是全量重跑
- 我未写任何仓库文件；全部脚本、快照、日志在 `D:/tmp/so-worktable/r6/`
- 开工现读的三份基线（与工单给出的基线逐字节相符 ⇒ 无迟到写）：

| 文件 | md5 | 行数 | 工单基线 |
| --- | --- | --- | --- |
| `src/components/SoWorktable.tsx` | `b7b96cbf9d07f75b234dbb80efec39fc` | 346 | 相符 |
| `src/styles/styles.css` | `9c24f120d779f1e2d4cee6957f1b9254` | 4067 | 相符 |
| `src/worktable.test.tsx` | `d2e6e8e8c194567433ffc749e4328e2a` | 870 | 相符 |

（`SoWorktable.tsx` / `worktable.test.tsx` 在 `git status` 里是 `??` 新文件，`styles.css` 是 ` M`。）

## 判定

**有条件通过。**

- 上一轮的阻断项 **D-1 已在真机销掉**：容器收窄在同一次观测里回收宽度，无需再拖一次。C-3、N-6、陈旧闭包、受控契约四项也全部真机复核通过。
- 六道闸门在最终树全绿（rc 逐条落盘），成员自报的 6 组数字我全部独立复算吻合。
- 条件（都不阻断发布，但要落编码棒）：**D-4 行为残留 + D-5 文档过度断言**是同一条缺陷的两面——回收挂在「观测」上而不是挂在「边界」上，只改 `maxAsideWidth` / `minAsideWidth` 而不改容器时，非受控的 `aria-valuenow` 会落到 `[min,max]` 之外，而 README / CHANGELOG 写的是「never」。另有 E-1 / E-2 两条健壮性观察项（非本批引入、非回归）。

真机环境：Chromium 1248（`ms-playwright/chromium-1248`）经 playwright-core 1.66.1；探针页用仓库自己的 `dist/index.js` + `dist/styles.css`（esbuild 打包，react/react-dom 别名钉在仓库 `node_modules`，避免双份 React）。

## 六项验收逐条结论

### 1. D-1：容器收窄的即时回收（真机）— 通过

`logs/rb6a.jsonl`，fixture `f1`（wrapper 560 / default 480 / min 180 / max 480）与 `f1b`（760 / 480）：

| 读数 | 值 |
| --- | --- |
| `1a.dragToBound.after` | `varW 352px · now 352 · max 352 · main 200`（拖到上界后停住） |
| `1a.afterShrink400`（只收窄，不再拖） | `varW 192px · now 192 · max 192 · main 200` |
| `1a.report.changes` | `[352, 192]`（回调按新上界收敛，未越界） |
| `1a.backTo560` | `varW 192px · now 192 · max 352`（放大容器不自动回胀，符合「回收只降不升」） |
| `2.afterShrink400`（受控 f3） | 见第 2 项 |
| `B1.mountAttrLog`（挂载期属性账本） | `aria-valuemax 480→352` 与 `aria-valuenow 480→352` 同帧（`f:2`）落地 |

- 上一轮的失败形制（挂载后 `main` 只有 72px 且要等下一次交互）已不复现：`defaultAsideWidth=480` 在 560 容器里的**首个采样帧**是 `480px/now480/max480/main72`，**次帧**即 `352px/now352/max352/main200`，全程零交互（`B1.ledgerHeads.f1`）。同形制的还有 `f2`、`f6`；`f1b`(760)、`f4`(900) 首帧即在上界内、无回跳；`f7`(300)、`f9`(300) 只有 `aria-valuemax` 从 480 修正到 352/356 而宽度不动。
- 采样时序（两条读数不该被读成矛盾）：逐帧采样器在 document-start 注册 rAF，跑在**本帧 style/layout 之前**（一次 `getComputedStyle` 强制同步重算），读到的是「本帧开始时 DOM 上生效的样式」；`B1.mountAttrLog` 的属性变更走 `MutationObserver`（微任务，React commit 之后）。两者给出的 `f` 相同 ⇒ 回收落在同一帧内、该帧绘制之前，所以**旧宽度是否真被绘制过一帧，我的原语判不了**（见欠账 5），能判的是：账本里旧值只持续一个采样帧，且从不错到越界方向。
- 旧值在采样账本里只出现一帧：`1c.staleFrames = {count:1, first:f524, settleFrame:525}`（收窄后 f524 仍读 `varW 480px / main 0`，f525 已是 `192 / 200`）；`1c.denseRows` 给出完整帧序列。
- 挂载账本越界扫描：`B1.invariantScan = {count:0, total:15}` —— 该扫描按构造排除受控的 `f3`（受控面的越界另有专测，见第 2 项），其余 15 行里没有任何一帧 `aria-valuenow > aria-valuemax`。
- `main ≥ 200`：收窄后 `mainW 200`（`1a.afterShrink400`）、520 容器 + max 300 时 `mainW 212`（`3.staleClosureArm`）；唯一低于 200 的读数出现在旧宽度那一帧（0 / 72），见 E-3 与欠账 5。

### 2. 受控契约的新文案 — 通过（实测，非推断）

- 真机（`f3`：`asideWidth=480` 受控 + 容器 560→400）：`2.afterShrink400 = {varW "480px", now "480", max "192", changes [352]}` —— 值仍是 480、`changes` 里**没有收窄带来的新回调**；同一 fixture 的 `changes:[352]` 来自我按 `End` 键的对照腿（`2.controlAfterEndKey`），证明受控模式下回调通道本身是活的 ⇒ 「静默」是真静默。
- 对照：`utils.ts:226` 的 `onChange?.(resolvedValue)` 在受控与非受控两条路上都会调用（`if (!controlled)` 只挡状态写入，:219），所以 `:146` 的守卫是这条契约唯一的强制点 —— 注入 I2 摘掉守卫后红在「leaves a controlled width alone …and stays quiet」，见台账。
- 闸门面：`src/worktable.test.tsx:359` 同一条锁在 jsdom 侧成立（51 tests 全绿）。
- 文案：`README.md:216` 末句「A *controlled* `asideWidth` is not reclaimed by a shrink and no `onAsideWidthChange` fires for one — the value belongs to the caller.」与 `CHANGELOG.md:48-49`「A caller-supplied `asideWidth` is never clamped and is never reclaimed by a shrink (no notification is sent for one)」都与实测一致（受控值不回收、不发通知；代价是 `now 480 > max 192` 的可见越界，属该契约的明示意图，不算缺陷）。

### 3. 陈旧闭包修复 — 通过（我自己换原语重现，未依赖用例名）

工单点名「上一棒第一版 G3 锁是死的」。我按「读数必须能分流两种实现」重做了腿（先前 `3.*` 那几条只改 prop 与容器、宽度已是 300，两种闭包给出同一个数，不构成判别——见下面的 `rb6g`）：

- 只改 `maxAsideWidth` 480→300（容器不动）：`3.afterMax480to300 = {max "300"}` 立刻跟随，无需再拖（`3.beforeMaxChange.max "480"`）。注意这条**不能**判别闭包（`aria-valuemax` 由当轮 render 用当前 prop 算出，与观测回调无关），所以它只登记为「属性跟随」，判别交给下面的 `G3`。
- 拖一次：`3.dragCeilingAfterMaxChange = {varW 300px, now 300, max 300}` —— 拖拽路径也用上界当前值（与 `3.staleClosureArm` 的 300/212 同读）。
- 反向 300→480：`3.backTo480 = {now 300, max 480}`（不无端放大宽度）。
- **能分流的两条腿**（`logs/rb6g.jsonl`，f4：容器 900 / default 340 / min 180 / max 480）：先只改 `maxAsideWidth` 480→300（`G2 {varW 340px, now 340, max 300}`，容器不动 ⇒ 宽度不动，即 D-4），再把容器 900→520。此时 ceiling = 520 − 8 − 200 = 312：闭包若已过期（仍按挂载那帧的 max 480）上界会是 `min(480,312)=312` ⇒ 宽度 312 / `main` 200；闭包若是当前值（max 300）上界是 `min(300,312)=300` ⇒ 宽度 300 / `main` 212。实测 `G3 = {varW "300px", now "300", max "300", mainW 212, changes [300]}` ⇒ 观测回调走的是 render 期刷新的 `measureRef.current()`（`:128` 声明、`:148` 刷新、`:161` 调用）。
- 反方向：`G4.maxBackTo480 {max "312"}`（属性立刻跟随当前 prop + ceiling，宽度无端不动）；`G5.shrinkTo480 {varW "272px", max "272", mainW 200}`（ceiling 272 < max 480，即时回收并回调 `changes [300,272]`）。两腿 `errors: 0`。
- 红证：注入 I5 把 `:161` 换成 `measure()` ⇒ 恰好 1 红，红在「recomputes the ceiling with the current bounds, not the mount render's」，即该锁现在是活的。

### 4. N-6 真实路径 — 通过

| 腿 | 读数 |
| --- | --- |
| 捕获成功 + 在 sash 外松手 | `4a.pressedOutsideMove {resizing true, userSelect none}` → `4a.movedAwayStillDown {resizing true}` → `4a.releasedOutside {resizing false, varW 300px, changes [352,192,200,207,215,222,235,248,261,274,287,300]}` |
| 捕获不可用的宿主（`Element.prototype.setPointerCapture = undefined`） | `B4.protoTypes ["undefined","undefined"]`；`B4.movedOutsideStillDown {resizing true}` → `B4.releasedOutside {resizing false, now 352}` —— 靠 `:255` 的 window `pointerup` 收尾 |
| `pointercancel`（window 广播） | `4b.beforeCancel {resizing true}` → `4b.afterWindowCancel {resizing false, userSelect auto}` → `4b.afterStrayUp {resizing false}`（迟到的 up 不误触发） |
| 触摸取消（CDP `Input.dispatchTouchEvent` touchCancel） | `B5.afterTouchCancel {resizing false, userSelect auto, varW 352px}` |
| 拖拽中卸载（跨任务） | `4c.unmountMidDrag {beforeUnmount.changes [320,340,352], unmountFrame 1892, after.changes [320,340,352], gone true}`；`C3.trustedUnmountMidDrag` 鼠标可信拖拽版 `frames [163,164]`，卸载后（frame 315 读数）无新增，`errors: []` |
| 控制台/页面错误 | `Z.pageErrors {count:1}`、`C1/C2` 各 1 条，均为我探针页的 favicon 404（`logs/rb6*.jsonl` 原文可见），无组件抛错、无 pending-rAF 相关告警 |

### 5. C-3 渲染面 + F-7 + F-3 复证 — 通过

- `--no-aside` 无侧栏（`f5`，700 容器）：`5.noAsideFace = {classes "so-worktable so-worktable--no-aside", areas '"header" "main"', cols "700px", trackCount 1, hasSash false}`，子节点 `header`(HEADER, area=header) 与 `main`(DIV, area=main) 各占一行 —— 轨道数与区域列数同步，无被丢的列名（`styles.css:3719-3723`）。
- 全局面：`5.otherFaces` `f1 '"header header" "aside main"' / cols 192px 360px`、`f9` 同形制 + `gap 4px`。
- F-7 粗指针命中带：`B5.coarseTouch {coarse true, bandW 44, sashStyleW 44px, right -22px, boundary 352, sashCenter 352, delta 0, lineWidth 1px}`；另一条分支 `(max-width: 640px)`（600 视口）`B6.coarseByWidth {f1/f6 bandW 44, delta 0, afterWidth 1px, afterLeft 21px}`；细指针默认档 `B2.f4.before {sashW 8px, afterLeft 3px}` —— 8px 带、1px 线居中（`delta 0`）在两条媒体分支下都成立。
- F-3 单一 `<main>`：`F.landmarks.at1280 {docMains 1, mainTags ["host"], regionTag "DIV", regionRole null}`（探针页自己写了宿主 `<main>`，组件的 main 区仍是无 role 的 `<div>`）；`at430` 同读数。
- 顺带复证「rail 只在纵轴滚」：`asideOverflowX hidden`、`asideScrollH 900 / clientH 149`、`asideHasHScroll false`、`docScrollX 0`。
- 长内容把 sash 顶出滚动区（上一轮登记的欠账）：`5c.tallRail {before sashTop 883 / sashLeft 348, after(滚动 400px) sashTop 883 / sashLeft 348, boundary 352, sashCenter 352, delta 0, bandW 8, overflowX hidden}` —— 滚动后 sash 仍钉在边界，`delta 0`。

### 6. 六道闸门 + 独立复算 — 通过

见下节 rc 表；数字复算：39 文件 / 526 用例、171 文件 / 807,994 B / 44 组件 / 72 运行时导出 / 43 子路径、`dist/styles.css` 86,709 B 与 `src/styles/styles.css` **逐字节相同**（`a.equals(b) === true`）、子路径 43/43 解析通过、单组件预算 12000 B 内。

## 缺陷清单

### D-4（行为，中）只改边界不改容器时，非受控宽度留在 `[min,max]` 之外

- 位置：`src/components/SoWorktable.tsx:140-148`（回收只在 `measure()` 里，而 `measure()` 只由 `ResizeObserver` 与首帧观测触发；`:158-165` 的 effect 依赖是 `[resizable, hasMain]`，不含边界 props）
- 真机读数：`3.afterMax480to300 = {now "340", max "300"}`（容器 900 不动）；`B2.afterMin180to400 = {now "340", min "400"}`
- 自愈路径（证明是「过期」不是「永久破」）：`3.dragCeilingAfterMaxChange {now 300}` 拖一次即回范；`B2.afterOneKeyStep {varW 400px, now 400}` 一个方向键即回范
- 布局无损害：两例 `mainW` 均保持 552（≥ 200），`varW` 未越出列约束
- 测试面缺口：`src/worktable.test.tsx:377` 那条同时改 prop **和**容器，因此 bounds-only 这条形制没有任何锁
- 复现：`node D:/tmp/so-worktable/r6/rb6g.cjs`（`G2` 即 bounds-only：`now 340 > max 300`）与 `rb6b.cjs`（`B2.*` 腿：`now 340 < min 400`）；前提是探针页与静态服务在跑（`build.cjs` / `serve.cjs 5311`）
- 修法（供编码棒取舍）：给回收加一条「边界 props 变化即重钳」的 effect（把 `upperBound` 的入参纳入 `:146` 那次 `setWidth` 的钳制集），或把 `aria-valuenow` 的写出改为始终过一遍 `clampAside(..., upperBound())`

### D-5（文档，中）「`aria-valuenow` never 越界」是绝对句，被 D-4 证假

- `README.md:216`：「…the fresh ceiling re-clamps an uncontrolled width inside the same observation, so `aria-valuenow` **never** sits above `aria-valuemax`」
- `CHANGELOG.md:44-46`（`never outruns` 落在 :46）：「…**never** outruns `aria-valuemax`」
- 实测：`3.afterMax480to300` `now 340 > max 300`（非受控）；该句的触发面只写「容器收窄」，但「never」是绝对量词，bounds-only 形制直接把它证假
- 该句的成因说明本身是对的（组件注释 `SoWorktable.tsx:136-138` 恰好描述了「只写 ceiling 会留下 `now > max`」这一形制），只是回收的触发面比文案窄
- 修法：要么按 D-4 修行为，要么把句子限定为「容器收窄时（以及下一次交互）」；两处须同步（覆盖面同一词面）

### E-1（健壮性，低）`setPointerCapture` 无活动指针时会抛，且抛出点在 `focus()` / `setDragging(true)` 之前

- 位置：`src/components/SoWorktable.tsx:219-225`（守卫只查 `event.pointerId !== undefined` 与 `typeof resizer.setPointerCapture === 'function'`，没查指针是否活动，也没有 try/catch）
- 真机读数：`B3.sameTask` 里我用 `Object.defineProperty(e,'pointerId',{value:3})` 伪造了一个非活动 id ⇒ 页面抛 `Failed to execute 'setPointerCapture' on 'Element': No active pointer with the given id is found.`，同帧 `data-resizing` 未出现、宽度未提交（即 `:224` 的 `resizer.focus()` 与 `:225` 的 `setDragging(true)` 被跳过）
- 可信输入路径（`page.mouse` / CDP touch）不复现，故非用户主链缺陷；但一次异常就丢掉整个拖拽会话且无降级
- 修法：`:219-220` 包一层 try/catch（或先 `hasPointerCapture`/`resizer.setPointerCapture` 失败即继续），把 focus 与 dragging 移到捕获尝试之外

### E-2（健壮性，低）同一任务内「起手 + 排队 + 卸载」会让排队的 commit 落在卸载之后

- 位置：`src/components/SoWorktable.tsx:252-266`（`cancelAnimationFrame` 的清理挂在 `[dragging]` effect 上；若 `dragging` 从未被 React 提交，该清理从未安装）
- 真机读数：`C1.sameTaskUnmountNoCap` —— 卸载在 `frame 136`（`same.frame 136, changes []`），而 `onChange` 的 `240` 落在 `frame 137`（`after.frames [137]`）；`B3.sameTaskUnmount` 同形制（`queued []` → `after.changes [350]`）
- 对照臂：`C3.trustedUnmountMidDrag`（卸载在独立任务、dragging 已提交）`frames [163,164]` 之后无新增；`4c.unmountMidDrag` 亦无新增 ⇒ 条件是「同任务」，不是「拖拽中卸载」本身
- 后果：宿主可能在组件已消失后收到一次宽度回调；无异常抛出，控制台无告警（`C1.errors` 只有我探针页的 favicon 404）
- 修法：把 rAF 取消也挂到组件自身的卸载清理上（与 `[dragging]` 无关的一条），或在 `commit()` 里加 `mountedRef` 门

### E-3（措辞精度，低）「takes the width back on the spot」只到「同一帧内属性已改」，不含绘制层保证

- 读数：收窄那一采样帧 `f524 varW 480px / main 0`，挂载那一采样帧 `f2 varW 480px / main 72`，均在次帧归位（`1c.staleFrames.count 1`）；采样器读在帧首，故这两行只说明「DOM 上旧值存续到本帧开始」，不直接等于「旧值被绘制」
- 影响：方向是「旧宽度偏大」，但不会越出 `[min,max]`（`B1.invariantScan.count 0`）；绘制层面见欠账 5
- 建议：若不接受这一帧，可在收窄的同一帧里同步读 `clientWidth`（RO 回调本就在 style/layout 之后）；若接受，README 的「on the spot」可加「by the next frame」

## 六道闸门（最终树；rc 由 `$?` 直接取，未接管道）

脚本 `D:/tmp/so-worktable/r6/gates2.sh`，rc 落盘 `logs/gates-rc.txt`，各自日志 `logs/fgate-*.log`。

| # | 命令 | rc | 关键读数 |
| --- | --- | --- | --- |
| 1 | `npm run typecheck` | 0 | `tsc --noEmit` 无输出（无 TS 错误） |
| 2 | `npm run typecheck:playground` | 0 | `tsc --noEmit -p playground/tsconfig.json` 无输出 |
| 3 | `npm test` | 0 | `Test Files 39 passed (39)` / `Tests 526 passed (526)` / `Duration 7.07s`；`worktable.test.tsx (51 tests)`、`style-scope.test.ts (7 tests)` |
| 4 | `npm run build` | 0 | `✓ built in 299ms`；`dist/styles.css 86.71 kB`、`dist/components/SoWorktable.js 7.26 kB` |
| 5 | `npm run bundle:check` | 0 | `subpaths 43/43 resolve`、`Tree-shaking check passed (single-component budget 12000 B)` |
| 6 | `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` | 0 | `Package check passed: soforge-design-0.3.1.tgz, 171 files, 807994 B unpacked, 44 components, 72 runtime exports, 43 component subpaths exported (barrel 4099 B of 266968 B shipped JS)` |

补充复算（不走闸门，我自己读盘）：

- `dist/styles.css` 与 `src/styles/styles.css`：各 86,709 B，`Buffer.equals === true`
- 段数普查（`HEAD` 副本 vs 工作树，同一谓词两边同跑）：`727 → 749`，delta 22，新增 22 段全部是 `.so-worktable*` 选择器，分布可逐条对上（顶层 `:focus-visible` 1 + 基础块 13，其中含 hover/focus/resizing 三条 `::after` + ≤480px 堆叠 6 + 粗指针块 1 + reduced-motion 1 = 22），删除 0 段
- 口径差异（我核过，不是数字错）：闸门先把 `:not/:is/:where/:has` 的参数整体折成占位再按逗号切，我最初那版没有 ⇒ 同一文件朴素切分给 752，差的 3 段全部来自 `src/styles/styles.css:33` 的 `:where(html[data-so-theme]) :where(button, input, textarea, select)`（4 段 vs 1 段）。补上折叠后我的走查给 **749**，与基线逐字相同。
- 带 `.so-` 的段：工作树 `741`（HEAD 副本 719 + 本批 22，且新增 22 段全部带 `.so-`）；带主题属性的段：工作树 `32` = HEAD `32`（本批新增 0）。
- 诚实边界：`hostPainting = 9` 与 `leaks = 0` 我没有独立复算（`hostTargets` 的谓词涉及复合选择器拆解，复刻它等于再写一遍闸门），只做了「本批新增段全是 `.so-` 类选择器、无裸元素、无负向主题门」这一形式检查 ⇒ 这两项按「闸门读数 + 形式复核」登记，不作独立复算。

## `rm -rf dist` 后的 style-scope 单跑

```
rm -rf dist && npx vitest run src/style-scope.test.ts   →  rc=0
 Test Files  1 passed (1)
      Tests  7 passed (7)
   Duration  1.16s
```

结论：上一轮登记的「style-scope 的 DIST 臂从未独立证过」现已定性 —— **DIST 臂是静默跳过，不是绿灯**。census 用例（`src/style-scope.test.ts:531-566`）在循环体开头就有 `:535` 的 `if (css === undefined) continue;`，且该用例内**没有任何「至少扫到一份」的兜底断言**⇒ 删掉 `dist/` 之后 7/7 依旧全绿，说明「两份样式表都对基线」在 dist 缺失时只校了 src 一份；更极端地，若 src 与 dist 同时不可读，这条用例会整条空转仍绿。真正把 SRC 面钉住的是同文件另外两条用例：`:397` 的 `expect(scanned).toContain('src/styles/styles.css')`（泄漏计数）与 :473` 的 `expect(css, 'src/styles/styles.css missing').toBeDefined()`（`:root` 扫描）。所以本批 749/741/32/9/0 的**证据强度只到 SRC 面**（SRC 面我另有独立复算，见上）；DIST 面的同等断言只在 `dist/` 存在时执行过（本轮 `npm run build` 之后 rc=0，且 `dist/styles.css` 与 `src/styles/styles.css` 逐字节相同 ⇒ 同一份文本被扫了两遍）。日志 `logs/style-scope-nodist.log`。

（跑完后我已 `npm run build` 重建 `dist`，并复核 `dist/styles.css` 与 src 逐字节相同，见闸门 4。）

## 注入台账（5 条，本轮全部真跑；红数与用例名逐条记录）

| id | 注入（靶 = 本轮新锁） | 套件 | 红数 | 红用例名 | 还原后 md5 对基线 |
| --- | --- | --- | --- | --- | --- |
| I1 | 删掉 `SoWorktable.tsx:146` 整条回收语句（D-1 锁） | worktable | **2** | `container-measured ceiling > takes the width back when the container shrinks, with no further interaction`；`container-measured ceiling > recomputes the ceiling with the current bounds, not the mount render's` | `b7b96cbf…` 相符 |
| I2 | 只删 `:146` 的受控守卫 `if (asideWidth === undefined)` | worktable | 1 | `container-measured ceiling > leaves a controlled width alone when the container shrinks, and stays quiet` | `b7b96cbf…` 相符 |
| I3 | 删 `:255-256` 两条 window `pointerup` / `pointercancel` 监听（N-6） | worktable | 1 | `pointer drag > ends the drag when the release lands outside the sash and capture never took` | `b7b96cbf…` 相符 |
| I4 | `styles.css:3722` 退回 `'header header' 'main main'`（C-3） | worktable + style-scope | 1 | `slots and grid degradation > keeps the track count and the area columns in step, base and degraded alike` | `9c24f120…` 相符 |
| I5 | `:161` 的 `measureRef.current()` 换回 `measure()`（陈旧闭包） | worktable | 1 | `container-measured ceiling > recomputes the ceiling with the current bounds, not the mount render's` | `b7b96cbf…` 相符 |

要点：

- I1 的 2 红不是注到共享面：两条用例分别锁「收窄即回收」和「用上界现值」，删掉同一条语句同时废掉两把锁，属预期扇出（红名已逐字列出，无 `style-scope`/其他套件被牵连）。
- I4 只红在 worktable 套件，**`style-scope.test.ts` 对这个 C-3 退回毫无反应** ⇒ CSS 形制回归的唯一锁在组件套件侧。
- 注 I4 前一次 pre-flight 报 `anchorHits=2`（`grid-template-areas: 'header' 'main';` 同时存在于基础档 `:3722` 与 ≤480px 堆叠档 `:3864`），我按工单要求中止并把锚点加宽到含 `grid-template-columns: minmax(0, 1fr);` 的三行块；这次两段 `--no-aside` 同字面是**重复形制**而非缺陷，只作为注入配方成本登记。
- 还原方式：只用注前 `cp` 到 `D:/tmp/so-worktable/r6/backup/*.b6` 的副本 `copyFileSync` 回写（`inject.cjs:41/66`），**没有用过 `git checkout --`**；每次注入前先用副本对齐基线并断言 md5，pre-flight 同时打印 EOL（三份文件实测均为 **LF**，与 `core.autocrlf=true` 的直觉相反，故按 LF 复刻锚点）。
- 注完复验：`md5sum` 三连（`b7b96cbf… / 9c24f120… / d2e6e8e8…`）+ `npx vitest run src/worktable.test.tsx src/style-scope.test.ts` → rc=0，`2 passed / 58 tests`（`logs/final-restore-run.log`）；本轮另有一次全量 `npm test` 复跑 rc=0（39 / 526，`logs/gate-test-after-inject.log`）。

## 文档面复查（D-2 改写面）

现扫（`grep -n` 全仓，同义词面而非原句）后，**5 处改写面都已不再声称「换皮肤会改 `--so-space-gap`」**，且说法与实物相符：

| 面 | 现文 | 判定 |
| --- | --- | --- |
| `README.md:216` | 「all six presets write 8px, so a theme swap is not one of the writers」 | 真：`src/preset-tokens.ts` 恰 6 处 `'--so-space-gap': '8px'`，`tokens.css:56` 亦 8px |
| `CHANGELOG.md:41-44` | 同一措辞 + 「an ancestor `.so-space--small/--large` tier, a numeric `size`, or the host's own stylesheet」 | 真：档位类给 4px/16px（`5b.gapSmall max 356` / `5b.gapLarge max 344` / `5b.gapDefault max 352` 实测三种 gap 下上界各不同） |
| `SoWorktable.tsx:62-66` | 「六份 preset … 写的都是 8px，所以换皮肤不是它的写者」 | 真 |
| `SoWorktable.tsx:151-154` | 「`main` 也要 observe——改 gap 的是祖先…」 | 真：`observe(main)` 这条腿我单独证过（root 宽固定 560 时改祖先 gap，上界随 356/344/352 走） |
| 用例名 `worktable.test.tsx:301` | 「drops the grid gap out of the floor, and follows it when **an ancestor** changes it」 | 措辞已改为祖先口径，与实现一致 |

- 残留同义词扫描（口径：在 `README.md` / `CHANGELOG.md` / `docs/` / `src/` / `playground/` 里 grep `space-gap`，再筛**同一行**含 theme / 皮肤 / preset / 换肤 的行）。命中 10 行：`README.md:216`、`src/components/SoWorktable.tsx:63`、`src/preset-tokens.ts:52/106/160/214/268/322`（这六条就是要被断言的数据本体，正是「六份 preset 都写 8px」的实物）、`docs/RENAME-SO-PLAN.md:89`（改名计划表里的历史行）、`docs/test-report.md:669`（0.1.0 验收记录的历史行）。没有一处仍在描述「换皮肤会改 gap」。
- 该交集口径本身有盲区：`CHANGELOG.md` 的措辞跨了两行——`:41` 有 `--so-space-gap`、`:44` 才有「a theme swap is not one of the writers」，单行交集扫不到它。所以我按行区间人工读了 `CHANGELOG.md:35-50` 全段，确认该段已无「换皮肤改 gap」的残留；这也是「文本扫描覆盖面 = 谓词 ∩ 行窗口」的又一例。
- 扫描边界：未含 `dist*/` 构建产物（`dist-playground/assets/index-*.css` 会命中内联变量名，属产物而非文案）。
- 新行锚点抽查全部命中：`SoWorktable.tsx:28-30` 引 `SoMenu.tsx:44` 与 `SoBreadcrumb.tsx:19` —— 两处都是 `SoRootRefProps<HTMLElement>`，且各自根节点确为 `<nav>`（`SoMenu.tsx:519` / `SoBreadcrumb.tsx:112`）；另抽查 `SoButton.tsx:61/:70`、`SoTabs.tsx:14/:41/:45`、`utils.ts:166/:231`、`chat-composer.test.tsx:156`、`tokens.css:56` 均对得上。
- `README.md:530` 的「25 selectors」减动效块计数仍为真：该块起于 `styles.css:4037`，含 25 个选择器，其中 worktable 恰 1 条 `.so-worktable__resizer::after`（`:4062`）；真机复核 `D5.reducedMotion.reduce` 该元素 `transition-duration` 由 `0.12s` 变 `0s`（同布局、同轨道数），说明这条覆盖仍在生效。
- 已知遗留（**只登记，未动**，按工单要求不碰 `tokens.css`）：`src/styles/tokens.css:154` 注释引 `src/styles/styles.css:287`，但现盘 `:287` 是 `html[data-theme-style='ironcore'] .so-button--large`；其真正想指的 ironcore 主按钮渐变块在 `:291-294`（`--so-color-on-primary` 压在混合色上的那行是 `:294`）。漂移 +4 行。

## 仍未证 / 受阻的欠账

1. **`--no-header` 与 `--no-header.so-worktable--no-aside` 在 ≤480px 堆叠档下的真机形制**：本轮探针页没有「无 header」的 fixture，我只在真机读了基础档（`5.noAsideFace`）与 430 视口的 `f1/f3/f5/f1b/f9`（`D1/D2/D3`）；`styles.css:3857-3870` 这两条堆叠规则的文本本轮未变（该区域不在 +3 行改动内），形制沿用上一轮真机读数。要补只需在探针页加 `header={undefined}` 的 fixture 重跑 `rb6d.cjs`。
2. **a11y 树里 separator 的可见性**：playwright-core 1.66.1 的 `page.accessibility` 不存在（腿 F 首轮报 `Cannot read properties of undefined (reading 'snapshot')`，我已删掉该臂重跑），无法直接取 AX 树。替代证据是 tab 走查：430 视口下 8 个 separator 全部 `display:none`（`visibleSeparators 0`、程序化 `.focus()` 后 `activeIsSash false`、24 次 Tab 命中 0 个 separator），1280 视口下 8 个全可见、24 次 Tab 命中 20 个（`logs/rb6e.jsonl`）⇒ 窄屏降级不留死焦点位。
3. **D-4 的修复面**：本轮不修（编码棒的活）；若采纳「边界 props 变化即重钳」，需要同时补一条 bounds-only 的测试锁，否则 D-4 修完仍是无锁状态。
4. `dist/` 面 census 只能在我这台机子上跑（`dist` 是 gitignore 产物），且 DIST 臂本身是跳过（见上节）⇒ 跨机器不可复现，按「SRC 面已独立复算 / DIST 面未证」登记。
5. **旧宽度是否真被绘制过一帧（E-3 的绘制层）**：我的逐帧采样读在帧首（rAF 回调 + 强制同步重算），回收落在同帧的 RO→React commit→微任务里，所以账本里的「一个旧值帧」既可能是「旧值画了一帧」，也可能是「旧值只在本帧开始时还挂在 DOM 上、该帧最终画的是新值」。要判它需要 CDP `Page.startScreencast` 逐帧截图比对、或 `performance.getEntriesByType('frame')` 一类帧级证据；本轮未做，按未证登记（结论不受影响：D-1 要证的「无第二次拖拽即回收」与「不越界」都是属性/几何层读数）。
6. `init.cjs` 头部注释原话是「dense row 就是该帧将要画出的样式」——这句在时序上偏乐观（见欠账 5），已在本报告内以「帧首读数」口径替代；脚本注释已同步更正。

## 证据索引（全部在仓库外）

| 文件 | 内容 |
| --- | --- |
| `gates2.sh` / `logs/gates-rc.txt` / `logs/fgate-*.log` | 六道闸门当轮真跑与 rc、关键读数 |
| `logs/style-scope-nodist.log` | `rm -rf dist` 后 style-scope 单跑 |
| `consumer/probe.{jsx,html}` / `build.cjs` / `serve.cjs` | 9 个 fixture 的探针页、esbuild 打包、静态服务（:5311） |
| `init.cjs` | document-start 帧钟、逐帧 `getComputedStyle` 采样器、属性变更 `MutationObserver`（采样语义见报告「欠账 5」，脚本注释已按该口径更正） |
| `logs/rb6a.jsonl` | D-1、受控契约、陈旧闭包、C-3/F-7/F-3、gap 三档、长内容、拖拽/取消/卸载 |
| `logs/rb6b.jsonl` | 挂载账本与不变量扫描、min 臂、无捕获宿主、两条粗指针分支 |
| `logs/rb6c.jsonl` | 同任务卸载两臂 + 对照、可信手指拖拽（宽度真实移动） |
| `logs/rb6d.jsonl` | 430 视口堆叠与 sash 隐藏、reduced-motion 前后对照 |
| `logs/rb6e.jsonl` | sash 可聚焦性与 Tab 走查（430 vs 1280） |
| `logs/rb6f.jsonl` | `<main>` landmark 单例、rail 只在纵轴滚 |
| `logs/rb6g.jsonl` | 陈旧闭包的判别腿（`G3` 300/212 vs 假想 312/200）与反向腿 `G4/G5` |
| `inject.cjs` / `logs/inject-I*.log` / `logs/final-restore-run.log` | 注入配方、pre-flight、红用例、还原后 md5 |
| `backup/SoWorktable.tsx.b6`（15,856 B）/ `backup/styles.css.b6`（86,709 B） | 注前逐字节副本（还原唯一来源） |

工作树状态：本轮结束 `git status` 与开工时同形制（我只动过 `dist/` 这类 gitignore 产物的重建），三个验收文件 md5 与工单基线相符；未 `add` / `commit` / `push` / `publish`，未改 `version`，未碰 `SoChatComposer` 相关文件与 `docs/CHAT-COMPOSER-PLAN.md`。
