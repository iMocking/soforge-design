# soforge-design 0.1.0 发布前缺口清单（RELEASE-GAPS）

- 审计日期：2026-12-11（取证）／2026-12-12（计数与行号复核）
- 审计角色：需求分析（**全程只读**，未改动任何源码/文档/样式，未运行格式化，未 commit/publish）
- 基线：分支 `main`，唯一提交 `3d6da7f`；工作区含未提交改动 `README.md`、`playground/src/main.tsx`、`playground/src/playground.css`（上一轮「自定义主题色」未完成工作，本文按“应随本轮发布一并定稿”处理，不建议撤销）
- 本轮边界（用户已拍板，不得越界）：层次=发布级完善；**不新增 Upload/Tree/Form/Cascader/TimePicker 等大型组件**；版本沿用 `0.1.0`；发布方式=Leader 取得用户实时 OTP 后执行 `npm publish`
- 已实测通过的基线（无需重复验证）：`npx tsc --noEmit` 无输出；`npx vitest run` = 11 文件 / 97 用例全绿；`dist` 已构建；registry=npmjs.org、`npm whoami`=yoosour、`npm view soforge-design`=404、该账号 2FA=auth-and-writes

## 0. 计数口径（后续文档必须复用此表，禁止再出现第三种数字）

| 口径 | 实测值 | 复算方式 |
| --- | --- | --- |
| 组件源文件 | **39** | `ls src/components/*.tsx \| wc -l` |
| `Ui*` 运行时导出符号 | **40** | `node --input-type=module -e 'import("./dist/index.js").then(m=>console.log(Object.keys(m).filter(k=>/^Ui[A-Z]/.test(k)).length))'`（`UiRadio.tsx` 额外导出 `UiRadioGroup`，见 `src/index.ts:29`） |
| 全部运行时导出符号 | **51** | 同上，取 `Object.keys(module).length`（`src/index.ts` 的 51 个值导出与运行时 1:1，实测 0 缺失） |
| 类型导出符号 | **100** | `src/index.ts` 中 `export type { … }` 汇总 |
| 测试 | 11 文件 / 97 用例 / 372 处 `expect` | `src/*.test.tsx` + `src/color.test.ts`；`it`/`it.each` 声明共 **91** 个（90 个普通 + 1 个 `it.each`），`src/display-primitives.test.tsx:184` 的 `it.each(STATUS_CASES)` 展开为 7 → 90 + 7 = 97 |
| `--ui-*` token | 定义 **52**，其中 **4** 个无任何消费者 | 见 P1-12 |
| 打包体积 | tarball **130,074 B**，解包 **633,543 B**，**52** 个文件 | `npm pack --dry-run --json` |
| sourcemap 占比 | `dist/index.js.map` **327,743 B = 解包体积 51.7%**（gzip 68,916 B） | `readFileSync` + `zlib.gzipSync` |

> README 与 package.json 的数字对账：`README.md:3` 写「40 accessible components」= 与 `Ui*` 口径一致（可接受）；`package.json:4` 写「45 accessible components」= **无任何口径能得出 45**（见 P0-1）。`README.md:64` 的「seven tokens」与 `src/theme-config.ts:115-121` 实际发射的 7 个变量一致（已核对，正确）。

---

## 1. 汇总表

判定列含义：**做** = 本轮施工必须落地；**不做** = 本轮排除、记录在案。

### P0 阻塞发布（6 条）

| 编号 | 一句话问题 | 维度 | 证据位置 | 判定 |
| --- | --- | --- | --- | --- |
| P0-1 | package.json 描述宣称「45 accessible components」，与 README 的 40 和实测口径都不符，且会原样出现在 npm 包首页 | 文档对账 / 发布元数据 | `package.json:4` vs `README.md:3`；实测口径见 §0 | 做 |
| P0-2 | 只要 `import 'soforge-design/styles.css'`，未挂 `ThemeProvider` 也会改写宿主页面的 `:root`（字体、字号、文字色、页面底色），且默认底色是暗色 | 主题与 CSS | `src/styles/styles.css:3-11`；`src/styles/tokens.css:1-2`（`:root{color-scheme:dark;--ui-color-primary:#f0a030}`）；对照已正确隔离的 `styles.css:13`、`styles.css:22-26` | 做 |
| P0-3 | 受控回调命名存在 5 套并存（`onChange`/`onValueChange`/`onCheckedChange`/`onSelect`/`onVisibleChange`），`UiSelect`+`UiDatePicker` 双别名，其余控件传 `onChange` 直接编译报错；发布后再统一即 breaking | API 一致性 | `src/utils.ts:15`；`UiInput.tsx:14`（显式 `Omit<…,'onChange'>`）、`:17`；`UiTextarea.tsx:17`；`UiCheckbox.tsx:9`；`UiRadio.tsx:15,33`；`UiSwitch.tsx:8`；`UiTabs.tsx:16`；`UiSegmented.tsx:20`；`UiPagination.tsx:24`；`UiMobileNav.tsx:16`；`UiCheckboxGroup.tsx:22` vs `UiSelect.tsx:50,62,144-145`、`UiDatePicker.tsx:31,43,210-211`；`UiCollapse.tsx:21`、`UiTable.tsx:29` | 做 |
| P0-4 | README 承诺 `resolveThemeVars(theme)` 可在无 DOM 下取到主题的 `--ui-*` 映射用于 SSR 注入；实际签名只收 `UiThemeDefinition`，且对「无自定义色」的输入返回 `{}`，预设主题的全量 token 无任何非 DOM 取法 | 文档对账 / 类型与导出 | `README.md:98`；`src/theme-config.ts:109`（参数为 def）；`src/theme-config.ts:113-137`（仅在 `colors.*` 存在时写入，末尾只并 `def.tokens`）；`src/theme.tsx:101-103,133`（预设走不到该分支，预设值全部来自 `tokens.css`） | 做 |
| P0-5 | 浅色模式语义色不达 WCAG AA：`ironcore`/`nexus` 的 light 块没定义 success/warning/danger（沿用暗色基线，warning 2.19:1 / success 2.87:1），而 `daylight` 自己的值在其 12–24% 同色 tint 底上只有 3.89–4.27:1 | 可访问性 / 主题与 CSS | `src/styles/tokens.css:21-23`（暗色基线 `#27ae60`/`#f39c12`/`#c0392b`）；light 区块 `tokens.css:142-169`、`tokens.css:171-198` 内**无** success/warning/danger/on-overlay；daylight 值 `tokens.css:119-121`；消费者 58 行、`color:` 直接着色 21 行（`styles.css:153,1095,1101,1624,1895,3248` 等），tint 底 `styles.css:151,157,1094,1100,1106,2198`；对比度用本包 `contrastRatio` 实测（见 P0-5 小节） | 做 |
| P0-6 | 内置文案与可访问名称是简体中文且大部分**不可覆盖**：17/39 组件含中文串字面量（77 处），其中 15 处硬编码 `aria-label` 无对应 prop | API 一致性 / 可访问性 / 文档对账 | 无 locale/texts 机制（`src/components` 内 grep `locale`/`i18n`/`texts` 为 0）；不可覆盖的 `aria-label`：`UiAlert.tsx:53`、`UiDrawer.tsx:159`、`UiInput.tsx:128`、`UiDatePicker.tsx:718`、`UiMessageHost.tsx:186`、`UiMobileNav.tsx:39`、`UiModal.tsx:132`、`UiPagination.tsx:126,133,165,178`、`UiSelect.tsx:468,494,509`、`UiTable.tsx:268`；可覆盖的默认值：`UiModal.tsx:37-38`、`UiPopconfirm.tsx:49-50`、`UiTable.tsx:140`、`UiSelect.tsx:119`、`UiDatePicker.tsx:189`、`UiTag.tsx:33`；`UiTable.tsx:131`（`是`/`否`）、`UiSelect.tsx:515`（placeholder）、`UiEmpty.tsx:27,29` | 做 |

### P1 本轮必修（18 条）

| 编号 | 一句话问题 | 维度 | 证据位置 | 判定 |
| --- | --- | --- | --- | --- |
| P1-1 | 39 个组件里只有 `UiButton` 转发 ref，其余 38 个（含 `UiInput`/`UiTextarea`/`UiSelect`/`UiDatePicker`）无法拿到 DOM 节点 | API 一致性 | `grep -l forwardRef src/**/*.tsx` 只命中 `src/components/UiButton.tsx:1,19,39`；`UiInput.tsx:60,110` 内部 `inputRef` 不外露 | 做 |
| P1-2 | 40 个 Props 接口里 26 个是「封闭接口」（25 个 `Ui*Props` + `MessageProviderProps`），`data-*` / 额外 `aria-*` / `id` / 原生事件一律 TS 报错，下游写测试与埋点被卡 | API 一致性 / 类型与导出 | 无 `extends` 的接口清单见 P1-2 小节；已 `extends` 的 14 个作对照：`UiButton.tsx:8`、`UiInput.tsx:13-14`、`UiTag.tsx:8`、`UiField.tsx:5`、`UiDivider.tsx:5`、`UiCheckbox.tsx:5-6`、`UiSwitch.tsx:4-5`、`UiTextarea.tsx:13-14`、`UiCheckboxGroup.tsx:17-18`、`UiRadioGroupProps`(`UiRadio.tsx:28-29`) | 做 |
| P1-3 | `UiTable` 泛型约束 `T extends Record<string, unknown>` 拒绝 `interface` 声明的行模型（TS2345），而这是最常见的写法 | 类型与导出 | `src/components/UiTable.tsx:11-12,44-45,135`；`dist/components/UiTable.d.ts` 末行（泛型已保留，非丢失）；已用隔离用例复现：`interface U` 报 `Index signature for type 'string' is missing`，同结构的 `type V` 通过；`T extends object` 两者皆通过 | 做 |
| P1-4 | 9 个公开类型没从 `src/index.ts` 再导出，用户写不出类型完备的受控用法 | 类型与导出 | `UiCheckboxGroup.tsx:5,6,15`（`UiCheckboxValue`/`UiCheckboxGroupOrientation`/`UiCheckboxGroupOption`）、`UiDropdownPlacement`(`UiDropdown.tsx:26`)、`UiInputSize`(`UiInput.tsx:11`)、`UiPaginationRange`(`UiPagination.tsx:11`)、`UiStepStatus`(`UiSteps.tsx:10`)、`UiTextareaSize`/`UiTextareaResize`(`UiTextarea.tsx:10`) 对比 `src/index.ts:15-112` | 做 |
| P1-5 | 枚举轴命名不统一：同义不同名（`orientation` vs `direction`）、同概念两套拼写（`visible` vs `open`）、同角色不同名（`type='error'` vs `tone='danger'`）、受控对不齐（`currentPage` + `defaultPage`） | API 一致性 | `UiCheckboxGroup.tsx` 用 `UiCheckboxGroupOrientation` vs `UiRadio.tsx:6,35` 用 `UiRadioGroupDirection`/`direction`；`UiTag.tsx:18,20` vs `UiModal.tsx:9-10`/`UiDrawer.tsx:8-9`/`UiPopconfirm.tsx:27-29`；`UiAlert.tsx:6`（`'info'\|'success'\|'warning'\|'error'`）vs `UiTag.tsx:5`/`UiTimeline.tsx:4`（`…\|'danger'\|'info'`）/`UiProgress.tsx:5`；`UiPagination.tsx:15-16` | 做 |
| P1-6 | `UiModal` 的 `onConfirm` 抛错/拒绝会产生 unhandled rejection，且没有错误出口；同类 `UiPopconfirm` 有 `onConfirmError` | API 一致性 | `UiModal.tsx:67-81`（`try/finally` 无 `catch`，返回值未处理）对比 `UiPopconfirm.tsx:31,143` | 做 |
| P1-7 | 浮层开合能力四档不齐：Modal/Drawer 只能受控（无 `defaultOpen`），Popconfirm/Menu 全支持，Dropdown/Select/DatePicker/Tooltip 完全没有开合 API | API 一致性 | `UiModal.tsx:9-10`、`UiDrawer.tsx:8-9`（无 `?`）；`UiPopconfirm.tsx:27-29`；`UiMenu.tsx:36-38`；`UiDropdown.tsx:40`、`UiTooltip.tsx:26-31`、`UiDatePicker.tsx:27`、`UiSelect.tsx:42-63` 均无 `open`/`onOpenChange` | 做 |
| P1-8 | `UiModal` 关闭即 `return null`，没有退场态；`UiDrawer` 有完整退场（读 transition 时长 + 兜底），浮层观感不一致 | API 一致性 / 主题与 CSS | `UiModal.tsx:61`；对照 `UiDrawer.tsx:21-32,88-92,108-109`（`data-state` 退场） | 做 |
| P1-9 | 全仓 0 处 `scrollIntoView`，键盘高亮项不在可视区时用户看不到焦点在哪（面板确实会滚动） | 可访问性 | `grep -rn scrollIntoView src/components/*.tsx` = 0；滚动容器 `src/styles/styles.css:583-588`（`.ui-select__menu, .ui-dropdown__menu { max-height: min(320px,55vh); overflow-y: auto }`）；键盘逻辑 `UiSelect.tsx:386-394`、`UiMenu.tsx:457-463`、`UiDropdown.tsx:185-189` | 做 |
| P1-10 | 写了一个不存在的 HTML 属性 `color-scheme`，没有任何 CSS 消费它，但被 3 处测试断言（伪验证） | 可访问性 / 测试缺口 | `src/theme.tsx:114,121,130`；`grep -n "\[color-scheme" src/styles/*.css` = 0；正确机制在 `src/styles/tokens.css:2,58,100,143,172`（CSS 属性）与 `playground/index.html:6`（`<meta name="color-scheme">`）；被断言于 `src/theme.test.tsx:33,39,46,55`、`src/custom-theme.test.tsx:173` | 做 |
| P1-11 | `UiSpace` 的数字 `size` 是静默空操作：JS 写的 CSS 变量和类名在样式表里 0 引用，实际间距恒为 8px | 主题与 CSS / API 一致性 | `src/components/UiSpace.tsx:53-55,69`（写 `--ui-space-gap`、加 `ui-space--custom`）；`grep -n "ui-space-gap\|ui-space--custom" src/styles/styles.css` = 0；`src/styles/styles.css:2310-2313`（`.ui-space{gap:8px}` 硬编码） | 做 |
| P1-12 | 4 个 token 定义了但全仓无人消费，其中 `--ui-color-secondary`/`--ui-color-on-secondary` 被 README 当成「可用能力」宣传 | 主题与 CSS / 文档对账 | 自算集合差：定义 52 / 无消费者 4 = `--ui-color-secondary`、`--ui-color-on-secondary`（`tokens.css:8-9,64-65,106-107,149-150,178`，其中 `:178` 的 nexus-light 块只定义 `secondary` 没有 `on-secondary`）、`--ui-decoration`(`tokens.css:40,95,138`)、`--ui-color-pressed-overlay`(`tokens.css:42`)；对照：相邻的 `--ui-color-hover-overlay`(`tokens.css:41`) 有 11 处消费者，**不在**死表内；发射方 `src/theme-config.ts:126-130`；宣传方 `README.md:75` | 做 |
| P1-13 | 打包契约有 3 处名不副实：`theme.css` 与 `styles.css` 同指一文件、已随包发布的 `dist/tokens.css` 没有导出子路径、`main`/`module` 都指向 ESM 文件 | 打包与发布元数据 | `package.json:18-31`（`"./theme.css": "./dist/styles.css"`）；`scripts/check-package.mjs:20` 断言 `dist/tokens.css` 在包内但 `exports` 无该项；`dist/styles.css:1` 保留 `@import './tokens.css'`（`vite.config.ts:10-21` 原样拷贝，不做处理） | 做 |
| P1-14 | package.json 缺 `repository`/`bugs`/`homepage`/`author`，npm 页面查不到源码；remote 其实已存在 | 打包与发布元数据 | `package.json:1-78`（无这四个字段）；`git remote -v` = `https://github.com/iMocking/soforge-design.git` | 做 |
| P1-15 | `pack:check` 只查“文件在不在”，拦不住本次 P0-1 这类事实错误，也没有消费侧（装进临时工程 + tsc 冒烟）验证，且 `prepublishOnly` 可被 `--ignore-scripts` 静默跳过 | 打包与发布元数据 | `scripts/check-package.mjs:14-52`（打包文件存在性 + `exports` 目标存在性）、`:54-110`（51 个运行时导出名清单）——无计数一致性、无 git 洁净检查、无版本查重、无 d.ts 消费验证；`package.json:50` | 做 |
| P1-16 | SSR 声明覆盖全部组件，实测只断言了 `UiButton` 一个 | 测试缺口 / 文档对账 | `README.md:141`；`src/ssr.test.tsx:8-23`（仅 `UiButton` + `message.info` 不抛错）；源码侧防护确实存在（`src/utils.ts:56`、`src/theme.tsx:54,65`、`src/overlay.ts:24,38,150`） | 做 |
| P1-17 | peer 承诺 React `>=18.2 <20`，但仓内只在 React 19 上验证过；产出的 `.d.ts` 一律以 `import("react").JSX.Element` 作返回类型 | 类型与导出 / 测试缺口 | `package.json:52-55` vs `:65-70`（devDeps react/@types 全 19）；`dist/theme.d.ts:21`、`dist/components/UiAlert.d.ts:12` 等；运行时依赖 `useId`/`useSyncExternalStore`（`src/components/UiMessageHost.tsx:1,148`）本身满足 18.2 | 做 |
| P1-18 | README 既无浏览器支持范围，也无键盘/焦点/受控切换/空态/分页边界/排序键切换的测试断言（三处高风险 0 覆盖） | 文档对账 / 测试缺口 | `color-mix()` 使用 58 处（`styles.css` 39 + `tokens.css` 19）而 `@supports` 0 处、无 `browserslist` 字段（`package.json` 无该键）；`prefers-reduced-motion` 白名单漏 6 处 `transition`（见 P1-18 小节）；键盘断言缺口见同节 | 做 |

### P2 记录不做（10 条）

| 编号 | 一句话问题 | 维度 | 证据位置 | 判定 |
| --- | --- | --- | --- | --- |
| P2-1 | 只做 ESM、无 CJS 双构建；`exports` 无 `require` 条件（jest/老 webpack 需下游自配 transform） | 打包与发布元数据 | `package.json:5,22-31`；`README.md:137` 已声明 ESM-only | 不做 |
| P2-2 | 无 CI（typecheck/test/pack:check/React 18+19 矩阵全靠本地手动） | 测试缺口 / 发布元数据 | `ls .github` → 不存在 | 不做 |
| P2-3 | 无 CHANGELOG / CONTRIBUTING；只有 1 个提交、未打 `v0.1.0` tag | 发布元数据 | `ls CHANGELOG.md CONTRIBUTING.md` → 不存在；`git log --oneline` = `3d6da7f` | 不做 |
| P2-4 | `@media (forced-colors: active)` 与 `prefers-color-scheme` 完全缺失 | 可访问性 / 主题与 CSS | 三者 grep 计数均为 0（`src/styles/*.css`） | 不做 |
| P2-5 | 预设字体依赖非系统字体（Orbitron/Rajdhani/HarmonyOS Sans SC/Share Tech Mono），无 `@font-face`、无网络字体引入 | 主题与 CSS / 文档对账 | `src/styles/tokens.css:38-39,93-94,136-137`；仓内 grep `font-face` = 0 | 不做 |
| P2-6 | `rowKey` 是 `string` 而非 `keyof T & string`；取不到值时静默退化成 `row-${index}` | 类型与导出 | `src/components/UiTable.tsx:49,120-127` | 不做 |
| P2-7 | 焦点陷阱靠面板内 `onKeyDown` 拦 Tab，未用 `focusin` 兜底；背景内容未加 `inert`/`aria-hidden` | 可访问性 | `src/overlay.ts:167-181`、`src/components/UiModal.tsx:112` | 不做 |
| P2-8 | z-index 双源：JS 常量 `OVERLAY_Z_INDEX=80` 以内联样式压过 `--ui-z-modal:80`，用户改 token 无效；`.ui-mobile-nav` 另有硬编码 `z-index:50` | 主题与 CSS | `src/overlay.ts:4,34`；`UiModal.tsx:93`、`UiDrawer.tsx:123`；`tokens.css:51-53`；`styles.css:1664` | 不做 |
| P2-9 | 列表渲染仍有 4 处 index key（数据驱动的只有 `UiSteps`） | API 一致性 | `UiSteps.tsx:27`（`key={index}`，且 `UiStepItem` 无 `key` 字段）、`UiDatePicker.tsx:660,685`、`UiSpace.tsx:79`（`key ?? index` 属可接受兜底） | 不做 |
| P2-10 | `dist` 未压缩（`minify:false`）+ 随包发布 sourcemap（占解包 51.7%）——刻意保留可读性，非缺陷 | 打包与发布元数据 | `vite.config.ts:30-31`；`npm pack` 实测见 §0 | 不做 |

---

## 2. P0 逐项

### P0-1 包描述组件计数失真（45 ≠ 40 ≠ 实测）

**证据**
- `package.json:4`：`"description": "… theming and 45 accessible components …"`
- `README.md:3`：`"… theming and 40 accessible components …"`
- 实测：39 个组件文件（`src/components/*.tsx`）、40 个 `Ui*` 运行时导出、51 个运行时导出总数、100 个类型导出。`README.md:121-125` 的分组清单逐项点名 40 个 `Ui*`（含 `UiRadioGroup` 来自 `UiRadio.tsx`、含 `UiMessageHost`），与导出口径吻合；51 个导出中仅 `parseColor` 未在 README 出现（`README.md:99` 只提到 `isColor`/`contrastRatio`）。
- 影响面：npm 搜索结果与包页副标题就是这句 description；`npm view soforge-design description` 是下游选型第一入口，45 无法被任何口径复现。
- 发布后只能靠再发一版更正（0.0.x 之外的描述漂移很难在 registry 上“当作没发生”）。

**建议修法（具体到行）**
1. `package.json:4` 改为与口径一致并去掉易碎的裸计数，例如：`"Three-theme React UI primitives: design tokens, theming and 40 accessible components for desktop, web and mobile products."`
2. `README.md:3` 保留 40，并在其后括注口径：`(40 `Ui*` components across 39 modules; 51 runtime + 100 type exports)`。
3. 在 `scripts/check-package.mjs` 增加一条一致性断言（见 P1-15）：`import('./dist/index.js')` 后统计 `/^Ui[A-Z]/` 的导出数，与 `package.json` description / `README.md` 中出现的数字比对，不一致即 `throw`。这是防止复发的唯一手段。
4. 顺带补 `README.md:99` 漏掉的 `parseColor`（文档 1 行）。

**改动风险**：非 breaking（只动元数据与文档）。

### P0-2 `:root` 未隔离，导入样式即污染宿主页面

**证据**
- `src/styles/styles.css:3-11`：无条件 `:root { font-family: var(--ui-font-body); color: var(--ui-color-text); background: var(--ui-color-bg-page); font-size: var(--ui-font-size); … }`
- `src/styles/tokens.css:1-2`：`:root { color-scheme: dark; --ui-color-primary: #f0a030; … }`（`--ui-color-bg-page` 亦在 `:root` 内为暗色）
- 同文件其余规则**已经**做了隔离，说明这是遗漏而非设计：`styles.css:13`（`html[data-ui-theme] body`）、`styles.css:22-26`（`html[data-ui-theme] *` 的 box-sizing）、`styles.css:28-34`（`:where(html[data-ui-theme]) …`）
- 消费者入口：`README.md:13` 要求 `import 'soforge-design/styles.css'`，`package.json:28-29` 暴露 `./styles.css`、`./theme.css`

**影响面**：任何在既有后台/站点里只想“试一个按钮”的下游——引入 CSS 后整页变暗色底、字体字号被改、原生滚动条/表单控件变暗（`color-scheme: dark`），且不需要挂载 `ThemeProvider`。这是首次集成最容易踩、最像“库有毒”的一类问题。对以 CDN/`<link>` 方式接入的宿主同样成立。

**建议修法**
- 把 `styles.css:3-11` 的 5 条声明并入已有的隔离策略：选择器改为 `html[data-ui-theme]`（与 `:13` 一致），即 `html[data-ui-theme] { font-family: …; color: …; background: …; font-size: …; }`。
- `tokens.css:1-2` 的 `:root` 保留为“token 定义”，但把 `color-scheme: dark` 从 `:root` 移到各预设/模式块（其余 4 个块已各自声明：`tokens.css:58` dark、`:100` light、`:143` light、`:172` light，`:root` 那条只是多余的默认值，且会把未挂 provider 的宿主表单控件染成暗色）。
- 若判断“暗色兜底”要保留，则至少在 `README.md` 的 Quick start 后加一句：单独引入 `styles.css` 会把文档底色置为预设 `bg-page`，隔离方案是只在挂载 `ThemeProvider` 的子树引入或改用 `html[data-ui-theme]` 作用域。

**改动风险**：对“未挂 `ThemeProvider` 却依赖整页预设底色”的现有用法是**视觉 breaking**（0.1.0 尚无用户，正是修的最后窗口）。已挂 `ThemeProvider` 的用法不受影响（属性写在 `<html>` 上，见 `src/theme.tsx:127-130`）。

### P0-3 受控回调命名 5 套并存（发布即冻结）

**证据**
- 统一 hook 已存在：`src/utils.ts:15-45`（`useControllableState({value, defaultValue, onChange})`）
- 命名分布（全部为 Props 声明行）：
  - `onValueChange`：`UiInput.tsx:17`、`UiTextarea.tsx:17`、`UiCheckboxGroup.tsx:22`、`UiRadio.tsx:33`、`UiSegmented.tsx:20`、`UiSelect.tsx:50`、`UiDatePicker.tsx:31`、`UiPagination.tsx:24`、`UiMobileNav.tsx:16`、`UiTabs.tsx:16`
  - `onChange`：`UiCollapse.tsx:21`（keys）、`UiTable.tsx:29`（行选择，位于 `UiTableRowSelection`）、`UiSelect.tsx:62`（值）、`UiDatePicker.tsx:43`（值）
  - `onCheckedChange`：`UiCheckbox.tsx:9`、`UiRadio.tsx:15`、`UiSwitch.tsx:8`
  - `onSelect`：`UiDropdown.tsx:43`、`UiMenu.tsx:35`
  - `onVisibleChange`：`UiTag.tsx:20`
- 双别名（同一次变更会调用两个回调）：`UiSelect.tsx:144-145`、`UiDatePicker.tsx:210-211`
- 更糟的是“传 `onChange` 的行为不统一”：40 个组件里**只有 `UiSelect`/`UiDatePicker` 声明了 `onChange`**；5 个文件里的 6 处 Props 声明显式把它 `Omit` 掉（`UiInput.tsx:14`、`UiTextarea.tsx:14`、`UiCheckbox.tsx:6`、`UiCheckboxGroup.tsx:18`、`UiRadio.tsx:11,29`）→ 传 `onChange` 是 TS 报错；其余封闭接口的组件（如 `UiTabs`/`UiSegmented`/`UiPagination`）因未声明该 prop 同样报错；而 `UiButton.tsx:8`+`:38`、`UiTag`、`UiField`、`UiDivider` 这 4 个 `extends *HTMLAttributes` 且 `{...rest}` 透传的组件**接受 `onChange` 并挂到 DOM 上**——写进去能编译、运行时基本不触发，属静默失效。`onChange` 在库里还同时承载三种语义（collapse keys `UiCollapse.tsx:21` / table 选中 keys `UiTable.tsx:29` / select 值 `UiSelect.tsx:62`），而原生事件签名 `ChangeEvent` 在对外回调里不存在（`UiInput.tsx:74-76` 内部吞掉事件只回传 `string`）。

**影响面**：所有从 antd/MUI/Radix 迁移过来的使用者，第一行代码就写 `onChange`；`UiSelect`/`UiDatePicker` 能用而其它控件不能用（且 `UiButton` 一族“能用但不生效”），是最难解释的不一致。0.1.0 一旦发出，`onValueChange` 就成了对外契约，之后统一属于 breaking。

**建议修法（择一执行，推荐 A）**
- **A（补齐别名，纯增量、非 breaking）**：照抄 `UiSelect.tsx:144-145` 的模式，把「值/选中/可见」变更回调统一为 `onValueChange`（主名）+ `onChange`（别名），落地清单：`UiInput.tsx:17,65`、`UiTextarea.tsx:17`、`UiCheckboxGroup.tsx:22`、`UiRadio.tsx:15,33`、`UiSwitch.tsx:8`、`UiTabs.tsx:16`、`UiSegmented.tsx:20`、`UiMobileNav.tsx:16`、`UiPagination.tsx:24`、`UiCollapse.tsx:21`、`UiTag.tsx:20`、`UiTable.tsx:29`（`rowSelection.onChange` 已占用 `onChange` 语义，此处**不要**再加别名，改在 README 记为例外）。实现上 `onChange` 别名只需在 `useControllableState` 的 `onChange` 里连调两个 prop（同 `UiDatePicker.tsx:210-211`）。
- **B（保持现状 + 显式契约化）**：只改文档——`README.md:127` 现在只说了 `value`/`defaultValue`，完全没提回调名；补一张「组件 → 受控 prop → 回调 prop → 回调签名」表，并在 `README.md` 增加「为何不用 `onChange`」一段。
- 两种方案都必须同步 `README.md:127`（现文案回避了回调名）。若选 A，`onCheckedChange`/`onVisibleChange`/`onSelect` 也应给出同义别名（`onChange`/`onOpenChange`/`onValueChange`），否则 P0-3 只修掉一半。

**改动风险**：A 是**加法式、非 breaking**（新增可选 prop，不动默认行为）；把主名从 `onValueChange` 改成 `onChange` 才是 breaking，不建议本轮做。

### P0-4 `resolveThemeVars` 的文档契约与实现不符

**证据**
- `README.md:98`：`resolveThemeVars(theme) returns the --ui-* map without touching the DOM — for SSR injection, canvas or chart palettes, and native bridges.`
- `src/theme-config.ts:109`：`export function resolveThemeVars(def: UiThemeDefinition): UiRawTokens`（参数是 definition，不是名字）
- `src/theme-config.ts:113-137`：函数体只在 `colors.primary`/`secondary`/`success`/… 存在时写入变量，最后 `{...vars, ...def.tokens}`。因此 `resolveThemeVars(createTheme({name:'x',extends:'nexus',colors:{}}))` 返回 `{}`；预设主题（`nexus`/`ironcore`/`daylight`）**根本没有入口**，它们的全量 `--ui-*` 只存在于 `src/styles/tokens.css`（52 个 token，见 P1-12）
- 内部调用同样只传 definition：`src/theme.tsx:101,133`（预设 → `findTheme` 返回 `undefined` → 不注入任何 inline 变量）
- 类型已导出，签名对消费者可见：`src/index.ts:4`

**影响面**：
1. 按 README 写 `resolveThemeVars('nexus')` 的 TS 用户直接编译失败（`string` 不可赋给 `UiThemeDefinition`）。
2. 指望“SSR 时把 token 注入 `<html style>` 以避免首屏闪白”的用户拿到空对象——这条能力实际上不存在（README:141 又声称 SSR 安全，组合起来是双重误导）。
3. canvas/图表取色、原生 bridge 取色，都需要完整映射，当前唯一途径是浏览器里的 `getComputedStyle`（README:100 自己承认了这点）。

**建议修法**
- 短期（文档口径修正，10 分钟）：把 `README.md:98` 改为「`resolveThemeVars(definition)` 返回**由自定义色派生**的 `--ui-*` 覆盖集；预设主题的完整 token 见 `dist/tokens.css`，或先挂载后读 `getComputedStyle`」。
- 本轮推荐（小步补齐能力，非 breaking）：在 `src/theme-config.ts` 新增 `export function getPresetVars(theme: UiTheme, mode?: UiThemeMode): UiRawTokens`，把 `tokens.css` 里 `:root`/预设块的 52 个值以 TS 常量表落地（单一事实来源仍需二选一，建议由构建脚本从 `tokens.css` 生成，避免手抄漂移）；在 `src/index.ts:4` 同一批导出，`scripts/check-package.mjs:55-107` 的 `runtimeExports` 列表同步加入。
- 若判断 `getPresetVars` 属于“深度扩展”，则本轮**只做文档修正**并把该函数登记到 P2（见 §3 首条），但 `README.md:98` 的措辞必须改，不能带病发布。

**改动风险**：新增函数非 breaking；给 `resolveThemeVars` 加“同时接受 `UiThemeName | UiThemeDefinition` 的重载”也非 breaking（放宽入参）。

### P0-5 light 模式语义色不达标：ironcore/nexus 沿用暗色值，daylight 自身在同色 tint 底上也低于 AA

**证据**
- 暗色基线：`src/styles/tokens.css:21-23` `--ui-color-success:#27ae60` / `--ui-color-warning:#f39c12` / `--ui-color-danger:#c0392b`，`:26` `--ui-color-on-overlay:#fff`
- `ironcore` light 块 `src/styles/tokens.css:142-169`、`nexus` light 块 `:171-198`：逐行核对，**均无** success/warning/danger/on-overlay（`daylight` 块 `:119-121,124` 有，且是深色版本）→ 浅色模式下沿用暗色调色板
- 这些 token 确实被当作**文字色**使用：全仓 58 行 `var(--ui-color-success|warning|danger|on-overlay)`，其中 21 行是 `color:` 直接着色，落在 `.ui-tag--success/warning/danger`(`styles.css:1095,1101,1107`)、`.ui-alert--* .ui-alert__icon`(`:1620,1624,1628`)、`.ui-message--* .ui-message__icon`(`:1895,1899,1903`)、`.ui-field__required/__error`(`:324,338`)、`.ui-popconfirm__warning`(`:3248`)、`.ui-result--* .ui-result__icon`(`:2199,2205,2210`)、`.ui-button--danger`(`:153`)、`.ui-dropdown__item--danger`(`:638`)、`.ui-menu__item--danger`(`:3010`)
- **文字底下就是同色 12–24% 的 tint**：`.ui-tag--*` 的 `background: color-mix(… 12%)`(`styles.css:1094,1100,1106,2198,2204,2209`)、`.ui-button--danger` 的 `14%`/hover `24%`(`styles.css:151,157`)。用本包 `contrastRatio` 逐对实测（ink vs 自身 tint）：
  | 色值 | vs `#ffffff` | vs 12% tint | vs 14% tint | vs 24% tint | 结论 |
  | --- | --- | --- | --- | --- | --- |
  | `#f39c12`（light 模式沿用的 warning） | 2.19 | 2.00 | 1.96 | 1.82 | 严重不达标 |
  | `#27ae60`（沿用的 success） | 2.87 | 2.55 | 2.51 | 2.26 | 严重不达标 |
  | `#c0392b`（沿用的 danger） | 5.44 | 4.01 | 3.94 | — | tint 上已不达标 |
  | `#15803d` / `#b45309` / `#dc2626`（**daylight 预设现有值**） | 5.02 / 5.02 / 4.83 | 4.27 / 4.25 / 4.01 | 4.14 / 4.14 / 3.89 | — / — / 3.30(24%) | **daylight 自身在其 Tag/Alert/Button 上就 < 4.5** |
  | `#166534` / `#92400e` / `#b91c1c`（本文推荐值） | 7.13 / 7.09 / 6.47 | 5.95 / 5.88 / 5.29 | 5.73 / 5.69 / 5.08 | 4.87 / 4.81 / 4.26 | 全 surface ≥4.5，仅 danger 的 24% hover 底 4.26（图标/大字，达 3:1） |
- 关联面：`README.md:3` 与 `package.json:4` 都以「accessible」为卖点；`README.md:28-32` 的三皮肤表未说明 `ironcore`/`nexus` 也能 light（`:38` 只约束了 daylight），light 模式是受支持路径；`src/color.ts` 里已有的 `readableTextColor`/`mixColors`/`toCssColor` **未从 `src/index.ts` 导出**（`dist/index.d.ts:5` 只公开 `contrastRatio`/`isColor`/`parseColor`），所以应用侧无法复用库自身的取色判断来规避这个问题。

**影响面**：两级。(1) 把 `ironcore`/`nexus` 切到 `mode="light"` 的站点（`ThemeProvider mode="light"`、或 `README.md:39` 描述的 localStorage 恢复路径）拿到的是暗色语义色，warning 2.19 / success 2.87；(2) **即使不切 light，`daylight` 预设自己的 Tag / Alert / Button--danger / Message / Result 状态区**也已经在 12–24% 同色 tint 底上落到 3.89–4.27。受影响元素都是「错误与警告提示本身」——最需要被看清的内容；而 `README.md:3`、`package.json:4` 都拿「accessible」当卖点。

**建议修法**
- `src/styles/tokens.css:142-169`（ironcore light）与 `:171-198`（nexus light）各补 4 行语义色；**不要复用 daylight 现值**（上表显示其在 tint 底不达标），改用实测全 surface 通过的 `--ui-color-success: #166534; --ui-color-warning: #92400e; --ui-color-danger: #b91c1c; --ui-color-on-overlay: #fff;`
- 同一组值也替换 `daylight` 块的 `tokens.css:119-121`（三处一起改，避免同一版本里两套浅色基线），改完 `grep -c -- "--ui-color-success" src/styles/tokens.css` 应为 4（`:root` 暗色基线保留 `#27ae60`）
- `src/styles/styles.css:1702` 的 `color: #fff` 改为 `var(--ui-color-on-overlay)`——它是全表唯一一处绕过 token 的十六进制字面量（实测：`styles.css` 内无 token 兜底的颜色字面量只有这 1 行），否则自定义主题改 `--ui-color-danger` 后角标文字不可读
- 补回归断言（放 `src/theme.test.tsx`，它已经在读 CSS 变量）：对 5 个预设×模式组合，不只对 `#ffffff`，而是**对 `--ui-color-bg-page`/`bg-surface`/`bg-muted` 以及同色 12%/14% tint 共 5 种底**断言 `contrastRatio(ink, bg) >= 4.5`；只按 `#fff` 断言会造出「测试全绿、页面不达标」的假验收（见 §5 第 5 条）
- 若采纳本条，顺带把 `readableTextColor`/`mixColors` 从 `src/index.ts` 导出（P1-4 同一批），让下游设置面板能复用库自身的取色逻辑而不是重算

**改动风险**：非 breaking（token 值调整）；但它是**视觉变更**，需在 PR 描述里点名“light 模式状态色变深”，避免被当成回归。

### P0-6 中文硬编码文案 / 可访问名称不可覆盖

**证据**
- 无任何本地化机制：`src/components/*.tsx` 与 `src/index.ts` 中 grep `locale|texts|i18n` 命中 0（`src/components/UiMessageHost.tsx:33` 的 `messages` 是 toast 队列变量，非文案表）
- 17/39 组件含中文串字面量，共 77 处；其中**有 prop 可改**的默认值仅 8 处：`UiModal.tsx:37-38`（`确定`/`取消`）、`UiPopconfirm.tsx:49-50`、`UiSelect.tsx:119`（`请选择`）、`UiDatePicker.tsx:189`（`请选择日期`）、`UiTable.tsx:140`（`暂无数据`）、`UiTag.tsx:33`（`closeAriaLabel`）、`UiEmpty.tsx:27,29`
- **无 prop 可改**的可访问名 15 处（全仓硬编码字符串形式的 `aria-label` 恰好这 15 处，另有 21 处 `aria-label={…}` 来自 prop 或内容）：`UiAlert.tsx:53`、`UiDrawer.tsx:159`、`UiInput.tsx:128`、`UiDatePicker.tsx:718`、`UiMessageHost.tsx:186`、`UiMobileNav.tsx:39`、`UiModal.tsx:132`、`UiPagination.tsx:126,133,165,178`、`UiSelect.tsx:468,494,509`、`UiTable.tsx:268`；同类不可覆盖的可见文案还有 `UiSelect.tsx:515`（`placeholder="搜索..."`）、`UiSelect.tsx:574`（`无匹配选项`）；另 `UiTable.tsx:131` 把布尔渲染成 `是`/`否`
- 对照：`UiRadio.tsx:37`/`UiMenu.tsx:40` 已有 `ariaLabel` prop，说明“可注入名称”的模式在库内已存在，只是没铺开

**影响面**：
1. 英文界面读屏软件会把中文 `aria-label` 按错误语言朗读（WCAG 2.4.2/4.1.2 实质失效），这直接反驳 README 的 accessible 卖点。
2. 非中文市场的下游无法去掉「暂无数据」「确定/取消」；发布后再定覆盖 prop 的名字（`texts`? `locale`? 每个组件单独 prop?）就是长期契约。

**建议修法（本轮最小落地，避免扩范围）**
1. 定名并落地**一个**覆盖入口（推荐 `LocaleProvider` + `useLocale().strings`，键名集中在 `src/locale.ts`，从 `src/index.ts` 导出；键至少覆盖上面 15 个 `aria-label` + 8 个默认文案 + `UiTable.tsx:131` 的 `是/否`）。这是新增导出，非 breaking。
2. 若判定第 1 步是“深度扩展”，本轮**必须**改为在 README 明确登记：新增一节 `## Built-in copy and language`，写明「0.1.0 内置文案与内部 `aria-label` 为简体中文；`UiModal.confirmText`/`UiPopconfirm.okText`/`UiTable.emptyText`/`UiSelect.placeholder`/`UiDatePicker.placeholder`/`UiTag.closeAriaLabel`/`UiEmpty` 可覆盖，其余 15 处 `aria-label` 暂不可覆盖（已登记为待办）」。
3. 无论选哪条，`README.md:3` 的「accessible」表述建议在 P0-1 的文案改动里收敛为「a11y-aware」或加一句限制说明，避免过度承诺。

**改动风险**：新增 `LocaleProvider`/`strings` 是非 breaking；**改变默认文案语言是 breaking**（本轮不做，仅登记）。

---

## 3. P1 逐项

> 为控制篇幅，P1 每条给「证据要点 → 影响面 → 具体改法 → 风险」。证据均已复算，行号即结论。

#### P1-1 ref 转发覆盖率 1/39
- 证据：`src/components/UiButton.tsx:1,19,39`（唯一 `forwardRef`）；其余 38 个文件 grep 无 `forwardRef`/`useImperativeHandle`。`UiInput.tsx:60` 的 `inputRef` 仅内部使用（`:81` 清空后 focus）。
- 影响面：无法程序化聚焦/选中文本、无法接入 react-hook-form / zod-form 库的 `ref` 注册、无法做滚动定位与外部测量。表单组件是最需要的一批。
- 改法：优先补 6 个可聚焦控件——`UiInput.tsx`（`HTMLInputElement`）、`UiTextarea.tsx`、`UiSelect.tsx`（暴露 trigger `<button>`，见 `UiSelect.tsx:424-440`）、`UiDatePicker.tsx`、`UiCheckbox.tsx`、`UiSwitch.tsx`；其余容器类组件（Modal/Drawer/Table/Card…）在 0.2 迭代补 root 元素 ref。注意 peer 含 React 18（`package.json:53`），必须用 `forwardRef`，不能依赖「ref 当普通 prop」。
- 风险：非 breaking（新增能力）。

#### P1-2 26 个封闭 Props 接口（25 个 `Ui*Props` + `MessageProviderProps`）
- 证据（无 `extends` 的接口声明行）：`UiAlert.tsx:8`、`UiAvatar.tsx:9`、`UiBadge.tsx:14`、`UiBreadcrumb.tsx:15`、`UiCard.tsx:4`、`UiCollapse.tsx:17`、`UiDescriptions.tsx:14`、`UiDrawer.tsx:7`、`UiDropdown.tsx:40`、`UiEmpty.tsx:8`、`UiMenu.tsx:30`、`UiMobileNav.tsx:12`、`UiModal.tsx:8`、`UiPagination.tsx:13`、`UiPopconfirm.tsx:18`、`UiProgress.tsx:7`、`UiResult.tsx:22`、`UiSegmented.tsx:16`、`UiSkeleton.tsx:4`、`UiSpace.tsx:5`、`UiSpin.tsx:4`、`UiSteps.tsx:12`、`UiTabs.tsx:12`、`UiTimeline.tsx:17`、`UiTooltip.tsx:26`；加上 `MessageProviderProps`（`UiMessageHost.tsx:135`，只有 `children`）共 **26 个封闭接口**（全仓 40 个 Props 接口，其余 14 个已 `extends`，见汇总表对照列）。另 `UiMessageHost()`（`UiMessageHost.tsx:147`）根本不接收任何 props，其宿主 `<div>`（`:152`）无法加 `className`/`role`。
- 影响面：`data-testid`（下游测试）、`data-*`（埋点）、`aria-*` 补充、`id`/锚点、原生事件（`onMouseEnter` 做联动）全部 TS 报错；只能 `as any`，把类型系统绕穿。
- 改法：分两类落地——容器类 `extends Omit<HTMLAttributes<HTMLElement>, …库内已占用的键>`（Modal/Drawer/Card/Tabs/Table 等）；带原生语义的（`UiTooltip`/`UiPopconfirm`/`UiDropdown`）只 `extends Pick<AriaAttributes, …>` 参照 `UiDatePicker.tsx:28` 已有的克制做法。**关键约束**：一旦 `extends HTMLAttributes`，`onChange`/`onClick` 的原生签名会渗进来，与 P0-3 冲突——务必先定 P0-3 的命名方案再动本条，并按库内占用显式 `Omit`（`UiInput.tsx:14` 是现成模板）。
- 风险：非 breaking（放宽类型），但会把 P0-3 的命名矛盾显式化，必须同批处理。

#### P1-3 `UiTable` 泛型约束拒绝 interface
- 证据：`src/components/UiTable.tsx:11-12`（`UiTableColumn<T extends Record<string, unknown>>`）、`:44-45`（`UiTableProps`）、`:135`（函数签名），`UiTable.tsx:24-25,33-34`（`UiTableRowSelection`/`UiTableExpandable` 同约束）。泛型本身**没有丢**（`dist/components/UiTable.d.ts` 末行保留了 `<T extends Record<string, unknown>>`）。已用隔离复现：对 `interface U { id: number }` 施加 `T extends Record<string, unknown>` 报 `TS2345 Index signature for type 'string' is missing in type 'U'`，同结构 `type V` 通过；改为 `T extends object` 后 interface 与 type alias 均通过。
- 影响面：绝大多数真实项目把行模型写成 `interface`（API 类型/DTO 惯例）→ 用 `UiTable` 的第一步就编译失败，只能写 `as any` 或改成 type alias。这是最容易造成“库不好用”口碑的一条。
- 改法：`src/components/UiTable.tsx` 中 5 处 `Record<string, unknown>` 全量替换为 `object`（`:12,25,34,45,135`），并把 `rowKeyOf`（`:120-127`）内的 `row[rowKey]` 改为 `Reflect.get(row, rowKey)` 或 `(row as Record<string, unknown>)[rowKey]` 以适配放宽后的约束。`rowKey` 类型见 P2-6（本轮不动）。
- 风险：非 breaking（约束放宽）。

#### P1-4 9 个公开类型未再导出
- 证据见汇总表 P1-4 行。复算方式：`src/index.ts` 的 `export type {…}` 集合 与 `src/**` 中 `export type|interface` 声明集合做差，得 9 项。
- 影响面：`UiInputProps['size']` 这类退化写法成为唯一出路；`UiCheckboxValue` 缺失则 `CheckboxGroup` 的 `value: UiCheckboxValue[]` 无法被用户侧标注；`UiPaginationRange` 出现在 `showTotal?: (…) => ReactNode`（`UiPagination.tsx:22`）签名里却没导出，属于“签名里出现但拿不到”的硬缺失。
- 改法：在 `src/index.ts` 对应行追加：`:16`→加 `UiInputSize`；`:22`→加 `UiTextareaSize, UiTextareaResize`；`:28`→加 `UiCheckboxValue, UiCheckboxGroupOrientation, UiCheckboxGroupOption`；`:46`→加 `UiDropdownPlacement`；`:44`→加 `UiStepStatus`；`:58`→加 `UiPaginationRange`。同时统一命名（P1-5 的 `orientation`/`direction`）应在导出前定稿，避免把一个不一致的名字固化进公开 API。
- 风险：非 breaking。

#### P1-5 枚举轴 / 受控对命名不统一
- 证据见汇总表 P1-5 行。补充：`size` 的取值跨组件基本一致（`'small'|'default'|'large'`，见 `UiButton.tsx:6`、`UiInput.tsx:11`、`UiTable.tsx:9`、`UiTag.tsx:6`、`UiSegmented.tsx:6`、`UiDescriptions.tsx:4`、`UiEmpty.tsx:6`、`UiTextarea.tsx:10`），差异集中在 `UiBadge.tsx:12`（无 `large`）、`UiAvatar.tsx:5`/`UiSpace.tsx:7`（允许 number）、`UiModal.tsx:13`（多 `fullscreen`）、`UiDrawer.tsx:14`（只有 `default|large`）——可接受，但 `UiDatePicker.tsx:33`/`UiSelect.tsx:56`/`UiModal.tsx:13` 是**内联字面量**而没有像其他组件那样导出 `Ui*Size` 类型，与 P1-4 同源。
- 影响面：AI/自动文档与用户心智；`type='error'` 与 `tone='danger'` 并存会让「危险色」在 Alert 和 Tag 之间无法用同一变量表达。
- 改法（非 breaking 部分）：新增 `export type UiSemanticTone = 'default'|'primary'|'success'|'warning'|'danger'|'info'`（`src/utils.ts` 或新 `src/types.ts`，经 `src/index.ts` 导出），让 `UiTagTone`/`UiTimelineTone`/`UiBadgeTone`/`UiProgressTone` 变为其子集别名；`UiDatePicker`/`UiSelect`/`UiModal` 内联 size 提为 `UiDatePickerSize` 等并导出。`direction`↔`orientation`、`visible`↔`open` 属于**改名**，本轮只登记（见 §3 末尾），不做。
- 风险：新增类型别名非 breaking；改名 breaking（不做）。

#### P1-6 `UiModal` 确认失败的未处理拒绝
- 证据：`src/components/UiModal.tsx:67-81` —— `try { … await result } finally { … }` 无 `catch`；`onClick={handleConfirm}`（`:157`）忽略返回的 Promise。对照 `UiPopconfirm.tsx:31` 提供 `onConfirmError?: (error: unknown) => void`，且 `:143` 附近有错误路径处理。
- 影响面：`onConfirm` 里 `await apiCall()` 失败 → 控制台 Unhandled promise rejection，严格的测试环境/Node 会退出；`confirmLoading` 由调用方维护时还容易出现按钮永久 loading。
- 改法：在 `UiModal.tsx:67-81` 加 `catch (error) { … }`，并新增可选 prop `onConfirmError?: (error: unknown) => void`（对齐 `UiPopconfirm.tsx:31`），未提供时 `console.error` 兜底或静默但保持 `confirming=false`（`finally` 已保证）。同步给 `src/index.ts:70` 的 `UiModalProps` 覆盖测试。
- 风险：非 breaking（新增可选 prop + 收窄异常）。

#### P1-7 浮层开合 API 分档不齐
- 证据：`UiModal.tsx:9-10`、`UiDrawer.tsx:8-9` 的 `open`/`onOpenChange` 均为**必填**（无 `?`，无 `defaultOpen`）→ 完全受控；`UiPopconfirm.tsx:27-29`、`UiMenu.tsx:36-38` 受控+非受控都支持；`UiDropdown.tsx:40`、`UiTooltip.tsx:26-31`、`UiSelect.tsx:42-63`、`UiDatePicker.tsx:27` 无任何开合 prop（内部 `useState`）。
- 影响面：无法做“受控菜单项点击后保持打开”“外部按钮打开 Select”“路由变化时关掉全部浮层”“服务端渲染初始展开”；`UiModal`/`UiDrawer` 的必填 `onOpenChange` 还让最简用法必须写处理器（`open` 无法配合 `defaultOpen` 使用）。
- 改法：新增可选 `defaultOpen`（Modal/Drawer，走 `useControllableState` 的 `defaultValue`，`src/utils.ts:15`）；给 Dropdown/Select/DatePicker/Tooltip 增加 `open?`、`defaultOpen?`、`onOpenChange?` 三件套（模式照抄 `UiPopconfirm.tsx:27-29`）。Tooltip 注意与 `delay`（`UiTooltip.tsx:29,50`）的语义优先级：受控 `open` 时跳过延时。
- 风险：非 breaking（新增可选 prop）。注意 `UiModal.tsx:10` 现在必填，把它改成可选是**放宽**（非 breaking），可以一并做。

#### P1-8 Modal 无退场态
- 证据：`UiModal.tsx:61` `if (!open) return null;` 立即卸载；`UiDrawer.tsx:21-32`（读 `transitionDuration`）、`:88-92`（退场计时 + `EXIT_FALLBACK_MS`/`EXIT_SETTLE_MS` 兜底）、`:108-109`（退场期间保持层级）。
- 影响面：同页 Modal 与 Drawer 观感不一致；从 Modal 打开 Drawer 时层级/动画行为不同；README:3 的「primitives」定位下这是可感知的完成度差异。
- 改法：把 `UiDrawer.tsx:21-32,88-92` 的退场计时抽成共享 hook（建议放 `src/overlay.ts`，与 `useOverlay` 同处），Modal 侧改成 `active` 状态渲染 `data-state="closed"` 后再卸载，参照 `src/drawer-lifecycle.test.tsx:38-86` 已有的断言模式补一条 Modal 对应用例。
- 风险：非 breaking，但属真实行为变更，需一条测试防“卸载竞态”。

#### P1-9 键盘高亮项不滚动进视图
- 证据：`grep -rn "scrollIntoView" src/components/*.tsx` = **0**；而面板确实滚动：`src/styles/styles.css:583-588`（`max-height: min(320px, 55vh); overflow-y: auto`）；键盘移动焦点的代码：`UiSelect.tsx:386-394`、`UiMenu.tsx:457-463`、`UiDropdown.tsx:185-189`、`UiDatePicker.tsx:472-475`。
- 影响面：>15 项的下拉/级联日期/长菜单里，键盘用户走几步后焦点项跑到可视区外，等于失去位置感（ARIA `aria-activedescendant` 模式明确要求可见高亮）。
- 改法：在四处键盘移动后调用一次 `element?.scrollIntoView({ block: 'nearest' })`（`UiSelect.tsx` 因用 `aria-activedescendant`，需按 `activeDescendant`（`:433,511`）取 DOM id；`UiMenu`/`UiDropdown` 是直接移动 focus，可在 focus 后调 `event.currentTarget`… 具体：`UiDropdown.tsx:182` 已有 `itemRefs` 数组，直接取 refs）。
- 风险：非 breaking。jsdom 下 `scrollIntoView` 未实现，测试里需 stub（同时提醒：这条改动的验收要靠浏览器手测或 Play 场，不要指望 vitest 断言）。

#### P1-10 死代码 `color-scheme` 属性 + 断言它的测试
- 证据：`src/theme.tsx:130` `root.setAttribute('color-scheme', resolvedMode)`，`:114,121` 记录/还原该属性；`grep -n "\[color-scheme" src/styles/*.css` = 0（无 CSS 消费）；HTML 无此全局属性，正确机制是 CSS 属性（`src/styles/tokens.css:2,58,100,143,172`）或 `<meta name="color-scheme">`（`playground/index.html:6` 就是这么写的）；被 4 处测试断言：`src/theme.test.tsx:33,39,46,55`、`src/custom-theme.test.tsx:173`。
- 影响面：属于“看起来有实现、实际无效”的典型伪特性，且测试给了假绿。
- 改法：删 `src/theme.tsx:114,121,130` 三处；改为 `root.style.setProperty('color-scheme', resolvedMode)`（真正生效且随 `ownedVars` 还原，见 `:138-155` 已有还原机制）；把 `theme.test.tsx:33,46,55`、`custom-theme.test.tsx:173` 的断言从「属性等于 light」改为 `toHaveStyle({ colorScheme: 'light' })`。
- 风险：非 breaking（该属性对外无行为）。

#### P1-11 `UiSpace` 数字 size 空操作
- 证据：`src/components/UiSpace.tsx:53-55` 写 `--ui-space-gap`，`:69` 加 `ui-space--custom`；`grep -n "ui-space-gap\|ui-space--custom" src/styles/styles.css` = **0**；`src/styles/styles.css:2310-2313` `.ui-space { gap: 8px }` 写死（也是唯一的非 token 间距字面量之一）。
- 影响面：`<UiSpace size={24}>` 静默无效果；README:40 明确宣传「Every visual value is a CSS custom property … Override a token … without touching component code」，此处既不生效也无 token。
- 改法：`src/styles/styles.css:2312` 改 `gap: var(--ui-space-gap, 8px);`；并把 `styles.css:2316,2320` 的 4px/16px 也走 `--ui-space-gap`（由 `.ui-space--small/--large` 设定该变量），顺带新增 `--ui-space-gap` 到 `tokens.css`（成为可覆写 token，兑现 README:40）。
- 风险：非 breaking（修 bug）。注意别把 `gap` 的 fallback 丢掉，否则未挂 ThemeProvider 时会退化到 0。

#### P1-12 4 个无消费者 token，其中 2 个被 README 当能力宣传
- 证据：自算集合差（定义 52 − 被 `var()`/内联引用）得 `--ui-color-secondary`、`--ui-color-on-secondary`、`--ui-decoration`(`src/styles/tokens.css:40,95,138`)、`--ui-color-pressed-overlay`(`src/styles/tokens.css:42`)；相邻的 `--ui-color-hover-overlay`(`:41`) 有 11 处 `var()` 消费者（`styles.css:202,456,609,850,1137,1238,2381,2548,2643,2993,3183`），不在死表内。`secondary` 由 `src/theme-config.ts:126-130` 派生、在 5 个预设块各有取值（`tokens.css:8-9,64-65,106-107,149-150,178`，其中 nexus-light 块 `:178` 只给了 `secondary: #a3155b` 却没给 `on-secondary`，会回落到 `:root` 的深色 `#1a1a1a`——即这 2 个 token 连自身的预设一致性都没维护），但 `src/styles/styles.css` 内 0 引用；`README.md:75` 写「`colors.secondary` produces `--ui-color-secondary` and `--ui-color-on-secondary` the same way」→ 用户改 `colors.secondary` 后界面**无任何变化**。
- 影响面：自定义主题文档的可信度；`--ui-decoration` 值 `rivet`/`hud`/`none` 是纯标记字符串，同样无人读取（`grep -c "data-decoration\|rivet" src/styles/styles.css` = 0）。
- 改法（二选一，本轮必须选一个）：(a) 让 `--ui-color-secondary` 真正生效——注意**不要**把它接到 `.ui-button--secondary`（`styles.css:131-135,259-263` 现在吃的是 `--ui-color-primary` 与 `--ui-color-border`，换源会让三套预设的按钮观感整体改变，且 `#ff2d95`/`#4ecdc4` 从未按 `--ui-color-bg-surface` 校过对比度，属视觉 + a11y 双重 breaking）。可行落点是**装饰性、非文本承载**的位置，例如 `.ui-tag` 的某个 tone 或 `.ui-avatar--square` 之类的描边，且必须与 `--ui-color-on-secondary` 一起过 `contrastRatio ≥ 4.5`；(b) 不动样式，只改文档：`README.md:75` 补一句「`secondary` 目前只写入 `--ui-color-secondary`/`--ui-color-on-secondary` 两个变量，预设组件尚未使用，供应用侧自定义消费」。推荐 **(b)**（1 行、零风险、不新增未校色路径）；从 `src/theme-config.ts:126-130` 删除 secondary 派生属**删除公开 API**，本轮不做。
- 风险：(a) API 非 breaking，但**视觉 breaking**（预设外观会变）且需要新色对的对比度校准，本轮不建议；(b) 纯文档，非 breaking，推荐。删除 `colors.secondary` 派生属删除公开 API（breaking），不做。

#### P1-13 打包契约：`theme.css` 别名、缺 `./tokens.css` 子路径、`main`/`module` 名不副实
- 证据：`package.json:18-19`（`main`/`module` 同指 `./dist/index.js`，而该文件是 ESM）、`:28-29`（`./styles.css` 与 `./theme.css` 同指 `./dist/styles.css`）、`:22-31`（无 `./tokens.css`）；`dist/styles.css:1` 保留 `@import './tokens.css'`；`scripts/check-package.mjs:20` 断言 `dist/tokens.css` 必须进包；`vite.config.ts:10-21` 是**原样拷贝**（`readFileSync` + `emitFile`，无任何处理），`:36` 的 `cssFileName: 'styles'` 因源码从不 `import '*.css'`（实测：`src/index.ts`、`src/theme.tsx`、全部组件均无 CSS import）而实际无效。
- 影响面：想只取 token（自绘组件、原生端、Tailwind 融合）的用户无法 `import 'soforge-design/tokens.css'`，只能 deep-path 进 `dist`；`main` 指向 ESM 会让不使用 `exports` 的老工具链（webpack4、未开 ESM 的 jest）得到 `require is not defined` 这类难懂错误，而不是清晰报错；`theme.css` 名字暗示“只有主题”，实际给的是全量样式。
- 改法：`package.json` 增加 `"./tokens.css": "./dist/tokens.css"`；`theme.css` 别名要么删（breaking，需确认无人用——0.1.0 未发布，无人用可确定），要么改指 `./dist/tokens.css` 并在 `README.md:131-135` 的入口表里同步；`main`/`module` 建议删除只留 `exports` + `types`（ESM-only 下 `main` 无正面作用）。若 `emitStyleAssets` 改为在构建时把 `tokens.css` 内联进 `styles.css`，则 `@import` 的两文件耦合消失，`check-package.mjs:20` 那条断言可保留（tokens.css 仍单独发布供 `./tokens.css` 用）。
- 风险：删 `theme.css`/`main` 对**尚未发布**的 0.1.0 不构成 breaking（现在是唯一窗口）；发布后就是 breaking。

#### P1-14 缺 repository / bugs / homepage / author
- 证据：`package.json:1-78` 全文无这四项；`git remote -v` → `https://github.com/iMocking/soforge-design.git`；`LICENSE` 文件存在且为 MIT（`package.json:6` `"license": "MIT"` 一致 ✓）。
- 影响面：npm 页面右侧无仓库链接、`npm fund`/依赖审计（Renovate/Dependabot、Snyk、`npm audit` 反馈通道）都拿不到源；对一个刚发布的空壳包名，无仓库链接=可信度最低。
- 改法：加 `"repository": { "type": "git", "url": "git+https://github.com/iMocking/soforge-design.git" }`、`"bugs": { "url": "https://github.com/iMocking/soforge-design/issues" }`、`"homepage": "https://github.com/iMocking/soforge-design#readme"`，`author` 按用户意愿（可 `iMocking`）。
- 风险：非 breaking。**注意**：`README.md` 与 `package.json` 发布的是工作区内容而非 `main` 分支内容（当前 3 个文件未提交）——发布前确认这正是用户想要的版本。

#### P1-15 `pack:check` / `prepublishOnly` 拦不住本次实际发生的问题
- 证据：`scripts/check-package.mjs` 只做 4 类检查——必需文件在包内（`:16-24`）、`exports` 目标在包内且存在（`:26-33,47-52`）、无开发文件混入（`:35-45`）、运行时导出名齐全（`:54-110`）。实测 `npm pack --dry-run --json`：52 文件、tarball 130,074 B、解包 633,543 B。缺失：数字一致性（P0-1 直接漏网）、git 工作区洁净检查、版本号是否已存在于 registry、体积上限、`.d.ts` 消费侧可解析性。`package.json:50` 的 `prepublishOnly` 链条本身正确（typecheck→test→build→pack:check），但 `npm publish --ignore-scripts` 会静默跳过全部四步。
- 影响面：下一轮改动仍可能带病发布；「只读审计能查出 6 条 P0」本身就说明闸门不足。
- 改法：在 `scripts/check-package.mjs` 追加 4 段（同一文件内，约 30 行）：
  1. `git status --porcelain` 非空 → `throw`（除非 `ALLOW_DIRTY=1`）；
  2. `README.md:3` 与 `package.json:4` 的组件计数 = `Object.keys(await import('./dist/index.js')).filter(k=>/^Ui[A-Z]/.test(k)).length`（当前应为 40）；
  3. 解包体积上限断言（如 `packed.unpackedSize < 900_000`），并把 `dist/index.js.map` 占比写进注释作为已知成本（见 P2-10）；
  4. 把 `npm view soforge-design@<version>` 的 404 作为前置断言（防重复发版；离线时用 `--skip-registry` 绕过）。
  另在 `README.md:151` 的 `npm run pack:check` 说明里点出「会检查工作区洁净」。
- 风险：非 breaking（脚本变更）。第 1 条会让“边改边发”的流程变严，需用户认可（这是发布纪律，属本轮范围）。

#### P1-16 SSR 声明只覆盖了 1/40 组件
- 证据：`README.md:141`（“the components guard every window/document access, so a server render will not throw”）对比 `src/ssr.test.tsx:8-23`（只 `renderToString(<UiButton>)` + `message.info` 不抛错 + 空 `<div/>`）。防护代码确实存在：`src/utils.ts:56`（`Portal` 服务端返回 null）、`src/theme.tsx:42-43,54,65`、`src/overlay.ts:24,38,65,150`。
- 影响面：Next/Remix 用户是第一大规模使用群体；一旦某个组件（尤其 `UiDatePicker.tsx:370,416` 的 `window.setTimeout`、`UiSelect.tsx:157-162` 的 focus 计时）在服务端渲染路径上被触发，就是整页 500。
- 改法：把 `src/ssr.test.tsx` 扩成一条“全量冒烟”：用一个数组列出 40 个导出组件 + 最小合法 props，`describe.each` 逐个 `renderToString` 并断言不抛错且输出非空字符串；额外加一条 `ThemeProvider` 在 SSR 下不写 `<html>` 属性（因为 `theme.tsx:107-131` 都在 effect 里，服务端应产出**无属性**的 `<html>`，这也验证了「无 hydration mismatch」的说法）。
- 风险：非 breaking（新增测试）。注意 `UiSelect.tsx:424-440` 的 trigger 在 SSR 下可渲染，但 overlay 面板因 `Portal` 为 null → 断言应写成“不抛错”，不要断言面板内容。

#### P1-17 React 18 兼容性只在 React 19 下验证过
- 证据：`package.json:52-55`（peer `>=18.2.0 <20`）vs `:60-73`（devDeps 里 `react`/`react-dom`/`@types/react`/`@types/react-dom` 全 `^19`，`:19.0.0` 系）；产出类型统一为 `import("react").JSX.Element`（`dist/theme.d.ts:21`、`dist/components/UiAlert.d.ts:12` 等）——`React.JSX` 命名空间**据 React 类型变更历史**要 `@types/react >= 18.2` 才可用，peer 下限恰好压在这条线上，因此类型侧的 18.2 承诺是脆的（**本条为假设，需由下面的验证脚本证实/证伪**，本轮静态审计无法在只读前提下装 18 类型包）；运行时 API 层面则确实没问题：`useId`（17 个组件文件、18 处调用）、`useSyncExternalStore`（`src/components/UiMessageHost.tsx:148`）、`createPortal`（`src/utils.ts:57`）都是 18.2 已有导出。
- 影响面：React 18 项目（仍是存量主体）装包后如果类型不兼容，会在 `tsc --noEmit` 阶段炸；届时只能发 patch 撤回 peer 承诺。
- 改法（本轮最小）：(a) 一次性验证脚本 `scripts/verify-peer.mjs`：在系统临时目录建最小工程，`npm i -E react@18.2.0 react-dom@18.2.0 @types/react@^18.2 @types/react-dom@^18.2 soforge-design-0.1.0.tgz`，跑 `tsc --noEmit` 编译 3 个真实用法（Button+ref、Table with `interface` 行模型、Select 受控）；(b) 若不便引入脚本，则在 `README.md:137` 旁补一行「React 18.2/19 支持范围」并**明确标注 18.x 尚未验证**（诚实口径）。若验证通过，删除对 `JSX.Element` 的担心；若不通过，用「显式标注返回 `ReactElement`」修（在 `src/components/*.tsx` 函数签名加 `: ReactElement`，属实现细节，非 breaking）。
- 风险：非 breaking（验证 + 文档；显式返回类型标注也不改公开契约）。

#### P1-18 浏览器/键盘支持口径未声明 + 高风险路径 0 断言
- 证据（文档面）：`package.json` 无 `browserslist`；`README.md` 全文无浏览器范围；`color-mix()` 使用 58 处（`styles.css` 39 + `tokens.css` 19）而 `@supports` 兜底 0 处（`grep -c "@supports" src/styles/*.css` = 0），`:where()` 出现 4 处亦无降级。动效面：全表 16 处有效 `transition:` + 6 处有效 `animation:`（其余为 `animation: none` / `transition: none` 自身），`prefers-reduced-motion` 是白名单式（`src/styles/styles.css:3461-3480` 列 15 个选择器）——6 处 `animation` 全部被覆盖，但 **6 处 `transition` 被漏掉**：`.ui-control`(`styles.css:362`)、`.ui-textarea`(`:474`)、`.ui-select__caret`(`:554-557`)、`.ui-switch__track`(`:762`)、`.ui-switch__thumb`(`:773`)、`.ui-card`(`:1399`)。
- 证据（测试面，均为 grep 复核）：键盘断言集中在 `src/overlay-navigation.test.tsx`（Menu/Popconfirm/Collapse）、`src/selection-navigation.test.tsx:71-84`（Segmented）、`src/drawer-lifecycle.test.tsx:96`（Drawer Esc）、`src/interactions.test.tsx:209`（DatePicker ArrowRight）→ **`UiTabs.tsx:47-73`、`UiSelect.tsx:342-394`、`UiDropdown.tsx:152-197` 三处键盘实现没有任何对应断言**；受控↔非受控切换只在 `src/utils.test.tsx:25-49` 的合成 harness 上验证，40 个组件层 0 验证；空态只覆盖 `UiTable` 自定义 `emptyContent`（`src/display.test.tsx:191-203`），默认 `暂无数据`（`UiTable.tsx:140`）与 `无匹配选项`（`UiSelect.tsx:574`）未被断言；分页只覆盖页大小重置（`src/display.test.tsx:73`）与越界钳制（`src/interactions.test.tsx:216`），首/末页禁用（`UiPagination.tsx:126-134,160-166`）、`totalPages===1`、双省略号（`UiPagination.tsx:51-53`）未断言；表格排序的 asc→desc→null 循环有断言（`src/display.test.tsx:49-65`），**切换到第二列排序**（`UiTable.tsx:62` `onSortChange`）没有。
- 影响面：老浏览器（Safari <16.2 / Chrome <111）拿到的是**没有颜色的组件**（`color-mix` 解析失败使整条声明作废），而 README 承诺「three themes work」；测试面则是 P0-5/P1-11 这类 bug 的成因。
- 改法：文档——`README.md` 增一节 `## Browser support`，写明「依赖 `color-mix()`/`:where()`，基线为 2023 年后的常青浏览器（Chrome/Edge 111+、Safari 16.2+、Firefox 113+）」；样式——把上述 6 个选择器补进 `src/styles/styles.css:3461-3480` 的 `prefers-reduced-motion` 白名单（只加选择器，不改任何时长），并在同一 media 块内改用「`.ui-control, .ui-card …` 逐条列出」以外的兜底写法前先测一遍现有 15 条仍生效；测试——按投入产出补 5 条：(1) Tabs 方向键跳过禁用项 + `aria-selected` 跟随焦点；(2) Select Escape 关闭且焦点回 trigger；(3) Select 过滤到 0 项显示 `无匹配选项`；(4) Pagination `total={0}` 时上一页/下一页禁用且不渲染页码；(5) Table 从列 A 切到列 B 时 `onSortChange` 收到 `('b','asc')`（而非 `'desc'`）。
- 风险：非 breaking。

---

## 4. 本轮不做项及理由（施工阶段不得扩范围）

| 编号 | 排除项 | 理由 |
| --- | --- | --- |
| P2-1 | CJS 双构建 / `require` 条件 / `dist/index.cjs` | 用户已定「仅 ESM」是产品形态；`README.md:137` 已声明。jest/老工具链问题属下游配置，不在本轮「发布级完善」范围。真要救，10 行 `browser`/`react-server` 条件也不如把 `exports` 子路径补全（P1-13）划算 |
| P2-2 | CI（Actions：typecheck/test/pack:check + React 18/19 与 OS 矩阵） | 需要推送到 GitHub 并产生持续维护成本；本轮已有 `prepublishOnly`（`package.json:50`）+ 强化后的 `pack:check`（P1-15）覆盖同一条链路。发版后再补不影响契约 |
| P2-3 | CHANGELOG / CONTRIBUTING / `v0.1.0` tag / GitHub Release | 0.1.0 是首发，无历史版本可对账；先打 tag 与写 Release 说明比在包内塞 CHANGELOG 更有效。tag/推送需用户授权（当前只读轮次不做） |
| P2-4 | `@media (forced-colors: active)`、`prefers-color-scheme` 自动跟随 | 三主题的定位是“显式皮肤”，自动跟随与 `README.md:38-39` 的受控/持久化模型冲突；forced-colors 是一整块适配工作，非发布级修补 |
| P2-5 | 内置 web 字体 / `@font-face` | 会把包体积推高数倍（**审计期 2026-12-11 快照**解包 633,543 B；施工后与阻断项轮次的当前解包值只记一处，见 §6.1「打包」行），且引入字体许可问题。仅在 README 记一句“预设字体名可能不存在，会回退到系统字体”即可（属 P1-18 的文档补充） |
| P2-6 | `rowKey: keyof T & string`、`UiPagination.pageSize` 语义收紧 | 收紧类型对现有调用方是 breaking；当前 `UiTable.tsx:120-127` 的 `row-${index}` 兜底虽静默但可用。P1-3 改完后一并考虑更稳 |
| P2-7 | 焦点陷阱升级为 `focusin` + 背景 `inert` | 现实现（`src/overlay.ts:103-129,143-165`）已具备“进面板 / Tab 环绕 / 关闭还原焦点”三件套并有测试（`src/overlay-navigation.test.tsx:174,196,211`），属加固而非补缺；改动会影响滚动与嵌套浮层，风险高于本轮收益 |
| P2-8 | z-index 单一来源化（把 `src/overlay.ts:4` 的 80 改成读 `--ui-z-modal`） | 跨 JS/CSS 取值需要 `getComputedStyle`，与 SSR/退场时序纠缠；当前 `80 + seed` 递增（`:26-34`）在常规嵌套深度下正确。记录为已知限制：自定义 `--ui-z-modal` 对 Modal/Drawer 的 overlay 无效 |
| P2-9 | 消除全部 index key | 数据驱动的仅 `UiSteps.tsx:27`，`UiStepItem` 无 `key` 字段（`UiSteps.tsx:5-8`），加字段即改公开类型；日历格/骨架行是位置型列表，index key 合理 |
| P2-10 | 产物压缩与 sourcemap 取舍 | 实测：`dist/index.js` 176,643 B（gzip 35,352 B）、`dist/index.js.map` 327,743 B（gzip 68,916 B，占解包 51.7%）。map 内含 `sourcesContent`（44 个 source，实测 `sourcesContent=true`），因此 `../src/*` 不在包内也不影响 devtools 显示源码 → 现状是**可用且可调试**的有意选择，不是断链。若要瘦身，`vite.config.ts:30` 改 `sourcemap:false` 是一行决策，但会牺牲排障能力，本轮保留 |
| — | 新增 Upload/Tree/Form/Cascader/TimePicker 等大型组件、playground 站点化/文档站/API docgen、`sideEffects` 精细化、包体积预算门禁 | 用户已明确本轮边界为「发布级完善」，且 `src/index.ts`/`README.md:121-125` 的 40 组件口径刚定稿；任何新组件都会同时撕开 P0-3/P0-6/P1-2/P1-5 四条待定的命名契约 |

---

## 5. 施工完成后的验收口径（可逐条打勾）

1. **元数据**：`npm pack --dry-run --json` 仍为 52 文件；`package.json` description 与 `README.md` 的组件计数与 `dist/index.js` 实测 `Ui*` 数一致；`repository`/`bugs`/`homepage` 非空；`exports` 每个子路径的目标文件在解包产物里真实存在（由强化后的 `pack:check` 逐条断言，见 P1-15）——即 `./tokens.css` 要么出现在 `exports` 并指向 `./dist/tokens.css`，要么在 README「Package entry points」表下方写明「不提供 `./tokens.css`，token 只随 `styles.css` 引入」，二选一，不能像现在这样沉默。
2. **样式隔离**：新建一个只有 `<div>hello</div>` 的宿主页，仅 `import 'soforge-design/styles.css'`，`getComputedStyle(document.documentElement).background` 与 `font-family` **未被改写**（对比当前 `styles.css:3-11` 行为）。（**注**：该条只覆盖桌面宽视口的 background/font-family；BLK-1 实测它在 `pointer: coarse` 或 ≤640px 下失守——`styles.css:3345` 缩进的裸 `:root` 把宿主根字号改成 14px，见 §7.1。0.2 应把「任意视口 × `font-size`」并入本条。）
3. **API**：`grep -rn "onChange\??:" src/components/*.tsx` 的结果只剩「值变更」一种语义；`<UiInput onChange={(v)=>…}>` 能编译（P0-3 方案 A）或 README 出现完整回调对照表（方案 B）。
4. **类型**：下面四段必须全部编译通过：`interface Row { id: number }` + `<UiTable<Row> …>`（P1-3）、`<UiModal data-testid="m" …>`（P1-2）、`<UiInput ref={r} …>`（P1-1）、`import { UiInputSize, UiPaginationRange } from 'soforge-design'`（P1-4）。
5. **对比度（口径已按实现改写，2026-12-12 阻断项轮次）**：新增测试对 5 个预设×模式断言 `contrastRatio >= 4.5`，**ink 集合 = `success` / `warning` / `danger` / `info` / `primary`**（`info` 与 `primary` 确实是正文色：`styles.css:1113` `.ui-tag--info`、`:1632` `.ui-alert--info .ui-alert__icon`、`:1913` `.ui-message__icon`、`:2206` `.ui-result__icon`；`:1089` `.ui-tag--primary`、`:1016` `.ui-step[data-status='current']`、`:1057`、`:201`），**`bg` 集合 = `bg-page` / `bg-surface` / `bg-elevated` / `bg-popover`**，底还取同色 `10% / 12% / 14%` tint；`bg-muted` **不在**底集合内（实测：`styles.css` 里引用 `--ui-color-bg-muted` 的规则共 7 条——`:762 .ui-switch__track`、`:778`、`:943 .ui-tab__badge`、`:1071 .ui-tag`、`:1476 .ui-progress__track`、`:1563 .ui-skeleton__line`、`:2006 .ui-avatar__*`——逐条检查其中 `color: var(--ui-color-<semantic>)` 命中 **0**，语义色从不落在 muted 底上；`.ui-tag--*` 的 tint 底由 modifier 整条替换 `background`，不会与 muted 叠加）。另断言 24% 按压 tint ≥ 3:1（非文本门）、`on-overlay` 撞色 ≥ 4.5，以及 `styles.css` 无裸 hex / `rgb()` 字面量白名单。全绿（P0-5）。
6. **行为**：`<UiSpace size={24}>` 渲染后 `getComputedStyle(el).gap === '24px'`（P1-11）；`document.documentElement.hasAttribute('color-scheme') === false`（P1-10）；Select 键盘到底部时高亮项 `getBoundingClientRect()` 在面板可视区内（P1-9）。
7. **回归**：`npx tsc --noEmit` 无输出；`npx vitest run` 全绿且用例数 **> 97**（本轮新增：SSR 全量冒烟、P1-18 五条、P0-5 对比度、P1-10 改写断言）；`npm run pack:check` 在脏工作区下**失败**（P1-15）。
8. **发布**：由 Leader 取得用户实时 OTP 后执行 `npm publish`；本轮不 commit、不 tag、不 push（未获授权）。

---

### 施工优先级（若时间只够做三件事）

1. **P0-2 + P0-5**：把 `styles.css:3-11` 收进 `html[data-ui-theme]`、`tokens.css:2` 的 `color-scheme` 移块，并给两个 light 块补语义色——这两条决定「下游第一天会不会被吓到」和「accessible 这句卖点能不能站住」，且都在 CSS 层，改完即可用 §5 第 2、5 条当场验证。
2. **P0-3**：定下受控回调命名方案（推荐 A：给 10 个控件补 `onChange` 别名 + README 对照表）——这是唯一一条**发布后就冻结**的契约，`P1-2`（封闭 Props）、`P1-5`（枚举轴）、`P1-7`（浮层开合）都挂在它下面，先定它才能一次性做完而不返工。
3. **P0-1 + P1-13 + P1-14 + P1-15**：一次提交里把 `package.json` 元数据（description 计数、`repository`/`bugs`/`homepage`、`exports` 子路径）与 `pack:check` 的一致性断言一起改掉——纯元数据、零 API 风险，却是 npm 页面上唯一可被外部检阅的门面，也是最容易被「发完再修」拖成永久的部分。

### 汇总

- **P0 = 6 条**（P0-1…P0-6）
- **P1 = 18 条**（P1-1…P1-18）
- **P2 = 10 条**（P2-1…P2-10）

---

## 6. 施工轮次收口对账（2026-12-12 addendum，追加不覆盖）

- 施工基线：分支 `main` 仍只有 `3d6da7f`，**未 commit、未 tag、未 push、未 publish**（未获授权）。全部改动落在工作区。
- 本节只记录**施工后的实测口径**与**审计口径被实测推翻的部分**；§0–§5 原文保持不动，引用时以本节为准。
- 本轮新增文件：`docs/`（本文）、`src/locale.tsx`、`src/preset-tokens.ts`、`scripts/gen-preset-tokens.mjs`、`scripts/verify-peer.mjs`、`src/contrast.test.ts`、`src/preset-tokens.test.ts`、`src/modal-lifecycle.test.tsx`、`src/behavior.test.tsx`、`src/public-types.test.ts`、`src/change-alias.test.tsx`。

### 6.1 §0 计数刷新

| 口径 | 审计值 | 实测值（施工后） | 复算方式 |
| --- | --- | --- | --- |
| 组件源文件 | 39 | **39** | `ls src/components/*.tsx \| wc -l` |
| `Ui*` 运行时导出 | 40 | **40** | `ALLOW_DIRTY=1 npm run pack:check` 末行打印 |
| 全部运行时导出 | 51 | **59** | 同上（新增 locale + 颜色工具导出） |
| 类型导出 | 100 | **118** → 阻断项轮 **120**（`UiCardProps` 拆成 `UiCardInteractiveProps` / `UiCardStaticProps` 后一并再导出） | `perl` 汇总 `src/index.ts` 的 `export type {…}`；`src/public-types.test.ts` 双向断言「src 内声明的公开类型 = barrel 再导出」（两侧同为 120，无硬编码数字） |
| 测试 | 11 文件 / 97 用例 / 372 `expect` | **17 文件 / 179 用例 / 530 处 `expect`** → 阻断项轮 **18 文件 / 186 用例 / 547 处 `expect`**（增 `src/style-scope.test.ts` 4 条、`contrast.test.ts` 自定义主题 2 条、`display.test.tsx` UiCard 编译期 1 条） | `npx vitest run` + `grep -rho "expect(" src --include='*.test.ts*' \| wc -l` |
| `--ui-*` token | 定义 52 / 无消费者 4 | 施工轮 53 → 阻断项轮 **51**（P1-11 新增 `--ui-space-gap`；删掉 2 个无消费者的惰性 token `--ui-decoration`、`--ui-color-pressed-overlay`，见 §7.6）/ 无消费者 **2**（`--ui-color-secondary`、`--ui-color-on-secondary`，README:76 已披露） | `grep -oE '^[[:space:]]*--ui-[a-zA-Z0-9-]+:' src/styles/tokens.css \| sort -u \| wc -l` = **51**；消费者普查 `grep -rho 'var(--ui-color-secondary' src dist/styles.css \| wc -l` = **0**（`--ui-color-on-secondary` 同为 **0**） |
| `tokens.css` 的 `:root` | 含 `color-scheme` 与非 token 声明 | **51 条声明全部是 `--ui-*`，非 token 声明 0** | `src/style-scope.test.ts`「limits tokens.css :root to --ui-* custom properties only」（块级解析，非行首锚定） |
| Props 接口 | 42 个，其中 **26 封闭** | **更正（阻断项轮 2026-12-12）**：上一轮 §6.1 与本节 P1-2 行写的「26 个封闭接口全部 `extends Omit<…>`」**不实**——按头部实测分桶，本轮（45 个导出 `*Props` 符号）为：`export interface` **41** = `extends Omit<…>` **28** + `extends Pick<…>` **4** + 裸 `extends`（无 Omit）**6** + 无继承 **3**；另有 `export type` **4**（`UiMessageHostProps = Omit<…>`；`UiCardProps` 联合与它的两条交叉腿 `UiCardInteractiveProps`/`UiCardStaticProps`，见 §7.5）。4 个 `Pick` 是既定例外而非漏项：`UiSelect.tsx:46-49`、`UiDatePicker.tsx:31`、`UiPopconfirm.tsx:26`、`UiTooltip.tsx:36` 的根节点是被 clone 的 trigger / 面板，白名单外的 `data-*` 与额外 `aria-*` 确实写不进去（P1-2 实际完成度=28+1 条真透传，另 4 条按白名单收口） | `grep -rc '^export interface [A-Za-z0-9_]*Props' src/components/*.tsx src/*.tsx` 与 `grep -rc '^export type [A-Za-z0-9_]*Props'` 分桶；每个头部取到首个 `{`/`;` 再按 `Omit<`/`Pick<`/`extends`/无继承分类 |
| `forwardRef` 组件 | 1（仅 `UiButton`） | **8** | `grep -rl forwardRef src/components/*.tsx` |
| locale 键 | 无此机制 | **64**（62 个 `string` + `weekdays` + `months`；本轮新增 `breadcrumb`） | `src/locale.tsx` |
| `color-mix()` / `:where()` / `@supports` | 58 / 4 / 0 | 施工轮 **58 / 4 / 0** → 阻断项轮 **57 / 4 / 0**（删 2 个惰性 token 时带走 1 处 `color-mix()`：`--ui-color-pressed-overlay`；`--ui-decoration` 无色） | `grep -ro "color-mix(" src/styles \| wc -l` = 57（`tokens.css` 18 + `styles.css` 39）；`:where(` = 4；`@supports` = 0 |
| 打包 | tarball 130,074 B / 解包 633,543 B / 52 文件 | **54 文件 / 解包 747,500 B** | `npm pack --dry-run --json`（由 `pack:check` 打印） |
| sourcemap | 327,743 B = 51.7% | **388,930 B = 52.0%** | `ls -l dist/index.js.map` |

### 6.2 逐条落点与当场验证

**P0**

| 编号 | 落点 | 当场验证 |
| --- | --- | --- |
| P0-1 | `package.json:4` description 改 40；`README.md:3` 同口径 | `pack:check` 新增一致性断言：README 与 package.json 里每个「N a11y-aware/accessible components」必须等于 dist 的 `Ui*` 数（实测 40），缺该句也判失败 |
| P0-2 | `src/styles/styles.css` 不再出现裸 `:root`；宿主级改写照搬进 `html[data-ui-theme]` 皮肤块；`color-scheme` 移出 `tokens.css:root`。**判据更正（2026-12-12）**：上一轮此处的收口判据写成 `grep -c '^:root' = 0`，被 `@media` 块内**缩进**的 `:root,`（`styles.css:3345`）绕过 → 结论虚绿（BLK-1）。现改用不依赖行首锚定的块级普查 | `src/style-scope.test.ts` 4 条：styles.css+dist/styles.css 宿主可达选择器 0 命中、`:root` 段 0 命中、`tokens.css` 唯一 `:root` 块 100% `--ui-*`（`color-scheme` 因此出块）、合成 CSS 敏感度守卫（含缩进 `:root` 的泄漏形状必须被数到）；反向注入 `:root,` 后两条转红并已按 md5 还原（§7.1）。宿主页 `getComputedStyle` 真机读数仍列在 §5.2/§6.4 第 2 条 |
| P0-3 | 值回调统一「主名 + 别名」，共享实现 `useChangeAlias`（`src/utils.ts:49`）；README 增「Value callbacks」表（含 4 组例外与 2 个嵌套配置例外） | `src/change-alias.test.tsx`：`UiInput`/`UiSegmented`/`UiTabs`/`UiCollapse` 同传两名各触发一次且同值，`UiCheckbox` 的 `onChange`→`onCheckedChange` 同理；反向注入（把 `UiInput` 的别名摘掉）该测试转红，已还原 |
| P0-4 | `getPresetVars(theme, mode?)` 新增（DOM-free 取预设全量）；`resolveThemeVars` 的 README 表述收窄为「只含定义派生的部分」 | `src/preset-tokens.test.ts` 把 6 组预设×模式的 token 表与 `tokens.css` 逐键对齐（刻意镜像 `scripts/gen-preset-tokens.mjs` 的正则与层叠顺序） |
| P0-5 | 两个 light 块补 `success`/`warning`/`danger`/`on-overlay`；tint 底与纯色底同门。**阻断项轮追加（2026-12-12）**：`info`/`primary` 纳入正文色门、三套 light 的 primary/hover/active/focus/info 一并压深（§7.2）、ironcore/nexus light 的 `--ui-color-primary-light` 混合比 78% → 84%（同一轮，理由见 §7.2）、修掉 tint 权重被二次除以 100 的门内缺陷（§7.4）、新增自定义主题两组门 | `src/contrast.test.ts:154`（5 ink × 4 宿主底 × 0/10/12/14% tint = 400 对）、`:165`（24% 按压/悬浮 tint 走 3:1 非文本门）、`:185`（on-overlay 撞色）、`:241`+`:251`（自定义主题：5 个文档化写法过门 + 1 个故意不达标必须被判红）、`:269`（styles.css 无裸 hex）、`:282`（rgb()/hsl() 字面量白名单）；反向注入 `--ui-color-info: #007a86` 后 `:154` 报 12 条失败并已按 md5 还原 |
| P0-6 | `src/locale.tsx`（`UiLocaleStrings`/`zhCN`/`defineLocale`/`LocaleProvider`/`useLocale`/`formatString`）+ 全部组件从 `useLocale()` 取词；README 增「Built-in copy and language」 | 复算 `src/components/*.tsx`：非注释行的 CJK 命中 **0**、字面 `aria-label="` **0**（`grep -rlP '[\x{4e00}-\x{9fff}]'` 命中的 29 个文件全是中文注释，见 6.3-b）；空态/分页/无匹配断言用 `zhCN` 常量拼（`src/behavior.test.tsx`） |

**P1**

| 编号 | 落点 | 当场验证 |
| --- | --- | --- |
| P1-1 | 8 个可聚焦控件补 `forwardRef`（Button/Checkbox/DatePicker/Input/Radio/Select/Switch/Textarea），审计点名的 6 个全覆盖；容器类组件按审计留到 0.2 | `scripts/verify-peer.mjs` 的 Button-with-ref 用法在 `react@18.2` 类型下编译通过 |
| P1-2 | **口径更正（2026-12-12 阻断项轮）**：本行原先写作「26 个封闭接口全部 `extends Omit<…>`」，是我上一轮写错的口径，实测对不上。以 `node scripts/props-census.mjs` 为准：导出的 `*Props` 符号 **45** 个（41 `interface` + 4 `type`），形状分桶 **Omit 29 / Pick 4 / 裸 extends 6 / 无继承 3 / 交叉·联合别名 3**。裸 extends 6 = `UiButton` `UiDivider` `UiField` `UiSpace` `UiSpin` `UiTag`（根元素无同名冲突，`Omit` 只会遮蔽用户能用的键）；无继承 3 = `MessageProvider` `LocaleProvider` `ThemeProvider` 的 props（不渲染 DOM 根节点，本就没有 `HTMLAttributes` 面）；`Pick` 4 个例外见 §6.3-c。P1-2 的**实际完成度**据此改为「有 DOM 根节点的组件 Props 全部封闭或显式记名例外」，不是「全部 `extends Omit<…>`」。新增并导出 `UiMessageHostProps` | `node scripts/props-census.mjs` 的桶计数（本行读数即其输出）；`verify-peer` 第四段用法（`data-testid` + `aria-labelledby` 透传）编译干净；`src/modal-lifecycle.test.tsx:132`「容器属性透传到面板节点」 |
| P1-3 | `UiTable` 7 处泛型位点 `T extends Record<string, unknown>` → `T extends object`；`rowKey`/单元格取值改 `(row as Record<string, unknown>)[…]` | `verify-peer` 的 `interface AssetRow` 用例；`src/display.test.tsx` 排序/选择断言 |
| P1-4 | `src/index.ts` 补齐再导出（含审计点名的 9 个 + 实测漏网的 `UiCheckboxOption`） | `src/public-types.test.ts` 4 条：双向不变量、P1-4 名单、无 `as` 别名（防计数漏看）；反向注入（删 `UiPaginationRange`）两条转红，已还原 |
| P1-5 | 语义色收进 `UiSemanticTone` 单轴（`src/utils.ts:10`）；`UiAlert.type='error'` 作为已发布例外写进 README | README「tone 轴」段 + `pack:check` 导出契约（无新增枚举类型名泄漏） |
| P1-6 | `UiModal` 补 `onConfirmError`，确认 promise 的 rejection 有出口 | `src/modal-lifecycle.test.tsx:103`「确认失败的错误出口与兜底都不产生未处理拒绝」 |
| P1-7 | Modal/Drawer 补 `defaultOpen`；Dropdown/Select/DatePicker/Tooltip/Menu 补 `open`/`onOpenChange` | README 表末行「every floating layer」；`src/overlay-navigation.test.tsx`（10 用例） |
| P1-8 | Modal 接入 `src/overlay.ts` 的 `useOverlayLifecycle`（`data-state` 退场 + 兜底计时），与 Drawer 同一套 | `src/modal-lifecycle.test.tsx:19,25,37,70`（不渲染 / 进场 / 退场保留层级并 `aria-hidden` / 重开取消未完成退场） |
| P1-9 | 新增 `scrollIntoViewIfNeeded`（`src/utils.ts:121`）接到 UiMenu/UiDropdown/UiDatePicker；UiSelect 保留自有 scrollTop 算术不重写 | jsdom 无 `scrollIntoView` 实现，helper 取函数再判空；可视区读数属浏览器手工项（6.4 第 6 条） |
| P1-10 | `color-scheme` 改为 `<html>` 的 inline CSS 属性并随卸载还原（`src/theme.tsx:109,116-117,128`） | `src/contrast.test.ts:344`（本轮 P0-5 锚点重排后；原 `:247`）+ `src/theme.test.tsx` 属性/样式断言（3 处伪验证已改写为真断言） |
| P1-11 | `.ui-space` 的 gap 改由 `--ui-space-gap` 驱动（`styles.css:2324,2329,2333`，`tokens.css:root` 定义 8px） | `src/contrast.test.ts:312`（源码层：不再硬编码 8px；本轮 P0-5 锚点重排后，原 `:215`）+ `src/display-primitives.test.tsx:144`（inline 变量与 split/flex）；`getComputedStyle().gap` 需浏览器 |
| P1-12 | 处置=文档披露而非删 token：README 写明 `secondary` 无组件消费。**阻断项轮复算（2026-12-12）**：另外 2 个无消费者的惰性 token（`--ui-decoration`、`--ui-color-pressed-overlay`）已按 §7.6 删除，不再走「披露」路线 | `node scripts/token-census.mjs`：库内（`src/` 48 文件）0 消费者 = **2**（`--ui-color-secondary`、`--ui-color-on-secondary`）；连 playground 一起算 = 1（`--ui-color-on-secondary`），因为 `playground/src/playground.css:191` 引用了前者 |
| P1-13 | 删 `./theme.css` 别名、去掉指向 ESM 的 `main`/`module`、`exports` 增 `./tokens.css`；`package.json` 补 `browserslist` | `pack:check` 逐条断言 `exports` 目标既在包内也真实存在；README「Package entry points」表同步 |
| P1-14 | `author`/`repository`/`bugs`/`homepage` 补齐 | `pack:check` 读 `package.json` + registry 探测打印 `soforge-design@0.1.0 is not published yet.` |
| P1-15 | `scripts/check-package.mjs` 重写：git 洁净门禁（`ALLOW_DIRTY=1` 跳过）、必需文件/`exports` 目标、体积上限 900,000 B、59 名导出契约**双向**、计数一致性、registry 版本查重（`--skip-registry` 离线跳过） | 脏树实测红（`Error: working tree is not clean — publish ships what is here, not what is committed`）；`ALLOW_DIRTY=1` 实测绿（54 files / 747,500 B / 40 components / 59 runtime exports） |
| P1-16 | `src/ssr.test.tsx` 从「只冒烟 UiButton」扩到表驱动全量（40 个 `Ui*` 导出各渲染一次，`:161` 断言覆盖率本身），并断言 portal-only 三件（Modal/Drawer/UiMessageHost）服务端零输出、服务端未触碰 `documentElement` | 该文件 45 用例全绿；`node` 环境 pragma 使 `typeof document === 'undefined'` 成为真 SSR 运行 |
| P1-17 | `scripts/verify-peer.mjs`：`npm pack` → 临时工程装 `react@18.2.0`+`@types/react@^18.2` → 覆盖新鲜 `.d.ts` → 四段真实用法 typecheck，诊断按「React18 独有 / 工作树既有 / 消费侧 / 三方噪声」分桶 | 本轮实测 `verdict: PASS`，`our published types, unique to @types/react@18: clean`、`consumer usage: clean`、`baseline errors: 0` |
| P1-18 | README 增「Browser and React support」；6 处漏网 `transition` 补进 `prefers-reduced-motion` 白名单；补 5 条断言。**计数与锚点更正（2026-12-12 阻断项轮）**：`color-mix()` 现测 **57**（`styles.css` 39 + `tokens.css` 18，原记 58 是删掉 2 个惰性 token 前的值）、`:where` 4、`@supports` 0，README 同口径已改；白名单块因 BLK-1 删行整体上移，现为 `styles.css:3472-3496`，6 条新增在 `:3488-3493`。**受控切换子项 = 部分达成**：§7.7 的 S4 本轮按裁决不修 | 基线 Chrome·Edge 111+·Safari 16.2+·Firefox 113+；`src/behavior.test.tsx:12,74,103,130,169`（Tabs 跳过禁用项 / Select Escape 还焦点 / 无匹配空态 / 空数据集分页 / 排序切列）；`src/contrast.test.ts:319`（本轮锚点重排后，原 `:222`）断言白名单覆盖全部动效原语 |

### 6.3 审计口径更正（点名）

- **a. P1-18 改法 (4) 与实现不符**：审计要求「Pagination `total={0}` 时……不渲染页码」。`src/components/UiPagination.tsx:96` 实为 `Math.max(1, Math.ceil(normalizedTotal / normalizedPageSize))`，`total={0}` 仍渲染 **1** 个页码「1」（空分页条是刻意的下限，见 `:40` 同款钳制）。断言已按实测写：页码项长度 1 + 上/下一页均禁用 + 分页条不响应；**改的是验收口径，不是实现**。
- **b. P0-6 的行号与计数在施工后全部失效**：`UiPagination.tsx:126,133,165,178` 等锚点指向的是接 locale 之前的文件。复算必须**排除注释行**——本仓注释是简体中文，`grep -rlP '[\x{4e00}-\x{9fff}]' src/components/*.tsx` 命中 29 个文件，逐行剔除注释后命中 0。
- **c. P1-2 的「26 个封闭接口」现剩 3 个**，且三个都不是 DOM 根组件（三个 Provider 的 props）。另：`UiTooltip`/`UiPopconfirm` 是 render-prop 包装、无自身根元素，其属性面按 `Pick<AriaAttributes, …>` 处理，属既定例外而非未完成任务。
  - **更正（2026-12-12 阻断项轮）**：本条只列了 2 个 `Pick` 例外，实测是 **4 个**，理由分两类——`UiTooltip.tsx:129-131` 与 `UiPopconfirm`（`children: ReactElement` + `cloneElement`）确实**没有自己的根节点**，属性只能落到调用方传入的 trigger 上；`UiSelect.tsx:428`、`UiDatePicker.tsx:523` 有自己的根 `<div>`，但属性面刻意只开 `Pick<AriaAttributes, …>` 白名单（复合控件若透传任意容器属性，会与内部 trigger / menu / calendar 结构产生歧义）。四个都不是「忘了 `Omit`」。`UiTooltip` 用的是 `Pick<HTMLAttributes<HTMLDivElement>, 'className' | 'style'>`，其余三个是 `Pick<AriaAttributes, …>`。本条里「26 个封闭接口」这个数也是错的，见 §6.2 P1-2 行与 §7.3。
- **d. P1-9 的「全仓 0 处 `scrollIntoView`」现为 4 个浮层**；但 §5.6 第三条（高亮项 rect 落在可视区内）在 jsdom 下无法断言（`scrollIntoView` 无实现、`getBoundingClientRect` 恒为 0），登记为浏览器侧未验证，而非已通过。
- **e. P1-13 落地范围大于审计表述**（除增 `./tokens.css` 外，另删 `theme.css` 别名与 `main`/`module`）：0.1.0 尚未发布，无下游消费方，属非 breaking。
- **f. token 定义数 52 → 53**：P1-11 需要 `--ui-space-gap` 有声明处，新增在 `tokens.css:root`。§0 的 52 与「4 个无消费者」不再同表。
- **g. `--ui-*` 消费者口径补充**：`ariaLabel` 作为显式 prop 只存在于 6 个组件（Badge/Breadcrumb/Collapse/Menu/RadioGroup/Segmented），其余一律靠 P1-2 透传的 `aria-label`；这是遗留的双轨，未在 0.1.0 强行统一（统一即 breaking）。
- **f′. token 计数再复算（2026-12-12 阻断项轮）**：本条的 53 已被推翻为 **51**——删掉了 2 个无消费者的惰性 token（`--ui-decoration`、`--ui-color-pressed-overlay`），见 §7.6；「4 个无消费者」也随删除与复算变成「库内 2 个 / 连 playground 算 1 个」（§6.2 P1-12 行）。复算命令固定为 `node scripts/token-census.mjs`，`§0`/`§6.1`/README/`src/preset-tokens.test.ts` 的计数一律以它为准。
- **h. 上一轮的 tint 档读数是假绿（自我点名）**：`src/contrast.test.ts` 的 `tintedBase()` 把已经是百分比的 `weight` 又除了一次 100，三个 tint 档实际按 0.10%–0.14% 混合计算 → P0-5 的「tint 底与纯色底同门」并未真正执行。修好除法后旧色值暴露 12 条真实失败（最差 3.86），一并由 §7.2 的改色解决。教训与 BLK-1 同类：**门的形状对不代表门在读数**。
- **i. README 回调表把 `UiMenu` 同时列在 `onOpenChange(open)` 行**（阻断项 B3）：`src/components/UiMenu.tsx:51` 的签名是 `onOpenChange?: (openKeys: string[]) => void`，与布尔开合完全不是一回事。本轮按「逐行对签名」重核后拆成两行，其余 6 行逐条实测见 §7.3。
- **j. README「自定义主题也过 AA 门」的表述超出实际**（阻断项 B1）：门内 `SEMANTIC_INKS` 原先只有 `success`/`warning`/`danger`，且任意用户色库侧无法预校验。本轮选择**真达标**而非改文案：`info`/`primary` 进正文门、light 皮肤压深（§7.2），另加 5 个文档化写法 + 1 个必须被判红的对照组（§7.4）。

### 6.4 §5 验收口径逐条状态

| §5 条 | 状态 | 依据 |
| --- | --- | --- |
| 1 元数据 | 绿 | `pack:check` 打印 54 files / 40 components / 59 exports；`./tokens.css` 已在 `exports` 且 README 表列出 |
| 2 样式隔离 | 源码层绿（判据已换），**浏览器读数未做** | 原判据 `grep -c '^:root' = 0` 会漏缩进行、被 BLK-1 绕过；现由 `src/style-scope.test.ts`（4 条，含合成 CSS 敏感度守卫）普查 `src/styles/styles.css` + `dist/styles.css`，泄漏 0 命中，反向注入实测转红（§7.1）；`contrast.test.ts:344` 守 `color-scheme` 不回 `:root`。§5.2 要求的是宿主页 `getComputedStyle` 实测，仍未做 |
| 3 API | 绿 | `change-alias.test.tsx` + README 值回调表（逐条对源码复核过） |
| 4 类型 | 绿 | `verify-peer` 四段用法在 `react@18.2` 类型下 `consumer usage: clean`（含 `interface` 行模型、ref、类型再导出、`data-*` 透传） |
| 5 对比度 | 绿（本轮修门 + 改色后才成立） | `src/contrast.test.ts` 11 条。**上一轮这里的「绿」是假的**：`tintedBase()` 把 tint 百分比二次除以 100，tint 档实际按 0.14% 计算（§6.3-h）。除法修好后旧色值暴露 48 条失败（三套 light 的 `info`/`primary`，最差 3.86），本轮压深色值归零（§7.2/§7.4） |
| 6 行为 | 部分 | `--ui-space-gap` 有源码/inline 断言；`getComputedStyle().gap === '24px'` 与键盘滚动可视区两项需浏览器 |
| 7 回归 | 绿 | `npx tsc --noEmit` 无输出；`npx vitest run` **18 文件 / 186 用例**全绿（上轮 17/179，增 `src/style-scope.test.ts` 4 条、`contrast.test.ts` +2、`display.test.tsx` +1，见 §7.8）；脏树 `pack:check` 红；依赖缺失时 fail-closed（§7.7） |
| 8 发布 | 未执行 | 无授权；registry 实测仍 404 |

### 6.5 剩余缺口（交接给 Test Engineer / Leader）

- 浏览器/playground 手工项：宿主页仅 `import 'soforge-design/styles.css'` 后 `background`/`font-family` 未被改写；`<UiSpace size={24}>` 的计算 gap；Select/Menu/Dropdown/DatePicker 键盘走到底时高亮项是否在可视区；`prefers-reduced-motion` 下 6 条新增选择器确实无动效。
- 屏幕阅读器矩阵（NVDA / VoiceOver / TalkBack）与 axe 自动化跑 playground：0 覆盖，README「Accessibility」段已如实披露为待验证工作。
- React 18 只做了**类型层**验证；18.2 运行时冒烟（`useId`/`useSyncExternalStore`/`createPortal`）未跑。
- 体积：解包 747,500 B / 上限 900,000 B，`dist/index.js.map` 388,930 B = 52.0%；P2-10 维持「保留 map」的选择，若需瘦身只需 `vite.config.ts:30` 关 `sourcemap`。
  - **复算（2026-12-12 阻断项轮收口）**：解包 **749,043 B** / 上限 900,000 B，`dist/index.js.map` **388,696 B = 51.9%**（`dist/index.js` 204,515 B、`dist/styles.css` 69,630 B、`dist/tokens.css` 8,671 B）。map 随包发布是**明确选择**而非疏漏：0.1.0 只有一个消费场景（用户在浏览器 devtools 里回溯到 TS 源），`sourcesContent` 内嵌 46 个源文件，关掉它省一半体积但线上栈变成不可读。要瘦身只需 `vite.config.ts:30` 关 `sourcemap`——`pack:check` 的 900,000 B 上限留着，越界即红。
- **S4 未修，登记为 0.2 残留**：`src/utils.ts:87` 的同值去重（`Object.is(previousValue, resolvedValue)` 即 return）在**非受控**分支是对的，但受控时 `valueRef.current` 跟着 prop 走（`:77`），于是「调用方不更新 prop + 再次请求同一个值」会把这次 `onChange` 吞掉——浮层重复请求关闭、受控 `UiSelect` 重复选同一项都属于这一类。`:89-96` 的注释解释了为什么只把新值留在非受控 ref 里，即已知问题的现场。彻底修法要区分「值没变」与「调用方想通知一次」，属 API 语义改动，不在本轮小修范围（相关 P1-18 子项已按「部分达成」记，见 §6.2）。
- **自定义主题的 `--ui-color-on-primary` 在 ramp 上会掉到 4.5 以下**：`createTheme` 用 `readableTextColor(colors.primary)` 定 `onPrimary`，判定只看 `primary` 本身；而 `.ui-button--primary` 的底是 `linear-gradient(primary → primary-hover)`（`styles.css:123`）或 ironcore 的三停渐变（`:239`）。实测 `#38bdf8`（sky）在 active 档 3.97。库侧不能替用户色预判（README 已这么写），0.2 若要收口，做法是让 `onPrimary` 取 `min(primary, primary-hover, primary-active)` 三档的最优墨色。
- **`--ui-color-primary-light` 只在 ironcore 皮肤被画到按钮上**（`styles.css:238` 的 0% 停点，其余皮肤无消费者）。因此它的可达性是**皮肤相关**的：本轮把两个 light 块的混合比从 78% 提到 84%，白墨极值 3.67/3.43 → **4.73/5.31**；daylight 的 `--ui-color-primary-light` 仍是 `#22a6c3`（白墨 2.87），因为 daylight 的按钮底是纯色 `--ui-color-primary`（`:277`）——**若应用侧把它当文字底用，需要自己跑门**。
- **`secondary` 轴入门无意义**：`--ui-color-secondary` / `--ui-color-on-secondary` 在库内 0 消费者（§6.2 P1-12），把它们塞进 AA 门只会门控不存在的配对。README 已写明「no shipped component reads them yet」。0.2 若真有消费组件，再随组件入门。
- 双轨命名：`ariaLabel` prop vs `aria-label` 透传（见 6.3-g），0.2 再议。
- 本节所有数字是 2026-12-12 施工轮次结束时的实测值；后续改动须另起一节复算，不得直接沿用（易变计数会漂移）。**§7 是阻断项修正轮的复算口径。**

---

## 7. 阻断项修正轮次（2026-12-12，验收结论「修完阻断项即可发布」之后）

输入：`docs/test-report.md`（405 行）+ 用户裁决。本轮性质=一批小而精确的修正，不是重新施工：不新增大型组件、不引入新依赖、不 commit / tag / push / publish / `npm dist-tag`。§0–§6 原文不覆写；本轮推翻的口径在 §6.2 / §6.3 就地加「更正」子条，读数与命令写在本节。

### 7.0 落点速览

| 项 | 处置 | 落点 | 当场验证 |
| --- | --- | --- | --- |
| B2 / BLK-1 样式泄漏 | 删泄漏 + 换判据 + 落「会真变红」的测试 | `src/styles/styles.css:3344-3347`；新文件 `src/style-scope.test.ts`（4 条） | 反向注入 `:root,` → 2 红，报文带行号与祖先块（§7.1） |
| B1 README 过度声称 | 按裁决二选「真达标」，非改文案 | `src/styles/tokens.css:98-119,140-165,176-197`；`src/contrast.test.ts:154,241,251`；`README.md:157` | 同一门下旧色 48 条失败、新色 0（§7.2） |
| B3 README 签名错位 | 删错行 + 补专行 + 整表逐行复核 | `README.md:144-145` | 六行对 30 个声明锚点（§7.3） |
| S1 `gen:tokens` 入口缺失 | 补 script | `package.json:59` | `npm run gen:tokens` → `ironcore:dark=51 … daylight:dark=51` |
| S2 `UiCard` 接受但不生效 | 改为编译期拦住 | `src/components/UiCard.tsx:16,26,33,39`；`src/index.ts:91`；`src/display.test.tsx:111`；`README.md:149` | `@ts-expect-error`：类型再放松就 tsc 红（§7.5） |
| S3 Props 台账口径 | 台账改实测 | §6.1 Props 行、§6.2 P1-2 行、§6.3-c | `node scripts/props-census.mjs`（§7.3） |
| S5 体积快照无日期 | 加日期戳 + 保留一个现值 | §4 P2-5、§6.5 体积条 | `stat -c "%n %s" dist/*` |
| S6 验收第 5 条与实现不符 | 重写为实现口径 | §5 第 5 条 | bg-muted 0 命中证据（§5 第 5 条内联） |
| S7 `--ignore-scripts` 风险 | README 警告 | `README.md:219` | 文字披露，无门 |
| 低成本第 5 条 pack:check 静默通过 | fail-closed | `scripts/check-package.mjs:15-24` | 移走 `node_modules/react` → exit=1 带可执行提示（§7.7） |
| 裁决四 sourcemap | 保留随包发布，比例记为有意决策 | §6.5 体积条 | map 388,696 B = 解包 51.9% |
| 裁决四 S4 受控去重 | 不修，登记 0.2 残留 | §6.5；§6.2 P1-18 行改「部分达成」 | `src/utils.ts:77,87,89-96` 直读 |
| 裁决四 惰性 token | 删除（而非接消费者） | `src/styles/tokens.css`（删 `--ui-decoration`、`--ui-color-pressed-overlay`） | 计数全链路复算（§7.6） |

### 7.1 B2 / BLK-1：泄漏删除、判据更换、敏感度自证

**泄漏本身**：`@media (pointer: coarse), (max-width: 640px)` 块内的裸 `:root,`（原 `styles.css:3345`）会把宿主 `<html>` 的 `font-size` 改到 14px——未挂 `ThemeProvider` 的宿主在手机或 ≤640px 窗口即中招，验收用 4 个同源 iframe 复现过 16px→14px。现该块只保留 `html[data-ui-theme] body { font-size: 14px }`（`src/styles/styles.css:3344-3347`）。

**判据为什么必须换**：上一轮 §5 用来收口 P0-2 的是 `grep -c '^:root'` = 0。行首锚定看不见缩进行，所以这条判据被 BLK-1 现场绕过。本轮把泄漏行原样注回去后同时跑两种口径，读数：

```bash
grep -c '^:root' src/styles/styles.css   # 0    ← 旧判据，注入后仍报「干净」= 虚绿
grep -c  ':root'  src/styles/styles.css   # 1    ← 不锚定即命中
```

**新门**：`src/style-scope.test.ts`（4 条，块级解析而非行首匹配）
- `:143` 宿主可达选择器普查：`src/styles/styles.css` + `dist/styles.css` 两个产物都扫，断言 `leaks === []`，且 `scanned` 必须真含源文件（防空扫）。
- `:159` `:root` 段单独普查（含 `@media` 内的 `:root,` 列表项）。
- `:172` `tokens.css` 唯一 `:root` 块 100% 为 `--ui-*` 且 >40 条（`color-scheme` 因此必须在主题块里，P1-10 的落点被这条守住）。
- `:192` **敏感度守卫**：对合成 CSS 断言——缩进在 `@media` 里的 `:root,` 必须被数到 1 条、改写成 `html[data-ui-theme] body` 后必须 0 条、`body{}` 与 `*{}` 必须各命中。这条保证「门本身没坏」。

判定规则（写在文件头注释里）：块级状态机 `scanRules` 记录每条规则的 `prelude` / `body` / 祖先 at-rule / 选择器起始行；`splitSelectorList` 括号感知切逗号；选择器「已限定」= 含 `[data-ui-theme]` / `[data-theme-style]` / `[data-theme-mode]`；「宿主可达」= `:root` / 裸 `html` / 裸 `body` / `*`。

**本轮实测（注入 → 变红 → 还原）**：

```
npx vitest run src/style-scope.test.ts
× ships no host-reachable unqualified selector in the component stylesheet
  → + "src/styles/styles.css line 3345 in @media (pointer: coarse), (max-width: 640px): :root"
× keeps :root out of styles.css, including inside media blocks
  → expected [ ':root' ] to deeply equal []
✓ limits tokens.css :root to --ui-* custom properties only
✓ counts the leak it is meant to catch (sensitivity guard, no line-start anchor)
Tests  2 failed | 2 passed (4)
```

还原后 `md5sum src/styles/styles.css` = `bdfbd8f2705f8d54dcc241e327dcbe21`（与注入前同值）；全绿读数见 §7.8。宿主页 `getComputedStyle` 真机读数仍未做（§6.4 第 2 条保留该缺口）。

### 7.2 B1 + 裁决二：语义色「真达标」而不是把话改小

门范围（`src/contrast.test.ts:15-34`）：`SEMANTIC_INKS` 从 3 个扩到 **5 个**（`success` `warning` `danger` `info` `primary`），每个都在注释里点名 styles.css 的真实 `color:` 消费者——`--ui-color-info` 走 `styles.css:1113`（`.ui-tag--info`）、`:1632`、`:1913`、`:2206`；`--ui-color-primary` 走 `:134`、`:201`、`:614`、`:925`、`:1016`、`:1057`、`:1089`。`--ui-color-secondary` / `--ui-color-on-secondary` 明确不入（库内无 `color:` 引用，见 §6.2 P1-12）。底：4 个不透明宿主面 × tint 0/10/12/14%，门为 5 预设 × 5 ink × 4 底 × 4 档 = **400 对**（`:154`）。

**改色（只动生成源 `tokens.css`，随后 `npm run gen:tokens` 重出 `src/preset-tokens.ts`）**：

| 皮肤 | token | 改前 | 改后 | 该 ink 改前最差 | 改后最差 |
| --- | --- | --- | --- | --- | --- |
| ironcore:light | `primary` / `focus` / `info` | `#985600` | `#854d0e` | 4.18 | 4.93 |
| ironcore:light | `primary-hover` | `#7d4600` | `#6d3f0b` | — | — |
| ironcore:light | `primary-active` | `#683a00` | `#5b3409` | — | — |
| nexus:light | `primary` / `focus` / `info` | `#007a86` | `#005b66` | 3.86 | 5.73 |
| nexus:light | `primary-hover` | `#00646e` | `#004a54` | — | — |
| nexus:light | `primary-active` | `#00515a` | `#003d46` | — | — |
| daylight:light | `primary` / `focus` / `info` | `#0e7490` | `#155e75` | 4.12 | 5.47 |
| daylight:light | `primary-hover` | `#0b5c73` | `#114e62` | — | — |
| daylight:light | `primary-active` | `#084c60` | `#0e4153` | — | — |
| ironcore:light + nexus:light | `primary-light` 混合比 | 78% | 84% | 白字 3.67 / 3.43 | 4.73 / 5.31 |

「改前最差」不是手算，是把同一门（5 ink + 修好除法的 tint 档）套在旧色上跑出来的读数：**48 条失败**，按皮肤聚合为 nexus:light 12+12（`info` + `primary`，最差 3.86）、daylight:light 8+8（最差 4.12）、ironcore:light 4+4（最差 4.18）；两套 dark 在旧色下已 0 失败，所以本轮只改 light。

裁决二里点名要评估的那条已单独确认：`.ui-tag--primary`（`styles.css:1086-1090`）把 `--ui-color-primary` 同时当**正文色**和**12% tint 底**用——`background: color-mix(in srgb, var(--ui-color-primary) 12%, transparent)` 叠在四个宿主面上，正是 `TEXT_TINTS` 里的 12 档，所以它不是「额外加个色」，而是门里已有档位的第一号消费者。改色后该配对在 light 三套皮肤最差 4.93 / 5.73 / 5.47。

改后 5 套预设在该门下的每套最低读数：ironcore:dark 4.66（`danger`）、ironcore:light 4.93、nexus:dark 5.02、nexus:light 5.23、daylight:light 5.32 —— 全部 ≥ 4.5。选色思路沿用 light 块里已有的深调 `#166534` / `#92400e` / `#991b1b`：light 的 `info` 直接取该皮肤的 `primary`，两套 skin 保持同一阶。`primary-light` 提到 84% 的理由写在 `tokens.css:141-143` 注释里：它唯一的消费者是 ironcore 主按钮渐变 0% 停点（`styles.css:238`），78% 时白墨极值只有 4.14。

**README 的声称改成可证伪的表述**（`README.md:157`）：门覆盖 5 个预设 + 「文档化写法」的自定义主题，且明确「库不能替你校验你自己发明的色」；配 `:241`（5 个文档化写法过门）与 `:251`（对照组必须被判红：`#4f7cff` on nexus = 3.84、`#b91c1c` = 1.96）。

降级出口未触发：没有出现「改一处崩一片」——`src/contrast.test.ts` 11 条、`src/custom-theme.test.tsx` 15 条、`src/preset-tokens.test.ts` 12 条在改色后同一次运行全绿。

### 7.3 B3 + S3：README 回调表逐行对、Props 台账改实测

**回调表（`README.md:138-145`）六行逐条对到声明行**：

| README 行 | 代码锚点 | 结论 |
| --- | --- | --- |
| `onValueChange(value)` / 别名 `onChange` | `UiInput.tsx:18,20`、`UiTextarea.tsx:17,19`、`UiSelect.tsx:53,66`、`UiDatePicker.tsx:34,47`、`UiTabs.tsx:18,20`、`UiSegmented.tsx:22,24`、`UiMobileNav.tsx:19,21`、`UiPagination.tsx:27,29`、`UiCollapse.tsx:23,25`、`UiCheckboxGroup.tsx:22,24`、`UiRadio.tsx:35,37`（Group） | 11 个控件主名+别名同签名，一致 |
| `onSelect(item)` / 别名 `onValueChange` | `UiMenu.tsx:46,48`、`UiDropdown.tsx:57,59` | 一致 |
| `onCheckedChange(checked)` / 别名 `onChange` | `UiCheckbox.tsx:9,11`、`UiSwitch.tsx:9,11`、`UiRadio.tsx:15,17` | 一致 |
| `onVisibleChange(visible)` / 别名 `onOpenChange` | `UiTag.tsx:23,25` | 一致 |
| `onOpenChange(open: boolean)` | `UiModal.tsx:19`、`UiDrawer.tsx:18`、`UiTooltip.tsx:46`、`UiPopconfirm.tsx:37`、`UiSelect.tsx:71`、`UiDatePicker.tsx:52`、`UiDropdown.tsx:67` | **UiMenu 已从本行删掉**；剩七个浮层 |
| `onOpenChange(openKeys: string[])` | `UiMenu.tsx:51` | 本轮新增行（B3 本体：`UiMenu` 的 `onOpenChange` 是「当前展开的子菜单 key 集合」，不是布尔） |

嵌套例外（`UiTable.rowSelection.onChange(keys, rows)` = `UiTable.tsx:27/59`、`UiTable.expandable.onExpandedRowsChange(keys)` = `UiTable.tsx:35`）保持原名并在 README 记名，未改。

**Props 普查（S3）**：口径来源固定为 `node scripts/props-census.mjs`（扫 `src/components/*` + `src/*` 的非测试文件，只看 `export (interface|type) *Props` 的声明头）。本轮读数：**45 个导出符号 = 41 `interface` + 4 `type`**；形状分桶 **Omit 29 / Pick 4 / 裸 extends 6 / 无继承 3 / 交叉·联合别名 3**。

- 点名更正：我上一轮写的「26 个封闭接口全部 `extends Omit<…>`」与实测不符，已在 §6.2 P1-2 与 §6.3-c 就地改写。裸 extends 的 6 个（Button/Divider/Field/Space/Spin/Tag）是根元素无同名冲突；无继承的 3 个是 Provider 的 props（不渲染 DOM 根节点）；`Pick` 的 4 个各有原因——`UiTooltip.tsx:129-131`、`UiPopconfirm`（`cloneElement`）没有自己的根节点，`UiSelect.tsx:428`、`UiDatePicker.tsx:523` 有根节点但刻意只开 `aria-*` 白名单。
- 分桶是启发式（只看声明头），所以脚本头注释写明了这一点，桶名改动要连带改 §6 的读数。

### 7.4 门内缺陷：tint 权重被二次除以 100（与 BLK-1 同一类）

`src/contrast.test.ts` 的 `tintedBase(ink, surface, weight)`（`:73`）内部又做了一次 `/ 100`，而三个调用点传的已是 `percent / 100` → 10/12/14% 三档实际按 0.10/0.12/0.14% 混合，tint 门等价于纯色门的 0.1% 扰动，**上一轮 P0-5 报的「tint 底已纳入」是假绿**。修法：参数语义定为「ink 的占比（已是分数）」，调用点保持 `percent / 100`，注释把历史错误写进 `:64-72` 以免有人再除一次。

- 证据链：修复后同一门立刻在旧色下报 48 条失败（§7.2 表），说明旧门确实没在读数；负对照组（`:251` 的 `#4f7cff` / `#b91c1c`）也从「0 失败」变成如实报红。
- 同一轮里另一个假绿来源：`src/custom-theme.test.tsx` 之外的调试探针曾把 `/100` 只做一次，导致「0 失败」与门内结果互相矛盾——按记忆教训（替代读数须配对照步）没有直接采信，而是建临时文件打印 `--ui-color-info = #4f7cff worst 3.84` 定位到除法，临时文件已删。

### 7.5 S2：`UiCard` 从「接受但不生效」改成编译期拦住

- `src/components/UiCard.tsx:16` 把壳属性 `Omit` 掉 `title | onClick | onKeyDown`；`:26` `UiCardInteractiveProps = … & { interactive: true; onClick?; onKeyDown? }`；`:33` `UiCardStaticProps = … & { interactive?: false; onClick?: never; onKeyDown?: never }`；`:39` 联合类型 `UiCardProps`。非交互卡写 `onClick` 现在是**类型错误**，而不是接了不用。
- `src/index.ts:91` 连带再导出两个分支别名（否则 `src/public-types.test.ts` 的双向不变量红——它这条真红了：`expected [ 'UiCardInteractiveProps', …(1) ] to deeply equal []`，补导出后转绿，这是「门在管事」的直接证据）。
- `src/display.test.tsx:111` 新增用例「refuses a click handler on a non-interactive card」：带 `@ts-expect-error` 编译期断言 + 运行期断言 `onClick` 未触发、无 `role=button`。若将来类型被放松，`tsc` 会因「未使用的 @ts-expect-error」变红。
- `README.md:149` 写明这个唯一例外。

### 7.6 惰性 token：删除而非接线，并把计数全链路对齐

裁决给的选择是「给消费者或删掉」。选择删除：接 `:active` 底需要浏览器态读数，本轮无法自证，凭空加规则等于用不可验证的改动换不可验证的收益。删除 `--ui-decoration`（3 处皮肤值 `rivet` / `hud` / `none`）与 `--ui-color-pressed-overlay`。

复算与对齐点（全部走 `node scripts/token-census.mjs`，新脚本）：
- `tokens.css` 唯一 `--ui-*` 定义 **51**；`:root` 块内 51 条声明、非 token 声明 **0**；`preset-tokens.ts` 六键各 **51**（生成器输出 `ironcore:dark=51 … daylight:dark=51`）。
- 无 `var()` 消费者：库内 **2**（`--ui-color-secondary`、`--ui-color-on-secondary`），连 playground 一起算 **1**（`playground/src/playground.css:191` 用了前者）。
- `README.md:196`：`color-mix()` 由 58 改 **57（39 组件样式 + 18 tokens.css）**，`:where` 4、`@supports` 0 复核未变。
- `src/preset-tokens.test.ts`：门是「与 `tokens.css` 层叠逐键对齐」+「≥40 键」，无硬编码 53；只改了注释里那句示例读数（现为 `51 vs 50`，`:112`）。
- `scripts/check-package.mjs`：契约数字只有 54 文件 / 40 组件 / 59 运行时导出 / 900,000 B 上限，**不含 token 计数**——登记为「已核对，无旧数可改」。
- 台账：§6.1 token 行与 Props 行、§6.3-f′ 已按新数改写并保留旧数（52 → 53 → 51）。
- **交接给下一轮验收的失实读数**（属 `docs/test-report.md`，我不改他人报告）：`:305` 的「53 / 各 53 / 并集 54」、`:306` 的「4 个无消费者」、`:347` 与 `:384` 的「2 个惰性 token」都指删除前状态。本轮后应为 **51 键 / 库内 2 个无消费者 / 惰性 token 0**；`--ui-avatar-size` 仍在 `styles.css` 定义，并集应为 52。

### 7.7 低成本项与 pack:check fail-closed

- **S1** `package.json:59` `"gen:tokens": "node scripts/gen-preset-tokens.mjs"`，README 开发块同步（`README.md:211`）。
- **S5** §4 P2-5 的 633 KB 快照加日期戳，§6.5 只留一个现算值（`stat -c "%n %s" dist/index.js dist/index.js.map dist/styles.css dist/tokens.css` = 204,515 / 388,696 / 69,630 / 8,671）。
- **S6** §5 第 5 条按实现口径重写，含 `--ui-color-bg-muted` 不入宿主面的证据（该 token 的 7 处 `styles.css` 消费行里语义色 `color:` 命中 0）。
- **S7** `README.md:219` 单列一段禁用 `npm publish --ignore-scripts`。
- **低成本第 5 条**：`scripts/check-package.mjs:15-24` 在任何 git/registry 动作前先验 `node_modules` 与 `node_modules/react/package.json`，缺失即 `throw`（不可降级为 skip）。**本轮实测**：把 `node_modules/react` 临时改名后 `node scripts/check-package.mjs` → `exit=1`，报文 `Error: dependencies are not installed — run \`npm install\` first. …`；目录还原后同一条命令回到 `Package check passed`。

### 7.8 本轮收口读数与仍未验证项

按顺序跑，读数取本轮最后一次运行（ANSI 先 `perl -pe 's/\e\[[0-9;]*m//g'` 再过滤）：

```bash
npx tsc --noEmit            # 无输出，exit=0
npx vitest run              # Test Files 18 passed (18) / Tests 186 passed (186) / Duration 3.40s
npm run build               # dist/tokens.css 8.67 kB │ dist/styles.css 69.63 kB │ dist/index.js 204.52 kB │ map: 388.70 kB
ALLOW_DIRTY=1 npm run pack:check  # 54 files, 749,043 B unpacked, 40 components, 59 runtime exports；registry 仍 not published
node scripts/verify-peer.mjs      # verdict: PASS（react=18.2.0 @types/react=18.3.32；consumer usage: clean；baseline errors 0）
```

改前 → 改后（同口径复算）：测试 17 文件 / 179 用例 / 530 处 `expect` → **18 / 186 / 547**（增 `src/style-scope.test.ts` 4、`contrast.test.ts` +2、`display.test.tsx` +1）；token 53 → 51；公开类型 118 → 120；`color-mix` 58 → 57。§5.1 里「仍为 52 文件」是施工前口径，实测已是 **54 文件**（新增 `dist/tokens.css` 等），以 §6.4 第 1 条为准。

收口指纹（`md5sum`，供下一轮判断「有没有人又动了生成源」）：`src/styles/tokens.css` = `cf328bda0e040aaee0a539ac58e13c16`，`src/preset-tokens.ts` = `b786ca3637ac99e79f1ba98b2543ce68`（由 `npm run gen:tokens` 重出），`src/styles/styles.css` = `bdfbd8f2705f8d54dcc241e327dcbe21`（BLK-1 注入—还原循环后仍等于删除泄漏后的值）。

指纹复核更正（收口后）：`tokens.css:142` 注释与本节旧稿把 ironcore 主按钮渐变写成 `styles.css:239`，实测 `:239` 是 `border: 1px solid …`，渐变在 `:238`（`background: linear-gradient(...)`）——两处锚点已改为实测行号，`tokens.css` 指纹因此从 `5816b9bc…` 变为 `cf328bda…`（只动注释字符，键值集与 `dist/tokens.css` 体积不变）。daylight 纯色按钮底 `:277`、受控同值 `utils.ts:87` 复算无误。

**仍未验证 / 交接项**：
1. 宿主页 `getComputedStyle(documentElement)` 真机读数（§5.2、§6.4 第 2 条）——本轮只做到源码层普查 + 合成 CSS 敏感度自证。
2. `prefers-reduced-motion`、`getComputedStyle().gap`、键盘滚动可视区三项浏览器手工项（§6.4 第 6 条）。
3. light 皮肤主色压深后的**观感**需产品/设计复核：本轮证明了可读性，没有证明「还像原来的皮肤」。
4. 屏幕阅读器矩阵与 axe 跑 playground：0 覆盖，README 已如实披露。
5. React 18 只到类型层，18.2 运行时冒烟未跑。
6. `src/utils.ts:87` 受控同值吞回调（S4）按裁决不修，见 §6.5。
7. 自定义主题的 `onPrimary` 在 ramp 档可能掉到 4.5 以下（`#38bdf8` active 实测 3.97），且 daylight 的 `--ui-color-primary-light` 白墨 2.87（库内无消费者）——都在 §6.5 记名，属应用侧自担。

## 7.9 收口复核（对上一轮自述的四项疑点逐条实测）

评审稿的「收尾更正清单」里有四条我没能在改动前自证，本轮全部按实测重新落位；结论是**其中三条本来就已经是对的**，只有锚点那条是错的需要改。逐条列出以免下一轮又按旧说法复查：

| 疑点 | 实测命令 | 读数 | 处置 |
| --- | --- | --- | --- |
| README 的 `--ignore-scripts` 警告是否在保护一个不存在的钩子？ | `grep -n prepublishOnly package.json` | `package.json:65` = `npm run typecheck && npm test && npm run build && npm run pack:check` | 钩子真实存在，README:219 措辞与链一致，**不改**；S7 的失败即「绕过这条链」。 |
| README 的包内校验命令写成 `npx tsx`（仓库无该 devDep）？ | `grep -n tsx package.json` / `sed -n 198p README.md` | 0 命中；`:198` 已写 `node scripts/verify-peer.mjs`，`package.json:64` 另有 `npm run verify:peer` | **无此缺陷**，不改。 |
| `src/index.ts` 是否用通配再导出 UiCard 类型（会把类型名混进运行时 export 名单）？ | `sed -n 89,93p src/index.ts` | `:91` 是显式 `export type { … } from './components/UiCard.js'`，无 `export *` | **无此缺陷**，不改；`public-types.test.ts` 仍 0 差集。 |
| 注释/台账里的渐变锚点行号 | `sed -n 237,241p src/styles/styles.css` | 渐变在 `:238`，`239` 是 border | **改**，两处（`tokens.css:142` 注释 + 本文档旧稿）已按实测更正，见 §7.8 指纹复核段。 |

**新发现的发布路径事实（登记，不属于阻断项）**：`ls .github` 无该目录——本仓库**没有任何 CI 工作流**，因此不存在「tag 触发发布」这条路径。0.1.0 的唯一闸门是本地 `npm publish` 触发的 `prepublishOnly`（`package.json:65`），而 `pack:check` 又要求工作树干净。含义有三点，交给你在发布时处理：
1. 提交必须由你完成（本轮按约束未 commit / tag / push / publish），否则 `pack:check` 的 git-clean 闸门会把你尚未提交的改动判为「磁盘态与提交态不一致」；迭代时用 `ALLOW_DIRTY=1`，正式发布会重新跑一次不带该变量的 `pack:check`。
2. 没有 CI 兜底，`--ignore-scripts` 之外还可以被「手动 `npm run build` 后直接发」绕过；README:219 只警告了前者。若要更硬的约束，需要新增工作流或 `prepublishOnly` 之外的校验——那是 0.2 的范围，本轮不扩。
3. `git branch -vv` 读数为 `* main 3d6da7f first commit`——本地 `main` **没有 upstream 跟踪**（无 `[origin/…]` 后缀），`git tag -l` 为空；远端是 `https://github.com/iMocking/soforge-design.git`。首次 push 需要 `-u origin main` 建立跟踪，标签也不存在，一切由你发起。




## 8. 发布级打磨第二轮（2026-12-12，追加不覆盖 §0–§7.9）

本轮只做三件事，全部来自上一轮记名的未收口项。§6.5 曾把「受控同值」裁决为**不修**（S4），本轮按新的发布要求推翻该裁决并完成修正，改动范围与验证边界如下。

### 8.1 样式普查闸门补盲（`src/style-scope.test.ts`）

上一轮的 `isHostReachable` 只认 `html` / `body` / `*` / `:root`，并且只要整段选择器里**出现过** `[data-ui-theme` 字样就放行。两种泄漏因此直接通过：

1. 裸元素选择器块 `button { … }`（`a{}` / `input{}` / `svg{}` 同理）——它会给宿主页面自己的按钮上色；
2. `html:not([data-ui-theme]) body { … }`——主题属性写在 `:not()` 里，规则恰好命中**没有**接入主题的宿主。

新口径（写成可陈述的规则）：**一个选择器段是违规，当且仅当它的目标复合体（最右侧那一段，也就是真正被着色的节点）能匹配到库不拥有的节点——裸元素类型名、`*`、纯属性选择器或纯伪元素——并且该段中没有任何复合体携带正向主题闸门（`[data-ui-theme]` / `[data-theme-style=…]` / `[data-theme-mode=…]`）或 `ui-` 类命名空间。** 配套细节：

- `:not()` / `:has()` / `:nth-*()` / `:lang()` / `:dir()` 的参数在判闸门前被剥掉，所以否定式永远不能当作遮罩；
- `:where()` / `:is()` 对匹配是透明的，会被拆开取其中的元素名——`:where(html[data-ui-theme])` 仍然算闸门，`:where(button)` 仍然算泄漏；
- `ui-` 类前缀算遮罩（`.ui-popconfirm__warning > svg` 只能命中库自己渲染的子树），这是全文件 615 条组件规则依赖的既有约定；
- `@keyframes` 步进与 `@font-face` 描述符豁免（它们不匹配元素）；`@media` 与 `@supports` **不豁免**——条件 at-rule 只决定声明何时生效，不决定它能碰到哪些节点，所以 `@supports (…) { button { … } }` 仍然算泄漏。已验证合法构造不误报。
- 顺带修掉扫描器自身的一个盲区：`scanRules` 不在顶层 `;` 处清空缓冲，导致紧跟 `@import './tokens.css';` 的根规则 `html[data-ui-theme]`（`styles.css:3`）被当成 at-rule 前缀整条跳过。现在顶层分号会刷新缓冲，该规则进入普查。

**按源码逐条枚举的基线（不是调出来的数字）**：`src/styles/styles.css` 与 `dist/styles.css` 各 648 个选择器段，其中命中宿主节点 9 处，全部带正向闸门，违规 0 处。9 处为：`:3` 根规则、`:13` 与 `:3345`（`@media (pointer: coarse), (max-width: 640px)` 内）两条 body、`:22` 的 `*` / `*::before` / `*::after` 三条 border-box、`:28` 与 `:32` 两条 `:where()` 表单控件重置、`:3263` 的 `.ui-popconfirm__warning > svg`。测试同时断言「违规数组为空」和「命中数恰为 9 且逐条签名一致」。

**敏感度自证（红→绿）**：向 `src/styles/styles.css` 末尾追加

```css
button { color: red; }
html:not([data-ui-theme]) body { color: blue; }
```

新普查用例报红并逐条点名：`src/styles/styles.css line 3499: [button] button`、`line 3500: [body] html:not([data-ui-theme]) body`；同一时刻上一轮的 `ships no host-reachable unqualified selector` 仍为 ✓——这正是它盲的证据。还原后（`wc -l` 回到 3497，`git status --porcelain src/styles/` 为空）该文件 7 条用例全绿。

### 8.2 受控同值残留修正（`src/utils.ts:87` 起）

实测口径：`useControllableState` 的 `Object.is(previousValue, resolvedValue)` 早退在两个分支里读的是不同对象——非受控分支同步写 `valueRef`，判的是「上一次请求」；受控分支 ref 跟着 prop 走，判的是「上一次父组件真正应用的值」。父组件未及时回写 prop 时，同一个值的重复请求会被当成新变化。

先用 `src/controllable-state.test.tsx` 取证再动手：受控 + 父组件不回写，连点三次同一个值，修前 `onChange` **3 次**，修后 **1 次**；非受控同样三次始终 1 次（修前即正确，回归保护）。修前该文件为 1 failed / 7 passed，失败项就是这条。

新契约（两分支一致）：请求值等于当前显示值 → 静默；请求值等于**已发出且尚未落地**的同一待决值、且显示值自那次请求以来没动过 → 静默；显示值一旦移动，待决标记作废，后续真实变化一定上报。待决标记用 `queueMicrotask` 在同任务边界清除，因此「两次独立手势各报一次」得以保留——`src/drawer-lifecycle.test.tsx:102`（Esc 与遮罩点击各上报一次关闭，要求 2 次）在改成跨任务去重后曾实测掉到 1 次而报红，故该轮红不是组件缺陷，任务级作用域是这套行为收敛的必要条件；还原注入后该文件 5 条全绿。

`useChangeAlias` 未改动，别名语义保持每次变化恰好各触发一次，并有专门用例覆盖「重复请求时两个别名都静默」。

### 8.3 CI 与 CHANGELOG

新增 `.github/workflows/ci.yml`（push main / pull_request / workflow_dispatch，node 18 与 22 矩阵，步骤为 `npm ci` → gen:tokens 漂移检查 → typecheck → test → build → pack:check → verify:peer）与 `CHANGELOG.md`（单条 0.1.0，含未收口项清单）。两处要点：

- `pack:check` 必须带 `--skip-registry`：`scripts/check-package.mjs:186-205` 对能在 registry 解析到的 spec 直接抛错，而 0.1.0 **已经发布**，所以不带该参数的 CI 一定红。文件清单、导出目标、体积上限、运行时导出契约、组件数核对等审查照旧全跑。
- `gen:tokens` 会**写** `src/preset-tokens.ts`，所以 CI 里跑完要 `git diff --exit-code`；本轮实测该命令重出后文件与提交态一致（`git status --porcelain src/preset-tokens.ts` 空）。

**工作流本身没有被执行过**：本仓库这台检出跑不了 GitHub Actions，且本轮按约束未 commit / push / tag / publish。机器上只有 Node v24.21.0，没有 18/22，所以矩阵里那两个版本的 `pack:check` 属**未验证声明**；`npm ci` 也没跑过（node_modules 早于该工作流装好），只确认 `package-lock.json` 已提交（lockfileVersion 3），故 CI 用 `npm ci` 而非 `npm install`。`ci.yml` 头部把这条限制原样写在了注释里。

### 8.4 本轮读数

| 项 | 轮次一基线 | 本轮实测 |
| --- | --- | --- |
| 测试文件 / 用例 | 18 / 186 | 本轮两条文件贡献 7 + 8 = 15 条（style-scope 4→7，controllable-state 新增 8）；全库读数见下条说明 |
| 运行时导出 / `Ui*` 组件导出 | 59 / 40 | 59 / 40（未变） |
| 包内文件 / 解压体积（`pack:check` 口径） | 54 / 749,043 B | 54 / 760,306 B |
| tarball / shasum | 155,222 B / `c63add03…` | 159,466 B / `5bf14e4e73857c4021501ba7356366b01b7fb26b` |

体积与 shasum 的位移不能全部记在本轮名下：这是一个**与并行工作者共享的工作树**，`git status --porcelain` 同时列出 `README.md`、`src/components/{UiButton,UiDrawer,UiModal,UiTable}.tsx` 以及 `src/overlay-close-channel.test.tsx`、`src/table-alias.test.tsx`，README 会进包。上面每一行都是该混合树下的实测值。

**本轮仍未验证**：Node 18 / 22 下的任何门禁；`npm ci`；工作流的可执行性；真机 `(pointer: coarse)` 与 `prefers-reduced-motion`；axe 与读屏矩阵；React 18.2 运行时冒烟；Node 18 下 `require()` 行为（包无 CJS 入口）。§7.9 记名的宿主页 `getComputedStyle` 真机读数同样照旧未做。

## 9. 消费者直觉命名轮次（2026-12-12 Round 2，追加不覆盖 §0–§8）

**触发证据**：把已发布的 `soforge-design@0.1.0` 装进临时工程（`%TEMP%\consumer-010\`），按 antd / shadcn 的直觉写消费者 TSX，`npx tsc --noEmit` 拒掉五条猜测——`size="md"`、`dataSource`、`dataIndex`、`sorter`、`onClose`。本轮逐条判定「加 documented 别名」还是「只留主名」，并把判定钉进类型注释、测试与 README。

### 9.1 五条判定与取齐规则

| # | 猜测 | 判定 | 理由 | 落点 |
| --- | --- | --- | --- | --- |
| 1 | `size="sm" \| "md" \| "lg"` | **不加** | 同一根轴上并列两套词汇比一套更难解释，且 `md` 只能落到 `default`（不是新增一档）；14 个 `Ui*Size` 全部读 `small \| default \| large` | `UiButton.tsx:10-14` 类型注释 + README「Naming the library chooses」+ `src/naming-vocabulary.test.tsx` 编译期锁 |
| 2 | `dataSource` | **加**为 `data` 的别名 | 纯命名摩擦，与心智模型最冲突的一条；`data` 由必填转可选，两者都不给时落到既有空态（`emptyText` / `emptyContent`） | `UiTable.tsx:52-58`（声明）、`:90-92`+`:185`（取值） |
| 3 | `dataIndex` | **加**为 `key` 的别名 | 同上：`key` 既是取值字段又是排序身份，antd 用户写 `{title, dataIndex}` 时缺的只是名字 | `UiTable.tsx:13-22`（声明）、`:90-92`（`fieldOf`）、`:313-315`（排序身份） |
| 4 | `sorter` | **不加** | 这不是名字差异而是契约差异：antd 的 `sorter` 是库来跑的 comparator，`UiTable` 从不比较行。把 `sorter: true` 接成 `sortable` 会「编译通过但悄悄不排序」——正是 P0-3 反对的「接受但不生效」类 | `UiTable.tsx:28`（`sortable` 原样）+ README 给出自行排序配方 + `naming-vocabulary.test.tsx` |
| 5 | `onClose` | **不加** | `onOpenChange(false)` 已是每条关闭路径的唯一通道；而 `onCancel` 在两个浮层里语义不同：Modal 只在页脚按钮触发（`UiModal.tsx:43`），Drawer 每条关闭路径都触发（`UiDrawer.tsx:35`）。一个 `onClose` 要么与 `onOpenChange(false)` 重复、要么必须改掉已发布的 `onCancel` 行为——两条都不成立 | `UiModal.tsx:19-23`、`UiDrawer.tsx:18-22` 类型注释 + `src/overlay-close-channel.test.tsx` 锁非对称 |

**主名赢的取齐规则**（数据名与回调名的差异，写进 `.d.ts` 可见注释）：回调别名（`onChange` ↔ `onValueChange`）走 `src/utils.ts:49` 的 `useChangeAlias`，同一次变更把值广播给两个名字、各触发一次；数据名只能有一个取值，因此 `data` / `key` 在场即生效、别名整条不被读——不拼接、不合并、不叠加。别名在解构处摘掉（`UiTable.tsx:162`），不会漏进宿主 DOM 节点。`dataIndex` 是扁平字段名，不是路径（嵌套值走 `render`）。

### 9.2 本轮新增测试（3 文件 / 17 用例）

- `src/table-alias.test.tsx`（11，`describe('table data aliases')`）：`renders the same rows through the dataSource alias`、`keeps the canonical data prop in charge when both names are passed`、`reads the cell value through the dataIndex alias`、`hands the aliased field value to render`、`keeps the canonical column key in charge when both names disagree`、`reports the aliased field name once per sort click`、`matches a controlled sortKey against the aliased field name`、`does not offer a sort control for a column without any field name`、`reports selected rows sourced from the aliased dataSource once per click`、`renders the empty state when neither data nor dataSource is passed`、`keeps the aliased prop off the host DOM node`
- `src/overlay-close-channel.test.tsx`（3）：`fires onCancel and onOpenChange exactly once from the modal footer cancel`、`reports a modal Escape through onOpenChange only, never through onCancel`、`runs the drawer onCancel on the escape and backdrop close paths`——判定 5 的行为依据，也是 README 那段拒绝理由的可执行版本
- `src/naming-vocabulary.test.tsx`（3，`describe('rejected prop spellings stay compile errors')`）：`has no sm / md / lg spelling on the size axis`、`has no sorter flag on a table column`、`has no onClose on either overlay`——三条 `@ts-expect-error`，名字若被谁加回类型即 `TS2578` 变红（与 `display.test.tsx:115` 守 `UiCard` 的机制同一条）

### 9.3 敏感度自证（8 次注入，逐次 red→green）

| 注入 | 变红用例 | 读数 |
| --- | --- | --- |
| I1 `fieldOf` 优先级反转（`dataIndex ?? key`） | `keeps the canonical column key in charge…` | `Tests 1 failed \| 10 passed (11)` |
| I2 `rows = dataSource ?? data`（别名赢） | `keeps the canonical data prop in charge…` | `1 failed \| 10 passed` |
| I3 `rows = [...data, ...dataSource]`（叠加） | `keeps the canonical data prop in charge…` | `1 failed \| 10 passed` |
| I4 `rows` 不读 `dataSource` | `renders the same rows through…`、`reports selected rows sourced from…` | `2 failed \| 9 passed` |
| I5 解构里删掉 `dataSource`（漏进 DOM） | I4 两条 + `keeps the aliased prop off the host DOM node` | `3 failed \| 8 passed` |
| I6 `canSort` 去掉字段名判定 | `does not offer a sort control for a column…` | `1 failed \| 10 passed` |
| I7 Modal 的 `requestClose` 也调 `onCancel` | `…exactly once from the modal footer cancel`、`reports a modal Escape through onOpenChange only…` | `Tests 2 failed \| 1 passed (3)` |
| I8 把 `md` / `sorter` / `onClose` 加回三个类型 | `npx tsc --noEmit` 报 `src/naming-vocabulary.test.tsx(13,5)(19,5)(26,5): error TS2578: Unused '@ts-expect-error' directive.`（用例数不变，红点在编译期） | 3 条 TS2578 |

八次注入全部撤销：`diff` 与留档副本逐字节一致（`RESTORE_IDENTICAL`），`tsc --noEmit` 回到 0 输出，`npx vitest run` 回到全绿；树内不留任何注入残留。

### 9.4 计数刷新（磁盘态，不改写已发布件指纹）

已发布 `0.1.0`（提交 `9bdceae`）口径保持原样：**18 文件 / 186 用例**、**54 文件 / 749,043 B 解包 / 155,222 B tarball / shasum `c63add03267db3fe2422f16a9c99ab8f5025b390`**、40 `Ui*` 组件、59 运行时导出。

本轮改动落盘后同口径重测（`npx vitest run` / `npm run build` / `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` / `npm pack --pack-destination <tmp>` + `sha1sum` + `tar tzf | wc -l`）：

| 口径 | 改前 | 改后 | 差与归因 |
| --- | --- | --- | --- |
| 测试用例 | 186 | **214** | 本轮 **+17**（`table-alias` 11、`overlay-close-channel` 3、`naming-vocabulary` 3）；另 **+11** 属并行工作流（新 `src/controllable-state.test.tsx` 8、`src/style-scope.test.ts` 4→7），非本流改动 |
| 测试文件 | 18 | **22** | 本轮 +3、并行 +1 |
| 解包体积 | 749,043 B | **760,616 B** | +11,573 B，拆账：本轮四个组件文件 **+5,196 B**（把它们逐个回到 `HEAD` 后单独重算得 **755,110 B**）+ 本轮 README 新增段落 **+3,677 B**（14,872 → 18,549 B，README 属 npm 强制打包项）+ 并行 `src/utils.ts` **+2,700 B**（4,395 → 6,263 B 源文） |
| tarball | 155,222 B | **159,662 B** | +4,440 B |
| shasum | `c63add03…` | **`eadc5b2c7ba5a9d68ca1f98ae40931aa39bac268`** | 变（sha512 `/zOL1iD/FZtgzV6MiON6x8sf19asad+WIVeFtzcRLOvl5RpRzzC+ClP5TAurM9N+KqlzGWshzao4KYij3EN5Iw==`） |
| 打包文件数 | 54 | **54** | 不变——新增的都是 `src/*.test.tsx`，不入包；`pack:check` 原样通过。实测包内非 `dist/` 项只有 `LICENSE`(1,084) / `package.json`(2,518) / `README.md`(18,549)，并行轮新增的 `CHANGELOG.md`(3,822) **未进包**（`files: ["dist"]` 下 npm 只强制带上这三件），所以两轮流量的文件数同为 54；`tar tzvf` 求和 = 760,616 B，与 `pack:check` 字面吻合 |
| `Ui*` / 运行时导出 | 40 / 59 | **40 / 59** | 不变，未新增导出名，`scripts/check-package.mjs` 名单未动 |
| `dist/index.js` | 204,515 B | **205,444 B** | +929 B（本轮在 `index.js` 上净 +427 B，余为并行 `utils.ts`） |
| `dist/index.js.map` | 388,696 B | **393,864 B** | +5,168 B（`sourcesContent` 内嵌本轮注释与解析器源文） |
| `dist/index.d.ts` / `styles.css` / `tokens.css` | 6,552 / 69,630 / 8,671 | **同值** | 不变（barrel 未动，未碰样式；组件级 `.d.ts` 只多注释文本） |

> 上表是**磁盘态**读数：`prepublishOnly` 会在提交态重跑并重新锁数，任何后续改动都会再移动它们；已发布 0.1.0 的 `c63add03…` 指纹不回改。§0 与 §7.8 的历史行按「追加不覆盖」保留。
>
> 与本节共享工作树的并行轮次（§8：样式普查补盲 + 受控同值 + CI/CHANGELOG）报出的聚合读数（214 用例、54 文件 / 760,306 B / 159,466 B / `5bf14e4e…`）与本表相差恰好是**本节定稿前最后补写的那段 README**（+310 B 解包 / +196 B tarball）：同一磁盘态、同一时刻的两次抽样，谁先落地提交，谁的重测值成为新基线。用例数按文件逐条拆账见上表，体积按来源拆账见上表解包行——两边都不矛盾。

### 9.5 本轮边界与交接

1. 未 commit / tag / push / publish；未写 `package.json`、`scripts/**`、`.github/**`、`CHANGELOG.md`、`src/utils.ts`、`src/style-scope.test.ts`。
2. 别名只落在既有导出名（`UiTableProps` / `UiTableColumn`）的形状里，**没有新增顶层导出名**，`public-types.test.ts` 的双向差集仍为 0；因此不需要动 `check-package.mjs` 的 59 名契约。
3. 收紧代价（交 Leader）：`data` 与 `UiTableColumn.key` 由必填转可选——这是 `dataSource`-only / `dataIndex`-only 能编译通过的必要条件。读 `props.data` 或 `column.key` 的下游现在会看到 `| undefined`；若 0.2 想恢复「必须给一个」的编译期保证，需要联合类型（`{data} | {dataSource}`），属 breaking 窗口。
4. 未做（越界，登记不修）：把 Modal 的 `onCancel` 与 Drawer 对齐（改成每条关闭路径都触发是**行为变更**，不是别名），本轮只在类型注释与测试里把差异如实钉住；0.2 若统一词汇再动。
5. 未做：`UiTable` 引入 comparator（`sorter` 的真语义）。那要求排序归属、稳定序、空值策略三项设计，超出命名轮范围。


## 10. 身份前缀改名轮次（2026-12-12 Round 3，追加不覆盖 §0–§9）

§0–§9 里的 `Ui*` / `--ui-*` / `[data-ui-theme]` 是**被引用的历史事实**，一字未动；本节是改名轮与其后台账卫生轮的唯一决策与取证记录。结论：0.2.0 = 全量 `Ui`/`ui-` → `So`/`so-` 硬切，**不留 `Ui*` 别名、不 deprecate 0.1.0**（用户拍板，见 `docs/RENAME-SO-PLAN.md` §8 D3），兼容性只由 `CHANGELOG.md` 的迁移表承担。

### 10.1 范围口径

| 面 | 必改 | 实测落点 |
| --- | --- | --- |
| 代码 | `src/`（含 `src/styles/*.css`、`src/preset-tokens.ts`）、`playground/`、`scripts/` | 77 个内容文件重写 + 39 个 `src/components/Ui*.tsx` → `So*.tsx`（`mv`，等长 2→2） |
| 配置 | `vite.config.ts`、`vite.playground.config.ts`、`vitest.config.ts` | 三者的旧名命中只在 `@floating-ui` 旁路上，配置文件本身**无需改名**（见 10.6 推翻预设 ②） |
| 文档 | `README.md` | 134 处替换 |
| 禁改 | `docs/RELEASE-GAPS.md` §0–§9、`docs/test-report.md`、`CHANGELOG.md` 的 0.1.0 段、`docs/RENAME-SO-PLAN.md` | 这些文件的旧名命中数只增不减（新台账引用它们），正文未被重写 |

### 10.2 替换模式与保留表

只有两条锚定正则（P1 大小写敏感，P2 需先掩蔽再还原），**禁止** `s/ui/so/` 盲跑：

| # | 正则 | 覆盖 |
| --- | --- | --- |
| P1 | `\bUi[A-Z][A-Za-z0-9]*` → `So…` | L1 TS 标识符，158 个不同名，158↔158 双射（当前 `So*` 集反向映射回 `Ui*` 与改前集合做差集，两方向均空） |
| P2 | `\bui-` → `so-` | L2 `--so-*` token、L3 `.so-*` 类名、L4 `data-so-theme`、L5 `@keyframes so-*` |

掩蔽项（P2 会命中，故显式还原）：`ui-monospace`（CSS 通用字族关键字）与 `spaceforge-react-ui-theme`（见 10.6 D2）。旁路项（两条正则都命中不了）：`menuitem` 14、`Segoe UI` 6、`system-ui` 3、`@floating-ui` 11、`build`/`require`/`built-in`。复算：

```bash
grep -rEo '\bui-' src playground scripts README.md | wc -l   # 16 = 3 monospace + 9 storage key + 3 双前缀守卫 + 1 退役前缀常量
```

### 10.3 改名后必然失效、已逐条同步的五类

| 类 | 位置 | 处置 |
| --- | --- | --- |
| 生成器口径 | `scripts/gen-preset-tokens.mjs:22` | 采集正则改 `(--so-…)` 后重跑 `npm run gen:tokens`，`src/preset-tokens.ts` 每块 51 键（`ironcore:dark` … `daylight:dark` 全 51） |
| 隔离闸门 | `src/style-scope.test.ts`：`SO_NAMESPACE`（原 `UI_NAMESPACE`）、`isThemeQualified`、`STYLESHEET_BASELINE` 9 条 | 阈值不放宽：基线计数在新词表上重测并写死 —— 648 段 / 640 `so-` 命名 / 32 主题限定 / 9 host-painting / 0 泄漏，逐样式表 `toEqual`；`toBeGreaterThan(40)` 换成 `toBe(51)`；`isThemeQualified` 只认新前缀（退役前缀规则因此被判泄漏） |
| 契约清单 | `scripts/check-package.mjs` 59 名双向清单 + `:165` `/^So[A-Z]/` | 名单整体替换、**不扩到 99**、不加别名；`src/public-types.test.ts`、`src/behavior.test.tsx:23`、`src/display-primitives.test.tsx:100,119` 同步 |
| 跨文件借用 | `src/components/SoDatePicker.tsx` 的 JS 选择器与借用的 `SoSelect` 类名 | 由 `overlay-navigation` / `selection-navigation` / `ssr` 三个套件跑新类名证明，非目视 |
| 永真化判据 | `src/ssr.test.tsx:192`、`src/interactions.test.tsx:51,64,94` | 见 10.5 |

### 10.4 本轮实测读数（旧 → 新）

口径 = 代码 + README（87 文件），历史台账 4 文件另计。命令统一 `grep -o … | wc -l`（**不用 `grep -c`**：`dist/index.js.map` 是单行文件，`-c` 会把 394 次命中报成 1）。

| 层 | 旧名（改前，`RENAME-SO-PLAN.md` §1.1 全树口径） | 旧名（本轮回扫，代码口径） | 新名（本轮实测，代码口径） |
| --- | --- | --- | --- |
| L1 `\bUi[A-Z]` | 2115 | **0** | `\bSo[A-Z]` 1568 |
| L2 `--ui-` | 1443 | **0** | `--so-` 1300 |
| L3 `.ui-[a-z0-9_]` | 943 | **0** | `.so-[a-z0-9_]` 836 |
| L4 `data-ui-theme` | 87 | **0** | `data-so-theme` 51（改名轮为 48，本轮 +3：`src/theme.test.tsx` 新用例 2 处、`src/style-scope.test.ts` 正向对照 1 处） |
| L5 `\bui-` 全量 | 2969 | 16（全部可归因，见 10.2） | `\bso-` 2645 |
| 文件名 | 39 个 `Ui*.tsx` | **0**（`git status` = 39 D / 39 ??；`dist/components` 重建后无旧名） | 39 个 `So*.tsx` |
| 产物层 | — | `dist` 51 文件 / `dist-playground` 3 文件的四条旧名全 0；残留仅 `ui-monospace`、storage key 与第三方 `data-floating-ui-*` | `dist/index.js` 与 `.map` 内 `uiTheme` 0 命中 |

不同名集合：组件值 40、`So*` 导出类型 116、`--so-*` 令牌 59、`.so-*` 类名 349、`@keyframes` 5。闸门读数：`npx tsc --noEmit` rc=0；`npx vitest run` 22 文件 / 215 用例；`ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` = 54 文件 / **761,328 B** / 40 组件 / 59 运行时导出；`npm pack` = 160,181 B / sha1 `f0b924b745d90d3c7a23648c77927cc0d1c21996`。

**体积偏移归因（逐笔）**：纯改名 760,616 B 与 0.1.0 基线**逐字节相等**（等长替换的直接后果，也是改名轮的验收判据）→ README 指针段 +272 B → `src/theme.tsx:35-39` 注释 +440 B（注释不进 `dist/index.js`，但 `sourcesContent` 内嵌源文件，故计入 `.map`）= 761,328 B。`CHANGELOG.md` 与 `docs/**` **不入包**：`tar -tzf` 实测包内只有 `package/LICENSE`、`package/package.json`、`package/README.md`、`package/dist/**`，CHANGELOG 命中 0。

### 10.5 永真化四例的处置与证据

改名会让「断言旧名不存在」这类判据无条件成立。四例一律**扩宽为双前缀**而非替换，扩宽后各补一次证据：

| 位置 | 现判据 | 证据 |
| --- | --- | --- |
| `src/ssr.test.tsx:192` | `expect(html).not.toMatch(/data-(?:ui\|so)-theme/)` | 语义探针：输入 `<html data-so-theme="nexus">`，收窄式 `/data-ui-theme/` = false、扩宽式 = true —— 旧写法会漏掉新属性，这正是永真化的形态 |
| `src/interactions.test.tsx:51` | `for (const p of ['ui-', 'so-'])` 守 `.so-button--loading .so-button__content` | 向 `src/styles/styles.css` 追加同名规则 → `× preserves variant foreground colors for disabled and loading buttons` → `Tests 1 failed`；还原后 `md5sum -c` OK、行数仍 3497 |
| `src/interactions.test.tsx:64` | 同一循环守 `html[data-so-theme] button` | 模板两侧同检（`html[data-${p}theme] button {`） |
| `src/interactions.test.tsx:94` | 同一循环守 `outline: 2px solid var(--so-color-focus-ring)` | 同上（`var(--${p}color-focus-ring)`） |

### 10.6 决策与登记债

- **D2（localStorage 键）**：`docs/RENAME-SO-PLAN.md` §8 D2 原文的推荐默认是「**本轮不改键值**，只把常量名/注释同步，并登记为技术债」；§6.2 那条「新增迁移用例」判据自述「仅在 D2 选『改键 + 迁移』时需要」。本轮按 D2 执行：键值不变，`src/theme.tsx:35` 上方注释记录决策与债。〔本行于 Round 5（§12.5）实测更正：注释块是 `src/theme.tsx:35-39`，常量定义在 `:40`；「键值不变」的结论不变。〕工单里「D2 已判为改键 + 迁移写入」的表述与盘上原文不符，已按原文更正。
- **键值不变不是口头承诺**：`src/theme.test.tsx` 新增用例 `restores the retained key into data-so-theme and writes no other key` —— 预置旧键 → 断言 `data-so-theme` 恢复出来 → 断言 `Object.keys(localStorage)` 恰为那两把键。注入证据：把 `THEME_STORAGE_KEY` 的值改成别的字符串后 `Tests 3 failed | 2 passed`（含本用例），还原 `md5sum -c` OK。它也补上了 §6.2 想立的「老访客能否恢复」门，只是方向相反（键未改，证的是恢复而非迁移）。
- **D-1（技术债，本轮不修）**：键里的产品 id `spaceforge-react` 与包名 `soforge-design` 不一致（§3 R11 已登记为既存债）。将来真要改键，需分两个版本：先加「读一次旧键写新键」的迁移 + 一条「旧键 → 新键 → `data-so-theme`」用例，下一版才停写旧键；同版既改键又丢状态不做。
- **`uiTheme` 残留**：普查口径 `\bUi[A-Z]` 抓不到小写开头的 camelCase，`src/theme.tsx:108,115` 的局部字段 `uiTheme` 已改 `soTheme`。全仓重扫 `\bui[A-Z]`、`[a-zA-Z]Ui[A-Z]`、`UI[A-Z][a-z]` 三类，代码口径命中 0（历史台账与 CHANGELOG 0.1.0 段除外）；重建后 `dist/index.js`、`dist/index.js.map` 亦 0。
- **本轮推翻的工单预设**（以盘上实测为准）：① `scripts/check-package.mjs:33` 并非第三方包名、仓库内无 `--override` 入口，storage key 的真实定义点是 `src/theme.tsx:35`〔本行于 Round 5（§12.5）实测更正：定义点是 `src/theme.tsx:40`，`:35` 是其上方注释块的首行；本条结论（无 `--override` 入口、非第三方包名）不变〕；② 三个 vite/vitest 配置无需改名；③ `src/public-types.test.ts` 没有硬编码的 19 名清单——19 是 59 名契约里**未带前缀**的运行时导出数，导出类型实测 116 个；④ 生成器失配的表现是抛 `Error: ironcore:dark resolved only 0 tokens`，不是静默空表；⑤ `README.md` 没有带版本号的安装示例可改；⑥ 卫生轮工单说 `README.md:241` 的 `color-mix()` 读数陈旧（称实为 60/42/18、`:where()` 实为 10）——**实测不成立**，README 的 57/39/18 与 4 逐条对得上，且工单口径在 8 个候选 scope 下都复现不出来（见 10.9），故 README 那条**未改**；⑦ 工单说 `scripts/check-package.mjs:11` 有「上限 900,000 B ≈ 760,616 B 的 85%」这句注释——盘上不存在（`grep -rn "760,616\|85%" scripts README.md` = 0 命中），`:8` 原文是「roughly half of the unpacked size」且实测成立（51.8%）；本轮按工单**意图**把上限口径写成实测值，只动注释、不动 `UNPACKED_LIMIT` 数值与判据。

### 10.7 台账与标识符卫生轮（八项）

| # | 项 | 处置与实测 |
| --- | --- | --- |
| 1 | CHANGELOG 未跟踪而 README 链到它 | 我不能 `git add`。改为在 `CHANGELOG.md` 新增 `### Provenance and tracking state (0.2.0)`，把跟踪状态写成命令与输出（`git ls-files --error-unmatch CHANGELOG.md` → pathspec 报错；`.github/workflows/ci.yml`、`docs/RENAME-SO-PLAN.md` 同；`git ls-files docs` = 2 个文件），并点名：README 链接在仓库页需提交后才可解析，在 npm 页恒断（`files: ["dist"]`）。二选一取「CHANGELOG 为唯一对照表」，未并表到 `docs/` |
| 2 | CI 写进了 0.1.0 段 | 原 `- **CI workflow added at .github/workflows/ci.yml** — see the caveat below.`（0.1.0 `### Shipped` 内）与 `### Note on the CI workflow` 整节移出 0.1.0、落进 0.2.0 新小节，并注明 authored after 0.1.0 was published。复算依据（留档 = 改名前的工作区 `CHANGELOG.md` 快照）：`awk 'NR<=328 && /^## /{s=$0;l=NR}END{print l, s}' /tmp/CHANGELOG.pre.md` = `283 ## 0.1.0`，该 bullet 在留档第 312 行；同一命令对改后文件 = `6 ## 0.2.0`；`ln=$(grep -n '^## 0.1.0' CHANGELOG.md \| cut -d: -f1); tail -n +"$ln" CHANGELOG.md \| grep -c ci.yml` = **0**；0.1.0 段其余原文逐字未动 |
| 3 | 改名轮无台账 | 即本节 |
| 4 | 迁移表不完备 | 令牌面从 51 补到 **59**：`--so-avatar-size` 只在 `styles.css` 声明（7 处消费者，CHANGELOG 原表 0 命中），另有 7 个只被 `var()` 读取、由组件内联写入的键（`--so-badge-offset-x/-y`、`--so-description-span`、`--so-descriptions-columns`、`--so-skeleton-size`、`--so-table-max-height`、`--so-table-min-width`）。双向校表（仓外探针 `so-rename/tok-verify.mjs`、`table-census.mjs`）输出：`src(non-test)=59 dist=59 table=59`，`src − table = []`、`table − src = []`、`dist − table = []`、`table − dist = []`、畸形配对行 0；组件 40/40、类型 116/116 同样双向空。抽集合命令：`grep -rhoE -- '--so-[a-z0-9-]+' dist | sort -u` |
| 5 | 改名遗留标识符 | `src/theme.tsx:108,115` → `soTheme`（证据见 10.6） |
| 6 | CI 手跑清单陈旧 | `.github/workflows/ci.yml:9` 由 `21 files / 211 tests passed` 改为 **`22 files / 215 tests passed`**（本轮 `npx vitest run` 实测量）；顶部 `STATUS: never executed` 声明原样保留；该文件仍未跟踪，故 CI 事实上不可能跑过〔本行于 Round 5（§12.1）实测更正：该文件已在 HEAD `0db77b4` / tag `v0.2.0` 跟踪，且 CI 已跑过并成功——run 48884145483、2 jobs、各 13 步、annotations 0、墙钟 45 s；`STATUS: never executed` 已从该文件移除，`npm ci` 与 node 18/22 两条「未验证」一并作废。读数与命令见 §12.1，本行的其余内容（`:9` → `215` 那次改动）为历史事实，保留〕 |
| 7 | README 数字口径核对 | **未改 README**：`:241` 的 `color-mix()` 57（styles.css 39 + tokens.css 18）与 `:where()` 4 逐条实测成立，`@supports` 0 成立，`:3`「40 a11y-aware components」与 `package.json:4` 描述在**计数口径**上一致（措辞不同：README 用破折号与「design tokens」，两者都写 three-theme / 40），`PRESET_THEMES.length` = 3、运行时导出 59 / `So*` 40 由 `dist/index.js` 实读确认，`:172`「14 个 `So*Size`」实测 14；`src/index.ts` 首行即 `export {` —— 该文件**没有**头部说明，也就不存在需要同步的数字。工单的 60/42/10 见 10.8 的 scope 复算 |
| 8 | 闸门注释与实测脱钩 | `scripts/check-package.mjs:8-13` 注释重写为实测口径（`.map` 394,304 B / 解包 761,328 B = 51.8%；上限 = 实测 + ~18% 余量），`UNPACKED_LIMIT = 900_000` 与 `:85` 的判据一字未动；该文件不入包（`files: ["dist"]`），改注释不移动任何 shipped 字节 |

### 10.8 README 数字口径的 scope 复算（工单第 7 项的反证）

同一棵树、同一模式，八个口径的实测（`grep -rEo 'PATTERN' <scope> | wc -l`）：

| scope | `color-mix(` | `:where(` |
| --- | --- | --- |
| `src/styles`（README 所述「the stylesheets」） | **57** = 39 + 18 | **4** |
| `dist` 内全部 css | 57 | 4 |
| `src` + `playground` 全部 css | 61 | 4 |
| `dist` + `dist-playground` css | 118 | 8 |
| `src` 全部 css+ts+tsx | 93 | 14 |

即：39 / 18 / 4 在任何口径下都不是 42 / 18 / 10，工单读数无法复现；`src/styles/styles.css` 里 39 处 `color-mix(` **全部**是 `color-mix(in <色域>, var(--so-…))`（`grep -o 'color-mix(in [a-z-]*, *var(--so'` = 39，与总数相等），不存在「把非本包的混色算进来」的问题。结论：README 该行准确，不改；若维护者另有读数，需先给出其 scope 与命令。

### 10.9 未验证（改名轮 + 卫生轮合并，禁止当作已通过）

真机 `getComputedStyle` 读 `--so-*` 内联值；动画在改名后是否真的还在动（CSS 里 keyframes 名不匹配既不报错也不红，需真机 `animationName === 'so-spin'` 且实测位移）；axe 自动扫描与 NVDA/VoiceOver/TalkBack 矩阵；React 18.2 运行时冒烟（`verify:peer` 只编译 `.d.ts`）；Node 18 / 22 矩阵；`npm ci`；GitHub runner 行为；跨键的偏好迁移（键未改故不适用，也确实**没有**迁移路径）；`.github/`、`CHANGELOG.md`、`docs/RENAME-SO-PLAN.md` 三个未跟踪路径是否进入发布提交，取决于维护者。


## 11. `SoTable` 必填收回与 CHANGELOG 入包（2026-12-12 Round 4，追加不覆盖 §0–§10）

用户拍板的两项发布前改动，与改名轮正交：① 把 `SoTableProps.data` 与 `SoTableColumn.key` 从「必填转可选」收回为编译期保证；② `package.json` 的 `files` 纳入 `CHANGELOG.md`。§0–§10 的读数一字未动，本节是本轮唯一的决策与取证记录。

### 11.1 ① 的落点

| 面 | 改法 | 读数 / 口径 |
| --- | --- | --- |
| 类型 | `SoTableProps` / `SoTableColumn` 由 interface 改为 `base & 联合`；联合的两个 helper（`ColumnField`、`RowsSource`）**都不加 `export`** | 导出名不变；`grep -oE '^export (interface\|type) [A-Za-z0-9_]+' src/components/SoTable.tsx` 的新名集合与改前逐字相同，116 类计数不动 |
| 取值 | `function fieldOf(column: ColumnField): string`，体为 `if (column.key !== undefined) return column.key; return column.dataIndex;` | 无 `?? undefined` 垫片；`key?: never` 让 else 分支窄化到 `dataIndex: string`，`fieldOf` 的返回类型里没有 `undefined` |
| 三处判据 | 删掉 `field === undefined`（`toggleSort`）、`field !== undefined`（表头 `canSort`）、`field === undefined ? undefined : …`（单元格取值） | `grep -n 'field === undefined' src/components/SoTable.tsx` = **0**，`field !== undefined` = **0**，`field ?? ` = **0** |
| React key | `key={field ?? \`column-${columnIndex}\`}` → `key={\`column-${columnIndex}\`}`（表头 + 单元格两处） | 键不落 DOM；`grep -n 'key={` src/components/SoTable.tsx` 只有 index 形式 |
| 运行时优先级 | `const rows: readonly T[] = data ?? dataSource ?? NO_ROWS;` 一字未动 | `data` 赢、`dataSource` 不被读；列上 `key` 赢 —— 由 `table-alias.test.tsx` 的 `keeps the canonical …` 两条原断言证明 |
| 未类型化消费者 | 保留 `!field` / `Boolean(field)` 两道真值闸（`string` 上的真值判断，不是 `undefined` 比较） | 见 11.3：两条「故意传错」用例的断言一字未改仍绿 |

`NO_ROWS` 的注释从「两者都不给时的兜底」改写为「未类型化 JavaScript 消费者的兜底」，因为它现在服务的唯一场景就是绕过 `tsc` 的调用方。

末注：`toggleSort` 上方那条 `!field` 注释在本轮改写过一次 —— 初稿写「否则就会读 `row[undefined]`」是错的，单元格路径本来就走 `(row as Record<string, unknown>)[field]`，`field` 为 `undefined` 时取到 `undefined` 再交给 `formatCell` 渲染 `—`，与改前的三元完全等价；现文改为「不要给未类型化消费者提供一个报不出字段名的排序控件」。这次改写不影响运行时代码，只让 `dist/index.js.map` 的 `sourcesContent` 多 4 B（已计入 11.5 链条的 `762,242 → 762,246`）。

### 11.2 反向注入（联合若被放宽必须真红）

注入 = 把两个 helper 退回全可选：`type ColumnField = { key?: string; dataIndex?: string }`、`type RowsSource<T> = { data?: readonly T[]; dataSource?: readonly T[] }`。`npx tsc --noEmit -p tsconfig.json` rc=**2**，五条：

```text
src/components/SoTable.tsx(93,3): error TS2322: Type 'string | undefined' is not assignable to type 'string'.
src/naming-vocabulary.test.tsx(50,5): error TS2578: Unused '@ts-expect-error' directive.
src/naming-vocabulary.test.tsx(56,5): error TS2578: Unused '@ts-expect-error' directive.
src/table-alias.test.tsx(129,5): error TS2578: Unused '@ts-expect-error' directive.
src/table-alias.test.tsx(155,5): error TS2578: Unused '@ts-expect-error' directive.
```

第一条独立证伪「`| undefined` 外泄」：联合一松，`fieldOf` 的显式返回类型就拒绝编译，不需要额外断言。后四条是本轮四把锁的敏感度（TS2578 即门）。还原 `cp $TEMP/so-rename/SoTable.tsx.bak` → `md5sum` = `fb24e4118aa1203e8cfb33d9dfcff925`、`tsc` rc=0。

### 11.3 用例面（不删、不加 cast）

| 位置 | 处置 |
| --- | --- |
| `src/table-alias.test.tsx:126` `does not offer a sort control for a column without any field name` | 保留，改标题下加 `// @ts-expect-error a column must name its field through \`key\` or \`dataIndex\``；断言一字未改 —— 它现在测的是未类型化消费者的运行时行为 |
| `src/table-alias.test.tsx:149` `renders the empty state when neither data nor dataSource is passed` | 同上（`rows must arrive through \`data\` or its alias \`dataSource\``），空态断言原样保留 |
| `src/naming-vocabulary.test.tsx` | 新增 `describe('at-least-one spellings stay required')` 两条编译期锁：`const props: SoTableProps = { columns: [{ key: 'name', title: '名称' }], rowKey: 'id' }` 与 `const column: SoTableColumn = { title: '名称' }`。每条字面量只缺被锁的那一对名字，无旁证错误（沿用该文件 :8 的写法纪律） |
| 套件计数 | 22 files / 215 → 22 files / **217**（+2 条编译锁；运行时用例一条未增未删） |

### 11.4 消费者影响（实测，不外推）

- **相对已发布的 0.1.0 无回归**：`git show HEAD:src/components/UiTable.tsx` 里 `key: string`（:14）与 `data: readonly T[]`（:44）本就是必填，`git show HEAD:README.md` 的 `dataSource` / `dataIndex` 命中 **0**。本轮撤回的是改名轮工作树里「两个名字都不给也能渲染」的口径（原 README:164 与 CHANGELOG 的旧写法），不是 0.1.0 的能力。
- **新的编译期代价（实测）**：`SoTableProps` / `SoTableColumn` 不再是 interface，下游 `interface MyProps extends SoTableProps<Row>` 与 `interface MyColumn extends SoTableColumn<Row>` 都报 **TS2312**（探针 `scripts/probe-table-extends.ts`，`--strict --jsx react-jsx` 一次性命令行编译，读数 2×TS2312 + 2×TS2353；文件读后即删，`ls scripts` 复原为 5 个）。规避写法 `type MyProps = SoTableProps<Row> & { extra?: boolean }` 已写进 CHANGELOG 的 Migration。
- **泛型推断未被联合破坏**：`src/table-alias.test.tsx:29` 的 `<SoTable columns={columns} dataSource={rows} rowKey="id" />`（`rows: AssetRow[]`，`interface` 行模型、无显式实参）仍推断出 `AssetRow`；若退化到默认 `Record<string, unknown>`，interface 行模型会因缺隐式索引签名报 TS2322，`tsc` 实测该文件无错误。
- **仓内既有消费者**：`npm run typecheck`（`src` + 三个配置）rc=0；`playground/src/main.tsx:378` 传的是 `data` ✓；`scripts/verify-peer.mjs` 的消费者写 `SoTable<AssetRow>` + `data` ✓，`npm run verify:peer` 见 11.6。
- **playground 的覆盖缺口（既存）**：`tsconfig.json` 的 `include` 只有 `["src", "vite.config.ts", "vite.playground.config.ts", "vitest.config.ts"]`，`playground/` 从不进 `npm run typecheck`。本轮用等价选项单文件编译 `playground/src/main.tsx`，table 用法 0 错误，但撞到 **1 条与本轮无关的既存错误**：`:276` `SoCheckboxGroup` 的 `onValueChange={setChecked}`，`Dispatch<SetStateAction<string[]>>` 不接受 `SoCheckboxValue[]`（`number` 不在 `string` 里）。本轮未修（不在工单范围），登记为遗留 API-Q / 见 11.7。

### 11.5 ② 打包

`package.json` 只动 `files`：`["dist"]` → `["dist", "CHANGELOG.md"]`；`name` / `version` / `exports` / `peerDependencies` / `scripts` / `publishConfig` 逐字段未动（改前后各测一次 `md5sum package.json` = `1b7827a7edbcecba080e7e1c35158883`，与还原读数一致）。

| 读数 | 改名轮（§10.4） | 本轮末态 |
| --- | --- | --- |
| `files` | `["dist"]` | `["dist", "CHANGELOG.md"]` |
| pack:check 文件数 | 54 | **55** |
| 解包字节 | 761,328 | **785,854** |
| `npm pack` 压缩字节 | 160,181 | **168,580** |
| tarball sha1 | `f0b924b745d90d3c7a23648c77927cc0d1c21996` | **`971f4a76ec551159abe768438fa7041899719f31`** |
| tarball sha256 前 16 | —（§10 未记） | `a4bbca3065a211e5` |
| `tar -tzf` 条目数 / `grep -c CHANGELOG` | 54 / 0 | **55 / 1** |
| `UNPACKED_LIMIT` | 900,000 | **未改**（余量 900,000 / 785,854 = 1.145） |

逐笔归因（命令：`npm pack --dry-run --json` 取 `files[].size` 排序成清单，两种 `files` 配置各跑一次后 `diff`）：

```text
0a1   > CHANGELOG.md      23588
54c55 < package.json      2518  ---  > package.json  2538
```

解包总量的链条，每段之间只动过一类文件：`761,328`（§10.4）→ `762,078` = ① 的类型与注释（+750 B）→ `762,242` = README「Data props」段重写（+164 B）→ `762,246` = ① 的 `toggleSort` 注释再措一次（+4 B，见 11.1 末注）→ `785,854` = ②（`wc -c CHANGELOG.md` = 23,588 本体 + 20 B 的被打包 `package.json` 因 `files` 条目文本变长：2,518 → 2,538）。① 合计 +754 B 未逐文件拆开：`dist/index.js.map` 394,304 → 394,853 B（+549 B，注释与类型都进 `sourcesContent`），余 205 B 在声明文本里（`dist/components/SoTable.d.ts` 末态 3,385 B、`dist/index.js` 205,420 B）。旁证 `unpackedSize` 就是条目和：一次中间态 `tar -tzvf` 逐条求和 779,345 B 与当时的 `unpackedSize` 逐字节相等。

**自指警告**：tarball 的压缩字节与 sha1 **不能**写进 `CHANGELOG.md`（它现在在包内，任何写进去的数字都会改变它自己描述的产物），只记在本节 —— `docs/` 不入包。解包总量是唯一的例外：它等于条目和，因此是不动点，只要后续编辑不改变 `CHANGELOG.md` 的长度，读数就继续成立。本轮该文件的最后三次更正（`779,509 → 785,041 → 785,496 → 785,850 → 785,854`、`1.146 → 1.145`、`§11.7 → §11.6`）全部等长，末态 `md5 f0b250cd2cb0c1016f39e5aa6f1b65bb` / `wc -c = 23,588`，复算 `762,246 + 23,588 + 20 = 785,854` 通过。若后续任何编辑改了长度，必须重跑 `pack:check` 并同步这两个数字。

### 11.6 本轮闸门读数（改前 → 改后）

环境：`node -v` = v24.21.0，`npm -v` = 11.19.0（与 §10.4 同机同版本）。

```bash
npx tsc --noEmit                                        # rc=0 → rc=0（注入态 rc=2 五条，见 11.2）
npx vitest run                                          # 22 files / 215 tests → 22 files / 217 tests，FAIL 0
npm run build                                           # 成功；dist/index.js 205,420 B、.map 394,853 B
ALLOW_DIRTY=1 npm run pack:check -- --skip-registry      # 54 / 761,328 → 55 / 785,854；40 components / 59 exports 不变
npm pack                                                # 160,181 B → 168,580 B
sha1sum soforge-design-0.2.0.tgz                        # f0b924b7… → 971f4a76ec551159abe768438fa7041899719f31
tar -tzf soforge-design-0.2.0.tgz | grep -c CHANGELOG    # 0 → 1
npm run verify:peer                                     # verdict PASS（react=18.2.0 / @types/react=18.3.32 / ts ^5.8.3；baseline 0、consumer usage clean）
```

本轮改的文件：`src/components/SoTable.tsx`、`src/table-alias.test.tsx`、`src/naming-vocabulary.test.tsx`、`README.md`、`CHANGELOG.md`、`package.json`（只 `files` 字段）、`scripts/check-package.mjs`（只体积注释）、`.github/workflows/ci.yml`（只 `npm test` 计数注释：215 → 217）、`docs/RELEASE-GAPS.md`（只追加本节）。探针 `scripts/probe-table-extends.ts` 读后即删，`ls scripts` 末态 5 个脚本；`ALLOW_DIRTY=1` 跳的是洁净门，不是内容门；tarball 测完即 `rm`，仓库内无 `*.tgz` 残留。


### 11.7 未验证 / 遗留

未验证：`playground/` 无 tsconfig，只做了单文件等价编译，`npm run build:playground` 未跑；真机 `<SoTable>` 渲染与 React 18.2 运行时冒烟仍未做（`verify:peer` 只编译类型）；npm registry 页面如何渲染 README 里指向 `CHANGELOG.md` 的相对链接未观察；联合对 `satisfies` / 复杂条件类型的下游影响只在探针的两种写法上验过，未做全量消费者普查。口径指向：`docs/test-report.md` §9.0 记的是更早一次冻结基线（22 files / **214** tests、54 files / **760,888** B、`npm pack` 159,951 B / sha1 `ee96dc07…`）——那是该轮的证据，不覆盖也不被本节替换，但**不要**拿它当当前候选的闸门读数；当前读数只在 11.6。遗留：`playground/src/main.tsx:276` 的 `SoCheckboxGroup` 类型错误（既存，见 11.4）；`CHANGELOG.md` 已进包但仍**未跟踪**，故从当前工作树 `npm publish` 会发出一份不在 git 发布提交里的 changelog —— 已在 CHANGELOG 的 Provenance 段点名，需维护者在发布提交里 `git add CHANGELOG.md`；`docs/RENAME-SO-PLAN.md` 与 `.github/workflows/ci.yml` 仍未跟踪；D-1（storage key 的 `spaceforge-react` 产品 id）继续挂账，本轮不动。

## 12. CI 首跑实测与四处口径漂移（2026-12-12 Round 5，追加不覆盖 §0–§11）

范围：批次 B 的六项工单 —— N1 CI 口径、N7 注释数字、N8 用例标题旧名、N9 存储键锈点、N4 README SSR 片段、可选的 actions 版本升级。本轮允许写的文件：`.github/workflows/ci.yml`、`CHANGELOG.md`、`docs/RELEASE-GAPS.md`、`src/ssr.test.tsx`（仅标题行）、`scripts/check-package.mjs`（仅注释）、`README.md`。`playground/` 与 `package.json` 是批次 A 的写域，本轮一字未动（工作树里它们的改动归那一棒）。

### 12.1 N1：CI 已经跑过，并且成功（本人复现，不是转抄）

命令（公网 API，未鉴权，未回传任何凭据）：

```bash
curl -s "https://api.github.com/repos/iMocking/soforge-design/actions/runs?per_page=5"
curl -s "https://api.github.com/repos/iMocking/soforge-design/actions/runs/48884145483/jobs"
```

| 读数 | 值 |
| --- | --- |
| `total_count` | 1（仓库至今只有这一个 run） |
| run id | 48884145483 |
| name / event | CI / push |
| head_sha | `0db77b4599a7c9f07c282d27913a5b517ee2c60a` = 本机 HEAD = tag `v0.2.0` |
| status / conclusion | completed / **success** |
| 墙钟 | 2026-12-11T21:56:47Z → 21:57:32Z（45 s） |
| job A | 150333289309 `typecheck / test / build / pack (18)`，21:56:50 → 21:57:26（36 s） |
| job B | 150333289905 `typecheck / test / build / pack (22)`，21:56:50 → 21:57:31（41 s） |
| 每 job | steps = 13 且全部 completed/success，`annotations` = 0 |

步骤名逐条（取自 `jobs[].steps[].name`）：Set up job、Run actions/checkout@v4、Run actions/setup-node@v4、Install、Generated tokens are in sync with tokens.css、Typecheck、Test、Build、Package check、Peer contract、Post Run actions/setup-node@v4、Post Run actions/checkout@v4、Complete job。

跟踪状态同时复核：`git ls-files .github/workflows/ci.yml CHANGELOG.md README.md docs/RELEASE-GAPS.md` 四个路径**全部命中**，`git tag --points-at HEAD` = `v0.2.0`，`git rev-parse HEAD` = 上面那个 sha。注册表侧：`npm view soforge-design versions --json` = `["0.0.0-stage","0.1.0","0.2.0"]`，`dist-tags` = `{"latest":"0.2.0"}`。

判定：**「该 workflow 从未执行」作废**；工单点名的 `npm ci` 与 node 18/22 矩阵两条「未验证」同时作废——它们正是这次跑绿的内容。仍未取证的是 runner 内部细节（取日志需要鉴权，本轮不做）：Node/npm 小版本、`npm ci` 耗时与缓存命中、`Test` 步骤实际报出的用例数。

### 12.2 就地更正清单（原文保留 + 本行标注）

| 位置 | 原口径 | 本轮处置 | 判据 |
| --- | --- | --- | --- |
| `docs/RELEASE-GAPS.md` §10.7 表第 6 行 | 该文件仍未跟踪，故 CI 事实上不可能跑过 | 原文后追加「本行于 Round 5（12.1）实测更正」标注 | 12.1 的 `git ls-files` 与 run 读数 |
| `docs/RELEASE-GAPS.md` §10.6 的两处（D2 决策段与「本轮推翻的工单预设」①） | 存储键定义点写作 `src/theme.tsx:35` | 同处追加更正标注 | 见 12.5 |
| `CHANGELOG.md` 0.2.0 Provenance 段 | 「the workflow has never been executed」 | 保留原句，紧接一段带 run id / 时长 / 2 jobs / 步骤清单的更正，并把「Treat the first green run as the actual verification」指到该 run | 见 12.1 |
| `.github/workflows/ci.yml:4` 头注释 | `STATUS: never executed` | 改写为实测状态段（内联 API 命令与读数），`NOT verified` 清单只保留仍然成立的四条 | 该文件本轮改动 0 条非注释行 |

本轮自己的编辑又移动了两处旧锚点的行号，一并登记以免下次误读：`ci.yml` 手跑清单里的 `npm test` 行由 `:9` → **`:24`**；`scripts/check-package.mjs` 的体积注释块由 `:8-13` → **`:8-19`**，`const UNPACKED_LIMIT = 900_000;` 现在 **`:20`**。§10.7 第 6 行的 `ci.yml:9` 与第 8 行的 `check-package.mjs:8-13` 请按此理解（历史结论不变）。

### 12.3 N7：注释数字漂移（两个数各差 4 B）

`scripts/check-package.mjs` 旧注释写 `394,849 B of 785,850 B`。实测：

```bash
wc -c dist/index.js.map                            # 394853
npm view soforge-design@0.2.0 dist.unpackedSize     # 785854
npm view soforge-design@0.2.0 dist.shasum           # 971f4a76ec551159abe768438fa7041899719f31
```

差值恰好 4 B，且可归因：§11.1 末注记录的那次 `toggleSort` 注释再措使 `src/components/SoTable.tsx` +4 B，它进 `dist/index.js.map` 的 `sourcesContent`，解包总量随之 +4 —— 注释是在那次之前写的，改完没回头同步。已按实测改写注释：50.2%、`900,000 / 785,854 = 1.145`、发布产物占上限 87.3%、余 114,146 B。**`UNPACKED_LIMIT` 的值一字未动**（`grep -n "900_000" scripts/check-package.mjs` = `:20` 定义、`:96`/`:98` 判据）。注释里另加了一条**锚点声明**：这些数字锚在已发布的 v0.2.0（commit 0db77b4），不再自称「当前工作树」——因为 `README.md`、`CHANGELOG.md`、`package.json` 都入包，任何文档或脚本行都会移动工作树读数（本轮就移动了，见 12.8）。

### 12.4 N8：用例标题残留旧名

`src/ssr.test.tsx:157` 标题由 `smoke-covers every exported Ui component` 改为 `smoke-covers every exported So component`；断言体一字未动（`/^So[A-Z]/` 过滤 + `covered.size === 40`）。

```bash
grep -rn "exported Ui" src              # 0 命中（工单判据）
grep -rEn "\bUi[A-Z]" src README.md     # 0 命中（代码 + README 口径）
npx vitest run src/ssr.test.tsx         # 1 file / 45 tests passed，rc=0
```

### 12.5 N9：存储键锈点与计数

`src/theme.tsx:35-39` 是决策注释，常量定义在 **`:40`**：`const THEME_STORAGE_KEY = 'spaceforge-react-ui-theme';`。计数复核 `git grep -c spaceforge-react-ui-theme -- src` = `custom-theme.test.tsx` 2 + `theme.test.tsx` 6 + `theme.tsx` 1 = **9**，与工单一致。**键值本身未改**（D2 决策不变，D-1 的两版迁移流程继续挂账）。

### 12.6 N4：README SSR 片段（逐字抽取实跑）

导出面确认：`src/index.ts:4` 一行 `export { createTheme, getPresetVars, resolveThemeVars, PRESET_THEMES } from './theme-config.js';`，签名在 `src/theme-config.ts:117`（`getPresetVars(theme, mode?)`）、`:140`（`resolveThemeVars(input, mode?)`）、`:28`（`export type SoRawTokens = Record<string, string>`）。片段只用既有导出，**未新增任何运行时 API**。

验证方式（脚本 `C:/Users/jsong/AppData/Local/Temp/so-ci-probe`）：从 `README.md` 的 `## SSR` 节按围栏抽出该 `tsx` 代码块，只在副本尾部追加 `console.log`，并把 specifier `soforge-design` 换成 `./dist/index.js`（`package.json:exports` 指向的同一发布入口），以仓库根为 cwd 执行 `npx esbuild --loader:.tsx=tsx --jsx=automatic` 转译后 `node --input-type=module` 运行：

```text
keys 51 customKeys 7
hasPrimary true
buttonClass <button type="button" class="so-button so-button--primary so-button--default"
buttonText true
```

判据成立：`renderToString` 产物含 `--so-color-primary:` ✓。另在临时消费者目录（其 `node_modules/soforge-design` 指向仓库根）对同一段代码跑 `npx tsc --noEmit --strict --jsx react-jsx --module ESNext --moduleResolution Bundler --skipLibCheck ssr.tsx`，rc=0 —— `style={vars}` 在 React 19 类型下不需要 cast，故片段照原样贴出。README 里那行 class 注释按实跑输出写了第三个类名（初稿漏写，已补并复跑）。

### 12.7 第 6 项（可选）：不做，理由已落到文件里

`actions/checkout@v4` / `actions/setup-node@v4` **保持 v4**。本轮 N1 的价值就是「这份文件被证明跑绿过」，而在同一提交里把 ref 换成 v5 会让该断言落到从未执行过的内容上（成功 run 的步骤名里可见 `Run actions/checkout@v4`）。理由写在 `ci.yml:34-36`；要升级请独立提交，并接受升级后第一次 run 才是 v5 的首跑。

### 12.8 本轮闸门读数

| 命令 | 结果 |
| --- | --- |
| `npx tsc --noEmit -p tsconfig.json` | rc=0 → rc=0 |
| `npx vitest run` | 22 files / **217** tests，rc=0（用例数未动，本轮不新增测试） |
| `npx vitest run src/ssr.test.tsx` | 1 file / 45 tests，rc=0 |
| `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` | rc=0：**55 files / 789,172 B unpacked / 40 components / 59 runtime exports** |
| `wc -c README.md` | 18,985 → **20,455**（+1,470） |
| `wc -c CHANGELOG.md` | 23,588 → **25,364**（+1,776） |

工作树解包总量的逐笔归因：`789,172 = 785,926 + 1,470 + 1,776`。其中 785,926 是批次 A 在同一工作树上的读数（packed `package.json` 因多一行 `typecheck:playground` 由 2,538 → 2,610），`+1,470` 是 README 的 SSR 节，`+1,776` 是 CHANGELOG 的 CI 更正段（含它对自己长度变化的说明，不含新的自指数字——压缩字节与 sha1 依旧只写在本节）。上限未动，余量收窄：900,000 / 789,172 = **1.140**，占 **87.7%**，余 **110,828 B**；文档面继续加内容前先看这道门。已发布的 v0.2.0 不受影响：注册表 `dist.unpackedSize` = 785,854、`dist.shasum` = 971f4a76…，即 §11.5 的记录值。本轮**未**跑 `npm run build`（并发约束），`dist/` 仍是 v0.2.0 产物，所以 `dist/index.js.map` = 394,853 B 也是发布态读数；仓库内无 `*.tgz` 残留。

### 12.9 未验证 / 遗留

- `ci.yml` 的 YAML 未被解析验证：本机 node_modules 里既无 `yaml` 也无 `js-yaml`（探测输出 `NO_YAML_PARSER`）。替代证据是「本轮对该文件的改动 0 条非注释行」（`git diff -- .github/workflows/ci.yml` 过滤掉 `#` 开头的增删后为空），但那只排除结构破坏，不能证明文件可解析，仍需下一次 push 由 Actions 判定。
- 本轮改动之后**没有新的 run**：新 STATUS 段描述的是 0.2.0 那次成功，新文件内容本身尚未被 CI 执行过。
- runner 侧细节未取证（日志需鉴权，凭据不经本轮）：Node/npm 小版本、`npm ci` 耗时与缓存命中、`Test` 步骤用例数。
- README SSR 片段只在 Node v24.21.0 + React 19（本机 devDeps）实跑；React 18.2 下 `react-dom/server` 与自定义属性写出行为未跑，本轮也未跑 `npm run verify:peer`。
- 并发状态如实登记：工作树仍含批次 A 未提交改动（`package.json` 的 `typecheck:playground` 行、`playground/src/main.tsx` 的两行、未跟踪的 `playground/tsconfig.json`）。因此 §11.7 里「`playground/` 无 tsconfig」与「`main.tsx:276` 类型错误既存」两条口径在那一棒提交后即以提交为准，本轮**不替它改判**，也不引用它未经提交的读数作发布结论。
- 遗留债务未动：D-1 存储键里的 `spaceforge-react` 产品 id（两版流程）、`docs/test-report.md` §9.0 的更早冻结基线（指向见 §11.7 末）。

## 13. 把 `typecheck:playground` 接进发布链与 CI（2026-12-12 Round 6 / 0.2.1 批次 C，追加不覆盖 §0–§12）

范围：工单六项 —— 1 `prepublishOnly` 接线、2 CI 新步骤与 STATUS 诚实口径、3 CHANGELOG 与本台账同步 + 本节、4 接线灵敏度、5 可选 `role="group"`、6 包体副作用。写域：`package.json`（仅 scripts 段）、`.github/workflows/ci.yml`、`CHANGELOG.md`、`docs/RELEASE-GAPS.md`、`playground/src/main.tsx`（仅第 5 项）。**`README.md` 与 `docs/test-report.md` 一字未动**（并发写域，见 13.5 的待办登记）。

### 13.1 工单现状复核（全部自己跑）

| 工单断言 | 实测 | 结论 |
| --- | --- | --- |
| HEAD = `0db77b4` | `git log --oneline -1` = `0db77b4`，`git tag --points-at HEAD` = `v0.2.0` | 成立 |
| 工作树 9 处未提交 | `git status --porcelain` = 8 个 `M` + 1 个 `??`（`playground/tsconfig.json`） | 成立 |
| `package.json` md5 | 改前 `110ecc9c434aeca37a7ffa1641b40f9f` | 成立 |
| `prepublishOnly` 无 playground 门 | `package.json:67` 原文 = `npm run typecheck && npm test && npm run build && npm run pack:check` | 成立 |
| 恢复基准 md5 | `playground/src/main.tsx` = `0d182327e9aa5bb9961226fbe2c0fc97` | 成立，且 13.3 用它验恢复 |
| ci.yml 相对 HEAD 30+/14-、0 条非注释行 | `git diff --numstat` = `30 14`；筛掉 `#` 开头增删后计数 0 | 成立 |
| registry latest = 0.2.0 / shasum | `npm view soforge-design dist-tags` = `{"latest":"0.2.0"}`；`npm view soforge-design@0.2.0 dist.shasum` = `971f4a76ec551159abe768438fa7041899719f31` | 成立 |

一处补记：工单说「上一棒新建的门」——`typecheck:playground` 脚本本身也仍未提交（批次 A 的 `package.json` 行），所以本轮是在**未提交的工作树**上接线，链的最终形态以维护者的提交为准。

### 13.2 接线内容

`package.json:67`（只这一行，`version` 仍 `0.2.0`，脚本无增删）：

```text
"prepublishOnly": "npm run typecheck && npm run typecheck:playground && npm test && npm run build && npm run pack:check"
```

`.github/workflows/ci.yml:99-104`：新步骤 `Typecheck playground`（`run: npm run typecheck:playground`）落在 `Typecheck`（`:96-97`）之后、`Test`（`:106`）之前，使 playground 失败在耗时最长的 `Build`/`Package check` 之前退出。该文件本轮对 HEAD 的净变化是 `41+/14-`，其中**非注释行只有 2 行**（就是新步骤的 `name` 与 `run`，加 1 个空行）——即除这一步外，本轮没有改动任何 CI 行为，判据、矩阵、action ref 均未动。

STATUS 段同步（工单第 2 项要求，也是本轮最容易写歪的地方）：

- 首行由 `STATUS: green on GitHub Actions.` 改为 **`green … for the step list that existed at run 48884145483, which is no longer this file`**。
- 「STILL unclaimed」的最后一条从「该步骤尚未加入」改写为：新步骤与 `prepublishOnly` 的变更**没有任何 run 执行过**，绿 run 证明的是旧步骤表；本地证据（13.3）与「不要把 48884145483 当这一步的证据」一起写明。
- 步骤清单（`:14-17`）保持原样，因为它逐字描述的是那次 run；它现在读起来与文件内容不同，正是由上面两条注记说明——这比篡改历史清单更符合追加不覆盖。

### 13.3 接线灵敏度（注入 → 链停 → 恢复验 md5）

注入：把 `playground/src/main.tsx:125` 退回 `useState(['notify'])`（Edit 工具，不用 perl，见 Windows 坑）。

```text
npm run typecheck                 rc=0        # 库门对这个回归全盲（playground 不在根 include）
npm run typecheck:playground      rc=2
  playground/src/main.tsx(68,15): error TS6196: 'SoCheckboxValue' is declared but never used.
  playground/src/main.tsx(276,19): error TS2322: Type 'Dispatch<SetStateAction<string[]>>' is not
  assignable to type '(value: SoCheckboxValue[]) => void'.
npm run typecheck && npm run typecheck:playground && echo REACHED_TEST_STEP   → 无输出
```

组合命令没有打印 `REACHED_TEST_STEP` ⇒ `&&` 链在第二个红处短路，`npm test`/`npm run build`/`npm run pack:check` 不会执行，这正是「接进发布链」的含义：注入态 md5 = `010ca0911e7e858f116c0172d9bc95b1`。恢复后 md5 = **`0d182327e9aa5bb9961226fbe2c0fc97`**，与工单基准逐字符相同，两门 rc=0、`npx vitest run` = 22 files / 217 tests。注意这条链式证明是**同形复现**：`prepublishOnly` 里的实际串更长，但 npm 对 `&&` 的短路语义一致，且我没有真跑 `prepublishOnly`（它会执行 `npm run build`，与并发棒争写 `dist/`）。

### 13.4 可选第 5 项：`role="group"`

依赖核查：`grep -rn "playground__theme-switch"` 全仓（排除 node_modules）命中 11 行 = `main.tsx:156` 一处 + `playground.css` 十处（`:59 :69 :82 :83 :88 :93 :447 :459 :463`），**全部是类选择器**（`.playground__theme-switch …`），没有任何元素类型选择器或 `[role]` 依赖，也没有测试引用该类名。故加 `role="group"` 是 CSS 与语义中性改动，使 `aria-label="主题选择"` 真正进入无障碍树（无 role 的 `div` 上的 `aria-label` 会被读屏忽略）。

复跑：`npm run typecheck:playground` rc=0；`npm run build:playground` rc=0，1635 modules，产物 JS 哈希由 `index-DsxtBMKV.js`（399.06 kB）变 `index-6oE6M-BL.js`（399.07 kB），CSS 哈希 `index-BjAg5Au5.css` 未变（74.46 kB）—— 与「只多一个 DOM 属性」的预期一致；测完 `rm -rf dist-playground`。该改动使 `main.tsx` md5 变为 `52e6203c066f766858eb5a6754de4e44`（13.3 的基准只适用于接线验证那一刻，见该节）。

### 13.5 文档同步与遗留待办

已同步：`CHANGELOG.md` 在 0.2.0 Provenance 的 CI 更正段之后新增 **Round 6 段**（明确「那份步骤清单是 run 执行的、不是文件今天的」，并给出新链文、本地灵敏度读数、以及「下一次绿 run 才算这一步的验证」）；本台账 §13。历史节正文一律未改：`awk`/逐行比对确认 §1–§12 内容不变，本轮只在文件末尾追加。

**需要别人改的（本轮受写域限制未动）**：

1. `README.md:293` 写 `prepublishOnly` = "typecheck, tests, build and `pack:check`" —— 接线后该枚举**不完整**，应补 playground 门。README 属并发棒写域，本轮只登记。
2. `README.md:284` 的手跑清单只列 `npm run typecheck`，未列 `npm run typecheck:playground`；同一节（`## Development`）宜同步。
3. 历史锚点漂移：§2 与 §7 里写的 `package.json:50` / `package.json:65` 指 `prepublishOnly`，现位于 **`:67`** 且链文已扩；`docs/RELEASE-GAPS.md:650` 那句「README:219 措辞与链一致」在 README 同步之前不再等价（README 行号也已漂到 `:293`）。这些是历史结论，按追加不覆盖保留，本节即为更正登记。
4. 批次 B 建议过的「`typecheck:playground` 落地后在 CI 加同名步骤」已由本轮完成；剩下的接线建议是给 `docs/test-report.md` 的门清单同步（该文件本轮禁写）。

### 13.6 包体副作用（工单第 6 项）

`package.json` 在包内，本轮那 32 字节（`npm run typecheck:playground && `）会进 tarball：

| 读数 | 改前 | 改后 |
| --- | --- | --- |
| packed `package.json` | 2,610 B | **2,642 B**（+32） |
| `wc -c CHANGELOG.md` | 25,364 B | **26,252 B**（+888） |
| `wc -c README.md` | 20,455 B | 20,455 B（未动） |
| `npm pack --dry-run` 条目数 | 55 | 55 |
| `unpackedSize` | 789,172 B | **790,092 B** |
| `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` | rc=0 | rc=0：**55 files / 790,092 B / 40 components / 59 runtime exports** |

`790,092 = 789,172 + 32 + 888` 逐笔可归因，无未知残差。上限 `UNPACKED_LIMIT = 900_000` 未动，占 **87.8%**、余 **109,908 B**、余量比 **1.139**。仓库内无 `*.tgz` 残留；本轮未跑 `npm run build`，`dist/` 仍是 v0.2.0 产物。

**口径声明**：`785,854 B` / sha1 `971f4a76ec551159abe768438fa7041899719f31` 是**已发布 v0.2.0 的历史台账**（注册表 `npm view soforge-design@0.2.0 dist.unpackedSize` 仍返回 785854，可当场复核），不得当作当前工作树读数；当前候选（版本串仍是 `0.2.0`）的解包读数是 **790,092 B**，其压缩字节与 sha1 依 §11.5 的自指规则只写在本节、不写进 `CHANGELOG.md`。发布 0.2.1 前必须重跑 `pack:check` 并重记这两个数字。

### 13.7 未验证 / 遗留

- **新步骤与新链没有任何 CI 证据**：`48884145483` 只证明变更前那张表；本轮之后仍无新 run（`actions/runs?per_page=5` 的 `total_count` 复算仍为 1）。证据要等 0.2.1 push 后的那次 run。
- 未跑 `npm run build`（并发约束）⇒ `prepublishOnly` 整条链从未被端到端执行过一次，本轮只证明了它的**短路语义**；也没有真跑 `npm run prepublishOnly`。
- `ci.yml` 的 YAML 可解析性仍未验（本机无 `yaml`/`js-yaml`）；替代证据仍是「本轮非注释行只增加了新步骤那 2 行」，但这不能证明文件能被解析，需下一次 push 判定。
- Node 18 / 22 上 `npm run typecheck:playground` 的行为未测（本机只有 Node v24.21.0）；`playground/tsconfig.json` 尚未跟踪，若维护者提交时漏掉它，CI 新步骤会以 `error TS5058: Cannot find configuration file` 直接红。
- `role="group"` 未做读屏实测（NVDA/VoiceOver），只有语义与 CSS 依赖分析；playground 的无障碍矩阵（焦点环、对比度）本轮全面未测。
- 并发状态：`package.json` 的 `typecheck:playground` 行与 `playground/tsconfig.json` 仍来自批次 A 的未提交改动；README 的链描述待办见 13.5 第 1 条。

## 14. 0.2.1 收口：文案精度更正与终读数（2026-12-12 Round 7 / 批次 E，追加不覆盖 §0–§13）

范围：工单六项 —— 1 `ci.yml` 的 `0 annotations` 不可复核口径、2 `prepublishOnly` 的错误归因、3 `--skip-registry` 的因果错位、4 `check-package.mjs` 注释只锚 v0.2.0、5 本节、6 `docs/test-report.md` 门清单缺 `typecheck:playground`。写域：`.github/workflows/ci.yml`（仅注释）、`scripts/check-package.mjs`（仅注释）、`docs/RELEASE-GAPS.md`、`docs/test-report.md`。**`package.json` / `README.md` / `CHANGELOG.md` / `src/**` / `playground/**` 一字未动**，三件 md5 与开工基线逐字符相同（14.1 末行）。

### 14.1 基线复现（Leader 给的数字我自己跑）

| 工单断言 | 实测 | 结论 |
| --- | --- | --- |
| HEAD `0db77b4`、工作树 10 处 | `git log --oneline -1` = `0db77b4`；`git status --porcelain` 行数 = 10（9 `M` + `?? playground/tsconfig.json`） | 成立 |
| 三门 | `npm run typecheck` rc=0；`npm run typecheck:playground` rc=0；`npx vitest run` = **22 files / 217 tests** | 成立 |
| `pack:check -- --skip-registry` | `soforge-design-0.2.1.tgz, 55 files, 799333 B unpacked, 40 components, 59 runtime exports`，rc=0 | 成立 |
| 带注册表腿 | `Registry check: soforge-design@0.2.1 is not published yet.` + 同一行 Package check，rc=0 | 成立 |
| `CHANGELOG.md:96` 字面量 | `grep -n 799333 CHANGELOG.md` → `96:ALLOW_DIRTY=1 npm run pack:check -- --skip-registry # 0.2.1.tgz: 799333 B unpacked…` | 成立（行号 96 亦吻合） |
| 基线 md5 | `package.json 17e68b6339e5bc528d728de8e1374078`、`CHANGELOG.md b5b49c1d497020f28d2ba12f5628f0e9`、`README.md e192a4b270419f69cd85457fdce6fad8` | 成立，且收尾复测仍相同 |

**更正我自己 D 棒回报里的一句话**：「不带 `--skip-registry` 的默认门也过了」不成立。实测 `npm run pack:check`（**不带** `ALLOW_DIRTY`）在当前脏树 rc=**1**，栈顶 `Error: working tree is not clean — publish ships what is here, not what is committed:`，抛出行开工时为 `scripts/check-package.mjs:42:11`，本轮注释扩行后为 **`:54:11`**（同一语句，见 14.6）。当时我跑的两次「默认腿」其实都带了 `ALLOW_DIRTY=1`，绿的是注册表探测、不是清洁度闸门。

### 14.2 四项文案更正

**14.2.1 `ci.yml:13` 的 `0 annotations`** —— 评审口径复现：`curl -s …/actions/runs/48884145483/annotations` 与 `…/check-suites` 在未鉴权下都返回 `{"message":"Not Found","status":"404"}`，所以「0 annotations」从来不是可复核读数（404 ≠ 0 条）。同块 `…/jobs` 端点是可复核的：本轮重跑解析得 job `150333289309` 与 `150333289905` 各 `steps=13`、逐步 `conclusion=success`、`conclusion=success`。注释已改为「13 步逐条 success（取自 jobs 端点）+ annotations 未记，因该端点需 token」，删掉了那个不可复核的数字。

**14.2.2 `ci.yml:37-38` 的「两者都是 run 之后新增」** —— 不属实，已按实测拆成两条：(a) `git show HEAD:package.json:66` 里 `prepublishOnly` **本来就有四条腿**（`npm run typecheck && npm test && npm run build && npm run pack:check`），本批只在第 2 位**插入** `npm run typecheck:playground`（`git diff HEAD -- package.json` 只多那一处），「链是新造的」是错的；(b) `prepublishOnly` **不在 CI 步骤表里**——CI 是逐个脚本各一步，整条 `&&` 链只在 `npm publish` 时执行，所以「no run has executed the chain」这句本身语义错位。新表述：步骤无 run ✓ 成立；链从未被 publish 执行 ✓ 成立；局部证明只有 §13.3 的同形短路。

**14.2.3 `ci.yml:112` 的「`0.1.0` is published」** —— 现状是 latest=0.2.0、本树 version=0.2.1 未发布，理由与版本对不上。已改为真实因果：manifest 版本若已在注册表可解析，`check-package.mjs:217` 抛 `… already exists on the registry (<version>) — bump the version`，这对「发布之后的发布提交本身」以及任何仍携带已发布版本的 push 成立；并用当场读数注明今天的状态：不带 `--skip-registry` 时打印 `Registry check: soforge-design@0.2.1 is not published yet.`（rc=0，见 14.1 第四行）——即该 flag 今天不是让 CI 变绿的原因，而是防止版本腿在发布后误红的解耦。其余审计（文件清单、导出目标、上限、运行时导出契约、组件数）两种走法都跑。

**14.2.4 `check-package.mjs` 的上限注释**（工单写作 `:6-16`，开工实测该块位于 **`:8-18`**）—— 原来只锚 v0.2.0，读者拿 `npm view soforge-design dist.unpackedSize`（不带版本 = latest）会核对不上。现改为「规则 + 带版本号的读数清单」：规则段说明三个入包文档会让工作树读数每次编辑都变、且 `latest` 不等于本检出，一律带版本号；清单段 v0.2.0（已发布，2026-12-11，tag/commit + 注册表读数）与 0.2.1 候选（2026-12-12，未提交、未发布）各成一块并写明状态。**`UNPACKED_LIMIT` 的值仍是 `900_000`（`:32`），判定语句 `:110` 未动**；本轮对该文件的 32 行改动全部是注释（14.6 的探针证据）。

### 14.3 终读数与指纹（权威登记处）

`ALLOW_DIRTY=1 npm run pack:check -- --skip-registry`（收尾复跑，与开工逐字相同）：

```text
Package check passed: soforge-design-0.2.1.tgz, 55 files, 799333 B unpacked, 40 components, 59 runtime exports.
```

独立第二条路径 `npm pack --dry-run --json`（同一棵树）：`entryCount=55`、`unpackedSize=799333`、`size=173591`、`shasum=4d1f4034fd6768f3b4cc1eb7ae96f55e641a9af1`。两路径的条目数与解包总字节一致，压缩字节与 sha1 只在本节记录、不进 `CHANGELOG.md`（自指规则）。

已发布 v0.2.0 实物锚点（`curl` 下载注册表 tarball 后本地核对，非引用他轮）：55 项 / 785,854 B 解包 / 168,580 B 压缩 / sha1 `971f4a76ec551159abe768438fa7041899719f31`；其中 `dist/index.js.map` 394,853 B、`CHANGELOG.md` 23,588 B、`README.md` 18,985 B、`package.json` 2,538 B。

**逐笔归因，零残差**：`785,854 + 104 (package.json：批次 A +72 / 批次 C +32) + 1,597 (README) + 11,778 (CHANGELOG) = 799,333` ✓。上限口径：`900_000` 未动，候选占 88.8%、余 **100,667 B**、比值 900,000 / 799,333 = **1.126**。

### 14.4 「0.2.1 无运行时变更」：从预期升级为实测

D 棒登记的版本语义提示是推断（`src/` 唯一改动是用例标题 `src/ssr.test.tsx:157`）。本轮把它做实：把注册表的 v0.2.0 tarball 解到 `%TEMP%\sorelease\ext\`，对本地 `dist/` 逐文件 `sha256sum` 比对 —— **identical=51、differing=0**（`dist/` 共 51 个文件，占 55 项里的 51 项）。另用条目清单 diff 确认两份包只有 `README.md`、`CHANGELOG.md`、`package.json` 三行不同、`dist/` 零差异。⇒ 当前树产出的 `dist/**` 与已发布 0.2.0 逐字节相同；发布提交重跑 `npm run build` 时预期复现同一指纹，若不同即说明有未登记的源码改动。

注意边界：`dist/` 是并发棒 14:15 的重建产物（本轮我没有跑 `npm run build`，也不碰 `src/**`），上面证的是「当时树内产物的指纹」，不是「发布提交重跑的保证」；`verify:peer` 本轮仍未跑。

### 14.5 §13.4 计数更正（自指污染）

§13.4 写「`grep -rn "playground__theme-switch"` 全仓命中 11 行 = `main.tsx` 一处 + `playground.css` 十处」。实测命令：

```text
grep -rn "playground__theme-switch" . --exclude-dir=node_modules --exclude-dir=.git | awk -F: '{print $1}' | sort | uniq -c
      1 ./docs/RELEASE-GAPS.md
      1 ./playground/src/main.tsx
      9 ./playground/src/playground.css
```

代码内真实计数是 **10**（`main.tsx` 1 + `playground.css` 9：`:59 :69 :82 :83 :88 :93 :447 :459 :463`，全是类选择器，无元素选择器、无 `[role]` 依赖、无测试引用）。第 11 命中是 §13.4 那句登记自己 —— 计数句包含被计数标记，属自指污染。结论（`role="group"` 是 CSS 中性改动）不受影响；按追加不覆盖，§13.4 原文保留，本行为更正登记。

### 14.6 本轮自身的编辑证据

**ci.yml**：`diff --old-line-format='- %L' --new-line-format='+ %L' --unchanged-line-format=` 相对开工快照 35 行改动，**非注释行 = 0**（全部命中 `#`）；步骤表、矩阵、action ref、`run:` 命令逐行未变 ⇒ 本轮没有改动任何 CI 行为。

**check-package.mjs**：同一探针 32 行改动，**非注释行 = 0**；`UNPACKED_LIMIT = 900_000` 值未变。上限注释块从 11 行扩到 23 行（+12），文件 221 → 233 行 ⇒ **该文件所有旧行号锚点统一 +12**：

| 锚点 | 开工 | 现在 | 被谁引用 |
| --- | --- | --- | --- |
| `UNPACKED_LIMIT = 900_000` | `:20` | `:32` | `docs/RENAME-SO-PLAN.md:176` 写 `:85-89` + `:9`（同批 +12） |
| git-clean 抛出 | `:42` | `:54` | 本台账 §14.1；旧引用 `:42` 现指同一语句 |
| `runtimeExports` 名单 | `:103` | `:115` | `docs/RENAME-SO-PLAN.md:67/154/172` 写 `:92-152` |
| 注册表「already exists」抛出 | `:205` | `:217` | `ci.yml:122`（本轮已改成 `:217`） |
| 上限判定 | `:98` | `:110` | — |
| 组件数断言 | `:186` | `:198` | — |

`docs/RENAME-SO-PLAN.md` 不在本轮写域，故只登记不改动 —— 它引用的 `:9` / `:85-89` / `:92-152` / `:154-162` 需由该文件所有者按 +12 校正。

### 14.7 CHANGELOG 结构变更（D 棒，本轮补登记）

- 本批内容已独立成 **`## 0.2.1`**（现位于 `CHANGELOG.md:7`，`## 0.2.0` 下移到 `:114`），按 Added / Fixed / Docs / Provenance and tracking state (0.2.1) 归类。
- 原写在 0.2.0 节内的「Round 6」叙述**整段迁移**到该节，原位留 `〔Relocated 2026-12-12, 0.2.1 version-surface round〕` 指路段；历史文字未删（§13 仍是原始台账）。
- 同节的 tracking-state 追加 `〔Corrected … re-measured〕`：`CHANGELOG.md`、`.github/workflows/ci.yml`、`docs/RENAME-SO-PLAN.md` 已在 `0db77b4` 被跟踪（`git ls-tree --name-only HEAD` / `git ls-files docs` = 3 文件），故「never executed 由文件缺席保证」作废；今日唯一 `??` 仍是 `playground/tsconfig.json`。
- `CHANGELOG.md` 里 `799333 B` 是自指字面量。收尾要求给了两条路（重做等长定点 vs 改指路），本轮选**第三条：不碰 `CHANGELOG.md`** —— 它的 md5 是发布提交基准的一部分，且 14.1 已证明该字面量仍与实测逐位吻合；本节即为权威读数登记处，后续若有人再编辑 CHANGELOG，必须重跑并等长校正 `:96`。

### 14.8 未验证 / 遗留

- `Typecheck playground` 步骤与五腿 `prepublishOnly` **仍无任何 run 证据**；`annotations` 计数需 token 才能取证；`ci.yml` 的 YAML 可解析性本机未验（无解析器）。
- 未跑 `npm run build` / `verify:peer`（并发写域约束）；`dist/` 等价性证据见 14.4 的边界说明。
- `playground/tsconfig.json` 仍未跟踪：发布提交漏掉它，CI 新步骤即 `error TS5058`。
- 注册表面：`latest` = 0.2.0、0.2.1 未发布；本轮无 git 写操作、无 publish/deprecate；临时件全在 `%TEMP%\sorelease\`（`v020.tgz`、`ext/`、开工快照、diff 探针），仓内无残留。〔Superseded 2026-12-13 §15：本句写作时为真，`v0.3.0` 发布后 `latest` 已不是 0.2.0；0.2.1 依旧未发布且按设计跳过。〕

---

## 15. 0.3.0 发布收口：注册表对账 + 消费探针 + 被发布证伪的现在时句（2026-12-13 Round 9，追加不覆盖 §0–§14）

### 15.1 发布事实（匿名 curl packument，不用 `npm view`）

| 项 | 值 | 取证方式 |
|---|---|---|
| `dist-tags.latest` | `0.3.0` | `GET https://registry.npmjs.org/soforge-design` |
| `versions` | `0.0.0-stage, 0.1.0, 0.2.0, 0.3.0` | 同上（0.2.1 缺席 = 设计如此） |
| `dist.shasum` | `48b053c518a2d6fcada0f895ca8824790b98c92c` | 与本地 `npm pack --dry-run --json` 同值 |
| `dist.integrity` | `sha512-u+F8WOWZP4Cq/VeLr+lAesv7HMj7A4Jtb…` | 同上 |
| `dist.fileCount` / `dist.unpackedSize` | 159 / 735,275 B | 与 `pack:check` 终读数一致 |
| `gitHead` | `d150bbc` | 发布提交本身 |
| `maintainers` / 工具链 | `yoosour` / npm 11.19.0 · node 24.21.0 | packument |
| 标签 | `v0.3.0` → tag object `ac89b6e7…` → commit `d150bbc`，已推 `origin` | `git ls-remote --tags origin 'refs/tags/v0.3.0^{}'` |

载荷等价性的**最强一条**不是元数据比对：`curl -o registry-0.3.0.tgz` 后 `cmp` 与本地 19:02 抓取的 `/d/tmp/soforge-design-0.3.0.tgz`（190,275 B）**逐字节相同**。⇒ 上传的就是我核过的那份包，无需依赖「shasum 会因 tar mtime 漂移」的宽大口径（本轮实测未漂移）。

### 15.2 从注册表实装的消费探针（`D:/tmp/pub-check-030/`，不含任何仓库路径）

`npm i soforge-design@0.3.0` → added 11 packages（peer `react@19.3.1` 自动装）。入包面只有 `CHANGELOG.md LICENSE README.md dist package.json`，无杂物。读数：根导出 **68**、`^So[A-Z]` 值导出 **41**（40 组件 + `SoIconProvider`，与 §14 已登记的口径一致）；`dist/styles.css` = 3,599 行 / md5 `c7a09014…`（== `src/styles/styles.css` 终态）、`dist/tokens.css` md5 `8d06efc3…`；`dist/components/*.js` 与 `*.d.ts` 各 **39**；`soforge-design/components/button` 解析到 `{ SoButton }`、`soforge-design/tokens` 解析到 `{ PRESET_TOKENS }`；`enUS` 与 `zhCN` 各 **63** 键；`useSoField` / `resolvePlacement` / `setIconRegistry` 均为 `function`；`package.json` 的 `exports` 有 44 个键。

**取证自纠（我的探针自己造的两次假）**：

- 后台轮询器 `D:/tmp/leader-ci/poll-packument.sh` 把 JS 写在内联 `node -e '…'` 里，其中 `join(',')` 的两个单引号**终止了 bash 的引号**，node 收到的是 `join(,)` ⇒ 60 轮全部打印 `SyntaxError` 而非读数，末尾那句 `TIMEOUT: 0.3.0 not visible` 是**死探针的产物，不是注册表状态**。判决作废并改写成独立文件 `check-published.cjs`，一次调用即得 15.1 的全绿对账。教训同 §「审计工具本身会造出假阳」：**「未观测到」必须先证明观测通道活着**；跨引号层的 JS 一律落文件。
- 首轮消费探针用 `soforge-design/components/so-button` 拿到 `ERR_PACKAGE_PATH_NOT_EXPORTED`，我一度把它读成包缺陷。实测 `exports` 键形如 `./components/button`（**去 `So` 前缀**），是我写错了被试名。⇒ 该错误码只证明「说明符不存在」，不证明「子路径面缺失」；判 39 个子路径要逐个比对键名，不是拿直觉名去撞。

### 15.3 被本轮发布证伪的「现在时」句（前向版本更正，不动已发布载荷）

逐条按 `awk` 判定其所属章节（不是按「历史节」想当然）：

- `CHANGELOG.md:820-824` —— 在 **`## 0.3.0` 节的 Provenance** 里（那条 2026-12-13 的 `〔Corrected 2026-12-13, this round〕` 块）：「`version` is `0.2.1`, **nothing is tagged**, and **nothing is published** — the registry … still serves `latest = 0.2.0`」。发布后三项全部转假：`version` 是 `0.3.0`、`v0.3.0` 已打并推送、`latest` 已是 `0.3.0`。**这是本轮唯一一条落在 0.3.0 自身节内的失效现在时句**，也是已发布 npm 载荷里读者真会撞到的误导（该文件随包发布，`files` 强制含 `CHANGELOG.md`）。
- `CHANGELOG.md:930-931` —— 在 **`## 0.2.1` 节的 Provenance** 里：「`latest` on the registry is still `0.2.0`; nothing was published or deprecated」；前半句现已失效，后半句（0.2.1 未发布、未 deprecate）仍为真。
- `docs/RELEASE-GAPS.md:1289`（§14.8 末行）—— 已在本节写作时就地追加 `〔Superseded …〕` 指路段，因为它不是发布载荷。

npm 版本不可变 ⇒ 0.3.0 包内的 CHANGELOG 永远停在 `d150bbc` 版；`820-824` 与 `930-931` 的更正只能作为 **0.4.0 的第一条 Docs 项**（写法要点名「把两处现在时句改为过去时」，不得静默改写）。刻意**不**为它们现在再发一次 CHANGELOG 提交：那会让 `README.md:508` / `vite.config.ts:34` / `scripts/check-package.mjs:63-64` 的「本树现读 735,275 B」读数再次漂移，而这三处已在发布提交里钉为 0.3.0 的时点读数。

### 15.4 仍开放的缺口（0.4.0 记账，不重复正文）

- **全内侧焦点形态无独立验收**（`verify-inner-only` 未交付）：结论来源仅实现棒 + Leader 机械复扫；已在 README/CHANGELOG/发布说明三处登记。
- G-7 真实 OS forced-colors（`src/**` 仍 0 命中 `@media (forced-colors: active)`）、dpr 1/3 亚像素、G-10 `colors.primary` 派生带色不跟随（`src/theme-config.ts:156`）、U-9 死令牌 `--so-focus-ring` 删除（`Removed` 条目）、G-8 复刻 markup 与真实挂载产物等价性、G-9 `daylight:dark` 是 light 皮肤映射（六腿实为 5 组独立读数）。
- **GitHub Release 尚未创建**：本机无 `gh`、工具 shell 无 token；正文已备妥 `D:/tmp/leader-ci/github-release-0.3.0.md`（占位符 0 处），由用户在 UI 发布。
- D-8 / D-9 改名与 0.4.0 文档站轮（`docs/DOCSITE-PLAN.md`）互相依赖：改名需要一个可编译的仓内消费者。

### 15.5 本节自计数

`docs/RELEASE-GAPS.md` 由 1,289 行增至 **1,359 行**（`wc -l` 口径，+70），删除 0 行；§0–§14 正文未改，唯一例外是 §14.8 末行追加了一句方括号 `〔Superseded …〕` 指路段（该行为本文件自有行、非发布载荷）。本轮改动仅此一文件，`src/**`、`README.md`、`CHANGELOG.md`、`package.json` 均 md5 不变。

### 15.6 发布后 `pack:check` 默认腿必红（设计行为）与它暴露的探针文案缺陷

发布完成后在干净树（提交 `356d25b`）跑 `npm run pack:check` 得到 rc≠0：

```
Error: registry check failed for soforge-design@0.3.0 (offline?). Re-run with --skip-registry.
soforge-design@0.3.0 already exists on the registry (0.3.0) — bump the version
```

**判定：拒绝是正确的** —— 该腿的语义是「本版本名额必须还空着才能发」，0.3.0 已占位 ⇒ 任何后续提交在 bump 到 0.4.0 之前都无法通过默认腿，这不是回归。**CI 不受影响**：`.github/workflows/ci.yml:183` 用 `npm run pack:check -- --skip-registry`，把该闸门与版本问题解耦（同文件 `:176` 就是这条理由的注释）。

**但消息本身有一处缺陷（0.4.0 修）**：`scripts/check-package.mjs:329-348` 把「名额已被占」的 `throw new Error('… already exists …')` 写在**自己的 `try` 内**（`:337`），于是紧接着的 `catch` 抓到它、发现文本不匹配 `/E404|not found|conflict/`，便重新包装成 `(offline?)` —— 一个「版本已存在」的正常信号被伪装成「疑似网络故障」，未来的读者会去查代理而不是查版本。修法：把该 `throw` 移到 `try` 之外（或先记 sentinel 变量再在 `try` 后判定），并补一条注入红证，让「E404 未占用」「已占用」「真离线」三种输入分别产出三条互不重叠的消息。

不新造编号（本仓 `API-Q` 只是 §11.7 的「待确认」列标记，可复现命令 `grep -rho 'API-Q-[0-9]' docs src README.md CHANGELOG.md | wc -l` 实测 0），因此**本节即为该闸门文案债的登记处**，归 0.4.0，不进已发布的 0.3.0 载荷。

### 15.7 收尾提交自身的推送与 CI（同轮补记）

- 推送 `356d25b` + `308aba8` 用了三次尝试：前两次 `git push` 分别得到 `Recv failure: Connection was reset` 与 `Connection timed out after 300033 ms`（`PUSH-rc=128`），第三次（19:50:58，`curl` 探到 `github.com` 的 git 引用端点回到 200）落地，远端 `main` 现为 `308aba8`。**取证纪律**：后台任务通知里的「exit code 0」是**脚本末条命令**的 rc，不是被测命令的 —— 第一条推送链把 `git push … | tail -n 3` 写在末尾，管道 rc 取 `tail` 的 0，于是「推送成功」是假绿；真值只认 `git push` 自己的 rc 加一次独立 `git ls-remote` 复核。
- tip 提交 CI：run **`49106033619`**（event=push，head `308aba8`）`completed/success`，两条矩阵腿（job `151054735952` node 18、`151054736122` node 22）**各 15 步全 success**，含 step 11 `Package check` —— 即 15.6 所述「默认腿在发布后必红、CI 因 `--skip-registry` 不受影响」的实测背书。步骤表：`D:/tmp/leader-ci/steps-308aba8.txt`。
- 本轮 `356d25b` 与 `308aba8` 只动 `docs/RELEASE-GAPS.md`：`docs/**` 不在 `files` 内，故 0.3.0 的已发布载荷读数（159 files / 735,275 B）不因这两个提交改变，三处「本树现读」钉句仍然成立。
