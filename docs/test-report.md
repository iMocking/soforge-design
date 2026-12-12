# soforge-design 发布前独立验收报告（0.1.0 §1–§8 / 0.2.0 §9）

- 验收人：Agent「测试验收」（Test Engineer）
- **状态（2026-12-12 复验轮改定）**：§1–§7 是第一轮（对象 = `3d6da7f` + 68 项脏改动）的记录，其中 BLK-1 已关闭、若干计数已作废——**0.1.0 的当前判定以 §8 为准**（对象 = 提交 `e09cab6`，产物 md5 与第一轮所测逐字节对撞一致）。已就地标注「作废/取代」的条目：§2 步骤 8 计数表（类型数、token 数、死 token、测试数、tarball、map 占比）、§4 的 P1-9/P1-10/P1-11/P1-12/P1-16-18 行、§5 的 4 行未取证、§6 的第 1/3/4/5/6 条。**§9 是 0.2.0（改名后首版）的独立下游消费者验收记录**，对象 = HEAD `9bdceae` 之上的 122 项脏改动工作区，不与 §1–§8 互相覆盖
- 日期：2026-12-12（第一轮测量跨 00:5x–01:5x 本地时间；复验轮跨 03:0x–03:2x，期间 `e09cab6` 落地）
- 验收对象：`D:/code/github/soforge-design`，分支 `main`，`git rev-parse HEAD` = `3d6da7f33e6f41441d7e5cf716b555280e92157c`，`git status --porcelain` = **63 行**（52 处已跟踪文件被改 + **11 项未跟踪**：`docs/`、`src/locale.tsx`、`src/preset-tokens.ts`、`scripts/gen-preset-tokens.mjs`、`scripts/verify-peer.mjs` 与 6 个新测试文件）
- 产物指纹：`dist/index.js` sha256[0:16] = `ededf714976319c5`、`dist/styles.css` = `f058def90300736e`（构建时间 2026-12-12 01:41，由本次 `npm publish --dry-run` 链触发）；已审 tarball `soforge-design-0.1.0.tgz` sha256[0:32] = `c172961cda6d53f22a5057c04b73c377`，官方 `npm pack` 口径 `shasum: 5f2a4aa81cf2fd46b675267c5aa7f46ae652a711`、`integrity: sha512-7aH8T9ULk8MM4…8WBlYz2Fxdl+A==`、`package size: 153.8 kB`、`unpacked size: 747.5 kB`、`total files: 54`；**其内 `dist/index.js` / `dist/styles.css` 与当前构建逐字节同哈希** ⇒ 以下全部结论对「将发布的内容」成立
- 环境：Windows 11 10.0.26300 x64 / Git Bash / `node -v` = **v24.21.0** / `npm -v` = **11.19.0** / Qoder 内建 Browser（Chromium，真实视口 1707×1035，dpr 1.5，`pointer: fine`）
- 验收契约：`docs/RELEASE-GAPS.md` §5 的 8 条可验证项 + §1 的 P0×6 / P1×18；§0 计数口径；**§4 的 P2「有意不做项」不计为缺陷**
- 授权边界（已遵守）：未执行真实 `npm publish`；未 commit / tag / push；**未改动任何产品代码**（改动只发生在 `%TEMP%\sf-consumer`、`%TEMP%\sf-verify`、`%TEMP%\sf-clean` 三个临时目录与本报告）

---

## 1. 判定

> **【2026-12-12 复验轮改定】当前判定：可发布，但须先闭环 1 个流程类阻塞项 BLK-2（发布前再落一次提交）——详见 §8.8。以下为第一轮（BLK-1 未关闭时）的原始判定，保留为记录。**
>
> **修完阻塞项后可发布。**
>
> 8 个硬标准里 P0-5/P0-6/P0-1/P0-3/P0-4、全部脚本闸门、tarball 内容、清洁消费者、P1 抽验项均**通过且有实测读数**；
> 唯一不通过项是 **P0-2（样式隔离）未收口**：已发布产物 `dist/styles.css` 里仍残留 1 个可命中宿主页面的未限定选择器 `:root`，我用 4 组对照 iframe 复现了它对宿主 `:root{font-size}` 的改写。

| 阻塞项 | 位置 | 影响 |
| --- | --- | --- |
| **BLK-1**（**已关闭**，2026-12-12 真机复验见 §8.1–§8.3） | 第一轮：`src/styles/styles.css:3345` == `dist/styles.css:3345`（同一文件，逐字节拷贝） | `import 'soforge-design/styles.css'` 且未挂 `ThemeProvider` 的宿主页面，在**触屏（`pointer: coarse`）或视口 ≤640px** 时，根字号被改写为 `14px`，进而缩放整站所有 `rem` 尺寸。这正是 P0-2 的原始症状（当时是全局改写），说明修复只覆盖了 `styles.css:3-11`、漏了移动端 media 块里的 `:root`。**现状**：该 media 块只剩 `html[data-ui-theme] body` + `.ui-button`，产物级普查宿主可达命中 0，且 `src/style-scope.test.ts` 已把该形态纳入断言 |

其余为非阻塞观察项（§6）：sourcemap 内嵌全部 TS 源码、`info` 语义色在 `nexus/light` 的 12% tint 上 4.31:1（**已解决**，见 §8.4）、4 个无人消费的 token 中的 2 个既未文档化也未接线（**已删除**，见 §8.7）。

---

## 2. 按指定顺序的逐项结果

三态口径：**通过 / 失败 / 未取证**。「未取证」不折算为通过。

### 步骤 1 — 全量闸门套件：**通过**

```
$ npx tsc --noEmit
（无输出）
EXIT=0

$ npx vitest run --reporter=json --outputFile=/tmp/vitest.json
numTotalTests=179 numPassed=179 numFailed=0 testFiles=17

$ npx vitest run          # 同一次 npm publish --dry-run 链内
 ✓ src/ssr.test.tsx (45 tests) 107ms
 ✓ src/public-types.test.ts (4 tests) 7ms
 ...
 Test Files  17 passed (17)

$ npm run build
 ✓ built in 291ms          # vite library mode，dist 重建
```

§5.7 要求「用例数 > 97」→ 实测 **179** ✅。注意 `it(`/`test(` 源文件计数只有 133，差额来自循环/参数化生成，不作口径混用。

### 步骤 2 — tarball 内容审计 + sourcemap 体积裁定：**通过（含 1 项需 Leader 决策）**

```
$ npm pack           # → %TEMP%\sf-verify\soforge-design-0.1.0.tgz，153,805 B
$ tar -xzf soforge-design-0.1.0.tgz && find . -type f | wc -l
54
$ find . -type f -printf '%s %p\n' | sort -rn | head -6
388930 ./package/dist/index.js.map
205263 ./package/dist/index.js
 69639 ./package/dist/styles.css
 13333 ./package/README.md
  8517 ./package/dist/tokens.css
  6509 ./package/dist/index.d.ts
```

- 内容面：`src/`、`playground/`、`.test.tsx`、`.test.ts` 泄漏 = **0 命中**（`find | grep -E "src/|playground|\.test\."` 空）。
- 发布的 `package.json` 关键字段实测：`type:"module"`、`files:["dist"]`、`sideEffects:["**/*.css"]`、`exports` = `.`（types/import/default）+ `./styles.css` + `./tokens.css` + `./package.json`、`main`/`module` **不存在** ✅（P1-13 落地）、`peerDependencies{react,react-dom: ">=18.2.0 <20"}`、`dependencies{@floating-ui/react, lucide-react}`（与 README:189「only runtime dependencies」一致）、`engines.node:">=18"`、repository/bugs/homepage/author(`iMocking`)/browserslist 齐备（P1-14 落地）。
- **sourcemap 裁定**：`dist/index.js.map` = 388,930 B = **未解压体积的 52.03%**（747,500 B）；把 map 从 tarball 里删掉重打包 → 74,342 B，即 **map 占 tarball 的 51.66%**（153,805 → 74,342，Δ79,463）。
  同时它 `sourcesContent` 内嵌 **46 个原始 TS 文件、249,939 字符**（含全部 `src/components/*.tsx`，不含测试文件）——`//# sourceMappingURL=index.js.map` 在 `dist/index.js` 末行。
  裁定：**不是缺陷**（发布带 map 是常规可调试性选择，且 0.1.0 是自有开源仓库、源码本来公开），但「`files:["dist"]` 已排除 `src/`」并不等于源码没出去；是否瘦身/关 `sourcesContent` 属**产品决策**，交回 Leader。附带指出：`scripts/check-package.mjs` 的 dev-file ban 只看 tarball 路径，看不到 map 内容 ⇒ 该口径存在盲区（非阻塞）。

### 步骤 3 — 清洁消费者冒烟（最关键一项）：**通过**（1 条预期与实测不符，见 3.4）

做法：`npm pack` 产物在 `%TEMP%\sf-consumer` 用 `npm i <tgz>` 真装，入口是手写的严格 `tsconfig.json`：

```
{"target":"ES2022","lib":["ES2022","DOM","DOM.Iterable"],"jsx":"react-jsx","module":"ESNext",
 "moduleResolution":"bundler","strict":true,"noEmit":true,"skipLibCheck":false,"types":["vite/client"]}
```

```
$ npx tsc --noEmit -p tsconfig.json
TSC_EXIT=0                      # 含 src/App.tsx（组件/refs/data-testid/双 onChange）与 src/p03-probe.tsx

$ node --input-type=module -e "const m=await import('soforge-design'); console.log(Object.keys(m).length)"
esm_keys=59
has=UiButton:true ThemeProvider:true LocaleProvider:true zhCN:true defineLocale:true getPresetVars:true

$ npx vite build                # 真打包器解三个子路径
  vite v6.3.5  ✓ 1584 modules transformed.
  dist-consumer/App.css   66.68 kB │ gzip: 11.19 kB
  dist-consumer/App.mjs  215.60 kB │ gzip: 52.58 kB
  ✓ built in 1.41s
  VITE_EXIT=0
```

- 组件面冒烟覆盖：`UiButton/UiInput/UiTable/UiModal/UiSpace/UiSelect/ThemeProvider/LocaleProvider/MessageProvider/getPresetVars/defineLocale/zhCN` + 类型 `UiInputSize/UiPaginationRange/UiDropdownPlacement/UiStepStatus`，`data-testid`/`id` 透传、`onChange`+`onValueChange` 双别名同时使用。
- 诚实登记我自己的两次误判（**不是库的缺陷**）：(1) 第一版消费者文件有 6 个 tsc 错误，全是我照直觉猜 API（`'middle'`、`'done'/'todo'`、`dataIndex/dataSource`、`locale={zhCN}`），照 `dist/**/*.d.ts` 改正即绿；`locale={zhCN}` 与 `defineLocale(zhCN)` 的差异是 README:165 的既定用法，属有意设计。(2) `import 'soforge-design/nonexistent.css'` 在 TS 里同样 exit 0 —— **TS 根本不解析 CSS 副作用说明符**，所以「CSS 子路径可解析」这条必须靠真打包器证明，上面的 `vite build` 才是有效证据；`App.css 66.68 kB < styles.css 69.64 + tokens.css 8.52` 说明 `@import` 与显式 `tokens.css` 被 Vite 正确去重。
- 3.4 **`require('soforge-design')` 未失败**：

```
$ node -e "try{const m=require('soforge-design');console.log('REQUIRE_OK keys='+Object.keys(m).length)}catch(e){console.log('REQUIRE_ERR '+e.code)}"
REQUIRE_OK keys=59
EXIT=0
```

  原因：Node ≥20.19/≥22.12 支持 `require(esm)`，本机是 v24.21.0。README 的措辞是「Shipped as ESM only (`"type": "module"`, no `main`/`module`)」（README:189），并未承诺 `require()` 报错 ⇒ **文档无失实**，「纯 CJS 下必然失败」这条验收预期在现行 Node 上不成立，应改写为「Node 18 下 ERR_REQUIRE_ESM」。**Node 18 的行为：未取证**（本机只有 v24.21.0，无 18 二进制）。

### 步骤 3b — 仓库自带的 React 18 peer 校验（`scripts/verify-peer.mjs`，README:195 宣称存在）：**通过**

我按 README 的说法直接跑了它（它自建临时消费者、`npm pack`、装 `react@18.2.0`、叠加**新鲜 emit 的 .d.ts**、再 `tsc --noEmit`）：

```
$ node scripts/verify-peer.mjs
npm notice package size: 153.8 kB
npm notice unpacked size: 747.5 kB
npm notice shasum: 5f2a4aa81cf2fd46b675267c5aa7f46ae652a711
npm notice total files: 54
added 18 packages in 9s
resolved react=18.2.0 @types/react=18.3.32
overlaid fresh .d.ts (tsc status 0; packed dist matched src)
baseline errors from the repo typecheck: 0
=============== React 18 peer type verdict ===============
our published types, unique to @types/react@18: clean
also red under the repo's own React 19 types (working tree, not a peer gap): 0
consumer usage: clean
third-party lib noise: 0
verdict: PASS (tsc exit 0)
VERIFY_PEER_EXIT=0
```

⇒ `peerDependencies: ">=18.2.0 <20"` 的**类型面**在 React 18 上成立（运行时面仍未取证，见 §5）；同时它独立复核了 54 文件 / 747.5 kB / 153.8 kB 三个打包计数，并确认「packed dist 与 src 同步」。

### 步骤 4 — 真机 P0-2 取证：**失败（BLK-1）**

4.1 宽视口基线（真机 1707×1035，dpr 1.5，`coarse:false`，`narrow:false`）：`/fixture/control.html`（不引 CSS）与 `/fixture/bare.html`（只引 `dist/styles.css`）两侧 `html`/`body` 读数完全一致 —— `fs:"16px"`、`color:"rgb(0,0,0)"`、`bg:"rgba(0,0,0,0)"`、`button{ff:"Arial",fs:"13.3333px",bg:"rgb(240,240,240)"}` 保持 UA 默认，`uiThemeAttr:null`。⇒ **宽桌面视口下不污染宿主**，且 `bare` 页能读到 `--ui-*`（`varPrimary:"#f0a030"`）只是自定义属性可见、不产生样式作用，符合 tokens 设计。

4.2 挂 `ThemeProvider` 后（`/fixture/app.html?theme=daylight&mode=light`）真机读数：

```
attrs:{inlineCS:"light", mode:"light", style:"daylight", ui:"daylight"}
root:{bg:"rgb(244, 247, 250)", color:"rgb(23, 32, 43)", cs:"light", fs:"12.5px", ff:"HarmonyOS Sans SC, ..."}
body:{bg:"rgb(244, 247, 250)", box:"border-box", cs:"light", fs:"12.5px"}
btn: {bg:"rgb(14, 116, 144)", color:"rgb(255, 255, 255)", cs:"light"}
```

- `color-scheme` 走的是 **inline CSS 属性**（`root.style.colorScheme`），不是 HTML attribute ⇒ §5.6 的 `document.documentElement.hasAttribute('color-scheme') === false` 为**真但近乎平凡**；真实契约是「挂载期写 inline、卸载复原」，卸载复原见 4.4。
- `--ui-font-size: 12.5px`（tokens.css:50）经 `html[data-ui-theme]{font-size:var(--ui-font-size)}` 落到 root，这是**预设主题自身的行为**，非泄漏。

4.3 **确定性对照（本次决定性证据）**：把已安装（=已发布）产物 `node_modules/soforge-design/dist/styles.css` 用 `<link>` 注入 4 个固定宽度的同源 iframe，media query 相对 iframe 视口求值，无需真机触屏即可判定。原始读数：

| iframe 宽度 | 变体 | `:root` 计算字号 | `body` 计算字号 | `matchMedia('(max-width:640px)')` | `pointer:coarse` |
| --- | --- | --- | --- | --- | --- |
| 700 | bare（无 `data-ui-theme`） | **16px** | 16px | false | false |
| 700 | scoped（`data-ui-theme="daylight"`） | 12.5px | 12.5px | false | false |
| 500 | bare | **14px** ← 泄漏 | 14px | true | false |
| 500 | scoped | 12.5px | 14px | true | false |

同一份 CSS，唯一变量是根元素有没有 `data-ui-theme`：**没有该属性的宿主页面，在 ≤640px 时根字号被库改写成 14px**（有该属性时被 `html[data-ui-theme]` 的 0-1-1 特异性盖住，故主题态看不出问题）。这就是 P0-2 未收口的复现路径。

4.4 全量选择器普查（对**已发布** `dist/styles.css`，剥注释、按大括号状态机切分 selector list、逐个 compound 判定是否可命中宿主元素）：

```
$ node scan-unscoped.mjs        # 见附录口径
host_reachable_unscoped_selectors=8
28: [:where(html[data-ui-theme]) :where(button, input, textarea, select)] -> input
28: 同一 selector 因逗号拆到 select/textarea（我的切分器未按括号计层）
1952/1956/1970/1971: from/to     # @keyframes 步骤，非宿主可达
3345: [:root, html[data-ui-theme] body] -> :root     ← 唯一真实泄漏
```

逐条裁定后：4 条是 `@keyframes` 的 `from/to`、3 条是同一规则里被逗号拆开的 `:where(html[data-ui-theme]) :where(...)`（必须带主题祖先，宿主不可达），**真实未限定选择器只剩 `:root` 一处**（`dist/styles.css:3345`；同文件 `grep -c '^:root'` = 0 是假阴性，因为它缩进在 media 块内）。
卸载复原：`src/theme.tsx:113-118` 用 `previous` 快照 + `restoreAttribute`/`removeProperty`；由 `src/theme.test.tsx:36-49`「restores pre-existing root attributes on unmount」断言（含 `color-scheme` 复原为宿主原值）覆盖，该用例在本次 179 全绿中。**真机 unmount 路径：未取证**（见 §5）。

### 步骤 5 — 其余手动项：**通过**（1 项用替代腿，已标注）

5.1 `<UiSpace size={24}>` 计算 gap（真机 daylight/light，`getComputedStyle`）：

```
space24 : cls "ui-space ui-space--horizontal ui-space--custom", inlineVar "24px",
          gap "24px", colGap "24px", rowGap "24px", 实测像素间隔 24.000003814697266
space24v: cls "...--vertical ...--custom", gap "24px", 实测 24（精确）
spaceLarge: cls "...--large", gap "16px"              # 预设档，符合语义
```
⇒ §5.6 的字面判据 `getComputedStyle(el).gap === '24px'` **成立**（24.000003… 是 dpr 1.5 的 subpixel 读数，非取整缺陷）。

5.2 键盘移到列表末尾时高亮项在面板可视区内（4 个浮层，真机；每项 40 条数据，`long=1`）：

| 组件 | 末尾焦点 | `inView` | 滚动读数 |
| --- | --- | --- | --- |
| UiSelect | `activeId:"ui-select-_r_0_-option-39"`，text `option 39` | **true** | panel 276→596，item 563.67→595.67，scrollTop 966 / max 971 |
| UiDropdown | focus 在 `dropdown item 39`，`focusedInPanel:true` | **true** | panel 359.33→679.33，item 641.67→673.67，scrollTop 971.33 = max(1290−319) |
| UiDatePicker | 末格 `2027-01-09`，`focusedInPanel:true` | **true** | 4 跳到位；panel 未开内部滚动（`overflowY:"visible"`、`maxHeight:"none"`、scrollTop 0），故是「整格网格」态 |
| UiMenu | `focusedIsLast:true`，text `menu item 39` | **true** | scrollTopBefore/After 1659 = max(1842−183)，容器 183px |

方法学替代（必须记录）：真机 `automation.click` / `pressKey` 在本页**静默 no-op**（面板不展开），故改用页内派发 `MouseEvent('mousedown'/'mouseup'/'click')` + `KeyboardEvent('keydown',{bubbles:true,cancelable:true})` 到真实 trigger 元素——事件仍走组件自身的 handler，但不是操作系统级按键。另外 `itemTop/panelTop` 为负是页面自身滚动位置所致，判据用的是**元素矩形是否被面板矩形包含**，与 §5.6 的表述一致。

5.3 `prefers-reduced-motion` 抑制（**替代腿**：内建 Browser 无 `emulateMedia`，无法真机翻转该媒体特性；实测 `matchMedia('(prefers-reduced-motion: reduce)').matches` = **false**）：

**第一层 · 产物级联判定**（自建扫描器 `reduced-motion-scan.mjs`，逐花括号解析 `dist/styles.css`；覆盖口径＝「白名单条目的 class 集合是目标尾 compound 的子集，且伪元素相同」）：

```
$ node "C:/Users/jsong/AppData/Local/Temp/sf-verify/reduced-motion-scan.mjs"
rules_total=536
animated_targets=22
animated_rules_outside_reduced=22
whitelist_entries_with_important=21
uncovered_targets=2
 || html[data-theme-style='nexus'] .ui-button--primary::after [trans]
 || html[data-theme-style='ironcore'] .ui-button--primary::after [trans]
```

同口径的逐条映射脚本 `rm-detail.mjs` 打印出 22 个动画目标里 **20 个与白名单选择器字面相同**即被中和，只剩上面 2 条主题预设按钮高光需要「运行时 class 组合」才成立。

必须记录一次我自己造成的假绿：扫描器初版用 `!/^\d|from|to/.test(sel)` 剔除 keyframe 块，**未加锚点**——`.ui-button`（but**to**n）与 `.ui-skeleton__line`（skele**to**n）被误判成 keyframe 选择器而剔除，于是报出 `animated_targets=18 / uncovered_targets=0` 的「全绿」。改成 `!/^@keyframes/.test(r.at) && !/^(from|to|\d)/` 才得到上面的 22/2。旧探针的 `animatedCount:22 / reducedCount:21` 与本次一致；其 `notCoveredCount:3` 里第 3 条 `.ui-progress--indeterminate .ui-progress__bar` 是「整串比对、不看尾 compound」造成的假阳，所以真漏只有 2 条。

**第二层 · 真机级联 A/B**：为把「important 覆盖非 important、与特异性无关」从推理变成读数，起了一个只回读仓库产物的静态服务（`srv.mjs`，`127.0.0.1:5207`），并另存一份把 `styles.css:3473-3498` 的声明块**逐字复制、仅去掉 `@media` 外壳**的样式表，用 `disabled` 属性在同页同元素上来回开关。服务侧校验 `curl http://127.0.0.1:5207/dist/styles.css | md5sum` = `5aab40a2d0641a17b0b56109e8c051b3`，与 `md5sum dist/styles.css` 同值。`getComputedStyle` 原始读数：

| 读数 | 抑制块关 | 抑制块开 | 关回后 |
| --- | --- | --- | --- |
| `.ui-button` transitionDuration | `0.18s, 0.18s, 0.18s, 0.18s, 0.18s` | `0s` | `0.18s`×5 |
| nexus 高光 `::after` | `transform / 0.5s` | `none / 0s` | `transform / 0.5s` |
| ironcore 高光 `::after` | `transform / 0.65s` | `none / 0s` | 未重取 |
| `.ui-spinner` animation | `ui-spin 0.7s` | `none 0s` | `ui-spin 0.7s` |
| `.ui-progress__bar` animation | `ui-progress-indeterminate 1.2s` | `none 0s` | `ui-progress-indeterminate 1.2s` |
| `.ui-skeleton__line` animation | `ui-skeleton 1.4s` | `none 0s` | `ui-skeleton 1.4s` |
| `.ui-control` / `.ui-card` transitionDuration | `0.16s, 0.16s, 0.16s` | `0s` | `0.16s`×3 |
| 反向对照：只带 `ui-button--primary`、**不带** `ui-button` 的元素 | `transform / 0.65s` | `transform / 0.65s`（不中和） | — |

反向对照说明两件事：该 A/B 有灵敏度（不是环境一律报 0），且中和确实来自 `.ui-button::after` 这条选择器。因此那 2 条MISS 取决于运行时是否同时挂上基类——产物里三处 `ui-button--` 站点全部与基类同现：`dist/index.js:905-912` 是 `cx("ui-button", \`ui-button--${variant}\`, \`ui-button--${size}\`, loading && "ui-button--loading", block && "ui-button--block", className)`，`:2558` 与 `:2853` 是字面串 `"ui-button ui-button--secondary ui-button--small"` / `"ui-button ui-button--secondary"`；按字面量统计 `string_literals_with_modifier=3`、`modifier_without_base_class=1`（该 1 条即 `` `ui-button--${variant}` `` 模板前缀，非独立 class）。

⇒ 结合 `styles.css` 全文 `animation:...!important` 与 `transition:...!important` 各只出现 1 次（`:3495` / `:3496`，都在同一个 reduced 块内），**22/22 个动画目标在 reduce 生效时全部被中和，判为通过**。取证分工要写清：真机 `getComputedStyle` 实测覆盖 8 个目标（`.ui-button`、两条主题高光、`.ui-spinner`、`.ui-progress--indeterminate .ui-progress__bar`、`.ui-skeleton__line`、`.ui-control`、`.ui-card`），其余 14 个（`.ui-modal`、`.ui-modal-overlay`、`.ui-drawer`、`.ui-drawer-overlay`、`.ui-message`、`.ui-progress__bar` 的宽度过渡、`.ui-textarea`、`.ui-select__caret`、`.ui-switch__track`、`.ui-switch__thumb`、`.ui-radio__control` 及其 `::after`、`.ui-menu__arrow`、`.ui-collapse__arrow`）依据的是「与白名单选择器字面全等」这一条——它们与被实测的项共用同一条声明块、同一 `!important` 机制。

残留缺口（不写成已验证）：真机「系统开启 reduce ⇒ 该 `@media` 外壳被判定匹配」这一步**未取证**，本机 SDK 无媒体模拟；已证的是「一旦匹配，块内声明能中和全部 22 个目标」。Leader 若要真机档，需外部 Chrome 或系统可访问性设置。

### 步骤 6 — 三主题 × 明暗 真机语义色对比度：**通过**

对已安装产物构建的 fixture 逐组合导航 + 复合 alpha/渐变后台的对比度探针（`unparsed:[]` 表示无一条色值解析失败；这是我修掉 3 个自伤型探针 bug 之后的版本，见 §7）。

| 组合 | tag 12% tint（success/warning/danger/info） | solid badge | alert 标题 | primary 按钮（渐变感知 min） |
| --- | --- | --- | --- | --- |
| daylight/light | 5.93 / 5.88 / 6.72 / 4.54 | 7.13 / 7.09 / 8.31 | 15.71 | 5.36（纯色 `rgb(14,116,144)`） |
| daylight/**dark** | 与上一行逐项相同 | 同 | 同 | 同 |
| ironcore/light | 5.93 / 5.88 / 6.72 / 4.84 | 7.13 / 7.09 / 8.31 | 13.97 | **4.57**（渐变 175,123,56→152,86,0→125,70,0） |
| ironcore/dark | 5.48 / 5.26 / 5.25 / 5.33 | 6.83 / 6.54 / 6.55 | 9.33 | 6.72 |
| nexus/light | 5.93 / 5.88 / 6.72 / **4.31** | 7.13 / 7.09 / 8.31 | 16.82 | 5.52 |
| nexus/dark | 6.80 / 7.15 / 5.73 / 10.26 | 8.14 / 8.64 / 6.71 | 13.19 | 9.64 |

- `daylight/dark` 读出 `got:"daylight/light"`：不是探针错误，而是 `src/theme.tsx:98` `const resolvedMode = styleTheme === 'daylight' ? 'light' : ...` 的既定行为 ⇒ 6 组请求实际只有 **5 个不同调色板**，与 §5.5「5 预设×模式」口径吻合。
- 对照库内闸门 `src/contrast.test.ts`：`SEMANTIC_INKS` = success/warning/danger，`TEXT_TINTS = [0,10,12,14]` 要求 ≥4.5（`AA_TEXT`），`PRESS_TINT=24` 只要求 ≥3（`AA_NON_TEXT`，注释与 `RELEASE-GAPS.md` P0-5 的裁决一致：按下态被明确判为「非文字级底」）。实测全部满足 ⇒ **P0-5 通过**。
- 我用本包导出的 `contrastRatio`/`mixColors` 对**发布 token** 复算（独立于浏览器探针）：`ironcore/dark` success/warning/danger/info 在 14% tint 为 5.26/5.05/5.04/5.12、在 24% tint 为 4.27/4.12/4.11/4.16 —— 24% 档按 ≥3 判定合格；这也解释了上面 `notCovered` 的 24% 现象。
- **非阻塞观察（不判失败）**：真实 `.ui-tag--info` 在 `nexus/light` = **4.31**、`daylight/light` = 4.54（贴线），因为 `info` 不在 P0-5 约定的 3 个 ink 之内。若要「四色语义」齐平 AA，需要 Leader 决定是否把 `info` 纳入 `SEMANTIC_INKS`（扩围即改判定基线，我不越权）。

### 步骤 7 — `npm publish --dry-run` 与「提交后是否自锁」：**通过**

```
$ npm publish --dry-run --access public          # 脏工作区，HEAD 3d6da7f，63 处未提交
> soforge-design@0.1.0 prepublishOnly
> npm run typecheck && npm test && npm run build && npm run pack:check
  ... Test Files  17 passed (17) ... ✓ built in 291ms
Error: working tree is not clean — publish ships what is here, not what is committed:
 M src/components/UiTable.tsx
 ...（63 行 porcelain 全量转述）...
Commit the release revision, or set ALLOW_DIRTY=1 to opt out.
    at file:///D:/code/github/soforge-design/scripts/check-package.mjs:20:11
npm error code 1
EXIT=1
```

⇒ 前置链（typecheck→test→build）确实先跑、`pack:check` 的 git 门**确实拦截脏树**（§5.7 第 7 条要求的行为，P1-15 落地）。

「提交后不会自锁」用**临时副本**证明，未触碰用户仓库状态：

```
$ tar --exclude=node_modules --exclude=.git -cf - . | (cd %TEMP%/sf-clean && tar -xf -)   # 含 dist
$ cd %TEMP%/sf-clean && git init -q && git add -A && git commit -qm "release 0.1.0 candidate"
COMMIT=90f8b33
$ git status --porcelain | wc -l
0
$ cmd //c mklink //J <tmp>\sf-clean\node_modules <repo>\node_modules    # dist/node_modules 均被 .gitignore 覆盖，仍 0
$ node scripts/check-package.mjs
Registry check: soforge-design@0.1.0 is not published yet.
Package check passed: soforge-design-0.1.0.tgz, 54 files, 747500 B unpacked, 40 components, 59 runtime exports.
EXIT=0
$ npm view soforge-design version --registry=https://registry.npmjs.org   # 名称占用情况
npm error code 'E404'（404 Not Found）
$ npm whoami --registry=https://registry.npmjs.org
yoosour
```

⇒ 洁净树上门闩自动转绿，**不存在「提交后仍失败＝自锁」**；registry 重名探针确认 0.1.0 尚未发布；发布身份已认证（`yoosour`）。真实 `npm publish` 按授权边界**未执行**。
顺带发现（非阻塞）：`check-package.mjs` 会 `import('./dist/index.js')`，因此**必须**在有 `react` 等 peer 的环境运行；在缺 `node_modules` 的副本里它以 `ERR_MODULE_NOT_FOUND: Cannot find package 'react'` 崩栈而非可读报错（`--skip-registry` 也一样）。正常发布流程不受影响，但建议在脚本头部加一句前置检查。

### 步骤 8 — 计数独立复算与硬编码对账：**全部一致**

| 指标 | 文档 §6.1 声明 | 我的实测（命令） | 结果 |
| --- | --- | --- | --- |
| `src/components/*.tsx`（非测试） | 39 | `ls ... \| grep -v test \| wc -l` → **39** | ✅ |
| `Ui*` 运行时导出 | 40 | `node` 动态 import dist → **40** | ✅ |
| 全部运行时导出 | 59 | 同上 → **59**（= 40 `Ui*` + 19 非 `Ui*`：`LocaleProvider MessageProvider PRESET_THEMES ThemeProvider contrastRatio createTheme defineLocale formatString getPresetVars isColor message mixColors parseColor readableTextColor resolveThemeVars useLocale useMessage useTheme zhCN`） | ✅ |
| 类型导出名 | 118 | `src/index.ts` 的 44 条 `export type {…}` 展开聚合 → **118** | ✅（本轮已变，见 §8.7：2026-12-12 实测 **120**，`UiCardProps` 拆出 `UiCardInteractiveProps`/`UiCardStaticProps`） |
| `--ui-*` 定义（tokens.css） | 53 | `src` 与 `dist` 各 **53**（styles.css 另定义 1 个 `--ui-avatar-size`，并集 54） | ⚠️ 已被 2026-12-12 复验取代：**51**（惰性 token 已删，见 §8.7） |
| 无人消费的 token | 4 | 按 `var(--t` 前缀（含带兜底值写法）在 `dist/styles.css`+`dist/index.js` 检索 → **4**：`--ui-color-secondary`、`--ui-color-on-secondary`、`--ui-decoration`、`--ui-color-pressed-overlay` | ⚠️ 已被 2026-12-12 复验取代：**2**（`--ui-decoration`、`--ui-color-pressed-overlay` 全仓 0 引用已删除；仍无库内消费者的是 `--ui-color-secondary`/`--ui-color-on-secondary`，见 §8.7） |
| 测试文件 / 用例 / `expect(` | 17 / 179 / 530 | vitest JSON → **17 / 179**；`grep -o "\bexpect(" \| wc -l` → **530** | ⚠️ 已被 2026-12-12 复验取代：**18 / 186 / 547**（新增 `src/style-scope.test.ts`，见 §8.6） |
| tarball 文件数 / 未解压字节 | 54 / 747,500 | `find \| wc -l` → **54**；`pack:check` → **747500 B** | ⚠️ 已被 2026-12-12 复验取代：54 文件 / **749,043 B** 未解压 / **155,222 B** tarball（见 §8.6） |
| map 占比 | 388,930 B = 52.0% | **388,930 B**（52.03% 未解压 / 51.66% tarball） | ⚠️ 2026-12-12 复测：**388,696 B** = 51.89% 未解压（见 §8.6） |
| 预设主题数 | 3 | `PRESET_THEMES` = `readonly ["ironcore","nexus","daylight"]`（`dist/theme-config.d.ts:2`、`src/theme-config.ts:5`），长度 3 | ✅ |
| `color-mix` / `:where` / `@supports` | 58 / 4 / 0 | **58 / 4 / 0**，与 README:193 表述一致 | ✅ |
| README:65「seven tokens」 | 7 | 实测 `resolveThemeVars` 仅给 primary 时产出 **7** 个键，补 secondary 后 **9** | ✅ |

对外可见口径（npm 首页会公开）：

```
$ node -e "...(/(\d+)\s+(?:a11y-aware|accessible)\s+components/gi)..."
package.json : ["40 a11y-aware components"]
README.md    : ["40 a11y-aware components"]
```
两处声明与 dist 的 40 个 `Ui*` 一致，且 `scripts/check-package.mjs:160` 用同一条正则把二者与产物计数锁死（不一致即 fail），本次 `pack:check` 绿。`check-package.mjs` 内其余硬编码：`UNPACKED_LIMIT = 900_000`（实测 747,500，占 83%）、59 名运行时导出契约（双向断言，实测吻合）。README 中再无非白名单的 2 位以上计数声明（`grep -nE "[^0-9a-fA-F./:-][0-9]{2,}[^0-9]" README.md` → 0 命中）。

**一处曾被我误判的疑点，按实测更正**：早先探针 `PRESET_THEMES.map(x=>({keys:Object.keys(x),name:x.name}))` 返回 `[{"keys":["0".."7"]}, ...]`、`name:null`，像是「预设定义对象缺字段」；实为 `Object.keys(字符串)` 得到下标——`PRESET_THEMES` 本来就是**名字元组**，与 README:95「also available as `PRESET_THEMES`」完全一致，不构成缺陷。

---

## 3. P0 六条逐条判定

| 编号 | 一句话 | 判定 | 关键实测 |
| --- | --- | --- | --- |
| P0-1 | package.json 元数据/计数与 npm 首页口径 | **通过** | tarball 内 `description` 用「40 a11y-aware components」；`repository/bugs/homepage/author/browserslist` 齐备；`main`/`module` 已删；`exports` 含 `./tokens.css`；`pack:check` 的计数一致性断言绿 |
| P0-2 | 样式隔离：不挂 provider 也不得改宿主 | **失败（BLK-1）** | 宽视口不污染（4.1）；但 `dist/styles.css:3345` 的 `:root` 在 `≤640px`/coarse 时把宿主根字号改为 14px（4.3 对照表），普查确认全量只剩这一处未限定选择器（4.4） |
| P0-3 | 受控回调命名统一（发布即冻结） | **通过** | 严格 `tsc`（`skipLibCheck:false`）下 `p03-probe.tsx` 27 条「prop 必须存在」断言 **exit 0**；反向对照（不存在的 prop）确认能红：`error TS2339 ... '__definitelyMissing__' does not exist on type 'UiCheckboxProps'`，删除后恢复 exit 0。运行时侧 `UiRadio.tsx:65,121` 等 15 处 `useChangeAlias`，`UiSelect.tsx:162-163`/`UiDatePicker.tsx:212-213` 双发 `onValueChange?.()`+`onChange?.()`，README:140-146 的映射表与 `dist/*.d.ts` 逐条对得上（14 个 `onChange`、13 个 `onValueChange`、3 个 `onCheckedChange`、9 个 `onOpenChange`、1 个 `UiTag.onVisibleChange`、2 个 `onSelect`） |
| P0-4 | 无 DOM 取全量主题 token | **通过** | 消费者/Node 侧 `getPresetVars('nexus','light')` 返回 **53** 个 `--ui-*` 键（无 jsdom 参与）；`resolveThemeVars(createTheme(...))` 亦可；`ssr.test.tsx`（45 用例）全绿 |
| P0-5 | light 语义色 WCAG | **通过** | 见步骤 6 表：success/warning/danger 在 5 个调色板 × 4 个宿主底 × 0/10/12/14% tint 全部 ≥4.5，24% 按下态 ≥3；实机读数与库内 `contrast.test.ts` 复算互相印证 |
| P0-6 | 内置文案可覆盖 | **通过** | 剥掉注释后 `src/components/*.tsx`（非测试）运行时中文串字面量 = **0**（`grep -lP` 的 29/37 命中全在 JSDoc/注释里）；`src/locale.tsx` 承载 80 条中文字符串；18 个组件调用 `useLocale`；产物导出 `LocaleProvider/useLocale/defineLocale/zhCN` 且 `dist/locale.d.ts` 在包内 |

---

## 4. P1 抽验（口径为抽验，不追求全覆盖）

| 编号 | 判定 | 证据 |
| --- | --- | --- |
| P1-9 键盘到底可见 | **通过（2026-12-12 真机复验坐实）** | 上轮该条只有 jsdom 口径；本轮在内建 Browser 真机重取四组件（§8.5）：`UiSelect` End → option-39 且滚动容器 `.ui-select__menu` `visibleInsideScrollBox:true`、`UiDropdown` End → item 39 `scrollTop 974 = maxScroll 974`、`UiMenu` End → 末项 `bottomGap 0.7`、`UiDatePicker` 无内部滚动容器且日历盒整体在视口内 |
| P1-10 `color-scheme` 不越权 | **通过（2026-12-12 复验加强）** | inline 写入 + `theme.test.tsx:36` 复原断言；`hasAttribute('color-scheme')===false` 亦为真。本轮另实测：`tokens.css` 的 4 处 `color-scheme` 全部位于 `html[data-theme-style=…]` 属性门块（`:55/:96/:138/:174`），`:root` 块内为 0；`styles.css` 全文 0 处 `color-scheme` |
| P1-11 `UiSpace size` 生效 | **通过（2026-12-12 真机复验）** | 上轮记 `gap:"24px"`；本轮真机 `getComputedStyle` 横/纵两个方向均 `24px`、`--ui-space-gap:24px`、渲染后行间距实测 24（§8.5） |
| P1-12 死 token / 宣传失实 | **通过（2026-12-12 复验改定）** | 上轮记的「4 个未消费 token」中 `--ui-decoration`、`--ui-color-pressed-overlay` 已在本轮被删除（全仓 `src`/`playground`/`dist` 各 0 处引用）；余下 **2** 个 `--ui-color-secondary`/`--ui-color-on-secondary` 已在 README 如实写明「no shipped component reads them yet」，不构成不实陈述（详见 §8.7） |
| P1-13 打包契约 | **通过** | `exports` 有 `./tokens.css`、无 `theme.css` 别名、`main`/`module` 删除；清洁消费者三子路径全解 |
| P1-14 npm 页面元数据 | **通过** | 步骤 2 字段实测 |
| P1-15 `pack:check` 脏树拦截 | **通过** | 步骤 7 `EXIT=1` + 文案 `working tree is not clean …` |
| P1-17 React 18 peer 类型面 | **通过** | 步骤 3b：`node scripts/verify-peer.mjs` → `react=18.2.0 @types/react=18.3.32`、`our published types, unique to @types/react@18: clean`、`consumer usage: clean`、`verdict: PASS (tsc exit 0)` |
| P1-16 / P1-18 | **部分抽验（2026-12-12 复验后仍为部分）** | 属测试补齐/文档措辞类，按「P1 抽验」口径未逐条取证；本轮重跑为 18 文件 / 186 用例全绿（上轮记的 179 已作废），`behavior.test.tsx`、`interactions.test.tsx` 等新增用例随之覆盖。P1-18 的浏览器基线口径本轮实测对撞通过：`color-mix()` **57**（`styles.css` 39 + `tokens.css` 18）、`:where()` 4、`@supports` 0，与 README:196 的括号内拆解逐字一致（见 §8.7） |

其余 P1（1、2、3、4、5、6、7、8）未逐条独立抽验：其中 1/2/3/4 由「严格 `tsc` 全绿 + `public-types.test.ts` 通过」间接覆盖，7 由 `UiSelect/UiDatePicker` 的 `onOpenChange` 类型存在性（步骤 3 P0-3 探针）覆盖。按验收口径记为**部分抽验**，不作失败判定。

---

## 5. 未取证 / 受阻清单

| 项 | 状态 | 原因 |
| --- | --- | --- |
| 浏览器截图证据 | **未取证** | `tab.screenshot()` 与 `take_screenshot(filePath=...)` 均返回 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE: ... viewport=0x0, visible=false, attached=false, cdpAttached=true, visibilityState=hidden`（`activate()` 能拿到真实视口读数，但不解锁截图表面）。因此**未创建** `docs/test-evidence/`；本报告的取证形式为**计算样式/矩形的原始读数 + 命令输出**。若须截图档，需用户把内建 Browser 面板打开后复跑 |
| Node 18 下 `require('soforge-design')` | **未取证** | 本机仅 v24.21.0；无 18 二进制，未安装版本管理器 |
| React 18 的**运行时**冒烟 | **未取证** | `verify-peer.mjs` 只做 `tsc --noEmit`（类型面），未在 `react@18.2.0` 下实渲染；渲染面证据来自仓库自身 186 用例（跑在 React 19 类型/运行时上；2026-12-12 复跑 18 文件全绿，上轮记的 179 作废） |
| `prefers-reduced-motion` 的**媒体条件本身**真机翻转 | **未取证**（已用真机级联 A/B + 产物普查两条腿替代，见 5.3；2026-12-12 复验补「`@media` 块清单 + 真机 `document.styleSheets` 计数 = 1」两条腿，见 §8.5） | 内建 Browser 无 `emulateMedia`，实测 `matches:false`；已证「声明块一旦生效可中和全部 22 个动画目标」，未证「系统开启 reduce 时该 `@media` 被判定匹配」 |
| 真机 `ThemeProvider` 卸载复原 | **未取证**（jsdom 断言覆盖） | fixture 未暴露 root/unmount 句柄；重建 fixture 的成本高于该条收益，且该行为已有单测 |
| `pointer: coarse` 真触屏 | **未取证**（用同源性 iframe + 特异性对照替代；2026-12-12 复验仍 `mqCoarse:false`，见 §8.1/§8.5） | 无设备模拟；泄漏判据与指针类型无关（同一 media 块） |
| `UiDropdown`「trigger 上直接按方向键」的开合态 | **未取证（2026-12-12 新增登记）** | 隐藏页 `requestAnimationFrame` 停摆 ⇒ 合成点击开不了面板，改用 `defaultOpen` 挂载后跳过了 `UiDropdown.tsx:238-243` 的「open 即聚焦首项」effect；面板内键盘导航已取证（§8.5） |
| 施工方「改前同一门 48 条失败」 | **未取证（2026-12-12 新增登记）** | 提交态 `tokens.css` 与其「改前」现场不等价（另有约 69 行无关差异），我的沙箱复现只得到 5 条失败/不同配对集；属历史叙述，非发布判据（§8.4） |
| tarball +1,543 B 的逐文件归因 | **未取证（2026-12-12 新增登记）** | 上轮只登记了合计数（54 / 747,500 / 153,805），无逐文件清单可比（§8.6） |
| 清洁树下的 `pack:check` 通过态 | **未取证（2026-12-12 新增登记）** | 本轮唯一脏项是我自己正在改的 `docs/test-report.md`，脏树门按设计拦下（`check-package.mjs:31`）；同一内容的通过态由 `ALLOW_DIRTY=1` 那条跑取得（§8.6） |
| 真实 `npm publish` / tag / push / commit | **未执行（授权限制）** | 需用户实时 OTP，由 Leader 执行。2026-12-12 复验我只跑了 `npm publish --dry-run`（见 §8.6），并发现 BLK-2：发布前还需再落一次提交把本报告与提交信息里的字面 "```" 一并处理 |

---

## 6. 交回 Leader 的条目

**阻塞（必须处理才能发布）**

1. **BLK-1｜P0-2 残留泄漏** —— **已关闭（2026-12-12 真机复验，见 §8.1）**：施工方按建议删掉了 `@media (pointer: coarse), (max-width: 640px)` 块里的裸 `:root`，现仅 `src/styles/styles.css:3344-3352` 保留 `html[data-ui-theme] body { font-size: 14px }`；配套防复发断言已落地为 `src/style-scope.test.ts`（4 用例，含专门的灵敏度自证用例），并被我独立注入复验为真红。
   原建议全文（保留为改前记录）：删掉 media 块里的裸 `:root`，只保留 `html[data-ui-theme] body { font-size: 14px }`（若还想让**主题态根元素**在移动端换字号，请写成 `html[data-ui-theme] { font-size: … }`，不要外溢到宿主）。改法纯 CSS、非 breaking。
   原配套建议（防复发）：把我这次的普查器固化为一条断言——对 `dist/styles.css` 做括号状态机切分 selector list，断言「除 `@keyframes` 的 `from/to` 外，任何 compound selector 去掉 `.ui-*`/`data-ui-theme`/`:where(html[data-ui-theme])` 前缀后不可命中宿主」，命中数必须为 0。注意两个已知假阴陷阱：**缩进导致 `grep '^:root'` 漏检**、**按逗号切分会把 `:where(a,b,c)` 拆成裸元素选择器造成假阳**。
   原复验口径：4.3 的 4-iframe 对照（500px 宽的 bare 变体必须仍是 16px）——本轮已按该口径重取并判通过。

**需决策（非阻塞）**

2. **sourcemap**（2026-12-12 复核：状态未变，仍需决策）：`dist/index.js.map` 现 **388,696 B**（未解压产物的 51.89%），`sourcesContent` 仍内嵌 **46** 个原始 TS 文件（含 `src/preset-tokens.ts`、`src/locale.tsx`）。保留或瘦身请明确一次；若保留，建议在 `check-package.mjs` 里把「map 含源码」写进已知口径，免得日后被当成泄漏事故。
3. **`info` 语义色** —— **已解决（2026-12-12 复验，见 §8.4）**：`src/contrast.test.ts` 的 `SEMANTIC_INKS` 已从 3 个扩到 5 个（加入 `--ui-color-info`、`--ui-color-primary`），我上轮报的「nexus/light 4.31、daylight/light 4.54 贴线」这两对已被新墨值取代。本轮真机 + 纯函数双轨复算：三套 light 的 `.ui-tag--info`/`.ui-tag--primary` 最低 **5.08**，`.ui-alert--info` 描述文字最低 **5.23**，全部 ≥ 4.5；反向对照 `#4f7cff` on `#fff` 判 3.711（< 4.5），证明该管道能判红。原登记内容保留为改前记录：`.ui-tag--info` 在 `nexus/light` 实测 4.31:1（`daylight/light` 4.54 贴线），因 `SEMANTIC_INKS` 只含 success/warning/danger。
4. **2 个惰性 token** —— **已解决（2026-12-12 复验，见 §8.7）**：`--ui-decoration`、`--ui-color-pressed-overlay` 已从 `tokens.css` 与各预设块删除，`grep` 全仓（`src`/`playground`/`dist`）**0 处引用**；`tokens.css` 的 `:root` 键数随之 53 → **51**，`getPresetVars` 对外也是 51 键。原登记内容保留为改前记录：既无消费者也无 README 提及，但仍出现在 `getPresetVars` 的 53 键里（对外可见）；删除属 breaking，0.1.0 是唯一窗口。
5. **提交清单提醒**（2026-12-12 重算，口径已变）：本轮 `git status --porcelain -uall` 实测 **68 行 = 53 项已跟踪修改 + 15 项未跟踪**（上轮记的 63/11/52 已作废；新增未跟踪项含 `src/style-scope.test.ts`、`scripts/token-census.mjs`、`scripts/props-census.mjs`）。`git commit -a` 只提交前者，会留下 `?? ` 行使门闩继续判脏，且 `src/locale.tsx` / `src/preset-tokens.ts` 是**运行时依赖**（`dist/index.js` 的 46 个 map sources 里就有它们，本轮实测仍为 46），漏提交等于发布产物没有对应源码提交点。须 `git add -A`（`dist/`、`node_modules/` 已被 `.gitignore` 覆盖，我的临时副本已实测：加了它们也不会变脏）。
6. **`check-package.mjs` 的依赖前提** —— **已解决（2026-12-12 复验）**：`scripts/check-package.mjs:15-24` 现在是**先判 `node_modules` 与 `node_modules/react/package.json` 存在、否则 `throw` 带可读提示**（「dependencies are not installed — run `npm install` first…」），注释还明确写了「Never downgrade this to a skip」。原登记（改前记录）：在无 `node_modules` 的检出里会抛 `ERR_MODULE_NOT_FOUND: Cannot find package 'react'`（而非可读提示）；`--skip-registry` 亦不能绕过。

---

## 7. 方法学自纠（登记在册，避免被当成库缺陷）

1. 首轮真机读数在 `innerWidth:0 / dpr:1` 的退化环境取得（`(max-width:640px)` 恰好为真），会把「假泄漏」与真泄漏混在一起；已改 `tab.activate()` 取得真视口后**全部重取**。
2. 对比度探针先后犯 3 个错：忽略 `background-image` 渐变（primary 按钮读出 1.13/1.00/1.09 的假失败）→ 不解析 `color(srgb r g b / a)` 序列化（tint 被跳过）→ 把 alpha 摊平且叠加顺序倒置（读出近黑/纯白背景）。最终版做预乘 alpha 合成 + 渐变端点解析 + 文字带 top/center/bottom 三点取样，并以 `unparsed:[]` 作为「无色值被漏解析」的自我校验。
3. 「反向注入必须真变红」已做：TS 探针用 `__definitelyMissing__` 确认能报 TS2339；reduced-motion 的 `notCoveredCount:22 → 3` 差异由产物级联复核解释为字符串比对假阳，而非直接采信第一轮读数。5.3 的第二层又给这条补了真机 `getComputedStyle` 开关读数与「缺基类即不中和」的反向对照。
4. 文档里的计数一律重算后才引用（§2 步骤 8）；`PRESET_THEMES` 的形状疑点已按实测更正为「非缺陷」。
5. **自建普查器的未锚定正则把结论洗成全绿**：5.3 第一版扫描器用 `!/^\d|from|to/.test(sel)` 剔 keyframe，因未加边界而命中 `but**to**n` / `skele**to**n`，静默丢掉 4 条动画声明并给出 `uncovered_targets=0`。加锚点后同一脚本从「18/0」变成「22/2」，判据性质也随之从「字面全等」降级为「20 条字面 + 2 条依赖运行时 class 组合」。⇒ 任何「0 命中」的自检脚本都要先做一次「已知应命中的样本能否被它抓到」。

---

## 8. 2026-12-12 定向复验（BLK-1 关闭轮）

范围：仅复验受影响结果（BLK-1 + B1/B3 + 语义色 + 元数据 + 新增门），不重跑上轮全套。我不改产品代码；临时注入均在改后立刻还原并做 md5 对撞。**三态分类：通过 / 失败 / 未取证，取不到的一律登记为未取证，不折算为通过。**

### 8.0 复验对象与被提交的修订号（重要变更）

| 项 | 读数 |
| --- | --- |
| 派工起点 | `HEAD = 3d6da7f`（"first commit"）+ 脏树 **53 项已跟踪修改 / 15 项未跟踪**（= 施工方回报的「45 改 + 14 新增」**不准**，我实测 68 行） |
| 复验期间落地 | **`e09cab6`（03:10:29 +0800，68 files changed, 5165 insertions(+), 603 deletions(-)）把全部脏改动入库**，其中包括上轮的 `docs/test-report.md`（405 行）。**不是我提交的**（我全程未 `commit`/`push`/`publish`）。提交者身份无法据此判定（同仓 agent 沿用用户 git 身份） |
| 提交主题异常 | `git log -1 --format=%s` 首字符为字面 "```"（fence 漏进标题）→ 建议改写提交信息，托管站历史会原样显示 |
| 读数是否仍适用 | **适用**。我逐个对撞 `git show HEAD:f` 与工作树 md5：`src/styles/styles.css` = `bdfbd8f2705f8d54dcc241e327dcbe21` SAME、`src/styles/tokens.css` = `cf328bda0e040aaee0a539ac58e13c16` SAME、`src/preset-tokens.ts` = `b786ca3637ac99e79f1ba98b2543ce68` SAME、`src/style-scope.test.ts` = `086df9cfb5a1775b939efd6aae52122c` SAME、`src/contrast.test.ts` = `727862e253bcaf35c15488593e1410da` SAME。⇒ 本轮全部产物级/真机级结论对 `e09cab6` 同样成立 |
| 装包产物三重一致 | `src/styles/styles.css` == 工作树 `dist/styles.css` == 从 `soforge-design-0.1.0.tgz` 解出的 `package/dist/styles.css`，三者 md5 全等 `bdfbd8f2…`，raw **69,630 B**（普查器报的 69,370 是**剥注释后**长度，非不一致） |

### 8.1 BLK-1（= 评审 B2）真机复验：**通过**（窄视口腿）｜`(pointer: coarse)` 真触屏：**未取证**

方法：临时消费者工程 `%TEMP%\sf-consumer`，同源 4 iframe（各 `width:500px`），先轮询 `contentDocument.title` + `body.children.length` 确认全部真加载（`ready:true`；上轮我差点读到此四帧仍是 `about:blank` 的假绿，已登记为方法学自纠），再取 `getComputedStyle(document.documentElement)`。真机 Chromium，顶层视口 1707×1035、`dpr 1.5`。

| 帧 | 引入内容 | `innerWidth` | `mq640` | 根 `font-size` | 根 `background-color` | 根 `color` | 根 `font-family` | 根 `color-scheme` | 根 inline style |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bare` | **仅 `styles.css`**，无 provider | 500 | true | **16px** | `rgba(0, 0, 0, 0)` | `rgb(0, 0, 0)` | `"Noto Sans SC"` | `normal` | 无 |
| `control` | 不引任何 CSS（基线） | 500 | true | **16px** | `rgba(0, 0, 0, 0)` | `rgb(0, 0, 0)` | `"Noto Sans SC"` | `normal` | 无 |
| `tokens` | 仅 `tokens.css`（本轮新增变体 d） | 500 | true | **16px** | `rgba(0, 0, 0, 0)` | `rgb(0, 0, 0)` | `"Noto Sans SC"` | `normal` | 无 |
| `app` | CSS + `ThemeProvider`（nexus/light） | 500 | true | 12.5px | `rgb(241, 245, 250)` | `rgb(18, 24, 43)` | `"HarmonyOS Sans SC", Rajdhani, …` | `light` | `color-scheme: light;` |

判据逐条：(a) bare 变体在 500px 窄视口下根字号仍是 **16px**，且 `background-color`/`color`/`font-family`/`color-scheme`/inline 与「不引 CSS」基线**逐字段全等** ⇒ 组件样式表不再染宿主根元素；(d) tokens-only 变体同样全等于基线（`:root` 只带 `--ui-*` 自定义属性，不改宿主可继承属性）；(b) 应用变体仍拿到全部主题值（含 `color-scheme: light`，以及 `body { font-size: 14px }` 生效后的 `bodyFontSize:"14px"`），说明**修的是泄漏、不是能力**；宿主顶层（无 media 命中）根字号 16px 作对照。⇒ **BLK-1 正式关闭**（`src/styles/styles.css:3344-3352` 现仅 `html[data-ui-theme] body` + `.ui-button` 两条规则）。

未取证腿：四帧 `mqCoarse` 实测均 `false`，内建 Browser 无媒体模拟能力 → **未能真机翻转 `(pointer: coarse)`**。替代证据为产物级同源性：两条分支共享**同一 media 块、同一规则体**，差异只在 selector，而 `max-width:640px` 分支已被上表证明不再外溢到宿主根；泄漏判据与指针类型无关。故登记为「部分取证」，不影响 BLK-1 关闭结论。

### 8.2 产物级未限定选择器普查（类问题，非单点）：**通过**

对与上表 md5 全等的 `dist/styles.css` 重跑我上轮的括号状态机切分器 + 括号态感知的逗号切分（`%TEMP%\sf-retest\scope-census.mjs`）：

```text
file=dist/styles.css bytes=69370（剥注释后）
rules_parsed=528 selector_targets=647
counts gated-attr=7 scoped-class=639 HOST=1
:root_in_selector=0 html_bare_subject=0 body_bare_subject=2 star_subject=3 bare_type_subject=3
--- HOST-reachable selectors (1) ---
  [toplevel] .ui-popconfirm__warning > svg   {subject=svg}
--- star detail ---  html[data-ui-theme] * · *::before · *::after
--- bare-type-subject detail ---  html[data-ui-theme] body ×2 · .ui-popconfirm__warning > svg
```

判定：宿主可达未限定命中数 **0**；`body_bare_subject=2` 与 `bare_type_subject=3` 是我计数器的朴素口径，其明细全部被祖先属性门（`html[data-ui-theme]`）限定 ⇒ 宿主不可达；唯一 `HOST=1` 项 `.ui-popconfirm__warning > svg` 的祖先是 `.ui-*` 类，同样不可能命中宿主元素。**类问题在本产物上清零**。tarball 内 CSS 只有 2 个文件（`dist/styles.css` 69,630 B、`dist/tokens.css` 8,671 B），无第三个入口漏网。

### 8.3 新增门 `src/style-scope.test.ts` 灵敏度独立复检：**通过**（并测出盲区）

4 用例：① `ships no host-reachable unqualified selector in the component stylesheet`（扫 `src/styles/styles.css` **与 `dist/styles.css`**）② `keeps :root out of styles.css, including inside media blocks`（仅 src）③ `limits tokens.css :root to --ui-* custom properties only`（src+dist，要求恰好 1 条 `:root`、非 token 声明为 0、声明数 > 40）④ `counts the leak it is meant to catch (sensitivity guard, no line-start anchor)`（把上轮泄漏原形喂给自己，断言必须抓到 `line 2 in @media …: :root`）。

独立反向注入（不采信施工方自证，日志 `%TEMP%\sf-retest\inject-red.log`）：

- 在 `src/styles/styles.css:3345` 前插入带缩进的 `  :root { color: #123456; }` → `npx vitest run src/style-scope.test.ts` **变红**：`Tests 2 failed | 2 passed (4)`，报错原文含 `+   "src/styles/styles.css line 3345 in @media (pointer: coarse), (max-width: 640px): :root"`，即**缩进导致行首锚定失效这一形态正是它能抓的**（`grep -nE '^[[:space:]]*:root'` 会漏，它不漏）。
- 同一注入改到 `dist/styles.css` → 用例①同样变红并点名 `dist/styles.css line 3345` ⇒ **该门确实管产物，不只是管源文件**（回答派工疑点：源文件由 ①②③ 覆盖、产物由 ①③ 覆盖；只有 ② 是 src-only，其产物侧等价断言由 ① 承担）。
- 删除注入 → 4 用例全绿，且 `md5sum dist/styles.css src/styles/styles.css` 双双复原为 `bdfbd8f2705f8d54dcc241e327dcbe21`（与注入前对撞一致，证明还原干净、无残留）。
- **盲区（注入后仍判绿）**：注入裸元素选择器 `button { color: red }` 或 `html:not([data-ui-theme]) body { … }` 形态，门不给红 ⇒ `isHostReachable` 只覆盖 `:root`/裸 `html`/裸 `body`/无根 `*` 四类。当前产物 0 命中该形态，故**不构成本轮缺陷**，登记为门加固建议（P2 级）。

### 8.4 浅色语义色实机对比度：**通过**（三套 light 全部复现，施工方报的 3 个数都能定位到口径）

真机（`getComputedStyle` 取 `color`，祖先 `background-color` 链预乘 alpha 合成，`color-mix()` 已由 Chromium 展平）+ 库自带纯函数（`getPresetVars`/`mixColors`/`contrastRatio`）+ 我独立的亮度/对比度实现，三轨互撞。

| 预设:模式 | `.ui-tag--info`（12% tint on surface） | 同左 on page | `.ui-alert--info` 描述文字 | `.ui-alert--info` icon | **反向对照** `#4f7cff` on `#fff` |
| --- | --- | --- | --- | --- | --- |
| ironcore:light | **5.724**（fg `rgb(133,77,14)` / bg `rgb(240,234,226)`） | 5.082 | 6.061 | 6.488 | **3.711**（< 4.5，判红有效） |
| nexus:light | **6.443**（fg `rgb(0,91,102)` / bg `rgb(224,235,237)`） | 5.916 | 7.573 | 7.453 | 3.711 |
| daylight:light | **6.043**（fg `rgb(21,94,117)` / bg `rgb(227,236,238)`） | 5.645 | 5.228 | 6.945 | 3.711 |

与施工方报的 4.93 / 5.73 / 5.47 对撞：三者我都能复现，且确认它们是**同一门里的不同配对**（不是同一对的三种写法）——`4.933` = ironcore:light 墨值 **14% tint on `bg-page`**（即该预设的门内最小值）、`5.724 ≈ 5.73` = ironcore:light `.ui-tag--info` 的 12% tint on surface、`5.47` = daylight:light 墨值 **14% tint on `bg-page`**。三套 light 全部 ≥ 4.5，真机取样最低 **5.082**、门内最严档最低 **4.933**。

门内最小值全量复算（5 预设 × 5 墨 × 4 面 × {0,10,12,14}% = 80 对/预设，走公开 API `getPresetVars`）：`ironcore:dark 4.655 / ironcore:light 4.933 / nexus:dark 5.017 / nexus:light 5.230 / daylight:light 5.320`，每套 `below4.5=0` —— 与施工方自称「改后 5 套预设最低 4.66/4.93/5.02/5.23/5.32」**逐一吻合**。B1 的 `SEMANTIC_INKS` 3 → 5 亦实测到位（`src/contrast.test.ts` 含 `--ui-color-info`、`--ui-color-primary`，值从 `PRESET_TOKENS` 运行时读取，无手抄 hex）；`README.md:157` 已改写为可判伪的无障碍声明（点名 5 墨 × 4 面 × 10/12/14% tint + 24% pressed 走 3:1 非文字门）。

**未取证（1 条，不改变结论）**：施工方自称「改前同一门 48 条失败」我复现不出来——提交态 `tokens.css` 虽含旧墨值 `#985600/#007a86/#0e7490` 与 78% 混合比，但与工作树另有约 69 行无关差异，我的沙箱重跑只得到 5 条失败/不同的配对集 ⇒ 该历史基线不等于其「改前」现场，按**未取证**登记（属历史叙述，非发布判据）。

### 8.5 上轮三项 0 覆盖的手工项复测：**通过 2 项 + 部分通过 1 项**，媒体翻转**未取证**

1. `<UiSpace size={24}>` computed gap —— **通过**：横向 `gap: 24px`、纵向 `gap: 24px`、`--ui-space-gap: 24px`，且渲染后相邻子元素 `rectDeltaY = 24`（实测几何间距，非只看声明值）；同页 `large` 档读数 16px，规则锚点 `styles.css:2324 gap: var(--ui-space-gap, 8px)`。
2. 四组件「键盘到末尾时高亮项是否在面板可视区」—— **通过**（真机 rect 对滚动容器读数，脚本 `%TEMP%\sf-retest\kb-probe6.js` / `kb-probe8.js`）。关键仪器纠正：`UiSelect`/`UiDropdown` 的高亮走 `aria-activedescendant`（焦点留在 trigger），`UiMenu` 内联列表走真实 DOM 焦点；且 React 19 下**同步紧循环派发 keydown 不会推进 state**，每次按键之间必须让出一个宏任务（我用 `MessageChannel` 往返，实测 1–2 ms/次，顺带避开隐藏页 `setTimeout` 节流）：

| 组件 | 到末尾方式 | 末尾项 | 滚动容器 | `scrollTop` 前→后 | `maxScroll` | 高亮在可视区 |
| --- | --- | --- | --- | --- | --- | --- |
| `UiSelect` | trigger 上 `End` | `#ui-select-_r_0_-option-39`（40 项之末） | `.ui-popover.ui-select__menu`（`overflow-y:auto`、`max-height:320px`） | 0 → 969.33 | 974 | **是**（`bottomGap 2.3`、`topGap 285.7`） |
| `UiDropdown` | 焦点入面板后 `End` | 第 39/40 个 `.ui-dropdown__item`（`isLastItem:true`） | `.ui-dropdown__menu` | 0 → **974** | 974 | **是**（`bottomGap 7`；`Home` 回落 item 0 且 `scrollTop` 回 0） |
| `UiMenu`（内联） | trigger 上 `End` | 「menu item 39」（40 项之末） | `.ui-menu.ui-menu--vertical` | 0 → **1163.33** | 1163 | **是**（`bottomGap 0.7`，`scrolledToEnd:true`） |
| `UiDatePicker` | 日历内方向键 + 末格 | 最后一格「31」（39 兄弟之末） | **无内部滚动容器**（`overflow-y:visible`、`max-height:none`） | — | — | **是**（日历盒 rect 693–943 完整落在 1035 视口内；`ArrowRight` 逐日 2→3→4→5→6→7 正常推进） |

  附带口径说明（不是缺陷，是探针解释项）：`UiDropdown` 的 trigger 上 `ArrowDown` **不移动高亮**，因为 `src/components/UiDropdown.tsx:192` 的分支是 `if (!open && …)` —— 已展开时箭头键由**面板**的 `handleMenuKeyDown`（`:198-232`，`MENU_KEYS = ['ArrowDown','ArrowUp','Home','End']`）处理；且 `:238-243` 的 effect 在 open 时自动聚焦首项。我的 fixture 用 `defaultOpen` 挂载（真机点击开合路径不可用：`visibilityState:"hidden"` 的隐藏页里 `requestAnimationFrame` 停摆），所以「打开即聚焦首项」这一步没跑到 ⇒ 「trigger 直接按方向键」这一子形态登记为**未取证（fixture 限制）**，面板内键盘导航本身已取证通过。
3. `prefers-reduced-motion` 真机翻转 —— **未取证**：内建 Browser 无媒体模拟（实测 `matchMedia('(prefers-reduced-motion: reduce)').matches === false`、`(pointer: coarse) === false`、`(hover: hover) === true`）。本轮新增两条替代腿：产物级 `@media` 清单实测 `styles.css` 只有 3 个 media 块（`:3295 max-width:480px`、`:3344 (pointer: coarse), (max-width: 640px)`、`:3472 prefers-reduced-motion: reduce`），`tokens.css` 0 个；且真机遍历 `document.styleSheets`，匹配 `pointer: coarse|max-width:640` 的规则数 **= 1**，与 BLK-1 修复点唯一对应。

### 8.6 闸门与发布态：**全绿**（清洁树下的 `pack:check` 通过态未取证）

| 命令 | 结果 |
| --- | --- |
| `npx tsc --noEmit` | `tsc_exit=0`（脏树与 `e09cab6` 各跑一次，均 0） |
| `npx vitest run` | `vitest_exit=0`；`Test Files 18 passed (18)`、`Tests 186 passed (186)`、`Duration 3.54s`（两次独立复跑同口径） |
| `npm run build` | `build_exit=0`；产后 `md5sum dist/styles.css` = `bdfbd8f2…`（与 src 全等 ⇒ dist 未漂移） |
| `ALLOW_DIRTY=1 npm run pack:check` | `packcheck_exit=0`；原文 `Package check passed: soforge-design-0.1.0.tgz, 54 files, 749043 B unpacked, 40 components, 59 runtime exports.` + `Registry check: soforge-design@0.1.0 is not published yet.` |
| `node scripts/verify-peer.mjs` | `peer_exit=0`；`react=18.2.0 @types/react=18.3.32`、`our published types, unique to @types/react@18: clean`、`also red under the repo's own React 19 types: 0`、`consumer usage: clean`、`verdict: PASS (tsc exit 0)` |
| `npm publish --dry-run` | `publish_exit=1`，**且未发生任何发布**。实测 `prepublishOnly` 在 `--dry-run` 下确被触发（`npm error command … npm run typecheck && npm test && npm run build && npm run pack:check`），失败点是 `scripts/check-package.mjs:31` 的脏树门（`Commit the release revision, or set ALLOW_DIRTY=1 to opt out.`）；日志中 `Publishing` 0 命中。**唯一脏项是我自己正在改的 `docs/test-report.md`** ⇒ 门是活的、且严格到连文档脏都拦 |
| tarball 对撞 | 54 文件（`tar tzf` 行计数 = 54，与上轮同数）/ 未解压 **749,043 B**（`tar tzvf` 求和，与 `pack:check` 报的 749043 字面一致）/ 打包 **155,222 B**。上轮为 54 / 747,500 / 153,805 ⇒ **+1,543 B 未解压、+1,417 B 打包**。文件数不变即无新增入口漏包。**逐文件归因未做 → 登记为缺口**（我没保留上轮逐文件清单）；`dist/index.js.map` 由 388,930 → **388,696 B**（51.89% 未解压），`sourcesContent` 仍内嵌 **46** 个 TS 源（含 `src/preset-tokens.ts`、`src/locale.tsx`） |

### 8.7 计数全链路对账：**全部一致**（硬编码点已逐个点名）

| 指标 | 报的口径 | 我的独立实测 | 结果 |
| --- | --- | --- | --- |
| `--ui-*` 定义（tokens.css `:root`） | 51 | 自写解析器 `totalDecls 51 / uiVars 51 / nonUi []`；`scripts/token-census.mjs` 同口径 → `tokens.css unique --ui-* definitions = 51`、`preset-tokens.ts key counts = 6 块各 51` | ✅ 一致（上轮 53 作废） |
| 公开类型数 | 120 | `src/index.ts` 的 `export type {…}` 展开聚合 = **120**；`src` 内 `^export (interface\|type)` 行计数 = **120** | ✅ 一致（上轮 118；差值正是 `UiCardProps` 拆出的 2 个） |
| `color-mix()` 次数 | 57 | `styles.css` **39** + `tokens.css` **18** = **57**，README:196 的括号拆解「57 declarations: 39 in the component stylesheet, 18 in `tokens.css`」**逐字吻合**；另 `preset-tokens.ts` 34 处不属该口径 | ✅ 一致（上轮 58 作废） |
| `Ui*` 导出 | 40 | `src/components/*.tsx` 的 `export (const\|function\|class) Ui…` = **40**；`pack:check` 自报 `40 components`；README:3 亦为 40 | ✅ 一致 |
| 运行时导出 | 59 | `src/index.ts` 值导出聚合 = **59**；`scripts/check-package.mjs:92` 的 `runtimeExports` 清单长度 = **59**，且 `:157` 反向算 `unregistered`（双向对账）；`pack:check` 自报 `59 runtime exports` | ✅ 一致（台账早期「51」为改前口径） |
| 测试文件 / 用例 / `expect(` | 18 / 186 | vitest 实跑 **18 / 186**；`src` 内 `\bexpect(` = **547**，与 `docs/RELEASE-GAPS.md:629`「17 文件/179 用例/530 → 18 / 186 / 547」对撞 | ✅ 一致 |
| 惰性 token 残留 | 0 | `ui-decoration` 于 `src`/`playground`/`dist` = **0 处**；`ui-color-pressed-overlay` = **0 处**；`token-census` 的无消费者清单收缩为 2 项 `--ui-color-secondary`/`--ui-color-on-secondary`（后者连 playground 也无消费者） | ✅ 一致 |
| `grep -nE '^[[:space:]]*:root' styles.css` | 0 | 该行式实测 **0**；更严的全文 `:root` 出现数也是 **0**（`grep -c ":root" src/styles/styles.css` → `0`） | ✅ 一致 |
| 其他硬编码数字点名 | — | `README.md` 里可判伪的数字句只有 `:3`（40 components）、`:196`（57 = 39 + 18、`:where()` 4、`@supports` 0、Chrome/Edge 111+/Safari 16.2+/Firefox 113+）与 `:214`（`npm run verify:peer`）；我另测 `:where(` = **4**、`@supports` = **0**，均吻合 | ✅ 无残留失实 |

元数据/文档类改动点名复验（均**通过**）：

- **B3**：`README.md:144` 的 `onOpenChange(open: boolean)` 行已**摘掉 `UiMenu`**（列出的仍是 7 个浮层组件）；`README.md:145` 新增 `onOpenChange(openKeys: string[])` 行，说明为「the currently open submenu keys, not an open flag」⇒ 与 `UiMenu` 的多层语义一致，两行不再互相矛盾。
- **`package.json:59`** 已补 `"gen:tokens": "node scripts/gen-preset-tokens.mjs"`；我实跑该脚本可再生 `src/preset-tokens.ts`，与提交态 md5 `b786ca36…` 同口径。
- **`UiCard.tsx`**：`interface UiCardShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onClick' | 'onKeyDown'>` + 判别联合 `UiCardInteractiveProps = … & { interactive: true; onClick?; onKeyDown? }` / `UiCardStaticProps = … & { interactive?: false; onClick?: never; onKeyDown?: never }` ⇒ 「不写 `interactive` 就传 `onClick` 是编译错误」在类型层成立（`scripts/props-census.mjs` 把它列为 `aliasIntersection = 3`）。
- **`scripts/check-package.mjs:15-24`** 缺 `node_modules` 时 **fail-closed**（先判 `node_modules` 与 `node_modules/react/package.json`，不存在即 `throw` 可读提示，注释明写「Never downgrade this to a skip」）⇒ 上轮第 6 条易用性问题已闭环。
- **`README.md:219`** 新增「Never publish with `npm publish --ignore-scripts`」段，而我对 `--dry-run` 的实测（§8.6）恰好独立复现了它描述的门闩链路。
- **`scripts/token-census.mjs`、`scripts/props-census.mjs`** 存在且可跑（各自 exit 0），输出与我的手工口径一致。

### 8.8 本轮判定：**代码层可发布；仍有 1 个新增阻塞项（流程类）**

- **BLK-1 已正式关闭**（§8.1 真机对照 + §8.2 类普查清零 + §8.3 防复发门已证灵敏）。
- 代码/产物层**无新增阻塞**：§8.2–§8.7 全绿。
- **新增阻塞项 BLK-2（发布流程）**：复验期间 `e09cab6` 把待发布内容入库了，但它**不包含本轮的报告修订**，而 `npm publish --dry-run` 实测证明任何脏项都会被 `pack:check` 拦下 ⇒ 发布前必须再落一次提交（本报告 + 把提交信息里字面 "```" 修掉）。这不是库缺陷，是「发布修订号未定」的口径缺口，须由 Leader 在带用户 OTP 发布前一并处理。
- 未取证清单（**不得折算为通过**）：① `(pointer: coarse)` 真触屏翻转；② `prefers-reduced-motion` 媒体条件匹配翻转；③ `UiDropdown` trigger 直接按方向键的开合态；④ 施工方「改前同一门 48 条失败」的历史计数；⑤ tarball +1,543 B 的逐文件归因；⑥ 清洁树下的 `pack:check` 通过态（被我自己的文档脏项拦住）。

### 8.9 本轮方法学自纠（新登 4 条）

1. **假绿差点再次成立**：首次四帧全报 16px，实为帧仍 `about:blank`（`href:"about:blank"`、`bodyLen:0`）；补 `__diag()` + 轮询等待后才取得真读数。⇒ 同源 iframe 读数前必须先证「帧确实加载了目标文档」。
2. **仪器造成的假失败**：把「stuck@3/@4」当成产品缺陷，实际是 (a) `UiSelect`/`UiDropdown` 高亮走 `aria-activedescendant` 而非 DOM 焦点，(b) React 19 下同步派发 keydown 不刷 state。改用「每键一次宏任务」后同一判据全部通过。
3. **跨组件串味的探针**：全局兜底选择器让 `UiDropdown`/`UiDatePicker` 行报出 `hlId:"ui-select-_r_0_-option-0"`（浮层是 portal，`#sec-dropdown` 内查不到自己的面板）。重写为「高亮必须落在被检面板 root 内，否则输出 `activedescendant_outside_panel:<id>`」，并要求 `panelRoot` 先取 portal 节点。
4. **纯函数误用**：`mixColors(ink, 'transparent', 12)` 返回 `{r:null}` —— 该 API 收 `UiRgb` 对象且 `parseColor('transparent')` 直接抛错，混合比也已除过 100。按签名喂对之后结果 `rgb(224.4, 235.3, 236.6)` 与 Chromium 的 `rgb(224,235,237)` 吻合。登记为探针口径纠正，不是库缺陷。

---

## 附录 A：本次用到的可复现材料（均在临时目录，未入库）

- `%TEMP%\sf-consumer\`：`package.json`、严格 `tsconfig.json`、`src/App.tsx`、`src/p03-probe.tsx`、`vite.config.mjs`、`fixture/{app,control,bare}.html`、`fixture/app.tsx`、`vite.fixture.config.mjs`、`serve.mjs`（127.0.0.1:5199 静态服务，已停）
- `%TEMP%\sf-verify\`：`soforge-design-0.1.0.tgz`(153,805 B)、`nomap.tgz`(74,342 B)、解包树 `pkg/`、`token-dead.mjs`、`md-table-check.mjs`、`reduced-motion-scan.mjs`（口径见 5.3）、`rm-detail.mjs`（逐条映射）、`rm-sync.mjs`（括号平衡自检：`open=545 close=545 balanced=true`）、`rm-cascade.html` + `srv.mjs`（127.0.0.1:5207，仅回读仓库 `dist/styles.css`，md5 一致）
- `%TEMP%\sf-clean\`：提交态副本（`git commit 90f8b33`），用于证明 git 门不自锁
- **2026-12-12 复验轮新增**（`%TEMP%\sf-retest\`）：`scope-census.mjs`（§8.2 普查器）、`inject-red.log`（§8.3 注入变红原始输出）、`styles.css.bak`/`dist-styles.css.bak`/`oldgate/`（注入前后副本，用于 md5 复原对撞）、`tokens.HEAD.css`（提交态对照）、`contrast-probe.js`（§8.4 真机对比度）、`kb-probe{,2,3,4,5,6,7,8}.js`（§8.5 键盘几何；1–5 为被纠正的旧口径，6/8 为最终采用）、`soforge-design-0.1.0.tgz`(155,222 B) + `tcheck/`（解包校验）、`g6/`、`g7/`（各闸门日志）
- `%TEMP%\sf-consumer\fixture\{host-probe,tokens}.html`（§8.1 的 4-iframe 对照与新增 tokens-only 变体）、`app.tsx` 补丁（`defaultOpen` + `#tone-tags-plain-default` + `#neg-control` 反向对照）；其静态服务 127.0.0.1:5199 在本轮结束时已越过 10 分钟上限、停止请求未确认，**下次复验须重启再读**
- 本报告：`docs/test-report.md`。无截图证据文件（`docs/test-evidence/` 未创建，原因见 §5）
- **2026-12-12 追加 §9**：对象为 `soforge-design@0.2.0` 候选（改名后首版），与 §1–§8 的 0.1.0 记录互不覆盖、各自独立成立。本轮材料（均在临时目录，未入库）：`%TEMP%\sf02\g1\`（基线日志 `tsc.log`/`vitest.log`/`build.log`/`packcheck.log`/`pack.log` + `soforge-design-0.2.0.tgz`）、`%TEMP%\sf02\g2\`（`chain.log`、`packcheck-allow.log`、`verify-peer.log`、`head-styles.css`、`head-pt.ts`、`rename-parity.mjs`、`edit-hunks.mjs`、`anim.log`、第二次打包 tgz 与 md5 记录）、`%TEMP%\sf02\consumer19\`（React 19 消费者：`src/consume.tsx`、`src/oldname.tsx`、`tsconfig{,.raw,.oldname}.json`、`env.d.ts`、`probe-exports.mjs`、`probe-resolve.mjs`、`tsc{A,B,C,D}.log`、`jsdom-mount.mjs`）、`%TEMP%\sf02\consumer18\`（React 18.2 消费者：`ssr-smoke.mjs`、`jsdom-mount.mjs`、`alias-runtime.mjs`、`anim-census.mjs` 与 `ssr.log`/`jsdom18*.log`/`alias.log`/`anim.log`）；本轮同样**无截图证据文件**

---

## 9. 2026-12-12 「0.2.0 改名后首版」下游消费者验收（stageId `rename-accept`）

- 验收人：Agent「测试验收」。测量窗口：本地 04:5x–05:1x。
- 对象：`D:/code/github/soforge-design`，`git rev-parse HEAD` = `9bdceae`（0.1.0 旧名发布态），工作区 = 0.2.0 候选（`git status --porcelain` 全程 **122 行**，我进出各测一次皆 122）。
- 环境（实测）：`node -v` = **v24.21.0**、`npm -v` = **11.19.0**、`tsc` = 5.9.3、`jsdom` = 26。
- 授权边界（已遵守）：**未** commit / push / tag / publish，**未**访问 npm 注册表写路径与 2FA；**未改任何产品代码**（写入只发生在 `%TEMP%\sf02\` 与本报告；仓库内 `src/preset-tokens.ts`、`dist/` 由 `gen:tokens`/`build` 生成，逐字节对撞见 §9.5 证明为无变化）。
- 消费者姿态：全部下游读数来自 **`npm i <本地 tarball>` 的真实安装树**（无 symlink、无仓库内 import）。

### 9.0 Leader 冻结基线的独立重现

| 冻结项 | Leader 口径 | 我的独立实测（原始读数） | 判定 |
| --- | --- | --- | --- |
| typecheck | rc=0 | `npm run typecheck` → `tsc_rc=0` | 通过 |
| 测试 | 22 files / 214 tests | ` Test Files  22 passed (22)` / `      Tests  214 passed (214)`，`Duration 3.50s` | 通过 |
| pack:check | 54 files / 760,888 B / 40 / 59 | `Package check passed: soforge-design-0.2.0.tgz, 54 files, 760888 B unpacked, 40 components, 59 runtime exports.`（`ALLOW_DIRTY=1`，见 §9.5） | 通过 |
| npm pack | 159,951 B / sha1 `ee96dc07…` | 05:05 重打包：`159951` B，sha1 = `ee96dc07e0b4d19b0c20bb28a46a73a3ddab2a2c`（与 04:5x 的 g1 包同哈希 ⇒ 打包确定性成立） | 通过 |
| 旧名残留 0 | 代码口径 | `src scripts playground` 内含 `\bUi[A-Z]` 的文件数 = **0**、出现次数 = **0**；`data-ui-theme`（src+dist）= **0**；`dist` 内 `--ui-` = **0** | 通过 |

### 9.1 必做项 1 — 真实 tarball 安装与类型面（无别名口径）

- 新目录 `%TEMP%\sf02\consumer19`：`npm i soforge-design-0.2.0.tgz react@19 react-dom@19 @types/react@19 @types/react-dom@19 typescript@5.9.3`（落地 `react=19.3.1`、`react-dom=19.3.1`、`@floating-ui/react=0.27.20`）。
- 运行时导出普查（`Object.keys(await import('soforge-design'))`）：`version=0.2.0`、`total_exports=59`、`^So[A-Z]` 组件 **40**（名单逐条列出，`SoAlert…SoTooltip`）、`hasUi_prefixed=`（空）、非 So* 的 19 个 = `LocaleProvider MessageProvider PRESET_THEMES ThemeProvider contrastRatio createTheme defineLocale formatString getPresetVars isColor message mixColors parseColor readableTextColor resolveThemeVars useLocale useMessage useTheme zhCN`。
- 子路径解析（`createRequire` 实装解析 + `statSync` 字节）：`soforge-design` → `node_modules/soforge-design/dist/index.js` **205,444 B**；`soforge-design/styles.css` → `dist/styles.css` **69,630 B**；`soforge-design/tokens.css` → `dist/tokens.css` **8,671 B**；`soforge-design/package.json` **2,518 B**。
- `npx tsc --noEmit`（`strict` + `skipLibCheck:false` + `moduleResolution:bundler` + `types:[]`）覆盖消费者 TSX（`ThemeProvider`/`LocaleProvider`+`defineLocale`/`SoButton size="default"`/`SoInput` 双通道/`SoTable<T>`/`SoDatePicker mode="date"`/`SoPagination currentPage`/`SoModal open·onOpenChange·onConfirm·onConfirmError`/两个 CSS 子路径）：
  - 腿 A（带 `env.d.ts` CSS 垫片）rc=**0**；腿 B（include 去掉垫片）rc=**0**；腿 D（彻底删除 `env.d.ts`）rc=**0** ⇒ **CSS 子路径自带类型，消费者无需 ambient 声明**。
  - 腿 C（故意旧名片段 `src/oldname.tsx`：`import { UiButton }`、`import { UiTable }`、`import type { UiTableColumn }`）rc=**2**：
    `error TS2305: Module '"soforge-design"' has no exported member 'UiButton'.` / `TS2305 … 'UiTable'.` / `TS2724: '"soforge-design"' has no exported member named 'UiTableColumn'. Did you mean 'SoTableColumn'?` ⇒ **无别名、无 deprecate 的改名口径在类型面成立**。
- `SoTable` 的 `dataSource` / `SoTableColumn` 的 `dataIndex` 在消费者代码里编译通过，运行面对撞见 §9.6。

### 9.2 必做项 2 — React 18.2 运行时冒烟（真实包，非测试框架）

- `%TEMP%\sf02\consumer18`：`npm i react@18.2.0 react-dom@18.2.0 <同一 tarball>` **成功**（`react=18.2.0 react-dom=18.2.0 soforge=0.2.0`）——Node v24.21.0 下无 engine 阻断，无需 `--force`。
- `renderToString` 同一棵树（`ThemeProvider nexus/dark` + `LocaleProvider` + 11 个组件）：**不抛错**，`closed_rc=0`、`closed_len=5514`。
- 产物读数：`role="` **6**、`aria-[a-z]+="` **19**、`class="…so-` **54**、`ui-` 类名 **0**（样例 `<button type="button" class="so-button so-button--primary so-button--default">`）。
- **`data-so-theme` = 0、`data-theme-style` = 0、内联 `--so-*:` 声明 = 0**：`src/theme.tsx:120-125` 在 effect 里写 `document.documentElement`，服务端不运行 effect ⇒ 「SSR HTML 出现 `data-so-theme`」这条**字面未达成**（不是改名缺陷，是 SSR 形态）；改名后果的属性判定改由 §9.3 的挂载态承担，SSR 首屏只靠 `tokens.css` 的 1 个 `:root` 兜底块。
- `SoModal open=true` 的第二轮：`modalOpen_len` 仍 **5514**、`modalHasDialog=false` ⇒ portal 内容在 `renderToString` 下不产出（挂载态 `role="dialog"` = 1，见 §9.3）。

### 9.3 必做项 3 — 主题层改名后果 + `@keyframes` 差集

- 载体：安装树自带 `react-dom/client` + 真包 `jsdom@26`（非测试框架），React 18.2.0 与 19.3.1 各跑一遍，四腿读数一致。
  - **leg1 老访客恢复路径**：挂载前写 `localStorage['spaceforge-react-ui-theme']='nexus'` + `…-mode='light'`，挂载时不传 `theme`/`storageKey` → `<html>` 得 `data-so-theme=nexus`、`data-theme-style=nexus`、`data-theme-mode=light`。存储键在 0.1.0/0.2.0 之间**未改**（`git show 9bdceae:src/theme.tsx:35` 与现文件同串）⇒ 该项关账（jsdom 级，真机见 §9.8）。
  - **leg2 自定义 `storageKey`（未受控）**：属性 `data-so-theme=ironcore`、`data-theme-mode=dark`；`localStorage['sf02-jsdom']='ironcore'`、`['sf02-jsdom-mode']='dark'`，而默认键仍是 `nexus`（未被覆盖）。
  - **leg3 受控 `theme="daylight" mode="dark"`**：得 `data-theme-mode=light` —— `theme.tsx:110` 有意把 `daylight` 钉为浅色，属既有语义，非改名后果。
  - **leg4 `createTheme` 自定义主题**：`<html style>` 落地 **8 条 `--so-*`**（`--so-color-primary: #7c3aed; --so-color-primary-light: #a375f2; …`），`--ui-*` **0**；`data-so-theme=acme`、`data-theme-style=nexus`（`extends` 落到样式名，正确）。
  - 全程 `[data-ui-theme]` 元素计数 **0**；`unmount()` 后三个属性与 `color-scheme` 全部还原（`attrs={}`）。
- 样式表侧对撞（安装产物，`statSync` 字节）：`dist/styles.css` `[data-so-theme=` **8** / `[data-ui-theme=` **0** / `[data-theme-style=` **24**（69,630 B）；`dist/tokens.css` `--so-*:` 声明 **184** / `--ui-` **0**（8,671 B）。**提供者写的属性名与 CSS 键选择器名一致**——这正是改名最容易静默失配的地方。
- `@keyframes` 双向差集（`anim-census.mjs` 解析 `dist/styles.css`）：定义集 5 = `so-spin, so-button-sheen, so-progress-indeterminate, so-skeleton, so-message-in`；引用集 4；**referenced-but-undefined = []**；defined-but-unreferenced = `[so-button-sheen]`（styles.css:1956 定义、全文无引用）。该死键**在 0.1.0 已存在**（`git show 9bdceae` 里 `ui-button-sheen` 同样只 1 次出现=定义处），逐名对撞 `spin/button-sheen/progress-indeterminate/skeleton/message-in` 的 head→cur 出现数为 9/1/2/9/2 完全相同，`animation*:` 声明数 5=5 ⇒ **改名未引入动画名错配**；死键登记为既有非阻塞项。CSS 里唯一 `ui-` 子串是标准字体关键字 `ui-monospace`（styles.css:1117），非旧前缀。真机 `animationName` 读数：**未执行**。

### 9.4 必做项 4 — 泄漏面

- 安装根目录 = `dist, LICENSE, README.md, package.json`；`has_src=false`、`has_playground=false`、`has_docs=false`。
- `dist/` 递归文件数 **51**，+3 个根文件 = **54**，与 `pack:check` 口径一致；`dist/**` 中名为 `Ui*` 的文件 **0**，`dist/components` 下 `So*` 前缀 **39**、`Ui*` 前缀 **0**。

### 9.5 必做项 5 — 闸门链复跑

| 门 | 命令 | 读数 | 判定 |
| --- | --- | --- | --- |
| peer 验证 | `npm run verify:peer` | `verify_peer_rc=0`；`React 18 peer type verdict: react=18.2.0 @types/react=18.3.32 typescript=^5.8.3 / our published types … clean / consumer usage: clean / third-party lib noise: 0 / verdict: PASS (tsc exit 0)` | 通过 |
| 包门（裸跑） | `npm run pack:check -- --skip-registry` | **rc=1**：`Error: working tree is not clean — publish ships what is here, not what is committed:` + `Commit the release revision, or set ALLOW_DIRTY=1 to opt out.`（122 脏项） | **失败（流程）** = BLK-2 仍未闭环，非改名缺陷 |
| 包门（放行） | `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` | `allow_rc=0`，`ALLOW_DIRTY=1: skipping the working-tree cleanliness gate.` + §9.0 那行 census | 通过 |
| token 生成漂移 | `npm run gen:tokens` ×2 + `git diff --numstat src/preset-tokens.ts` | 两次运行后 md5 恒等 = `536aec743f6238a3736a7b8ba29ed926`；`git diff` = **309/309 行**，但 HEAD 版该文件含 **307 处 `--ui-`、无其他 `ui-` 形态**；把 HEAD 版做机械改名（`ui-`→`so-`）后与现文件逐字符比，**仅 2 行不同**且都是类型名 `UiTheme`/`UiThemeMode`；随后 `npm run build` 重跑，`dist/index.js`/`styles.css`/`tokens.css` md5 = `a60fd570…`/`4aa020eb…`/`b55874f3…`，与已安装 tarball 内三个文件**逐字节相同** ⇒ 生成器无漂移 | 通过（判据替代，见下） |
| 全量测试 | `npm test` | `vitest_rc=0`，22 files / 214 tests | 通过 |

> 「`gen:tokens` 后 `git diff --stat src/preset-tokens.ts` 必须为空」这条在脏树上**先天无法成立**（改名本身就重写该文件），我改用「机械改名后逐字符相等 + 生成幂等 md5 + 构建产物 md5 对撞」三重替代判据，原始读数已贴出，供 Leader 决定是否接受替代口径。

### 9.6 别名优先级的运行时对撞（安装树 + React 18.2 + jsdom）

`A_both={hasData:true, hasDataSource:false}`（同时传 `data`/`dataSource` ⇒ **data 胜**，`dataSource` 未被读）；`B_dataSourceOnly={hasDataSource:true}`；`C_dataOnly={hasData:true}`（函数 `rowKey` 亦可用）；`D_keyWins={showsAmount:true, showsName:false}`（列 `{key:'amount', dataIndex:'name'}` ⇒ **key 胜**）；`E_onValueChange={calls:1, first:["onValueChange","hello"]}`；`F_onChange={calls:1, first:"typed"}`（`onChange` 收的是字符串，非 event 对象）。

### 9.7 改名是否只是机械改名 + 一处口径更正

- 79 个源文件（`src`/`scripts`/`playground` 的 ts/tsx/css/mjs/js，含未跟踪）中：**66 个「HEAD 版 + 机械改名」逐字符相等**；9 个另有改动：`scripts/check-package.mjs`（把组件计数正则从 `^Ui[A-Z]` 换成 `^So[A-Z]` + 文案，属改名必要项）、`src/utils.ts`（+36/−2：`NO_PENDING` 哨兵与 `useControllableState` 去重修复，注释自证为 **P2-1**）、`src/components/{SoButton,SoDrawer,SoModal}.tsx`（**剥离注释后代码体与 HEAD 逐字符相等**，只新增命名说明注释）、`src/components/SoTable.tsx`（+33 行注释 + `key` 变可选 + `dataIndex`/`dataSource` 别名 + `fieldOf`）、3 个测试文件；另有 **4 个全新测试文件**：`controllable-state`、`naming-vocabulary`、`overlay-close-channel`、`table-alias`。
- CSS：`src/styles/styles.css` 与 `src/styles/tokens.css` 均等于「HEAD 版机械改名」（`blanket_rename_equal=true`、`tokens equal=true`）⇒ 改名轮**未夹带样式行为改动**。
- **口径更正（须由 Leader 落账）**：验收项 1 写的是「`dataSource` / `dataIndex` 别名在 0.2.0 必须**仍然**可用（round-1 定的兼容口径）」，但已发布 0.1.0 产物里 `dataSource`/`dataIndex` 出现数各为 **0**（`git show 9bdceae:src/components/UiTable.tsx` 无该二名；解包 `%TEMP%\sf-retest\soforge-design-0.1.0.tgz` 的 `package/dist/index.js` 亦为 0），`key` 在 0.1.0 是必填。⇒ 别名是 **0.2.0 新增的向后兼容面（additive）**，不是从 0.1.0 保留下来的旧行为；本项验收结果仍为通过，但「仍然」这一前提不成立。

### 9.8 判定与未闭环清单

**判定：改名面可发布（0.2.0 的 5 项必做验收中 1/3/4 通过、2 通过但含 SSR 字面未达成、5 除包门的脏树自锁外全绿）。阻断项 1 个，仍是流程类：BLK-2 —— 工作区 122 处未提交改动使 `pack:check` 裸跑 rc=1，发布前必须先把 0.2.0 候选落一次提交。**

未执行 / 未取证（**不得折算为通过**）：① 真机浏览器下的 0.2.0 属性、`animationName`、计算样式读数（本轮为 jsdom + 静态差集）；② `(pointer: coarse)` / `prefers-reduced-motion` 真机翻转；③ axe + 读屏矩阵；④ Node 18 引擎下真实运行（只验了 peer 类型链与 `engines` 字段）；⑤ 真机（非 jsdom）老访客 localStorage 恢复；⑥ CI 链从未执行；⑦ `SoModal open` 在真实 SSR（Next/Vite）下的水合差异（`renderToString` 不产出 portal，水合期补挂的行为未测）。

### 9.9 本轮方法学自纠（新登 5 条）

1. **仪器假失败**：首版 jsdom 探针抛 `ReferenceError: requestAnimationFrame is not defined`（`dist/index.js:4383` 用裸 `requestAnimationFrame`），是我只暴露了 `window/document/navigator` 的桩缺陷；补 `requestAnimationFrame`/`cancelAnimationFrame` 后 rc=0。登记为探针纠正，不是库缺陷（浏览器/真实 jsdom 环境该全局本就存在）。
2. **字节口径**：`readFileSync(...,'utf8').length` 对 `styles.css` 报 69,370，而 `statSync` 报 69,630 —— 差 260 来自多字节字符（该文件 CR=0、纯 LF），我上一轮「差值=注释剥离」的解释**作废**；文件级字节数一律以 `statSync`/`ls -l` 为准。
3. **Git Bash 路径陷阱**：`git show … > /tmp/x` 落到 `D:\tmp`，node 读不到；`tar xzf C:/…` 被当成远程主机（`Cannot connect to C:`）。一律改 `%TEMP%` 绝对路径或 `/c/…` 形式。
4. **parity 表须保护例外**：机械改名比对必须豁免 CSS 关键字 `ui-monospace` 与有意不改的存储键 `spaceforge-react-ui-theme`，否则 9 个「另有改动」里会多算出假阳（首版脚本把 theme.tsx 误判为改动）。
5. **脏树下的「diff 必须为空」类判据先天失效**：`gen:tokens`、以及任何以 HEAD 为对照的门，在未提交的重命名轮上都须先换成幂等/产物 md5 类替代判据，并显式登记替代理由（见 §9.5 脚注）。

---

## 10. 2026-12-12 Round 3：`soforge-design@0.2.0` 真注册表下游消费者验收

> 本节是台账里**第一条以公共 registry 产物为对象**的记录（§1–§8 对象 = 0.1.0 工作树/提交，§9 对象 = 本地 `npm pack` 候选）。结果消息 `89988f6e-e6d6-8435-8a82-0157ff9327d1`；本轮只写本文件（授权范围 = `docs/test-report.md`），临时目录里的完整表格版报告在 `%TEMP%\acc-020\REPORT.md`。

### 10.0 对象、边界与防缓存口径

- 对象：**`npm i soforge-design@0.2.0` 从注册表落地的安装树**（非本地 tarball、非仓库内测试、非 symlink）。
- 仓库参照：`git rev-parse HEAD` = `0db77b4`（= tag `v0.2.0`），`git status --porcelain` = **9 行**（`.github/workflows/ci.yml`、`CHANGELOG.md`、`README.md`、`docs/RELEASE-GAPS.md`、`package.json`、`playground/src/main.tsx`、`scripts/check-package.mjs`、`src/ssr.test.tsx`、新增 `playground/tsconfig.json`）——**全部非本轮我所写**，未回退、未 `add`，其读数不进本节口径（批次 A/B/C 在动）。
- 验收目录：`%TEMP%\acc-020\`（React 18.2 peer 腿另在 `%TEMP%\acc-020-r18\`）。仓库侧本轮零写入（除本文件），无 git 写操作、无 publish、未碰注册表写路径与 2FA。
- 环境：Windows 11 10.0.26300 x64 / Git Bash / `node -v` = **v24.21.0** / `npm -v` = **11.19.0** / `tsc` = 5.9.3 / `jsdom` = 26 / `react=react-dom=19.3.1`（npm 自动装齐 peer）。
- 注册表读数一律**双取**（Leader 14:18 的缓存坑）：`curl -s https://registry.npmjs.org/soforge-design`（packument 落 `packument.json`）+ `npm view … --prefer-online`；两者一致才采信。本轮**未复现** E404/陈旧读数。

### 10.1 十项判据（判据 / 命令 / 实测 / 结论）

| 判据 | 命令 | 实测 | 结论 |
| --- | --- | --- | --- |
| 1 从零安装 | `npm init -y`；`npm i soforge-design@0.2.0 --prefer-online --no-audit --no-fund`；`npm ls` | `install_rc=0`，**`added 11 packages in 35s`**；`acc-020@1.0.0 … └── soforge-design@0.2.0`；`node_modules` = `@floating-ui lucide-react react react-dom scheduler soforge-design tabbable`；`install.log` 内 `warn/ERESOLVE/UNMET` 命中 0 | 通过 |
| 2 指纹三方对齐 | `curl` packument；`curl -o registry-0.2.0.tgz …/-/soforge-design-0.2.0.tgz`；`sha1sum`；node 现算 sha512 | registry `dist.shasum=971f4a76ec551159abe768438fa7041899719f31`；我下载的包 **168,580 B**，现算 sha1 = `971f4a76ec551159abe768438fa7041899719f31`（**一致**）；现算 `sha512-I/+lMHiEoBSQNdNcxaEhAG3MCfMVsSuNSY+xFhASydR8NZYkaY/OrK0wGm4PTH3+CDgWZcJpyPmvoASWrr91bw==` == `dist.integrity`（`integrity_match=true`）；`package.json` `version=0.2.0`；安装树 55 个文件与 tarball 解包**逐文件 md5 全等**（`path_sets_equal=true`、`files_with_different_bytes=[]`） | 通过 |
| 3 导出面 | `Object.keys(await import('soforge-design'))` | **`total_exports=59`**、**`^So[A-Z]` = 40**、**`has_version_export=false`**、`Ui*` 前缀 0；非 So* 的 19 个 = `LocaleProvider,MessageProvider,PRESET_THEMES,ThemeProvider,contrastRatio,createTheme,defineLocale,formatString,getPresetVars,isColor,message,mixColors,parseColor,readableTextColor,resolveThemeVars,useLocale,useMessage,useTheme,zhCN` | 通过 |
| 4 改名完整性 | 递归 census 安装目，桶 = 48 个 `dist/*.js` + `dist/**/*.d.ts` 代码文件 + 2 个 CSS（共 50，不含 md/json/map） | **代码内 `\bUi[A-Z]*` = 0**；代码 `\bui-` = 1（`dist/index.js:639` 的 `const THEME_STORAGE_KEY = "spaceforge-react-ui-theme";`，有意保留、CHANGELOG 已记账）；**`--ui-` = 0**（两 CSS 皆 0）、`--so-*:` 声明 `tokens.css` 184 + `styles.css` 4（后者是 `--so-avatar-size` ×2、`--so-space-gap` ×2 的内联覆盖）；`.so-` 类引用 759；`data-ui-theme` 代码/CSS 侧 **0**、**`data-so-theme` 代码侧 3（均在 `dist/index.js`）+ CSS 侧 8** | 通过 |
| 5 类型侧真消费 | `npx tsc -p tsconfig.app.json`（`strict` + `skipLibCheck:false` + `moduleResolution:bundler` + `types:[]`），`src/app.tsx` 用 `ThemeProvider`+`LocaleProvider`/`defineLocale`+`SoTable<Row> data`+列 `key`+`SoCheckboxGroup options`+`SoCheckbox`+`SoButton`+受控 `SoModal`（`open/onOpenChange/onConfirm/onConfirmError`）+受控 `SoDrawer`+两个 CSS 子路径 | `app_rc=0`（0 错误）；peer 下界另腿（`acc-020-r18`：`react=18.2.0 react-dom=18.2.0 @types/react=18.3.32`）`app18_rc=0` | 通过 |
| 6 编译期收紧真存在 | 6 个独立工程分别跑：`negA` / `negARaw` / `negB` / `negBRaw` / `posAlias` / `app` | **`negA rc=0`**、**`negB rc=0`**（`@ts-expect-error` 被消耗）；裸探针取到真实错误码 —— `src/negARaw.tsx(14,11): error TS2322: Type '{ columns: SoTableColumn<Row>[]; rowKey: string; }' is not assignable to type 'IntrinsicAttributes & SoTableProps<Row>'.` + `  Property 'dataSource' is missing in type '{ columns: SoTableColumn<Row>[]; rowKey: string; }' but required in type '{ data?: undefined; dataSource: readonly Row[]; }'.`；`src/negBRaw.tsx(15,17): error TS2322: Type '{ title: string; }' is not assignable to type 'SoTableColumn<Row>'.` + `  Type '{ title: string; }' is not assignable to type '{ title: ReactNode; width?: string \| number \| undefined; minWidth?: string \| number \| undefined; align?: SoTableColumnAlign \| undefined; ellipsis?: boolean \| undefined; sortable?: boolean \| undefined; render?: ((value: unknown, row: Row, index: number) => ReactNode) \| undefined; } & { ...; }'.` + `    Property 'dataIndex' is missing in type '{ title: string; }' but required in type '{ key?: undefined; dataIndex: string; }'.`；`posAlias`（同时给 `data`+`dataSource`、列同时给 `key`+`dataIndex`）rc=0 ⇒ 收紧成立且未误伤别名共存 | 通过 |
| 7 运行时烟测 | `node ssr-smoke.mjs`（`react-dom/server` 的 `renderToString`，实装包）；`node mount-probe.mjs`（真包 `jsdom@26` 挂载态补证） | `closed_rc=0` 不抛错、HTML **3,800** 字符、`role="` 3、`aria-*` 14、`so-` 类名 40、`ui-` 类名 0、`<tbody>` 1、行文本 `alpha` 命中；**SSR 首帧 `data-so-theme` = `data-theme-style` = 内联 `--so-*` = 0**（`theme.tsx` 在 effect 里写 `documentElement`，服务端不运行）⇒ Leader 的预判实测为真；`SoModal open`/`SoDrawer open` 第二轮长度仍 3,800、`role="dialog"` 0（portal 不被 `renderToString` 产出）；挂载态：**`role="dialog"` = 1**、`modal-body` 入 DOM、三属性 `data-theme-style=nexus`/`data-theme-mode=dark`/`data-so-theme=nexus`、`[data-ui-theme]` 0、unmount 后属性清空；运行时 `dataWins=true`、`keyWins=true`、`SoInput` 双通道各触发 1 次（参数为字符串） | 通过 |
| 8 CSS 子路径 | `createRequire(…package.json).resolve('soforge-design/styles.css')` 与 `resolve('soforge-design/tokens.css')` + `statSync` | `→ …/dist/styles.css` **69,630 B**、`→ …/dist/tokens.css` **8,671 B**（与期望逐字节相符）；内容含 `.so-`/`--so-`、不含 `--ui-` | 通过 |
| 9 包内卫生 | 递归清单 + 泄漏面正则 | 总文件 **55** / 785,854 B；顶层 = `CHANGELOG.md dist LICENSE README.md package.json`；**`CHANGELOG.md` 在包内（23,588 B，含 `## 0.2.0` 的 Breaking 段）**；`src/`、`playground/`、`docs/`、`*.test.*` 命中 **0**；非常规产物仅 `dist/index.js.map`（394,853 B，见 §10.5 第 1 条） | 通过 |
| 10 dist-tags | `npm view soforge-design dist-tags --prefer-online` + packument | `{ latest: '0.2.0' }`；`versions=[0.0.0-stage, 0.1.0, 0.2.0]`；`npm view soforge-design@latest version` = 0.2.0 | 通过 |

### 10.2 更正一处我自己在结果消息里写下的结论（本 Round 重跑）

**原句（见于本轮交付消息与 `%TEMP%\acc-020\REPORT.md` §3.1）：「发布产物 = 当前仓库源码（免构建证明）」。** 该口径**作废并更正**为：**发布产物与 `commit 0db77b4` / `tag v0.2.0` 的源码逐字节相同（46/46）**。

- 重跑命令：`node map-vs-commit.mjs 0db77b4`（解析包内 `dist/index.js.map` 的 `sources[]`/`sourcesContent[]`，对每个 source 跑 `git show 0db77b4:<rel>` 归一化 CRLF 后逐字节比）。
- 重跑读数：`{"rev":"0db77b4","sources":46,"match_commit":46,"absent_in_commit":0,"mismatch_vs_commit":0,"match_worktree":46,"absent_in_worktree":0,"mismatch_vs_worktree":0}`。
- 为什么不能写「当前树」：当前工作树有 **9 处未提交**且**正被另一棒持续写入**，「当前树」是移动目标，以它为口径的等价结论下一分钟就可能失效（尤其 `scripts/check-package.mjs`、`package.json`、`CHANGELOG.md` 都在改）。本轮另测 `dirty ∩ bundle_sources = []`、`test_files_in_bundle = 0`、46 个 source 中 39 个在 `src/components/`——也就是说「工作树恰好等于发布树」是**巧合**，不是可登记的性质，只能作为一次性快照读数记录。台账里可长期成立的断言必须锚在不可变 revision 上（`0db77b4`/`v0.2.0`）。
- 附带否证性核对：`sources_absent_at_0db77b4 = 0`（46 个 source 在该 commit 全部存在，排除了「map 里引用了未提交文件」这一失效模式）。

### 10.3 三个口径陷阱（本轮最有复用价值的部分）

1. **假绿：递归 census 的 `relative()` 根参在递归中被覆盖。** 首版 `pkg-census.mjs` 写 `walk(d, acc)` 并在递归里传新 `d`，于是 `relative(BASE, f)` 变成相对子目录，产出的路径集丢掉前缀 → 报 `CHANGELOG_present=false`、`dist_files=0`，**而同一脚本的总文件数 55 与总字节 785,854 却是对的**（最危险的形态：部分读数正确，看起来完全可信）。破法：`walk(root, d = root, acc)` 固定根；再独立取 `readdirSync(pkg顶层)` = `CHANGELOG.md,dist,LICENSE,README.md,package.json` 与解包树对撞，并断言路径集相等（`path_sets_equal=true`）后才采信 0 命中。
2. **假红：「除存储键外 0 命中」这一判据会在两处误报。** (a) `dist/styles.css:1116-1118` 的 `.so-tag--mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace }` 里 `ui-monospace` 是 CSS 通用字体关键字，与旧命名空间无关；(b) 包内 `CHANGELOG.md` 含 **159 个 `Ui*`**、**67 个 `--ui-`**、**80 个 `\bui-`**、4 个 `data-ui-theme`、6 个 `data-so-theme` —— 那是改名公告必须点名旧标识符的**变更史叙述**，不是泄漏。正确口径按桶切分：**代码（48 文件）+ CSS（2）+ README 为 0**（README 18,985 B 实测 `Ui*`=0、`--ui-`=0、`\bui-`=0、`data-ui-theme`=0、`--so-` 26 处；注意 README **不出现 `.so-` 形式的类名选择器**，实测 0，不能拿它当「类名前缀已改名」的证据，那条证据只能来自 CSS 侧的 759 处引用），CHANGELOG 允许旧名，存储键 `spaceforge-react-ui-theme` 单独计 1 并指出其有意性。若把口径写成「全包 0 命中」，则会同时得到 `data-ui-theme`=4、`\bui-`=82 的假红读数（本轮实测），必须说破桶边界。
3. **`@ts-expect-error` 单跑不能证明「收紧真的落在被验的那一条」。** rc=0 只说明该行**有某个错误**被消耗——若类型面因别的原因报错（我这次的反例就是 `SoCheckboxGroup` 缺 `options`），同样 rc=0，即"假通过"。破法：同一形状再跑一份**裸探针**（无指令）取真实错误码与消息全文（本轮得到两条 TS2322，且消息分别点名 `{ data?: undefined; dataSource: … }` 与 `{ key?: undefined; dataIndex: … }`，即联合类型两成员），并让每个负例在**独立 tsconfig/独立 include** 下跑，避免同工程内多个错误互相吞诊断、行号归属丢失。

### 10.4 注册表侧复核（Round 3 落地后重跑，确认发布未漂移）

重跑命令：`curl` 重下包 + `sha1sum` + 重新解包对撞已安装树 + `npm view dist-tags --prefer-online`。读数：包体仍 **168,580 B**、sha1 仍 `971f4a76ec551159abe768438fa7041899719f31`；packument `dist.shasum` 同值、`fileCount=55`、`unpackedSize=785854`、`dist-tags.latest=0.2.0`、`versions=[0.0.0-stage,0.1.0,0.2.0]`、`time["0.2.0"]="2026-12-12T06:19:03.951Z"`；新解包 55 个文件与既有安装树 `path_sets_equal=true`、`files_with_different_sha1_prefix=0`。⇒ **注册表侧自 §10.1 取证以来未变**，本节所有读数同属这一份产物。

### 10.5 缺陷清单

**发布阻断：无。**（10 项判据全通过，且指纹、导出面、类型面、CSS、卫生面互相自洽）

记账后续（4 条，均非阻塞）：

1. **`dist/index.js.map` 占未解压产物的 50.2%**（394,853 / 785,854 B），且 `sourcesContent` 内嵌全部 46 个 TS 源。这与 **§6 第 2 条（现 line 390）**、§1 line 312 的「map 占比」行、§1 line 74-76 的初次裁定是同一事项，本轮为 v0.2.0 复测新数（0.1.0 末次读数为 388,696 B / 51.89%）——**决策至今未做**。**更正一处归因（本条初稿把 map 说成 +24,966 B 增量的主要来源之一，该说法按实测作废；「随包 map 使未解压体积近乎翻倍」的说法则成立——map 占 50.25%）**：候选→发布版的 `unpackedSize` 增量 **+24,966 B** 里，**23,588 B（94.5%）是新随包的 `CHANGELOG.md`**，map 本身只从 393,864 → **394,853 B（+989 B）**；我上轮把 map 说成该增量的「主要来源之一」是错的（逐文件 size 对撞见 §10.8 的 `size-delta.mjs`）。是否发不含 `sourcesContent` 的 map 请 Leader 明确一次，免得日后被当成泄漏事故。
2. **缺 `data` 时 TS 消息指向 `dataSource`**（`Property 'dataSource' is missing … but required in type '{ data?: undefined; dataSource: readonly Row[]; }'`），而不是首选写法 `data`。收紧本身正确（§10.1 判据 6 已双向取证），但首读消息会让人误以为 `data` 被删掉了——属 DX 误导，可考虑调整 `RowsSource` 成员顺序或在文档里点名该行为。
3. **`engines.node = ">=18"` 与「ESM-only」不自洽**：`package.json` 为 `type=module`，`exports["."]` 只有 `types/import/default`、无 `require` 条件。Node v24.21.0 下 `require('soforge-design')` 实测成功（Node ≥22.12 支持 require(esm)），但 Node 18/20 的 CJS 消费者同写法预期 `ERR_REQUIRE_ESM`。**我无 Node 18 环境，该腿未执行 ⇒ 记为未取证，不折算为通过，也不折算为缺陷**；要么收紧 `engines`，要么在 README 明确 CJS 需 bundler / dynamic import。
4. **`0.0.0-stage` 仍以 2 文件空壳留在版本列表且未 deprecate**（packument：`fileCount=2`、`shasum=de5171aac0f75537fb061f961220b3b8e58cce39`，`deprecated=(none)`；0.1.0/0.2.0 亦无 deprecate）。`npm i soforge-design@0.0.0-stage` 仍能装到一个空壳包。清理属注册表写操作，**本轮未执行、也不应由验收方执行**，交回 Leader。

### 10.6 与 §9（候选轮）的指纹差异：同一版本号，两份产物

| 口径 | §9 验收的本地候选 | 注册表 `0.2.0`（本节） |
| --- | --- | --- |
| tarball | 159,951 B / sha1 `ee96dc07e0b4d19b0c20bb28a46a73a3ddab2a2c` | 168,580 B / sha1 `971f4a76ec551159abe768438fa7041899719f31` |
| 解包 | 54 files / 760,888 B | 55 files / 785,854 B |
| 逐文件差异（md5） | — | `+CHANGELOG.md`(23,588 B)、`README.md`(+164 B)、`dist/components/SoTable.d.ts`(69→80 行)、`dist/index.js`(−24 B)、`dist/index.js.map`、`package.json`(+20 B) |
| 源码级差异（由两棵树各自 map 的 `sourcesContent` 对撞得出） | — | `SoTable.tsx` 新增 `ColumnField` / `RowsSource` 联合类型（+6 行）；`theme.tsx` 新增 5 行注释说明存储键有意不改；`utils.ts` 完全相同 |
| `package.json.files` | `["dist"]` | `["dist","CHANGELOG.md"]` |

裁定：**§9 的判定仍对其对象（候选）成立，本轮不推翻**；但任何引用「0.2.0 指纹」的下游结论此后必须改用 `971f4a76…`。§9 里「`data`/`dataSource`、`key`/`dataIndex` 皆可选」的读数在发布版已被「至少一个必填（编译期）」替换——发布版的运行时优先级我另行实测仍为 data 胜 / key 胜（§10.1 判据 7）。

### 10.7 未验证 / 未取证清单（**不得折算为通过**）

1. **CI runner 内部取证**：`.github/workflows/ci.yml` 此刻仍在另一棒手里被改（工作树脏），我没有在任何 runner 上跑过一条流水线，也无从读取 job 日志 ⇒ 整条 CI 链仍是 0 次执行。
2. **Node 18 / Node 22 矩阵与 `npm ci`**：只用了 Node v24.21.0；`engines.node=">=18"` 的下界未被运行验证（含 §10.5 第 3 条的 `require(esm)` 问题）；`npm ci`（lockfile 路径）未跑——验收工程故意不带 lockfile 安装。
3. **真机浏览器读数**：本轮全部是命令行 + jsdom。`(pointer: coarse)` 触屏翻转、`prefers-reduced-motion` 匹配、真实 `getComputedStyle` / `animationName`、首屏 paint 无 FOUC 之类，均未在真机取证（jsdom 无样式级联，不能替代）。
4. **axe + 读屏矩阵**：0 次执行（§1/§8 的历史缺口未变，改名轮没有补）。
5. **React 18.2 运行时**：类型腿已跑（`app18_rc=0`），但 **18.2 下的挂载/SSR 未跑**——验收目录的 devDeps 是 19.3.1；§9 曾在候选包上跑过 18.2 的 SSR+jsdom，那是**候选产物**的读数，不能直接搬到发布包。
6. 附带项：`react@18.2.0` + 生产 `dist` 的 hydration 差异（`SoModal open` 在真实 Next/Vite SSR 下 portal 首帧缺失的水合行为）仍未测。

### 10.8 复现材料（`%TEMP%\acc-020\`，未入库）

`packument.json` / `recheck/pack2.json`、`registry-0.2.0.tgz` 与 `recheck/r2.tgz`（同 sha1）、`reg-unpack/package/`、`pkg-census.mjs`、`export-census.mjs`、`drift.mjs`、`map-vs-repo.mjs`、`map-vs-commit.mjs`、`scoped-census.mjs`（§10.1 判据 4 的按桶读数）、`size-delta.mjs`（§10.5 第 1 条的逐文件 size 对撞）、`verify-sec10.mjs`、`ssr-smoke.mjs`+`ssr.log`、`mount-probe.mjs`+`mount.log`、`src/{app,negA,negARaw,negB,negBRaw,posAlias}.tsx` + `tsconfig.base.json` + 6 份 per-file tsconfig + `tsc.*.log`、`install.log`、`REPORT.md`；React 18 peer 腿 `%TEMP%\acc-020-r18\`。本轮同样**无截图**（全为命令行读数）。

## 11. 2026-12-12 Round 7：闸门清单补 `typecheck:playground`（追加不覆盖 §1–§10）

编号确认：`grep -n "^## " docs/test-report.md` 末位是 `650:## 10.`，`grep -c "^## 11\." docs/test-report.md` = 0 ⇒ 本节取 §11。

缺口：本文件的闸门清单（§2 步骤 1、§8.6、§9.5）与 `docs/test-report.md:265` 引用的发布链都停在**四条腿**时代，没有登记 0.2.1 批次新增的 `typecheck:playground`。历史读数按追加不覆盖原样保留，本节即为补登，口径以实测为准。

| 闸门 | 命令 | 2026-12-12 本轮读数 |
| --- | --- | --- |
| 库类型 | `npm run typecheck` | rc=0，无诊断 |
| 示例类型（**本节新增项**） | `npm run typecheck:playground` | rc=0（项目 = `playground/tsconfig.json`，仍**未跟踪**） |
| 单测 | `npx vitest run` | 22 files / 217 tests passed |
| 令牌同步 | `npm run gen:tokens` + `git diff --exit-code src/preset-tokens.ts` | 本轮未跑（历史读数在 §2、§8） |
| 包审计 | `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` | rc=0：55 files / 799,333 B unpacked / 40 components / 59 runtime exports |
| 包审计（默认腿，不跳过清洁度） | `npm run pack:check` | **rc=1**：脏树闸门抛 `working tree is not clean`，栈顶 `scripts/check-package.mjs:54:11`（注释扩行前同一语句在 `:42:11`）⇒ 0.2.1 发布提交前必须 `git add` 干净后再跑一次 |
| 发布链 | `prepublishOnly` = `npm run typecheck && npm run typecheck:playground && npm test && npm run build && npm run pack:check` | 本轮**未整链执行**（禁 `npm run build`、禁 publish）；已证的是短路语义：playground 门红时链停在该处、不触及 `npm test`（`docs/RELEASE-GAPS.md` §13.3） |
| 下游类型 | `npm run verify:peer` | 本轮未跑（§2 有 0.2.0 时的 PASS 读数） |

两条与旧节的差异，登记以免被当成矛盾：

1. `:265` 那条链文是**当时**的四条腿读数，现串已扩为五条腿；插入位在第 2 位（`typecheck` 之后），不是新造整条链 —— 归因细节见 `docs/RELEASE-GAPS.md` §14.2.2。
2. §8.6 说「清洁树下的 `pack:check` 通过态未取证」，本轮同样未取证：默认腿在脏树 rc=1 是闸门**按设计拦截**，不是缺陷；真正的绿证要在发布提交（清洁树）上重跑才算。
