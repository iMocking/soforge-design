# soforge-design@0.1.0 — 发布前独立验收报告

- 验收人：Agent「测试验收」（Test Engineer）
- 日期：2026-12-12（测量跨 00:5x–01:5x 本地时间，同一工作区未再改动）
- 验收对象：`D:/code/github/soforge-design`，分支 `main`，`git rev-parse HEAD` = `3d6da7f33e6f41441d7e5cf716b555280e92157c`，`git status --porcelain` = **63 行**（52 处已跟踪文件被改 + **11 项未跟踪**：`docs/`、`src/locale.tsx`、`src/preset-tokens.ts`、`scripts/gen-preset-tokens.mjs`、`scripts/verify-peer.mjs` 与 6 个新测试文件）
- 产物指纹：`dist/index.js` sha256[0:16] = `ededf714976319c5`、`dist/styles.css` = `f058def90300736e`（构建时间 2026-12-12 01:41，由本次 `npm publish --dry-run` 链触发）；已审 tarball `soforge-design-0.1.0.tgz` sha256[0:32] = `c172961cda6d53f22a5057c04b73c377`，官方 `npm pack` 口径 `shasum: 5f2a4aa81cf2fd46b675267c5aa7f46ae652a711`、`integrity: sha512-7aH8T9ULk8MM4…8WBlYz2Fxdl+A==`、`package size: 153.8 kB`、`unpacked size: 747.5 kB`、`total files: 54`；**其内 `dist/index.js` / `dist/styles.css` 与当前构建逐字节同哈希** ⇒ 以下全部结论对「将发布的内容」成立
- 环境：Windows 11 10.0.26300 x64 / Git Bash / `node -v` = **v24.21.0** / `npm -v` = **11.19.0** / Qoder 内建 Browser（Chromium，真实视口 1707×1035，dpr 1.5，`pointer: fine`）
- 验收契约：`docs/RELEASE-GAPS.md` §5 的 8 条可验证项 + §1 的 P0×6 / P1×18；§0 计数口径；**§4 的 P2「有意不做项」不计为缺陷**
- 授权边界（已遵守）：未执行真实 `npm publish`；未 commit / tag / push；**未改动任何产品代码**（改动只发生在 `%TEMP%\sf-consumer`、`%TEMP%\sf-verify`、`%TEMP%\sf-clean` 三个临时目录与本报告）

---

## 1. 判定

> **修完阻塞项后可发布。**
>
> 8 个硬标准里 P0-5/P0-6/P0-1/P0-3/P0-4、全部脚本闸门、tarball 内容、清洁消费者、P1 抽验项均**通过且有实测读数**；
> 唯一不通过项是 **P0-2（样式隔离）未收口**：已发布产物 `dist/styles.css` 里仍残留 1 个可命中宿主页面的未限定选择器 `:root`，我用 4 组对照 iframe 复现了它对宿主 `:root{font-size}` 的改写。

| 阻塞项 | 位置 | 影响 |
| --- | --- | --- |
| **BLK-1** | `src/styles/styles.css:3345` == `dist/styles.css:3345`（同一文件，逐字节拷贝） | `import 'soforge-design/styles.css'` 且未挂 `ThemeProvider` 的宿主页面，在**触屏（`pointer: coarse`）或视口 ≤640px** 时，根字号被改写为 `14px`，进而缩放整站所有 `rem` 尺寸。这正是 P0-2 的原始症状（当时是全局改写），说明修复只覆盖了 `styles.css:3-11`、漏了移动端 media 块里的 `:root` |

其余为非阻塞观察项（§6）：sourcemap 内嵌全部 TS 源码、`info` 语义色在 `nexus/light` 的 12% tint 上 4.31:1、4 个无人消费的 token 中的 2 个既未文档化也未接线。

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
| 类型导出名 | 118 | `src/index.ts` 的 44 条 `export type {…}` 展开聚合 → **118** | ✅ |
| `--ui-*` 定义（tokens.css） | 53 | `src` 与 `dist` 各 **53**（styles.css 另定义 1 个 `--ui-avatar-size`，并集 54） | ✅ |
| 无人消费的 token | 4 | 按 `var(--t` 前缀（含带兜底值写法）在 `dist/styles.css`+`dist/index.js` 检索 → **4**：`--ui-color-secondary`、`--ui-color-on-secondary`、`--ui-decoration`、`--ui-color-pressed-overlay` | ✅（复现；曾因我按 `var(--t)` 精确匹配而把有兜底的 `--ui-space-gap` 误判为死码） |
| 测试文件 / 用例 / `expect(` | 17 / 179 / 530 | vitest JSON → **17 / 179**；`grep -o "\bexpect(" \| wc -l` → **530** | ✅ |
| tarball 文件数 / 未解压字节 | 54 / 747,500 | `find \| wc -l` → **54**；`pack:check` → **747500 B** | ✅ |
| map 占比 | 388,930 B = 52.0% | **388,930 B**（52.03% 未解压 / 51.66% tarball） | ✅ |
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
| P1-9 键盘到底可见 | **通过** | 步骤 5.2 四组件 `inView:true` |
| P1-10 `color-scheme` 不越权 | **通过** | inline 写入 + `theme.test.tsx:36` 复原断言；`hasAttribute('color-scheme')===false` 亦为真 |
| P1-11 `UiSpace size` 生效 | **通过** | 步骤 5.1 `gap:"24px"` |
| P1-12 死 token / 宣传失实 | **通过（按 (b) 文档口径）** | 4 个未消费 token 中 `--ui-color-secondary`/`--ui-color-on-secondary` 已在 README:76 如实写明「no shipped component reads them yet」；`--ui-decoration`、`--ui-color-pressed-overlay` 未被宣传，不构成不实陈述（仍有 2 个惰性 token，登记为观察） |
| P1-13 打包契约 | **通过** | `exports` 有 `./tokens.css`、无 `theme.css` 别名、`main`/`module` 删除；清洁消费者三子路径全解 |
| P1-14 npm 页面元数据 | **通过** | 步骤 2 字段实测 |
| P1-15 `pack:check` 脏树拦截 | **通过** | 步骤 7 `EXIT=1` + 文案 `working tree is not clean …` |
| P1-17 React 18 peer 类型面 | **通过** | 步骤 3b：`node scripts/verify-peer.mjs` → `react=18.2.0 @types/react=18.3.32`、`our published types, unique to @types/react@18: clean`、`consumer usage: clean`、`verdict: PASS (tsc exit 0)` |
| P1-16 / P1-18 | **未抽验** | 属测试补齐/文档措辞类，按「P1 抽验」口径未单独取证；`behavior.test.tsx`、`interactions.test.tsx` 等新增用例已随 179 全绿间接覆盖其断言 |

其余 P1（1、2、3、4、5、6、7、8）未逐条独立抽验：其中 1/2/3/4 由「严格 `tsc` 全绿 + `public-types.test.ts` 通过」间接覆盖，7 由 `UiSelect/UiDatePicker` 的 `onOpenChange` 类型存在性（步骤 3 P0-3 探针）覆盖。按验收口径记为**部分抽验**，不作失败判定。

---

## 5. 未取证 / 受阻清单

| 项 | 状态 | 原因 |
| --- | --- | --- |
| 浏览器截图证据 | **未取证** | `tab.screenshot()` 与 `take_screenshot(filePath=...)` 均返回 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE: ... viewport=0x0, visible=false, attached=false, cdpAttached=true, visibilityState=hidden`（`activate()` 能拿到真实视口读数，但不解锁截图表面）。因此**未创建** `docs/test-evidence/`；本报告的取证形式为**计算样式/矩形的原始读数 + 命令输出**。若须截图档，需用户把内建 Browser 面板打开后复跑 |
| Node 18 下 `require('soforge-design')` | **未取证** | 本机仅 v24.21.0；无 18 二进制，未安装版本管理器 |
| React 18 的**运行时**冒烟 | **未取证** | `verify-peer.mjs` 只做 `tsc --noEmit`（类型面），未在 `react@18.2.0` 下实渲染；渲染面证据来自仓库自身 179 用例（跑在 React 19 类型/运行时上） |
| `prefers-reduced-motion` 的**媒体条件本身**真机翻转 | **未取证**（已用真机级联 A/B + 产物普查两条腿替代，见 5.3） | 内建 Browser 无 `emulateMedia`，实测 `matches:false`；已证「声明块一旦生效可中和全部 22 个动画目标」，未证「系统开启 reduce 时该 `@media` 被判定匹配」 |
| 真机 `ThemeProvider` 卸载复原 | **未取证**（jsdom 断言覆盖） | fixture 未暴露 root/unmount 句柄；重建 fixture 的成本高于该条收益，且该行为已有单测 |
| `pointer: coarse` 真触屏 | **未取证**（用同源性 iframe + 特异性对照替代） | 无设备模拟；泄漏判据与指针类型无关（同一 media 块） |
| 真实 `npm publish` / tag / push / commit | **未执行（授权限制）** | 需用户实时 OTP，由 Leader 执行 |

---

## 6. 交回 Leader 的条目

**阻塞（必须处理才能发布）**

1. **BLK-1｜P0-2 残留泄漏**：删掉 `src/styles/styles.css:3345` media 块里的裸 `:root`，只保留 `html[data-ui-theme] body { font-size: 14px }`（若还想让**主题态根元素**在移动端换字号，请写成 `html[data-ui-theme] { font-size: … }`，不要外溢到宿主）。改法纯 CSS、非 breaking。
   配套建议（防复发）：把我这次的普查器固化为一条断言——对 `dist/styles.css` 做括号状态机切分 selector list，断言「除 `@keyframes` 的 `from/to` 外，任何 compound selector 去掉 `.ui-*`/`data-ui-theme`/`:where(html[data-ui-theme])` 前缀后不可命中宿主」，命中数必须为 0。注意两个已知假阴陷阱：**缩进导致 `grep '^:root'` 漏检**、**按逗号切分会把 `:where(a,b,c)` 拆成裸元素选择器造成假阳**。
   复验口径：4.3 的 4-iframe 对照（500px 宽的 bare 变体必须仍是 16px）。

**需决策（非阻塞）**

2. **sourcemap**：`dist/index.js.map` 占 tarball 51.66%，且 `sourcesContent` 内嵌 46 个原始 TS 文件。保留或瘦身请明确一次；若保留，建议在 `check-package.mjs` 里把「map 含源码」写进已知口径，免得日后被当成泄漏事故。
3. **`info` 语义色**：`.ui-tag--info` 在 `nexus/light` 实测 4.31:1（`daylight/light` 4.54 贴线），因 `SEMANTIC_INKS` 只含 success/warning/danger。要不要把 `info` 纳入 AA 文字级闸门属**扩围改基线**，请裁定。
4. **2 个惰性 token**（`--ui-decoration`、`--ui-color-pressed-overlay`）：既无消费者也无 README 提及，但仍出现在 `getPresetVars` 的 53 键里（对外可见）。删除是 breaking（0.1.0 是唯一窗口），保留则建议加一句文档说明。
5. **提交清单提醒**：63 行脏状态里有 **11 项是未跟踪**（`docs/`（含 `RELEASE-GAPS.md` 与本报告）、`src/locale.tsx`、`src/preset-tokens.ts`、`scripts/gen-preset-tokens.mjs`、`scripts/verify-peer.mjs`、6 个新测试文件），其余 52 项是已跟踪文件的修改。`git commit -a` 只提交后者，会留下 `?? ` 行使门闩继续判脏，且 `src/locale.tsx` / `src/preset-tokens.ts` 是**运行时依赖**（`dist/index.js` 的 46 个 map sources 里就有它们），漏提交等于发布产物没有对应源码提交点。须 `git add -A`（`dist/`、`node_modules/` 已被 `.gitignore` 覆盖，我的临时副本已实测：加了它们也不会变脏）。
6. **`check-package.mjs` 的依赖前提**：在无 `node_modules` 的检出里会抛 `ERR_MODULE_NOT_FOUND: Cannot find package 'react'`（而非可读提示）；`--skip-registry` 亦不能绕过。属易用性问题。

---

## 7. 方法学自纠（登记在册，避免被当成库缺陷）

1. 首轮真机读数在 `innerWidth:0 / dpr:1` 的退化环境取得（`(max-width:640px)` 恰好为真），会把「假泄漏」与真泄漏混在一起；已改 `tab.activate()` 取得真视口后**全部重取**。
2. 对比度探针先后犯 3 个错：忽略 `background-image` 渐变（primary 按钮读出 1.13/1.00/1.09 的假失败）→ 不解析 `color(srgb r g b / a)` 序列化（tint 被跳过）→ 把 alpha 摊平且叠加顺序倒置（读出近黑/纯白背景）。最终版做预乘 alpha 合成 + 渐变端点解析 + 文字带 top/center/bottom 三点取样，并以 `unparsed:[]` 作为「无色值被漏解析」的自我校验。
3. 「反向注入必须真变红」已做：TS 探针用 `__definitelyMissing__` 确认能报 TS2339；reduced-motion 的 `notCoveredCount:22 → 3` 差异由产物级联复核解释为字符串比对假阳，而非直接采信第一轮读数。5.3 的第二层又给这条补了真机 `getComputedStyle` 开关读数与「缺基类即不中和」的反向对照。
4. 文档里的计数一律重算后才引用（§2 步骤 8）；`PRESET_THEMES` 的形状疑点已按实测更正为「非缺陷」。
5. **自建普查器的未锚定正则把结论洗成全绿**：5.3 第一版扫描器用 `!/^\d|from|to/.test(sel)` 剔 keyframe，因未加边界而命中 `but**to**n` / `skele**to**n`，静默丢掉 4 条动画声明并给出 `uncovered_targets=0`。加锚点后同一脚本从「18/0」变成「22/2」，判据性质也随之从「字面全等」降级为「20 条字面 + 2 条依赖运行时 class 组合」。⇒ 任何「0 命中」的自检脚本都要先做一次「已知应命中的样本能否被它抓到」。

---

## 附录 A：本次用到的可复现材料（均在临时目录，未入库）

- `%TEMP%\sf-consumer\`：`package.json`、严格 `tsconfig.json`、`src/App.tsx`、`src/p03-probe.tsx`、`vite.config.mjs`、`fixture/{app,control,bare}.html`、`fixture/app.tsx`、`vite.fixture.config.mjs`、`serve.mjs`（127.0.0.1:5199 静态服务，已停）
- `%TEMP%\sf-verify\`：`soforge-design-0.1.0.tgz`(153,805 B)、`nomap.tgz`(74,342 B)、解包树 `pkg/`、`token-dead.mjs`、`md-table-check.mjs`、`reduced-motion-scan.mjs`（口径见 5.3）、`rm-detail.mjs`（逐条映射）、`rm-sync.mjs`（括号平衡自检：`open=545 close=545 balanced=true`）、`rm-cascade.html` + `srv.mjs`（127.0.0.1:5207，仅回读仓库 `dist/styles.css`，md5 一致）
- `%TEMP%\sf-clean\`：提交态副本（`git commit 90f8b33`），用于证明 git 门不自锁
- 本报告：`docs/test-report.md`。无截图证据文件（`docs/test-evidence/` 未创建，原因见 §5）
