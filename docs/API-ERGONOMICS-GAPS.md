# soforge-design 通用性 / 易用性差距审计（对比主流 React UI 框架）

> 审计对象：`soforge-design`（工作区 `D:/code/github/soforge-design`，分支 `main`，HEAD `3d4737d`，`package.json` version `0.2.1`）
> 审计日期：2026-12-12 · 性质：只读取证 + 仓库外消费侧盲测 · 本文是本轮唯一新增文件
> 口径：一切「现状」数字均为当场复算，复算命令见 §0；对标 API 凡引用处标注来源，未能核实的显式标注「未核实」

## 目录

- [§0 口径与复算表](#0-口径与复算表)
- [§1 一页结论](#1-一页结论)
- [§2 逐维度对比](#2-逐维度对比)
- [§3 差距清单（G0-* / G1-* / G2-*）](#3-差距清单)
- [§4 对 docs/RELEASE-GAPS.md 的复核表](#4-对-docsrelease-gapsmd-的复核表)
- [§5 三条定位路线](#5-三条定位路线)
- [§6 分期路线图](#6-分期路线图)
- [§7 不做清单](#7-不做清单)
- [§8 未核实与取证缺口登记](#8-未核实与取证缺口登记)
- [附录 A 复算脚本与探针清单](#附录-a-复算脚本与探针清单)

## §0 口径与复算表

### 0.1 基线状态

| 项 | 值 | 复算命令 |
| --- | --- | --- |
| 分支 / HEAD | `main` / `3d4737d` | `git rev-parse --short HEAD` |
| 工作区 | 干净（本轮开始前与结束后各查一次） | `git status --short --untracked-files=all` |
| `package.json` version | `0.2.1` | `node -p "require('./package.json').version"` |
| npm 实际 `latest` | `0.2.0`（0.2.1 尚未发布） | `curl -s https://registry.npmjs.org/soforge-design` 读 `dist-tags.latest` |
| 本轮改动面 | 仅新增本文件 | `git status --short` |

因为 0.2.1 未发布，消费侧盲测一律针对**本地 `npm pack` 产物**（即 `dist/index.d.ts` + `dist/index.js` + `package.json` 的 `exports`），这与真实发布后消费者拿到的东西同构。

### 0.2 规模与出口

| 指标 | 实测 | 复算命令 |
| --- | --- | --- |
| 组件源文件 | 39 | `ls src/components/*.tsx \| wc -l` |
| 从 `./components/*` 再导出的符号 | 43 | `grep -c "from './components/" src/index.ts` 后按逗号计数（脚本见附录 A） |
| 其中 `So*` 运行时值 | **40** | `node /d/tmp/exports.mjs`（见附录 A） |
| 非 `So*` 运行时值 | 19（`ThemeProvider` `useTheme` `createTheme` `getPresetVars` `resolveThemeVars` `PRESET_THEMES` `contrastRatio` `isColor` `mixColors` `parseColor` `readableTextColor` `LocaleProvider` `defineLocale` `formatString` `useLocale` `zhCN` `MessageProvider` `message` `useMessage`） | 同上 |
| `src/index.ts` export 语句块 | 87（值块 43 / 类型块 44） | 同上 |
| 运行时值名总数 | 59 | 同上 |
| 公开类型名总数 | 120 | 同上 |
| 声明为 `export` 但未被 `index.ts` 再导出的类型 | **0**（120 = 120） | `node /d/tmp/type-export-audit.mjs` |
| `src/styles/styles.css` | 3,497 行 | `wc -l src/styles/styles.css` |
| `src/styles/tokens.css` | 205 行 | `wc -l src/styles/tokens.css` |
| 非测试 TS/TSX | 8,354 行 | `find src -name "*.ts" -o -name "*.tsx" \| grep -v test \| xargs wc -l \| tail -1` |
| 测试代码 | 4,099 行 | `find src -name "*.test.*" \| xargs wc -l \| tail -1` |
| 测试文件 / 用例 / suite | **22 / 217 / 98** | 见 0.4 的陷阱说明 |

### 0.3 产物与体积

`dist/index.js` 205,420 B（gzip 39,757）· `dist/index.js.map` 394,853 B（占解包 49.4%）· `dist/styles.css` 69,630 B（gzip 10,509）· `dist/tokens.css` 8,671 B。
`npm pack` 口径：tarball **173.6 kB**，解包 **799,333 B**，**55** 个条目。

```bash
# 体积（仓库内只读）
ls -l dist/index.js dist/index.js.map dist/styles.css dist/tokens.css
node -e "const z=require('zlib'),f=require('fs');for(const p of ['dist/index.js','dist/styles.css']){const b=f.readFileSync(p);console.log(p,b.length,z.gzipSync(b,{level:9}).length)}"
# 打包口径（必须从仓库根跑，否则 npm 不打印统计；不写仓库）
npm pack --pack-destination /d/tmp
```

**tree-shaking 实测（同一探针分别用两种 bundler、两个入口）**

| 入口 | 从源码 `src/index.ts` | 从发布产物 `dist/index.js`（esbuild） | 从发布产物（vite/rollup） |
| --- | --- | --- | --- |
| 只要 `SoButton` | 826 B | 56,581 B | 90,126 B |
| 只要 `SoAlert` | 5,727 B | 58,063 B | 92,802 B |
| 全量 `import *` | — | 141,362 B | 216,435 B |

三者均为 minify 后的 JS 字节数（不含 CSS，CSS 恒为整份 69,630 B）。机制解释与结论见 G0-6。
注：上一轮曾出现「单组件 gzip 前 26,610 B / 全量 101,381 B」的说法，本轮用上述三种方法均未复现该对数字，**以本表为准**（见 §8）。

### 0.4 计数陷阱（本轮自我更正，写盘前复算的结果）

1. **测试文件数 ≠ 98**。`/d/tmp/vitest.json` 的 `numTotalTestSuites=98` 把 `describe` 也算进去了；`numTotalTests=217`、`testResults.length=22`。朴素 `grep -c "it(\|test("` 求和只有 198，因为漏掉了 `it.each` 展开。**口径：22 文件 / 217 用例 / 98 suite。**
2. **不可达 CSS 类不是 77，而是 0**。第一次脚本用 `tsx.includes('so-tag--danger')` 匹配字面量，漏掉了 `` `so-tag--${tone}` `` 这类模板拼接（`src/components/SoTag.tsx:65`、`SoAvatar.tsx:94`、`SoResult.tsx:74`）。改成「字面量或 `${base}--${` 模板」后：**349 个 `.so-*` 类名，组件侧不可达 0 个**。命令：`node /d/tmp/css-orphans2.mjs`。
3. **死 token 是 1 个，不是 4 个**。朴素匹配 `var(--x)` 会漏掉带 fallback 的 `gap: var(--so-space-gap, 8px)`（`src/styles/styles.css:2324`）。用宽松 needle `var(--x` 复算：**tokens.css `:root` 声明 51 个 `--so-*`，零消费者 1 个 = `--so-color-on-secondary`**；`--so-color-secondary` 的消费者只有 `playground/src/playground.css`（1 处）。命令：`node /d/tmp/token-audit2.mjs`。
4. **`grep scrollIntoView` 的 0 与 7 之争**：0 来自把 `--include=*.tsx` 写成不含 `src/` 前缀的错误路径，7 是正确扫描（非测试文件）。机制确实存在，产物层再证一次：`grep -rn "scrollIntoView" src --include=*.tsx \| grep -v test \| wc -l` = 7。
5. **`!important` 是 5 处，不是 3 处**：`styles.css:2373,2374,2417`（padding 覆盖）+ `3494,3495`（在 `@media (prefers-reduced-motion: reduce)` 块内，属合理的强制降级）。
6. `node -e` 里的 `'/d/tmp/x.json'` 会被解析成 `D:\d\tmp\x.json` → ENOENT；Windows 下脚本一律写绝对 `D:/tmp/...` 或改用 `.mjs` 文件。

### 0.5 一致性与「机制在不在」的产物层计数

| 断言 | 实测 | 复算命令 |
| --- | --- | --- |
| `forwardRef` 组件数 | **8**（SoButton SoCheckbox SoDatePicker SoInput SoRadio SoSelect SoSwitch SoTextarea）→ 40 个组件里 **32 个拿不到 ref** | `grep -rc "= forwardRef" src/components/*.tsx \| grep -v ":0"` |
| 组件内联 `style={{` | 8 处 / 3 文件（SoSelect SoDatePicker SoTooltip） | `grep -rn "style={{" src/components/*.tsx \| grep -v test` |
| 浮层挂载点可配置 | **0**：`container` / `getPopupContainer` / `mountNode` / `portalContainer` 在 `src/**` 全零命中 | `grep -rn "getPopupContainer\|container?:\|mountNode\|portalContainer" src/*.ts src/*.tsx src/components/*.tsx` |
| `@deprecated` 标记 | **0**（src + dist 全仓） | `grep -rn "@deprecated" src dist --include=*.ts --include=*.tsx` |
| `'use client'` | **0**（src / dist / README） | `grep -rn "use client" src dist README.md \| wc -l` |
| 模块顶层 `window`/`document` 取值 | **0**（SSR 安全性靠 `typeof` 守卫） | 见附录 A 的 `ssr-probe` 片段 |
| 组件里的非注释中文字面量 | **0**（6 处命中全在 JSDoc 注释里） | `node /d/tmp/i18n-hard2.mjs` |
| 静态 `aria-label="..."` 字面量 | **0**（可访问名称一律走 `strings.*` 或 props） | `grep -rn 'aria-label="' src/components/*.tsx \| grep -v test` |
| `SoLocaleStrings` 键数 | 63（`defineLocale` 以 `zhCN` 为 merge base） | `grep -n -A2 "interface SoLocaleStrings" src/locale.tsx` + 计数脚本 |
| `@layer` / `:where` / `@supports` | 0 / 2 / 0 | `grep -c "@layer\|:where(\|@supports" src/styles/*.css` |
| `color-mix()` | 56（styles.css 39 + tokens.css 17） | `grep -c "color-mix" src/styles/*.css` |
| 打包入口 | 4 条：`.`、`./styles.css`、`./tokens.css`、`./package.json` | 读 `package.json` 的 `exports` |
| 组件级 deep import | 被拒：`ERR_PACKAGE_PATH_NOT_EXPORTED`（原文见 §3 G0-6） | `node --input-type=module -e "await import('soforge-design/dist/components/SoButton.js')"`（在 `D:/tmp/sforge-consumer`） |
| 消费文档面 | README 298 行 / 19 标题 / 38 表行；`docs/` 仅 3 文件（RELEASE-GAPS、RENAME-SO-PLAN、test-report）；CHANGELOG 633 行；无 CONTRIBUTING；2 个 tag | `wc -l README.md CHANGELOG.md`、`ls docs/`、`git tag \| wc -l` |
| 类型即文档 | `.d.ts` 接口成员 507，带 JSDoc 35 → **6.9%** | 附录 A 的 `jsdoc-ratio` 片段 |

## §1 一页结论

### 1.1 它现在是什么

一个**皮肤优先**的 React 组件库：40 个 `So*` 组件、3 套预设主题（ironcore / nexus / daylight）× 明暗双模、51 个 `--so-*` token、纯手写 CSS（3,497 行）、零 UI 依赖（只有 `@floating-ui/react` 定位与 `lucide-react` 图标）。工程质量显著高于同类新项目：217 个测试、`prepublishOnly` 五段闸门、React 18/19 双口径类型验证（`scripts/verify-peer.mjs`）、CI 矩阵、Keep-a-Changelog、以及一份把命名规则锁进测试的 `src/naming-vocabulary.test.tsx`。

**它的短板不在「不够好」，而在「不够通用」和「不好接」。** 前者的天花板是覆盖面与产物形态，后者集中在表单库、ref、样式注入口、浮层容器四件事。

### 1.2 通用性 Top 3 差距

| 编号 | 一句话 | 为什么算最大 |
| --- | --- | --- |
| **G0-5** | 没有表单编排层（`SoField` 是纯视觉壳），且 InputNumber / Upload / Tree / TreeSelect / Cascader / AutoComplete / Notification / 命令式 `Modal.confirm` 一律缺失 | 后台类产品从第一屏就会撞上；`import { SoForm }` 是 `TS2305`，见 §3 探针原文 |
| **G0-6** | 单 chunk 产物 + `exports` 无组件子路径，按需引入不可行；只用一个组件也要背上 56–93 KB JS 与整份 69.6 KB CSS | 与「小而美」的自我定位直接冲突，且这是打包配置能解决的、发布后无法追溯修复的形态问题 |
| **G1-6 + G1-9** | i18n 只发 `zhCN`、日期显示格式与周起始日硬编码；且 0 个 `'use client'`、无 `require` / `react-server` 条件 | 决定它能否走出中文场景与 Vite-only 工具链；Next App Router 用户要在下游自己包一层 |

### 1.3 易用性 Top 3 差距

| 编号 | 一句话 | 证据形态 |
| --- | --- | --- |
| **G0-1** | react-hook-form 的 `{...register('x')}` 在这套 API 上**编译不过**（`onChange` 形状冲突 / 必填 props 缺失 / `min` 类型撞车），`zod` schema 也无法推导 | 9 条 TS 报错原文，见 §3 G0-1 |
| **G0-2 + G0-3 + G0-4** | 32/40 组件拿不到 ref；`classNames` / `styles` / `vars` / `unstyled` 四种主流定制入口一个都没有；浮层写死 `document.body`，`getContainer` / `lockScroll` / `zIndex` 全部 TS 报错 | 4 个探针文件共 38 条报错，见 §3 |

### 1.4 一句话判定

**不建议**用「补组件到 AntD 数量级」作为 1.0 目标；**建议**把 1.0 定义为「主流工程栈（RHF + zod + Tailwind + Next + 图标库可替换）能无障碍消费这套三主题皮肤」，即先修 G0-1…G0-4、G0-6 这五条**发布即冻结**的接口形态，再谈覆盖面。

理由：G0-1…G0-4、G0-6 全都是**破坏性修复**（改 props 语义、改产物形态），越晚做代价越高；而组件缺口（G1-1 类）是纯增量，任何时候补上都不影响已有调用方。

## §2 逐维度对比

约定：差距等级 **S**＝缺了就阻断采用；**A**＝主流都有、我们没有，会持续产生摩擦；**B**＝有代偿路径；**C**＝已知限制、可接受。
对标写法只列**具名 API**，来源见每条末尾；未逐条联网核实的以「未核实」标注（见 §8）。

### 2.1 组件覆盖面

**现状.** 39 个组件文件 / 40 个导出组件，分布偏「展示 + 基础控件」：表单控件 10（Button Input Textarea Select Checkbox CheckboxGroup Radio RadioGroup Switch DatePicker Field）、导航 5（Tabs Steps Menu Dropdown MobileNav Breadcrumb）、反馈 7（Modal Drawer MessageHost Alert Progress Spin Skeleton）、数据展示 10（Table Tag Card Descriptions Timeline Collapse Avatar Badge Empty Result）、布局 2（Space Divider）、其它 6（Segmented Popconfirm Tooltip …）。

**覆盖矩阵**（对照主流全家桶的 checklist；判定按「一个中等复杂后台/站点是否会因此放弃选型」）

| 能力 | soforge | 判定 | 若缺，代偿成本 |
| --- | --- | --- | --- |
| Form 容器 / 校验编排 / 字段状态 | **缺**（只有 `SoField` 视觉壳） | **阻断** | 必须引入 RHF/formik，且引入后 G0-1 立刻显形 |
| InputNumber（步进、精度、千分位） | 缺 | **阻断**（数据录入场景） | 自写：校验 + 格式化 + 键盘上下键，≈1 人日/特性 |
| Upload（拖拽、进度、预览、粘贴） | 缺 | **阻断** | 自写或引 `react-dropzone`，与主题层无关联，皮肤难统一 |
| Tree / TreeSelect / Cascader | 缺 | **阻断**（层级数据） | 外部库通常自带样式，主题割裂 |
| AutoComplete | 缺（`SoSelect search` 只是本地过滤） | **阻断**（异步搜索） | 需自管 debounce/loading/blur-cancel |
| Notification（角落卡片 + 堆叠 + 可操作） | 缺（只有顶部 `message` 条） | **阻断** | `SoMessageHost` 无 title/description/action/停留悬停语义 |
| 命令式 `Modal.confirm()` / `notification.open()` | 缺（`message` 有模块级单例，Modal 无） | **阻断** | 需自建 holder + context 注入 |
| TimePicker / Calendar / ColorPicker / Transfer / Mentions | 缺 | 高摩擦，可用外部替代 | 各自 2–5 人日，或引第三方再套皮 |
| Layout / Grid / Flex 栅格 | 缺（只有 `SoSpace`） | 高摩擦 | Tailwind/自写栅格即可，且多数团队本就不接受库内栅格 |
| Anchor / Affix / BackTop / FloatButton / Splitter | 缺 | 中摩擦 | `position: sticky` + 少量 JS 可代偿 |
| Image（预览、懒载、fallback 组） | 缺 | 中摩擦 | 引 `yet-another-react-lightbox` 等 |
| Carousel / Statistic / Watermark / QRCode / Rate | 缺 | 低摩擦（多为落地页/仪表盘特化） | 外部库成熟 |
| 虚拟滚动（Table/List 内置） | 缺 | 中摩擦（>1k 行） | `@tanstack/react-virtual` 需要组件暴露滚动容器 → 与 G0-4 耦合 |
| Popover（通用气泡） | 缺（只有 Tooltip/Dropdown/Popconfirm） | 中摩擦 | `SoDropdown` 要求 `items[]`，塞不了任意内容 |
| 表格进阶：列过滤 / 固定列 / 可选列 / 行内编辑 / 汇总行 | 缺（仅 sortable + rowSelection + expandable） | 中摩擦 | 后台常用，需自写 |
| Typography / Descriptions / Timeline / Steps / Result / Breadcrumb | **有** | 达标 | — |
| Pagination / Segmented / Collapse / Skeleton / Empty / Spin | **有** | 达标 | — |

**主流做法.** AntD 5 官网组件导航即上述 checklist 的母集（`Form` `Input` `InputNumber` `Select` `Cascader` `TreeSelect` `Transfer` `Upload` `DatePicker` `TimePicker` `Calendar` `ColorPicker` `Layout` `Grid` `Flex` `Splitter` `Anchor` `Affix` `Image` `Carousel` `Statistic` `Mentions` `Watermark` `QRCode` `FloatButton` `Tour` `Notification`，且 `ConfigProvider` 提供 `virtual` 开关）——本轮已从 ConfigProvider 文档页确认该清单可见。Mantine 7 提供 `Form`/`Dates`（无 Tree/Transfer）；Radix/React Aria 走「无头件数少但每件事有正确姿势」路线。

**差距.** 不是「少 20 个组件」这么简单，而是**缺的恰好是表单编排和数据录入这一整块**，而这块与 §2.3（表单摩擦）互为因果：没有 Form 层，G0-1 的痛只能由每个业务自己消化。

**建议.** ①先补 `SoForm` 语义层（可以是 Provider + `SoFormField`，不一定要自带校验引擎）；②按「阻断」列 7 项排优先级，其中 `InputNumber` 与 `AutoComplete` 可复用现有 `SoInput`/`SoSelect` 内部件（`so-control__input`、`so-option`）低成本长出；③`Tree/Cascader/Upload/Transfer` 明确写进 §7「不做或用外部替代」，避免无休止对齐全家桶。

### 2.2 API 一致性

**现状.**

| 轴 | 实际词汇 | 出处 |
| --- | --- | --- |
| 受控值 | `value`/`defaultValue`/`onValueChange`+`onChange` 别名（Input Textarea Select Segmented Tabs CheckboxGroup RadioGroup MobileNav）；`checked`/`defaultChecked`/`onCheckedChange`（Checkbox Radio Switch）；`open`/`defaultOpen`/`onOpenChange`（Modal Drawer Dropdown Popconfirm Tooltip Select DatePicker）；`activeKey`/`defaultActiveKey`（Collapse）；`selectedKey`/`defaultSelectedKey`（Menu）；`visible`/`defaultVisible`（Tag）；`currentPage`/`defaultPage` + `pageSize`/`defaultPageSize`（Pagination）；仅 `current`（Steps，只读展示） | `dist/components/*.d.ts` 全量扫描 |
| 尺寸 | 统一 `'small' \| 'default' \| 'large'`；扩展：`SoAvatarSize`/`SoSpace.size` 接受 `number`，`SoModalSize` 多 `'fullscreen'` | `SoButton.tsx:6`、`SoAvatar.tsx:12`、`SoSpace.tsx:8`、`SoModal.tsx:9` |
| 色调 | `SoSemanticTone = 'default'\|'primary'\|'success'\|'warning'\|'danger'\|'info'`（`src/utils.ts:10`）；但 `SoAlertType = 'info'\|'success'\|'warning'\|'error'`（`SoAlert.tsx:7`）用 `error` 而非 `danger` | 同上 |
| 错误态 | `error?: string`（Input:23 / Textarea:22）vs `error?: ReactNode`（Field / Select / DatePicker）+ 另有 `invalid?: boolean` | grep `error?:` |
| 轴向 | `direction`（SoSpace.tsx:7、SoRadio.tsx:39）、`orientation`（SoCheckboxGroup.tsx:26）、`mode`（SoMenu `SoMenuMode`）三种拼写表达同一概念；`SoDivider.tsx:7` 的 `orientation` 却是 `'left'\|'center'\|'right'`（同名异义） | 同上 |
| 列表项字段 | `label`（8 个：SelectOption MenuItem DropdownItem SegmentedOption RadioOption Checkbox(Group)Option DescriptionItem TimelineItem）vs `title`（4 个：TabItem StepItem BreadcrumbItem CollapseItem），`SoTimelineItem` 同时有 `title` 与 `label` | `node /d/tmp/item-label.mjs` |
| className 合并 | `cx()` 是 `values.filter(Boolean).join(' ')`（`src/utils.ts:12`）——无冲突消解，同名工具类谁在后面谁赢 | 同上 |
| 透传 | 三档：`extends Omit<HTMLAttributes…>`（多数）、`extends Omit<InputHTMLAttributes…>`（Input/Textarea）、**`extends Pick<AriaAttributes, 3 键>`（SoSelect.tsx:45-49，闭合）** | 同上 |
| ref | 8 个组件 forwardRef，其余 32 个 TS 直接拒绝 | §0.5 |
| 组合形态 | 一律「props 配置 + `items[]` 数据驱动」；无 compound parts、无 `asChild`/`component` 多态、无 slot | §3 G0-3 探针 |

**主流做法.** Radix 用 compound（`Tabs.Root/List/Trigger/Content`）+ `asChild` + 统一 `value/defaultValue/onValueChange` + `data-state`（本轮从 Radix Tabs 文档核实）。Mantine 用 `styles={}` / `classNames={}` / `unstyled` 的统一覆盖面（本轮核实 Styles API 页含 `classNames` `styles` `vars` `attributes` 与静态 `.mantine-*` 类名、`theme.components` + `Button.extend()`）。AntD 用 `ConfigProvider` 做全局默认（`componentSize: 'small'|'middle'|'large'`、`componentDisabled`、`direction`、`prefixCls`、`getPopupContainer`、`renderEmpty`、`variant`、`virtual`——本轮核实），并用 `Form.Item name/rules` 收敛表单词汇。shadcn 用 cva 的 `variant`/`size` 词表（本轮核实 Button 页：`variant` = default/outline/ghost/destructive/secondary/link，`size` = default/xs/sm/lg/icon/icon-*）。

**差距（等级 A）.** soforge 的**别名下放策略是对的**（`onChange` 与 `onValueChange` 双写，README「Value callbacks」一节明确表格），真正的问题有三处：(a) 同一概念的受控名不统一（`currentPage`/`activeKey`/`selectedKey`/`visible` 四套）；(b) 同名字段跨组件语义漂移（`orientation` 在 Divider 里是文字对齐，`mode` 在 Menu 里是轴向，而 Tooltip 的 `placement` 直接泄漏 `@floating-ui` 类型）；(c) 没有任何全局默认层（无 ConfigProvider 等价物），size/disabled/图标/挂载点都只能逐实例传。

**建议.** ①受控名统一为 `value/defaultValue/onValueChange` + 旧名做 `@deprecated` 别名（见 G1-4、G1-11）；②`SoSemanticTone` 吃掉 `SoAlertType`（`type` 保留为 `tone` 别名）；③列表项统一 `label`（`title` 留作 alias）；④新增 `SoConfigProvider`（承载 `componentSize`/`componentDisabled`/`getPopupContainer`/`iconRegistry`/`locale`），把 ThemeProvider 与 LocaleProvider 合并进去——这是唯一能同时补齐 §2.2/§2.4/§2.5 三块差距的杠杆。

### 2.3 表单集成摩擦

**现状.** 无 Form 容器；`SoField`（`src/components/SoField.tsx:44,64-67`）只 `cloneElement` 注入 `id`/`aria-describedby`/`aria-invalid`，要求 children 是**单个元素**，不持有 `name`、不注入值、不参与校验；`SoFieldProps` 里还有 `labelEn`（把「英文」写进 props 名，见 §2.5）。控件侧 `onChange` 一律是**值语义**（`(value: string) => void`），而非事件语义。Select/DatePicker 有隐藏 `<input type="hidden" name=…>`（`SoSelect.tsx:437-441`、`SoDatePicker.tsx:531-535`），所以**原生 `<form>` + FormData 提交可用**，但受控链路全靠下游。

**主流做法.** AntD `Form` + `Form.Item name/rules/trigger/valuePropName`，配合 `useForm()` 与任何 validator（README 直接给出 `zodResolver` 通路）。Mantine 走 `useForm({ validate: zodResolverDiscord(obj), initialValues })` + `form.getInputProps('x')`。RHF 官方契约是 `{...register('x')}`（返回 `name/onChange/onBlur/ref`）或 `<Controller render={({field})=>…}>`，其中 `field.ref` 用于聚焦、`field.onBlur` 用于 touched。

**差距（等级 S）.** 三条独立断裂，均有 TS 原文（§3 G0-1）：
1. **`onChange` 形状冲突**：RHF 的 `ChangeHandler` 与 `(value: string) => void` 互不兼容 → `<SoInput {...register('name')} />` 直接 TS2322。
2. **必填 props 挡住 spread**：`{...field}` 展开到 `SoSelect`/`SoSwitch` 报 TS2741（缺 `options`/`label`）——即 `Controller` 的通用包装写法也走不通，除非手动传 `options`。
3. **`ref`/`onBlur` 被静默丢弃**：闭合接口（`Pick<AriaAttributes,…>`）之外，Open 接口虽有 `...rest` 落到 DOM，但 `SoSelect`/`SoDatePicker` 根本没有 `onBlur` 出口 → touched 态永远点不亮，且 TS **不会**报错（因为 `onBlur` 名字合法，只是没绑到真实失焦时机）。这条比编译失败更危险。
4. `SoDatePicker.value: number | null`（epoch ms），zod `z.coerce.date()` / 字符串日期字段都要手写 transform。

**建议.** ①受控值回调保留现名，同时让**事件签名共存**（`onChange` 接受 `(value: string) => void | ((e: ChangeEvent) => void)` 的成本太高，更稳的做法是新增 `onInput?: (value: string) => void` 或让 `SoField` 支持 `name` 并提供 `useSoField()` 适配器：`const { onChange, onBlur, value, ref } = useSoField(register('x'))`）；②给 `SoSelect`/`SoDatePicker`/`SoCheckbox` 等补 `onBlur`（真实失焦时机），这是「不 breaking、纯增量、立刻解掉 RHF touched 问题」的一步；③暴露 `aria-invalid` 之外增加 `name` 一致性（`SoInput.name` 走原生 input，`SoSelect.name` 走隐藏 input，已可用，需在 README 明确写出「FormData 提交契约」）。

### 2.4 主题与样式定制

**现状.** 51 个 `--so-*` 写在未限定的 `:root`（`src/styles/tokens.css:1-53`），主题切换通过 `html[data-theme-style]` / `[data-theme-mode]` / `data-so-theme`（`src/theme.tsx:128-133`）；`createTheme` 可产出任意 `--so-*` 覆盖并由 provider 内联到 `<html>`（`src/theme-config.ts:72,117,140`）；实测 size/radius/touch-target/font-size/间距**确实是 token 驱动**（`--so-radius-control` 41 处消费、`--so-touch-target` 20 处、`--so-control-height` 16 处、`--so-font-size` 32 处）；零消费者只有 `--so-color-on-secondary` 1 个。所有绘制规则都以 `html[data-so-theme]` 为门（`styles.css:3,13,22,26,28`），所以**不挂 provider 不会污染宿主页面**（旧 P0-2 已修）。

**主流做法.** Mantine 的 Styles API（`classNames`/`styles`/`vars` + 稳定类名 + `theme.components`/`Component.extend()`，本轮核实）；AntD 5 的三层 token（全局 `theme.token` → 组件级 `theme.components.Button` → 算法派生）+ `cssinjs` 运行时；shadcn 把样式所有权直接交给 Tailwind + cva，用 `cn()`（clsx + tailwind-merge）合并；Radix Themes 支持在子树元素上作用域化变量。

**差距（等级 S）.**
1. **无 per-part 覆盖入口**：`classNames`/`styles`/`vars`/`unstyled` 全 TS2322（§3 G0-3，8 条报错）。组件内部关键结构（如 `.so-select__control` 的 `style={{position:'relative'}}`、选项行的内联 flex）是**内联样式**（`SoSelect.tsx:444,489-490,516,571`），消费者用 class 覆盖不掉，只能 `!important` 或 fork。
2. **无 `@layer`**（0 处）→ 与 Tailwind 共存时，`dist/styles.css` 的加载顺序决定胜负，`preflight` 与 `.so-*` 相互覆盖不可预测。
3. **无子树作用域**：`tokens.css:55,96,138,174` 全部以 `html[data-theme-style=…]` 选择器写死，`ThemeProvider` 也固定操作 `document.documentElement`（`theme.tsx:108,127-133`）→ 无法在页面里嵌一块不同主题的区域，无法做「主题预览卡片」，也无法在微前端里隔离。
4. **无 `prefixCls` 类可配置前缀**，前缀 `so-` 硬编码在 349 个类名里。
5. 兜底：`color-mix()` 56 处、`:where()` 2 处、`@supports` 0 处 → 老浏览器直接失去语义色混合。

**建议.** ①给每个组件补 `classNames?: Record<Part, string>` + `styles?: Record<Part, CSSProperties>`（Parts 名即现有 BEM 元素名，改造成本 = 把内联 style 移到可注入的 element 上）；②把 8 处组件内联样式改成 class（`position:relative` 之类本就属于布局职责）；③`@layer so.tokens/so.components/so.utilities` 包裹，并在 README 给出 Tailwind `layers` 配置示例；④`ThemeProvider` 支持 `scope="wrapper"`，选择器从 `html[data-so-theme]` 放宽为 `[data-so-theme]`。

### 2.5 国际化 / 本地化

**现状.** `LocaleProvider` + `useLocale` + 63 个 `SoLocaleStrings` 键（`src/locale.tsx`），**18 个组件**真实消费（Alert Avatar Badge Breadcrumb DatePicker Drawer Dropdown Empty Input MessageHost MobileNav Modal Pagination Popconfirm Result Select Table Tag）；日历的月份名与星期名走 `strings.months` / `strings.weekdays`（`SoDatePicker.tsx:627,662`），标题走 `formatString(strings.yearMonth, …)`（`:516`）；组件里**非注释中文字面量 0 个**、**静态 `aria-label="…"` 字面量 0 个**（§0.5 复算）。这在国内自研库里属于罕见的干净。

**主流做法.** AntD 通过 `ConfigProvider locale={en_US}` 挂载 dayjs  locale；Mantine 有 `MantineProvider` + 每组件 `strings` + `dayjs` 本地化；React Aria 用 `I18nProvider locale="en"` 并直接调 `Intl.*`（`useDateFormatter` / `useListFormatter`）——这一条本轮未逐字联网核实，标「未核实」，仅引用其公开文档定位。

**差距（等级 A）.**
1. **只发 `zhCN`**，`defineLocale` 的 merge base 就是 `zhCN`（`src/locale.tsx:171-177`）→ 想写英文必须给满 63 键，漏一个就悄悄掉回中文；且没有任何内置 `enUS` 起点。
2. **日期显示格式硬编码**：`formatDate` 拼 `${year}-${pad(m)}-${pad(d)}`（`SoDatePicker.tsx:102-110`），无 `format` prop、无 `Intl.DateTimeFormat` → 英文/日文用户看到的一律是 `2026-12-12`。
3. **周起始日硬编码周一**：`const weekday = (date.getDay() + 6) % 7`（`SoDatePicker.tsx:387`）→ 美区（周日）与中东（周六）日历错位。
4. **无复数 / 无 Intl.NumberFormat**：`formatString` 只做 `{name}` 花括号替换（`locale.tsx:203-206`），`paginationTotal` 之类「1 项 / 3 项」没有 plural 规则。
5. `SoFieldProps.labelEn`（`SoField.d.ts:7`）把语言写进 props 名，与 locale 机制并行，属第二套文案通路。

**建议.** ①发一个 `enUS`（`defineLocale` 全量覆盖即可，成本极低）；②给 DatePicker 增加 `format?: Intl.DateTimeFormatOptions | ((ts:number)=>string)` 与 `weekStartsOn?: 0|1|6`，默认仍 ISO；③文档明确「partial locale 会回落中文」并让 `defineLocale` 支持 `{ fallback: null }` 报缺键；④`labelEn` 迁移为 `label` + locale（列入 G1-11 的 codemod 范围）。

### 2.6 可访问性

**现状（实测机制，非声明）.** 焦点陷阱 `trapFocus`（`src/overlay.ts:103`）；滚动锁 `document.body.style.overflow='hidden'` 计数式获取/释放（`overlay.ts:23-37`）；z 序递增 `OVERLAY_Z_INDEX + seed`；退场生命周期 `useOverlayLifecycle`（`overlay.ts:254-271`，Modal/Drawer 都走，旧 P1-8 已修）；键盘导航 7 处 `scrollIntoView` 保证高亮项可见（旧 P1-9 已修）；`Escape` 处理覆盖 5 个浮层组件；`ArrowDown` 覆盖 6 个；`aria-live="polite"` 在 MessageHost:160 与 DatePicker:610；焦点指示现为**内侧 2px `outline`**（`outline: 2px solid var(--so-color-focus)` + `outline-offset: -2px`；组规则 `styles.css:91-112` 共 16 个选择器，另有 11 处同名规则同批承载，全文件 12 条 `outline-offset` 声明**全是 `-2px`、0 条正值**——上一轮给 `.so-button` / `.so-icon-button` 的 `outline-offset: 2px` 外推已按裁决撤销，盒外不再有库画的任何环；强调态改用派生 token `--so-color-focus-on-accent`（`styles.css:123-140`，10 段），invalid 焦点态走 danger 描边（`styles.css:114-121`，control 与 textarea 两条 (0,3,0) 路径），落地过程、读数与新旧锚点见 §9.9）；旧的**双环** `--so-focus-ring`（= `0 0 0 2px bg-page, 0 0 0 4px focus`，定义在 `tokens.css:52/105/148/219`；A′ 轮那四个锚点是 `:47/98/140/209`，本轮在四个主题块各插一行派生 token 后整体下移）自 2026-12-13 起在 `styles.css` **零消费者**，落地过程与新旧锚点见 §9.8（改前该组规则实测在 `styles.css:91-102`，本句此前写的 `tokens.css:42` / `styles.css:82-92` 是更早一轮的旧锚点）；`prefers-reduced-motion` 有整块兜底（`styles.css:3547-3572`，两条 `animation/transition: none !important` 在 `:3569-3570`；本句此前写 `styles.css:3472`，实测该轮已在 `:3537`）；`color-scheme` 以内联 CSS 属性写入（`theme.tsx:133`，旧 P1-10 的伪验证已修）。

**主流做法.** APG（W3C ARIA Authoring Practices）为组合范式基线；Radix 逐部件对齐并暴露 `data-state`（本轮核实 Tabs 页明确写明遵循 APG、含 `activationMode`/`loop`/`forceMount`）；React Aria 直接把焦点管理/滚动锁/`inert`/屏幕阅读器播报做成库内不变量。

**差距（等级 B）.**
1. **背景内容未 `inert` / 未 `aria-hidden`**，焦点陷阱只拦 `Tab`（`overlay.ts:103`），无 `focusin` 兜底 → 程序化聚焦或浏览器滚动条焦点可漏出对话框（旧 P2-7 仍在）。
2. **滚动锁无补偿**：直接写 `overflow:hidden`，不补 scrollbar 宽度 → 打开 Modal 时页面横向跳动（多数主流库有 `padding-right` 补偿）。
3. **`Select` 是自绘 combobox + `aria-activedescendant`**，但触发器是 `<button>` 而非 `role="combobox"` 的原生语义？（本轮读到 `SoSelect.tsx:444-…` 的 trigger 是 button，未逐项复核 ARIA 属性集合）→ 登记为「部分核实」。
4. **`forced-colors` 0 处**（高对比模式下 `box-shadow` 焦点环会被系统丢弃，双环设计直接失效）、**`prefers-color-scheme` 0 处**（旧 P2-4 仍在）。〔2026-12-13 更新：焦点载体已由 `box-shadow` 改为 `outline`（§9.8），本条括号里的「`box-shadow` 环被丢弃」不再是生效载体；但 `@media (forced-colors: active)` 在 `src/**` 仍实测 0 命中、该模式仍未实测，故本条结论不变，缺口按 §2.6 / G2-1 继续开放。〕
5. 图标按钮的可访问名称依赖调用方传 `aria-label`（Select/DatePicker 的 `aria-label` 在 `Pick<AriaAttributes,…>` 白名单里，但 Popconfirm/Tooltip 的闭合集合更窄）。

**建议.** ①`inert` + `focusin` 兜底是「一次改动、全库浮层受益」的最高性价比 a11y 投入；②滚动锁加 `scrollbar-gutter: stable` 或显式 padding 补偿；③补 `@media (forced-colors: active)` 的 `outline` 回落；④给每个浮层组件补一条 APG 对照表放进 README（现在只有 README「Accessibility」一节 12 行泛述）。

### 2.7 工程与消费形态

**现状.** 纯 ESM；`exports` 只有 4 条（`.` / `./styles.css` / `./tokens.css` / `./package.json`）；`sideEffects: ["**/*.css"]`；`files: ["dist","CHANGELOG.md"]`；`peerDependencies react >=18.2 <20`，devDeps 用 React 19；`browserslist` 已声明 chrome/edge 111+、safari 16.2+、firefox 113+；CI 跑 Node 18/22 × (typecheck + playground typecheck + test + build + pack:check + verify-peer)；`prepublishOnly` 串五段闸门。

**主流做法.** 主流库普遍提供：CJS/ESM 双出口或至少 `require` 条件、组件级子路径（如 `antd/es/button`、`@mantine/core/Button`）、`react-server` 条件 + `'use client'`（MUI/Radix 均已内置）、随包 `.d.ts` + sourcemap 可选、`theme.css`/`styles.css` 分层入口。

**差距（等级 S/A）.**
1. **单 chunk 打散 tree-shaking**（S）：只要一个组件就带上全部 25 个 lucide 图标 + 整个 `@floating-ui` 图，因为 `dist/index.js` 头部 4 行是模块级 import（`import { X, EyeOff, … } from "lucide-react"` / `import { useFloating, autoUpdate, … } from "@floating-ui/react"`），而 8 个 `forwardRef(...)` 调用让 bundler 无法证明其余组件定义是死代码。实测：SoButton-only 56,581 B（esbuild）/ 90,126 B（rollup），而同一入口从源码打包只需 826 B。
2. **无组件子路径**（S）：`soforge-design/dist/components/SoButton.js` → `ERR_PACKAGE_PATH_NOT_EXPORTED`，即「按需引入」在这套包里没有任何合法写法。
3. **CSS 单体**（A）：`dist/styles.css` 69,630 B 全量，无 per-component CSS、无 `@import` 组合式入口。
4. **无 `require` / `react-server` 条件、0 个 `'use client'`**（A）：Next App Router 里所有交互组件都要下游包一层；jest / 老 webpack 需自配 transform。
5. **sourcemap 占解包 49.4%**（C，刻意选择，README/RELEASE-GAPS 有说明）。
6. **无 deprecation 通道**（A）：0 个 `@deprecated`、无 codemod，而 §3 里至少 7 条修复是 breaking 的。
7. **图标硬绑 lucide**（B）：25 个图标 / 19 条 import；实例级 `icon`/`leftIcon`/`rightIcon` 可换（11 个组件有该 prop），但内置装饰图标（清除 ✕、chevron、空态插画、message 状态符）无全局替换口。
8. **z-index 双源**（B）：CSS 用 `--so-z-modal: 80`，JS 用常量 `OVERLAY_Z_INDEX = 80` 内联压制（`overlay.ts:4,34`）→ 改 token 对 Modal/Drawer 无效。

**建议.** ①`vite build` 改 `rollupOptions.output.preserveModules` 或多 entry 分块，并在 `exports` 增补 `"./components/*"` 与 `"./styles/*"`；②加 `'use client'` banner（`vite.config.ts` 一行 `banner`）比补 CJS 更急；③为 §3 的每条 breaking 修复准备 `jscodeshift` 脚本并给 props 加 `@deprecated` JSDoc；④提供 `SoIconProvider`（图标注册表）把 25 个内置图标变成可替换默认值。

### 2.8 文档与示例可发现性

**现状.** README 298 行 / 19 个标题，含 Quick start、Theming（含自定义色与设置面板接线）、**约定章节**（Value callbacks / Data props / Naming the library chooses）、Accessibility、Built-in copy and language、Package entry points、Browser and React support、SSR、Development。README 提到 50 个 `So*` 名称，但**没有任何一个组件的 props 表**。playground `playground/src/main.tsx` 用到了 41 个 `<So*>` 标签（覆盖面实打实）但只有一份 `main.tsx`，且不在 `files` 里、没有在线站点。类型面：507 个接口成员只有 35 个带 JSDoc（6.9%），即「以类型为文档」也基本没做。

**主流做法.** 主流库是「每组件一页：安装、示例、API 表、Design 说明、FAQ」，且示例可运行（Radix/Mantine/AntD 文档站）；shadcn 更进一步，文档即复制代码 + 主题变量说明。

**差距（等级 A）.** 组件级 API 表 0 份；从 README 无法回答「`SoTable` 的 `rowSelection` 支持哪些字段」「`SoPagination` 的受控名是什么」这类高频问题——必须去读 `dist/components/*.d.ts` 或源码。此外 README 的「Naming the library chooses」把 `size="md"` 等**故意拒绝**的写法写得很清楚（配合 `src/naming-vocabulary.test.tsx` 锁定），这是优点；缺点是这个优点只存在于 README，IDE 里没有 `@deprecated`/JSDoc 提示承接。

**建议.** ①用脚本从 `dist/components/*.d.ts` 生成 `docs/api/*.md`（表头：prop / 类型 / 默认 / 说明），把 6.9% 的 JSDoc 覆盖先抬到「每个 prop 一行说明」；②playground 增加 form 集成页与 locale 切换页（当前 `useLocale` / `defineLocale` 在 playground 内 0 命中，即多语言链路没有任何可视验证）；③README 增加「与 react-hook-form / Tailwind / Next.js 共存」三段配方。

## §3 差距清单

编号规则：`G0-*` ＝ 1.0 前必须处理（多数是 breaking 的接口形态）；`G1-*` ＝ 应该做；`G2-*` ＝ 可延后。
**本套编号自成体系，与 `docs/RELEASE-GAPS.md` 的 `P0-*/P1-*/P2-*` 无任何继承关系**（对旧编号的映射见 §4）。
每条含：一句话问题 / 维度 / 证据 / 对标做法 / 建议改法 / 是否 breaking / 迁移成本 / 验收标准。

探针原文存盘：`D:/tmp/probes-out/{form,passthrough,refs,composition,styling,overlay,missing,enum,table,i18n}.txt`，重跑命令见 `D:/tmp/probes-out/README.txt` 与附录 A。

### P0（1.0 前必须）

#### G0-1 表单库契约不兼容：`{...register('x')}` 编译不过，`field.onBlur` / `field.ref` 无出口

- **维度**: 表单集成摩擦 / API 一致性
- **证据（`D:/tmp/probes-out/form.txt`，共 9 条，原文摘录）**:

  ```text
  probes/form.tsx(10,8): error TS2322: Type '{ onChange: ChangeHandler; onBlur: ChangeHandler; ref: RefCallBack; name: "name"; min?: string | number | undefined; max?: string | number | undefined; ... 4 more ...; disabled?: boolean | undefined; }' is not assignable to type 'SoInputProps'.
    Types of property 'onChange' are incompatible.
      Type 'ChangeHandler' is not assignable to type '(value: string) => void'.
        Types of parameters 'event' and 'value' are incompatible.
          Type 'string' is not assignable to type '{ target: any; type?: any; }'.
  probes/form.tsx(12,16): error TS2783: 'name' is specified more than once, so this usage will be overwritten.
  probes/form.tsx(13,28): error TS2741: Property 'options' is missing in type '{ onChange: ChangeHandler; ... }' but required in type 'SoSelectProps'.
  probes/form.tsx(14,28): error TS2741: Property 'label' is missing in type '{ onChange: ChangeHandler; ... }' but required in type 'SoSwitchProps'.
  probes/form.tsx(15,28): error TS2322: Type '{ onChange: ChangeHandler; ... min?: string | number | undefined; ... }' is not assignable to type 'SoDatePickerProps'.
    Types of property 'min' are incompatible.
      Type 'string | number | undefined' is not assignable to type 'number | undefined'.
  probes/form.tsx(16,28): error TS2322: ... not assignable to type 'SoCheckboxProps'.
    Types of property 'onChange' are incompatible.
      Type 'ChangeHandler' is not assignable to type '(checked: boolean) => void'.
  ```
  源头：`src/components/SoInput.tsx:18-20`（`onValueChange`/`onChange` 均为值语义）、`SoSwitch.tsx:13`（`label: string` 必填）、`SoSelect.tsx:50`（`options` 必填）、`SoDatePicker.tsx:32,39-40`（`value?: number | null`、`min/max: number`）。
  反向对照（**已通过**，说明旧 P0-1/P0-3 类问题不在）：`form.tsx:9` 的 `onSubmit={handleSubmit((v) => v)}` 与 `SoField` 包裹 `<input>` 均无报错。
  静默风险（TS 不报错但功能缺失）：`SoSelect.tsx:45-49` 的接口是 `Pick<AriaAttributes, 'aria-describedby'|'aria-invalid'|'aria-label'>`，`onBlur`/`ref` 无处安放；`SoInput.tsx:111` 的 `...rest` 落在 `<input>` 上，所以 `ref` 可用而 RHF 的 `ref` 走 `forwardRef`（`SoInput.tsx` 在 8 个 forwardRef 文件之列）。
- **对标**: RHF `register()` 返回 `{name, onChange, onBlur, ref}` 为事实标准；AntD `Form.Item` 用 `trigger`/`valuePropName` 吸收差异（`Form.Item` 文档口径）；Mantine `form.getInputProps('x')` 直接产出与自身 `TextInput` 匹配的形状。
- **建议**: ①为所有值控件补**真实 `onBlur`**（Select/DatePicker/Segmented/CheckboxGroup/RadioGroup 目前没有失焦出口）；②新增 `useSoField(name)` 或 `<SoFormField name=…>` 适配层，把事件形状转成值形状，并把 `ref` 串到可聚焦元素；③`SoDatePicker` 增加 `valueType?: 'timestamp' | 'string' | 'date'`（默认保持 `timestamp` 以不破坏现状）；④在 README 增补「与 react-hook-form 共存」配方（含 `Controller` 写法与 `useSoField` 写法）。
- **breaking**: 建议方案本身纯增量（新增 prop / 新增 hook）。**若**改 `onChange` 为事件语义则是 breaking——不建议。
- **迁移成本**: 低-中（onBlur 出口约 6 个组件；适配层一个新文件 + 测试）。
- **验收标准**: 新增探针 `probes/form-ok.tsx`：`<SoInput {...register('name')} />`、`<Controller … render={({field}) => <SoSelect options={opts} {...field} />} />`、`<… {...field} />` 的 SoSwitch/SoDatePicker/SoCheckbox 在 `strict + @types/react@19` 与 `@types/react@18.2` 下**均 0 error**；且 jsdom 测试证明 `onBlur` 在面板关闭/失焦时恰好触发一次；`scripts/verify-peer.mjs` 的 4 个探针扩展为含 RHF 的 6 个。

#### G0-2 32/40 组件无法取 ref

- **维度**: API 一致性 / 工程消费
- **证据**: `grep -rc "= forwardRef" src/components/*.tsx` → 只有 8 个文件命中（SoButton SoCheckbox SoDatePicker SoInput SoRadio SoSelect SoSwitch SoTextarea）。探针 `D:/tmp/probes-out/refs.txt` 12 条：

  ```text
  probes/refs.tsx(14,16): error TS2322: Type '{ children: string; ref: RefObject<HTMLDivElement | null>; open: true; }' is not assignable to type 'IntrinsicAttributes & SoModalProps'.
    Property 'ref' does not exist on type 'IntrinsicAttributes & SoModalProps'.
  probes/refs.tsx(13,16): error TS2322: ... Property 'ref' does not exist on type 'IntrinsicAttributes & Omit<HTMLAttributes<HTMLDivElement>, "children"> & { columns: ... }'.
  probes/refs.tsx(16,15): error TS2322: ... Property 'ref' does not exist on type 'IntrinsicAttributes & SoMenuProps'.
  probes/refs.tsx(19,21): error TS2322: ... Property 'ref' does not exist on type 'IntrinsicAttributes & SoPaginationProps'.
  probes/refs.tsx(21,15): error TS2322: ... Property 'ref' does not exist on type 'IntrinsicAttributes & SoCardProps'.
  probes/refs.tsx(12,17): error TS2322: Type 'RefObject<HTMLDivElement | null>' is not assignable to type 'Ref<HTMLButtonElement> | undefined'.
  ```
  最后一条揭示第二重问题：**有 ref 的组件，ref 目标是内部按钮/输入，而非根节点**（`SoSelect.d.ts` 末行 `ForwardRefExoticComponent<SoSelectProps & RefAttributes<HTMLButtonElement>>`），消费者想做「外部点击关闭」「滚动定位」时拿不到容器。
- **对标**: Mantine 所有组件 `ref` 指根元素并另有 `getRef`/part refs（`focus()`/`blur()` 挂在实例上）；Radix 每个 compound 部件各自可 ref；AntD 对 `Select`/`DatePicker` 暴露 `ref` 且带 `focus/blur/scrollIntoView` 方法句柄。
- **建议**: ①全部组件补 `forwardRef`，语义统一为「根节点」；②已有内部 ref 的组件改为通过 `useImperativeHandle` 暴露 `{ focus(), blur(), nativeElement, scrollIntoView? }`，保留旧的目标元素语义时至少在 0.x 内以新增 prop（如 `rootRef`）过渡；③把 `SoField` 也纳入（它需要拿到控件容器以计算 label 关联）。
- **breaking**: 是（`SoSelect`/`SoDatePicker` 的 ref 类型会从 `HTMLButtonElement` 改变）。可先用「新增 `rootRef`」规避，1.0 再收敛为单一 `ref`。
- **迁移成本**: 中（32 个组件机械改动 + 每组件 1 条测试）。
- **验收标准**: `probes/refs.tsx` 对 40 个组件全部 `ref` 通过；`grep -rc "= forwardRef\|forwardRef(" src/components/*.tsx` 命中文件数 = 39；`verify-peer` 增加 ref 用例。

#### G0-3 无 per-part 样式注入（`classNames` / `styles` / `vars` / `unstyled` 全无）+ 组件内联样式不可覆盖

- **维度**: 主题与样式定制
- **证据**: `D:/tmp/probes-out/styling.txt` 8 条：

  ```text
  probes/styling.tsx(7,17): error TS2322: ... Property 'classNames' does not exist on type 'IntrinsicAttributes & SoButtonProps & RefAttributes<HTMLButtonElement>'. Did you mean 'className'?
  probes/styling.tsx(8,17): error TS2322: ... Property 'styles' does not exist on type 'IntrinsicAttributes & SoButtonProps & RefAttributes<HTMLButtonElement>'. Did you mean 'style'?
  probes/styling.tsx(9,17): error TS2322: ... Property 'vars' does not exist ...
  probes/styling.tsx(6,17): error TS2322: ... Property 'unstyled' does not exist ...
  ```
  并且 `className` 在多数组件落到根节点（`SoInput.tsx:98` 落 wrapper），但组件内部有 8 处内联样式（`SoSelect.tsx:444,489-490,516,571`；SoDatePicker、SoTooltip 各若干），内联优先级使 class 覆盖失效。`cx()` 是朴素 join（`src/utils.ts:12`），无冲突消解。
- **对标**: Mantine Styles API（本轮核实：`classNames` / `styles` / `vars` / `attributes` + 稳定类名 `.mantine-{Component}-{selector}` + `theme.components` + `Button.extend()`）；AntD `styles`/`classNames`（5.x 组件级）与 `theme.components`；shadcn 用 cva + `cn()`（tailwind-merge）从根上把合并交给消费者。
- **建议**: ①每组件定义 Parts 联合类型（键名沿用现有 BEM 元素，如 `trigger`/`menu`/`option`/`clear`），提供 `classNames?: Partial<Record<Part,string>>` 与 `styles?: Partial<Record<Part,CSSProperties>>`；②把 8 处内联样式移入 CSS；③提供 `cn()` 等价物（或允许注入自定义 merge 函数），使 `className="flex-col"` 不会被库内类悄悄覆盖；④可选 `unstyled`/`headless` 开关（只关装饰、保留结构与 ARIA），这是通往「无头」定位的最低成本一步。
- **breaking**: 否（全新增 props）。`unstyled` 的语义定义需一次定死。
- **迁移成本**: 中-高（40 组件 × Parts 定义，但可分批；先做 Table/Select/Modal/Input/Button 五个高频）。
- **验收标准**: 上述 4 个探针行改为「通过」；新增测试断言「传入 `classNames={{trigger:'x'}}` 后 `element.className` 含 `x`」；README 有 Parts 表与一个 Tailwind 覆盖示例。

#### G0-4 浮层挂载点 / 滚动锁 / z-index 不可配置

- **维度**: 工程消费 / 可访问性
- **证据**: `src/utils.ts:146` `Portal` 写死 `createPortal(children, document.body)`；`src/overlay.ts:23-37` 写死 `document.body.style.overflow`；`overlay.ts:4,34` `OVERLAY_Z_INDEX = 80` 以内联样式压制 `--so-z-modal`。`grep "getPopupContainer|container?:|mountNode|portalContainer" src/**` → **0 命中**（§0.5）。探针 `D:/tmp/probes-out/overlay.txt`：

  ```text
  probes/overlay.tsx(7,21): error TS2322: ... Property 'getContainer' does not exist on type 'IntrinsicAttributes & SoModalProps'.
  probes/overlay.tsx(9,54): error TS2322: ... Property 'getPopupContainer' does not exist on type 'IntrinsicAttributes & SoDropdownProps'.
  probes/overlay.tsx(12,30): error TS2322: Type '"topLeft"' is not assignable to type 'Placement | undefined'.
  ```
- **对标**: AntD `getPopupContainer(triggerNode)` / `getTargetContainer` 与 Modal `getContainer`（本轮核实存在于 ConfigProvider 文档表）；Mantine `Portal` 的 `target`；Radix `Portal` 的 `container`。`lockScroll` 在 Mantine Modal / Radix 生态是显式可关项。
- **建议**: ①`SoConfigProvider` 提供全局 `getPopupContainer`；各浮层组件加 `container?: HTMLElement | (() => HTMLElement)`；②加 `lockScroll?: boolean`（默认 true）并在锁定时补 scrollbar 宽度；③z-index 单一来源：JS 从 `--so-z-modal` 读取（或改为「CSS 负责层叠，JS 只负责递增序」并输出 `data-overlay-seed`）；④`placement` 词表统一到浮 UI 库现有 `top-start` 系，同时给 AntD 风格的 `topLeft` 做 alias（见 G1-6）。
- **breaking**: 否（新增 props）。z-index 单一来源若改变现值需列为 breaking。
- **迁移成本**: 低-中（`Portal`/`overlay.ts` 集中改动，组件侧只是透传）。
- **验收标准**: 探针中 `container`/`lockScroll`/`zIndex` 三行通过；新增测试：把 Dropdown 挂到 `overflow:auto` 的容器内不被裁切；`--so-z-modal` 改为 2000 后 Modal 的 overlay `z-index` 实际变为 ≥2000。

#### G0-5 缺表单编排层与 7 类阻断级组件

- **维度**: 组件覆盖面
- **证据**: `D:/tmp/probes-out/missing.txt`（32 条，摘录）：

  ```text
  probes/missing.tsx(1,10): error TS2305: Module '"soforge-design"' has no exported member 'SoForm'.
  probes/missing.tsx(1,86): error TS2305: Module '"soforge-design"' has no exported member 'SoInputNumber'.
  probes/missing.tsx(1,76): error TS2305: Module '"soforge-design"' has no exported member 'SoUpload'.
  probes/missing.tsx(1,30): error TS2305: Module '"soforge-design"' has no exported member 'SoTree'.
  probes/missing.tsx(1,52): error TS2305: Module '"soforge-design"' has no exported member 'SoCascader'.
  probes/missing.tsx(1,260): error TS2305: Module '"soforge-design"' has no exported member 'SoNotification'.
  probes/missing.tsx(1,294): error TS2305: Module '"soforge-design"' has no exported member 'SoPopover'.
  probes/missing.tsx(2,19): error TS2305: Module '"soforge-design"' has no exported member 'notification'.
  probes/missing.tsx(2,33): error TS2724: '"soforge-design"' has no exported member named 'Modal'. Did you mean 'SoModal'?
  ```
  另：`src/components/SoField.tsx:44,64-67` 只做 `cloneElement` 注入 `id`/`aria-*`，无 `name`、无值/校验上下文；`SoMessageHost.tsx` 只有顶部 toast（`MAX_MESSAGES = 5`、`DEFAULT_DURATION = 3200`），无角落卡片式 Notification；Modal 无命令式 API。
- **对标**: AntD 全家桶清单（§2.1）+ `Form.Item name/rules` + `notification` + `Modal.confirm`（并明确其静态方法不消费 ConfigProvider 上下文，推荐 `useForm/useMessage/useNotification` 钩子——本轮核实）；Mantine 有 `Form` 语义 + `notifications`/`modals` 两个官方扩展包；React Aria 提供 `NumberField`/`RangeCalendar`/`ComboBox` 等无头件。
- **建议**: 分两批。**批次 A（表单可用性优先）**: `SoForm`（Provider + `SoFormField`，自带 values/errors/touched，可注入外部校验器）→ `SoInputNumber` → `SoAutoComplete`（复用 Select 面板）→ `SoNotification` + `useNotification` → `SoModal.confirm` 风格的 `useModalConfirm()`。**批次 B（覆盖但对选型影响较小）**: `SoUpload`、`SoTree`/`SoTreeSelect`/`SoCascader`、`SoPopover`、`SoTimePicker`。`Transfer/Calendar/Watermark/QRCode/Mentions/Carousel/Image/Anchor/Affix/Splitter/FloatButton` 列入 §7 不做。
- **breaking**: 否（纯新增）。
- **迁移成本**: 高（批次 A 约 25–40 人日；批次 B 再 20+ 人日）——这是本清单里唯一「靠人力而非靠决策」解决的大项，因此路线选择（§5）主要围绕它展开。
- **验收标准**: 探针 `missing.tsx` 中批次 A 的 5 个符号改为存在且可用；一份「用 soforge + RHF + zod 写完整 CRUD 表单」的 playground 页面（≤200 行）无需自写控件；CHANGELOG 以 `Added` 记录。

#### G0-6 单 chunk + 无子路径 → 按需引入失效，体积与「轻量」定位冲突

- **维度**: 工程消费
- **证据**: §0.3 表：从源码打包 `SoButton` 只需 **826 B**，从发布产物打包需 **56,581 B（esbuild）/ 90,126 B（rollup）**；`dist/index.js` 第 4-5 行是模块级 `import { X, EyeOff, … } from "lucide-react"`（25 个图标）与 `import { useFloating, autoUpdate, offset, flip, shift, useDismiss, useInteractions, useHover, useFocus } from "@floating-ui/react"`；vite 配置为单一 lib entry（`vite.config.ts:32-38`，`rollupOptions` 无 `preserveModules`）。deep import 被拒：

  ```text
  ERR ERR_PACKAGE_PATH_NOT_EXPORTED :: Package subpath './dist/components/SoButton.js' is not defined by "exports" in D:\tmp\sforge-consumer\node_modules\soforge-design\package.json
  ```
  CSS 侧同样单体：`dist/styles.css` 69,630 B / gzip 10,509 B，349 个 `.so-*` 类全量随行。
- **对标**: 主流库普遍提供 `es/*` 或组件子路径出口（AntD、Mantine）、或干脆源码复制（shadcn，无 bundle 概念）；`@layer` 是 Tailwind 生态下样式共存的默认答案。
- **建议**: ①`vite.config.ts` 的 lib 构建改 `preserveModules: true`（并保留 `dist/index.js` 作为 barrel），或为 40 个组件各出一个 entry；②`exports` 增加 `"./components/*"`、`"./styles/*"`、`"./tokens"`，并把 `sideEffects` 精确到真实副作用文件；③`dist/styles.css` 外层加 `@layer so-tokens, so-base, so-components;`；④在 `pack:check` 增加一条体积/可达性断言（例如「单组件 import 的 min 字节数 ≤ 全量的 20%」），把这条指标变成闸门而不是每次手测。
- **breaking**: 产物形态变化对打包器无感；**加 `@layer` 是行为变更**（层内优先级低于未加层的历史消费者）→ 归为 breaking，需在 1.0 或 `0.3.0` 的 `### Breaking` 段落声明并给迁移说明。
- **迁移成本**: 低（打包与 `exports` 半天）+ 中（`@layer` 需要回归视觉）。
- **验收标准**: 同一探针重跑 `esbuild`/`vite build`：SoButton-only ≤ 12 KB（min，含依赖）；`soforge-design/components/button` 可解析；`pack:check` 新增断言在 CI 绿；README「Package entry points」表补组件子路径行。

### P1（应该做）

#### G1-1 没有全局默认层（无 `SoConfigProvider` 等价物）

- **维度**: API 一致性 / 主题 / 工程
- **证据**: 运行时值清单里没有 provider 之外的配置入口（§0.2：`ThemeProvider` `LocaleProvider` `MessageProvider` 三个，各自只管一件事）；size/disabled/图标/挂载点只能逐实例传。`grep "componentSize\|componentDisabled" src` → 0 命中。
- **对标**: AntD `ConfigProvider`（本轮核实其 props 表含 `componentSize: 'small'|'middle'|'large'`、`componentDisabled`、`direction`、`locale`、`theme`、`getPopupContainer`、`prefixCls`、`renderEmpty`、`variant`、`virtual`、`warning.strict`，并有 `ConfigProvider.config({ holderRender })` 与 `ConfigProvider.useConfig()`）；Mantine `MantineProvider theme.components` + `classNamesPrefix`。
- **建议**: 合并 Theme/Locale/Message 三个 provider 为 `SoConfigProvider`（保留旧名 alias），承载 `componentSize` / `componentDisabled` / `getPopupContainer` / `iconRegistry` / `locale` / `renderEmpty`。
- **breaking**: 新增 provider 不 breaking；旧的三个 provider 转 alias 属软废弃。
- **迁移成本**: 中（要新增 4 个 context 层叠，注意 `useControllableState` 的优先级：实例 props > context > 默认）。
- **验收**: `<SoConfigProvider componentSize="small">` 下所有控件实测高度 = `--so-control-height-small`；`componentDisabled` 使表单控件整体禁用；两者均有测试。

#### G1-2 属性透传三档不一致，闭合接口挡掉 `style`

- **维度**: API 一致性
- **证据**（`D:/tmp/probes-out/passthrough.txt`）:

  ```text
  probes/passthrough.tsx(10,17): error TS2322: ... Property 'style' does not exist on type 'IntrinsicAttributes & SoSelectProps & RefAttributes<HTMLButtonElement>'.
  probes/passthrough.tsx(11,21): error TS2322: ... Property 'style' does not exist on type 'IntrinsicAttributes & SoDatePickerProps & RefAttributes<HTMLButtonElement>'.
  ```
  源头 `SoSelect.tsx:45-49`、`SoDatePicker.d.ts:5`（`extends Pick<AriaAttributes, …>`）。同文件里 `data-testid` 在 SoInput/SoButton/SoTable/SoModal/SoCard 上**通过**，说明旧 P1-2 大面积已修，只剩 4 个闭合接口（Select / DatePicker / Popconfirm / Tooltip）。
- **对标**: 主流做法是所有组件 `extends HTMLAttributes<根元素>` 再 `Omit` 占用键（注释里已见此约定，如 `SoMenu.tsx:37-38`）。
- **建议**: 四个闭合接口改为 `Omit<HTMLAttributes<…>, 'onChange'|…>` 交叉 `AriaAttributes`，与其余 36 个组件对齐。
- **breaking**: 否（放宽类型）。
- **迁移成本**: 低（4 个接口 + `public-types.test.ts` 补断言）。
- **验收**: `passthrough.txt` 两条消失；新增测试断言 `style`/`data-*`/`onClick` 落在根节点。

#### G1-3 受控命名轴仍有 5 套，且 `SoPagination` 的受控/非受控不成对

- **维度**: API 一致性
- **证据**: `currentPage` + `defaultPage`（`SoPagination.d.ts:10-13`，注意 `default` 后接的是 `Page` 而非 `CurrentPage`）、`activeKey`/`defaultActiveKey`（Collapse）、`selectedKey`/`defaultSelectedKey`（Menu）、`visible`/`defaultVisible`（`SoTag.d.ts:16-20`，同时还有 `onVisibleChange` **和** `onOpenChange` 两个别名 + `onClose`）、`current`（Steps 只读）。回调名 `onCheckedChange`（3 处）、`onVisibleChange`（Tag）、`onSelect`+`onValueChange`（Menu，且 `onValueChange(item)` 传的是**项**而非值）。
- **对标**: Radix 全线 `value`/`defaultValue`/`onValueChange` 与 `open`/`defaultOpen`/`onOpenChange`（本轮核实 Tabs 页）；Mantine 全线 `value`/`onChange` + `defaultValue`。
- **建议**: 统一为 `value`/`defaultValue`/`onValueChange`（+ 现有 `onChange` 别名保留）；`SoMenu.onValueChange` 改为传 `key: string`；`SoTag` 三别名收敛到 `open` 系（Tag 语义是「存在与否」，建议 `open`+`onOpenChange`，`visible` 标 deprecated）。
- **breaking**: 是（改名与语义变更）。可在 0.x 期间「新名为主 + 旧名 alias + `@deprecated` 注释」，1.0 移除旧名。
- **迁移成本**: 中（约 6 组件 props 面 + `naming-vocabulary.test.tsx` 需同步放宽/收紧）。
- **验收**: 全库 `grep -n "activeKey\|selectedKey\|defaultVisible\|currentPage" src/components/*.tsx` 只剩带 `@deprecated` 注释的兼容分支；每对 alias 有「同时传新名与旧名时新名胜出」的测试。

#### G1-4 列表项字段名 `title` vs `label` 分裂

- **维度**: API 一致性
- **证据**: `node /d/tmp/item-label.mjs` → `label` 系 8 个（SelectOption / MenuItem / DropdownItem / SegmentedOption / RadioOption / CheckboxOption / DescriptionItem / TimelineItem），`title` 系 4 个（`SoTabItem.title`（`SoTabs.tsx:7`）、`SoStepItem`、`SoBreadcrumbItem`、`SoCollapseItem` 且 Collapse 同时有 `title` + `label?`，`SoTimelineItem` 也是 `title` + `label` 并存）。探针实证：`probes/refs.tsx(15,45): error TS2353: Object literal may only specify known properties, and 'label' does not exist in type 'SoTabItem'.`
- **对标**: AntD 统一 `label`（Menu/Tabs/Steps/Breadcrumb items）；Radix/CVA 侧不存在该轴。
- **建议**: 统一 `label` 为规范名，`title` 作为 alias 接受（并因原生 `title` 提示语义冲突而标 deprecated）；`SoCollapseItem`/`SoTimelineItem` 的双字段必须先定义胜出规则。
- **breaking**: 是（若移除 `title`）。分两步：0.x 加 alias + 注释，1.0 收敛。
- **迁移成本**: 低-中（4 个接口 + 文档 + 测试）。
- **验收**: 同一份 `items` 数组字面量（`{key,label}`）在 Tabs/Menu/Steps/Breadcrumb/Collapse 上全部编译通过。

#### G1-5 轴向属性三套拼写 + 一处同名异义

- **维度**: API 一致性
- **证据**: `SoSpace.tsx:7` `direction: 'horizontal'|'vertical'`；`SoRadio.tsx:6,39` `SoRadioGroupDirection` + `direction`；`SoCheckboxGroup.tsx:6,26` `SoCheckboxGroupOrientation` + `orientation`；`SoMenu` 用 `mode: SoMenuMode` 表达轴向；`SoDivider.tsx:7` `orientation: 'left'|'center'|'right'`（**同名不同义**）。
- **对标**: Radix 一律 `orientation: 'horizontal'|'vertical'`（本轮核实 Tabs 页含 `orientation`）。
- **建议**: 统一 `orientation`，`direction`/`mode` 留 alias；Divider 的改名 `align`。
- **breaking**: 是（Divider 与 Menu 的语义改名）。
- **迁移成本**: 低。
- **验收**: `SoDividerProps` 不再有 `orientation`；`grep -rn "orientation: 'left'" src` → 0。

#### G1-6 `placement` 词表分裂且把第三方类型写进公开 API

- **维度**: API 一致性 / 工程
- **证据**: `dist/components/SoTooltip.d.ts:1,3` → `import type { Placement } from '@floating-ui/react'; export type SoTooltipPlacement = Placement;`；`SoDropdown.d.ts:12` 另有一份手写 12 值联合（`top-start` 系）；Popconfirm 又一份。探针实证：`probes/overlay.tsx(12,30): error TS2322: Type '"topLeft"' is not assignable to type 'Placement | undefined'.`
- **对标**: AntD 的 `topLeft`/`bottomRight` 词表（其 `popupPlacement` 系）；Radix 用 `side` + `align` + `sideOffset`（本轮核实 Tabs 页未直接涉及，浮层页未逐条核实 → 标「未核实」）。
- **建议**: 自建 `SoPlacement` 联合类型（不再别名到 `Placement`），同时接受 AntD 风格别名（`topLeft` → `top-start`）；把 `@floating-ui` 类型从公开 `.d.ts` 中隔离（内部映射）。
- **breaking**: 否（增加别名 + 收窄类型来源；移除第三方类型引用对纯 TS 消费者是修复）。
- **迁移成本**: 低（3 个组件 + 一个映射表）。
- **验收**: `grep -n "@floating-ui" dist/components/*.d.ts` 不再出现在 props 类型位置；`probes/overlay.tsx(12)` 通过。

#### G1-7 `SoTable` 的类型与能力面：`render` 值是 `unknown`、无 `type: 'radio'`、无 `virtual`

- **维度**: 类型与导出 / 组件覆盖面
- **证据**: `src/components/SoTable.tsx:38` `render?: (value: unknown, row: T, index: number) => ReactNode` → 探针 `probes/table.tsx(8,64): error TS18046: 'v' is of type 'unknown'.`；`probes/table.tsx(19,25): error TS2353: ... 'type' does not exist in type 'SoTableRowSelection<Asset>'`；`probes/table.tsx(20,46): error TS2322: ... Property 'virtual' does not exist …`。同时 `rowKey` 必填（`SoTable.tsx:61`），`T extends object`（`:27`）说明旧 P1-3 已修（探针 `interface Asset` 行模型编译通过）。
- **对标**: AntD `columns[].render(value, record, index)` 的 `value` 由 `dataIndex` 推导；Mantine `Table` 用 `getCellRef`/自定义 `T` 泛型 + `@mantine/datasets` 的 `useVirtualizer` 组合；TanStack Table 是类型化 cell 的事实参照。
- **建议**: ①`SoTableColumn<T, K extends keyof T>` + `key: K` 使 `render` 第一参数推导为 `T[K]`（保留 `renderValue?: (row: T) => unknown` 出口以支持计算列）；②`rowSelection.type?: 'checkbox'|'radio'`；③`virtual` + `height` 需要 G0-4 的容器暴露；④列过滤/固定列/`summary` 列入批次 B（G0-5 之后）。
- **breaking**: 否（泛型加默认参 + 新增 props）。
- **迁移成本**: 中（泛型改造需覆盖 `ColumnField`/`RowsSource` 两个既有联合类型，测试量大）。
- **验收**: `probes/table.tsx(8,9)` 两行消失（`v` 推导为 `number`/`string[]`）；`rowSelection.type='radio'` 编译并通过单选行为测试。

#### G1-8 多语言：无 `enUS`、回落中文、日期格式与周起始硬编码、无复数

- **维度**: 国际化
- **证据**: `src/locale.tsx:171-177`（`defineLocale` 以 `zhCN` 为 base）、`SoDatePicker.tsx:102-110`（`YYYY-MM-DD` 硬编码）、`:387`（`(date.getDay()+6)%7` 固定周一起算）、`locale.tsx:203-206`（`formatString` 仅花括号替换，无 `Intl`）。探针 `probes/i18n.tsx(5,32): error TS2353: Object literal may only specify known properties, and 'ok' does not exist in type '{ locale?: string } & Partial<SoLocaleStrings>'.`（键名需精确匹配，报错文本本身是好的，但没有 `enUS` 起点让这件事变成 63 次查表）。
- **对标**: React Aria `I18nProvider` + `useDateFormatter`（未核实细节）；Mantine 文档明确要求 dayjs locale 同步；AntD `ConfigProvider locale={en_US}`。
- **建议**: 见 §2.5 四条（发 `enUS`、`format`/`weekStartsOn` props、缺键报告、废弃 `labelEn`）。
- **breaking**: 否（新增 locale 与可选 props）。
- **迁移成本**: 低（`enUS` 一次翻译；`Intl` 化约 1 人日）。
- **验收**: 切到 `enUS` 后 `SoPagination`/`SoDatePicker` 截图无中文；`<SoDatePicker weekStartsOn={0} format={{ dateStyle: 'medium' }}>` 输出美式日期；`defineLocale({...}, { reportMissing: true })` 能对缺键抛/警告。

#### G1-9 消费形态：0 个 `'use client'`、无 `require` / `react-server` 条件

- **维度**: 工程消费
- **证据**: §0.5（`'use client'` 命中 0）；`package.json:29-38` 的 `exports` 只有 `types`/`import`/`default`。SSR 侧本身是干净的（顶层无 `window` 赋值、`Portal` 有 `typeof document` 守卫、`ssr.test.tsx` 45 例）。
- **对标**: Radix/Mantine/AntD 在客户端组件文件头注入 `'use client'`；主流包普遍提供 CJS 或 `react-server` 条件（本轮未逐条核实具体包，仅陈述定位）。
- **建议**: ①`vite.config.ts` 对含 hook 的产物加 `banner: { js: "'use client'" }`（或在源码分文件标注并让 vite 保留）；②是否补 CJS 属产品决策（旧 P2-1 判「不做」），若维持 ESM-only，需在 README 给出 jest `transform` 与 `moduleNameMapper` 配方。
- **breaking**: 否。
- **迁移成本**: 低（1 行 banner + 1 段 README）。
- **验收**: Next 14/15 App Router 的 Server Component 里 `import { SoButton }` + 在 Client 包装下渲染无警告；`node -e "require('soforge-design')"` 的失败信息在 README 有对应说明。

#### G1-10 无 deprecation 通道、无 codemod，而 §3 至少 7 条是 breaking

- **维度**: 工程 / 文档
- **证据**: `grep -rn "@deprecated" src dist` → **0**；`ls scripts/` 只有 5 个 census/verify 脚本；现有迁移能力体现在 CHANGELOG 0.2.0 的文字描述（「an editor regex or `sed` migration」）而非工具。
- **对标**: 主流库用 `@deprecated` JSDoc（IDE 直接划删除线）+ `codemod`/`upgrade` 工具（AntD 有 `@ant-design/codemod-v4/v5`；MUI 有 `codemod` 目录）。
- **建议**: ①本轮所有 breaking 项必须先加 `@deprecated` + 一条 `deprecated-usage.test.tsx`；②发一个 `scripts/codemod/` 与 `npx soforge-codemod` 入口（jscodeshift，处理 G1-2/3/4/5 的改名）；③CHANGELOG 增加 `### Deprecated` / `### Removed` 段（Keep a Changelog 已支持）。
- **breaking**: 不适用。
- **迁移成本**: 低-中（codemod 半天，前提是改名规则机械可判）。
- **验收**: 对 0.2.1 的 README 示例代码跑 codemod 后 `tsc --noEmit` 0 error；`@deprecated` 数量 ≥ breaking 条目数。

#### G1-11 文档面：0 份组件 API 表、类型即文档覆盖 6.9%、playground 无表单/多语言页

- **维度**: 文档可发现性
- **证据**: `ls docs/` → 3 个内部审计文档；README 19 个标题里无组件级小节（§0.5）；`.d.ts` 507 成员 / 35 带 JSDoc；`grep "useLocale\|defineLocale" playground/src/main.tsx` → 0 命中（多语言链路无可视验证），也无 RHF 集成页。
- **对标**: 主流做法见 §2.8。
- **建议**: ①脚本从 `dist/components/*.d.ts` 生成 `docs/api/*.md`（纳入 `gen:*` 系列与 CI 漂移检查，和现有 `gen:tokens` 同构）；②playground 补「Form（RHF+zod）」「Locale 切换」「样式覆盖（classNames）」三页；③README 每类组件加一行「props 表见 `docs/api/So*.md`」。
- **breaking**: 否。
- **迁移成本**: 中（文档生成器 1–2 人日，三页 playground 2 人日）。
- **验收**: `docs/api/` 覆盖 40 个组件；`gen:api` 在 CI 有漂移断言；JSDoc 成员覆盖率 ≥ 80%。

#### G1-12 没有组合式 API（compound parts / `asChild` / 多态 `component`）

- **维度**: API 一致性
- **证据**（`D:/tmp/probes-out/composition.txt`）:

  ```text
  probes/composition.tsx(6,17): error TS2339: Property 'Root' does not exist on type 'ForwardRefExoticComponent<SoSelectProps & RefAttributes<HTMLButtonElement>>'.
  probes/composition.tsx(7,17): error TS2322: ... Property 'component' does not exist ...
  probes/composition.tsx(8,17): error TS2322: ... Property 'as' does not exist ...
  probes/composition.tsx(10,16): error TS2322: ... Property 'slots' does not exist on type 'IntrinsicAttributes & SoModalProps'. Did you mean 'slot'?
  probes/composition.tsx(14,16): error TS2322: ... Property 'renderPrefix' does not exist ...
  ```
  （`prefix`/`suffix` 这类 ReactNode 插槽是**有**的，报错只针对 `renderPrefix` 函数式插槽。）
- **对标**: Radix compound + `asChild`（本轮核实）；Mantine `component` 多态；Headless UI `as`/`render`（未核实细节）；shadcn 的 `buttonVariants()` 让 `<a>` 直接复用按钮样式。
- **建议**: 最低成本方案是 **两个**：①`SoButton` 增加 `href`/`as`（渲染 `<a>`，同 shadcn 用 `buttonVariants` 的意图）；②导出 `soButtonVariants({variant,size})` 之类的纯函数，让外部元素复用 class。compound parts 只在 `SoSelect`/`SoModal`/`SoTable` 三处评估（工作量大，见 §5 路线 B）。
- **breaking**: 否。
- **迁移成本**: 低（①②）/ 高（compound）。
- **验收**: `<SoButton href="/x">` 渲染 `<a class="so-button …">`；`soButtonVariants({variant:'ghost'})` 返回字符串 class。

#### G1-13 内置图标不可全局替换（lucide 硬绑定）

- **维度**: 工程消费 / 主题
- **证据**: 19 条 lucide import / 18 个文件 / 25 个图标（§0.5）；实例级 `icon`/`leftIcon`/`rightIcon` 只有 11 个组件有；清除键 `X`、chevron、空态插画、message 状态符无替换口。
- **对标**: AntD 的 `Icon` 组件 + `iconFont`/`IconProvider` 老机制与 `ConfigProvider` 现行位置（细节未核实）；shadcn 直接把图标当 children 传（无内置图标）。
- **建议**: `SoConfigProvider icon={…}` 注册表（键：`clear` `close` `chevronDown` `check` `search` `info` `success` `warning` `danger` `empty`…），默认值仍是当前 lucide 组件；这样 lucide 从「硬依赖」降级为「默认实现」，G0-6 的体积问题也随之可控。
- **breaking**: 否。
- **迁移成本**: 低-中（约 25 个替换点）。
- **验收**: 用自定义图标集（如 `tabler` 组件）注入后，playground 截图无任何 lucide DOM。

### 附：词表拒绝实测（说明「刻意拒绝」是有闸门的）

`D:/tmp/probes-out/enum.txt`（11 条，均为预期内的编译拒绝，非缺陷）：

```text
probes/enum.tsx(6,17): error TS2322: Type '"medium"' is not assignable to type 'SoButtonSize | undefined'.
probes/enum.tsx(7,16): error TS2322: Type '"md"' is not assignable to type 'SoInputSize | undefined'.
probes/enum.tsx(9,14): error TS2322: Type '"processing"' is not assignable to type 'SoSemanticTone | undefined'.
probes/enum.tsx(12,37): error TS2322: Type '"middle"' is not assignable to type 'number | "small" | "default" | "large" | undefined'.
probes/enum.tsx(14,16): error TS2322: Type '"compact"' is not assignable to type 'SoTableSize | undefined'.
probes/enum.tsx(15,17): error TS2322: Type '"text"' is not assignable to type 'SoButtonVariant | undefined'.
```
这些由 `src/naming-vocabulary.test.tsx`（5 例）锁定，是相对同类库少见的纪律。需要改的只是把 `medium`/`middle` 作为**别名接受**（见 G1-1 的 `componentSize` 讨论，AntD 用 `middle`，Radix/Mantine 用 `medium`/`md`），其余保持拒绝。

### P2（可延后）

| 编号 | 一句话问题 | 维度 | 证据 | 对标 | 建议 | breaking | 成本 | 验收标准 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| G2-1 | `@media (forced-colors: active)` 与 `prefers-color-scheme` 各 0 处；高对比模式下 `box-shadow` 焦点环会被系统丢弃 | 可访问性 / 主题 | §0.5 计数 0/0（旧 P2-4 仍在） | Mantine/AntD 有 forced-colors 段落（未核实细节） | 补 forced-colors 块：焦点环改 `outline`，边框色用系统色关键字；`prefers-color-scheme` 仅在文档说明为「刻意不支持」（与显式皮肤定位冲突） | 否 | 中 | 强制对比模式截图下 8 个控件焦点可见 |
| G2-2 | `color-mix()` 56 处、`@supports` 0 处 → 老浏览器语义色/阴影静默丢失 | 主题 / 工程 | §0.5 | 主流库以构建期展开或 `@supports` 兜底（未核实） | 要么在 `gen:tokens` 里预计算回退值，要么把 browserslist 收紧并把「无兜底」写进 README 支持矩阵 | 否 | 低 | 在 `@supports not (color: color-mix(…))` 下截图不含透明语义色块 |
| G2-3 | z-index 双源：`--so-z-modal: 80`（tokens.css:50）与 `OVERLAY_Z_INDEX = 80`（overlay.ts:4），改 token 对 Modal/Drawer 无效 | 主题 | grep 命中 2 处（§0.5、G0-4） | 单一来源是主流（AntD `zIndex` 变体 token，未核实） | 与 G0-4 一并解决；短期先在 README 标注「`--so-z-modal` 不影响 JS 层叠」 | 否（若保持默认值不变） | 低 | 改 `--so-z-modal: 2000` 后 Modal overlay 实测 ≥2000 |
| G2-4 | 仍有 1 处 index key：`src/components/SoSteps.tsx:28`（`SoStepItem` 无 `key` 字段） | API 一致性 | `grep -rn "key={index}" src/components/*.tsx \| grep -v test` = 1 | 数据驱动列表要求稳定 key | `SoStepItem` 加可选 `key`，缺失时回落 index 并在 dev 提示 | 否（加可选字段） | 低 | Steps 测试新增「中间插入一步后 DOM 不复用」断言 |
| G2-5 | `dist/index.js.map` 394,853 B，占解包 49.4% | 工程 | §0.3 | 主流库多不发 map 或发到独立入口 | 维持现状（可调试是有意选择）；若要瘦身，`vite.config.ts:30` 一行 + 在 README 说明排障取舍 | 否 | 极低 | 决策记录进 CHANGELOG，不要求改动 |
| G2-6 | 表格无内置虚拟滚动/列过滤/固定列（`probes/table.tsx(20,46)` `virtual` 不存在） | 覆盖面 | 探针 + `SoTable` props 清单 | AntD `virtual`（ConfigProvider 表可见）、TanStack | 依赖 G0-4 的容器暴露后再做，排在批次 B 之后 | 否 | 中 | >2,000 行 demo 首屏 <16ms 帧时间（playground 实测记录） |
| G2-7 | `!important` 5 处（styles.css:2373,2374,2417 + reduced-motion 块内 2 处） | 主题 | §0.4-5 | 无 `@layer` 时是常见代偿 | 与 G0-6 的 `@layer` 一并清除（3 处 padding 覆盖可用更高特异性的结构选择器） | 否 | 低 | 非 reduced-motion 场景下 `!important` 计数为 0 |
| G2-8 | `tokens.css:1` 的 51 个变量写在未限定 `:root` → 同名变量仍会覆盖宿主自定义属性（绘制层已隔离，旧 P0-2 已修） | 主题 | `styles.css:3-28` 全部门控在 `html[data-so-theme]` | Radix Themes 支持作用域容器 | 若要支持子树主题（G0-3/§2.4），把 `:root` 改为 `html[data-so-theme], [data-so-theme]`；否则文档说明该副作用面 | 是（选择器变更影响优先级） | 低 | 宿主页自定义 `--so-color-text` 在无 provider 时不被覆盖（新增 style-scope 测试） |

## §4 对 docs/RELEASE-GAPS.md 的复核表

`docs/RELEASE-GAPS.md` 是 0.1.0 时代的审计（195,008 B，编号 `P0-1…P0-6 / P1-1…P1-18 / P2-1…P2-10`），其中的 `Ui*` 命名与 `src/index.ts` 行号属旧基线。下表**只复算「机制是否仍在」**，一律以产物层计数或直接读函数体为准，不使用旧行号。

### 4.1 P0 条目

| 旧编号 | 旧断言（摘要） | 复算结论 | 本轮证据 | 新编号 |
| --- | --- | --- | --- | --- |
| P0-1 | 描述宣称 45 个组件，与实测不符 | **已修** | `package.json:4` 现写「40 a11y-aware components」；实测 `So*` 运行时值 = 40（§0.2）；`scripts/check-package.mjs:187-203` 把「宣称数 = 产物 `So*` 数」做成断言 | — |
| P0-2 | 导入 CSS 即改写宿主 `:root` 字体/底色 | **已修** | `src/styles/styles.css:3,13,22,26,28` 全部以 `html[data-so-theme]` 为门；`src/style-scope.test.ts`（7 例）锁定；注释里还记录了该缺陷的漏检原因 | G2-8（残留：变量仍写在未限定 `:root`） |
| P0-3 | 受控回调 5 套并存，其余控件传 `onChange` 直接编译报错 | **部分修复** | 「传 `onChange` 报错」已消失：12 个组件同时暴露 `onChange` 别名（`grep "onChange?:" dist/components/*.d.ts` = 12，且 JSDoc 注明 Alias）；但 `onCheckedChange`(3)/`onVisibleChange`(Tag)/`onSelect`(Menu)/`onCurrentPageChange`(Pagination) 仍并存，Menu 的 `onValueChange` 传的是 item 而非 value | G1-3 |
| P0-4 | `resolveThemeVars` 无法满足 SSR 预设 token 取法 | **已修** | `src/theme-config.ts:117` 新增 `getPresetVars(theme, mode)`（无 DOM）；README「SSR」段与 `src/preset-tokens.test.ts`（12 例）覆盖 | — |
| P0-5 | light 模式语义色不达 WCAG AA | **已修** | `tokens.css:161-163`（ironcore/light）与 `:194-196`（nexus/light）已定义 success/warning/danger；用本包 `contrastRatio`+`mixColors` 实测：daylight 三个语义色在其 12% tint 底上 **5.93 / 5.88 / 6.72:1**，ironcore-light danger **6.72:1**（脚本 `D:/tmp/contrast-recheck.mjs`） | — |
| P0-6 | 中文文案与 `aria-label` 不可覆盖 | **已修** | `LocaleProvider`/`useLocale`/`defineLocale`/63 键存在，18 个组件真实消费；组件内**非注释中文字面量 0**、**静态 `aria-label="` 0**（§0.5） | G1-8（残留：只有 zhCN、日期格式硬编码） |

### 4.2 P1 条目

| 旧编号 | 旧断言（摘要） | 复算结论 | 本轮证据 | 新编号 |
| --- | --- | --- | --- | --- |
| P1-1 | 39 个组件只有 1 个转发 ref | **部分修复** | 现为 8 个（`grep -rc "= forwardRef"`），仍缺 32 个；且这 8 个的 ref 目标是内部控件而非根节点 | G0-2 |
| P1-2 | 40 个 Props 接口中 26 个封闭 | **部分修复** | 探针证明 `data-*` 在 Input/Button/Table/Modal/Card 上已可通过；仍闭合的只有 Select / DatePicker / Popconfirm / Tooltip（`extends Pick<AriaAttributes, …>`，`SoSelect.tsx:45-49`） | G1-2 |
| P1-3 | `T extends Record<string, unknown>` 拒绝 interface 行模型 | **已修** | `SoTable.tsx:27` 为 `T extends object`；探针用 `interface Asset` 编译通过（`probes/table.tsx` 无该报错） | — |
| P1-4 | 9 个公开类型未再导出 | **已修** | declared 120 = re-exported 120，缺 0（`node /d/tmp/type-export-audit.mjs`） | — |
| P1-5 | 枚举轴命名不统一 | **仍在** | `direction`/`orientation`/`mode` 三套 + Divider 同名异义；`title`/`label` 分裂；`SoAlertType='error'` vs `SoSemanticTone='danger'`；`currentPage`+`defaultPage`；`error: string` vs `error: ReactNode` | G1-3 / G1-4 / G1-5 / §2.2 |
| P1-6 | `Modal.onConfirm` 无错误出口 | **已修** | `dist/components/SoModal.d.ts` 含 `onConfirmError`（与 Popconfirm 对齐） | — |
| P1-7 | 浮层开合能力四档不齐 | **已修** | Modal/Drawer 有 `open`+`defaultOpen`+`onOpenChange`；Select/DatePicker/Dropdown/Tooltip 同 | — |
| P1-8 | Modal 关闭即 `return null`，无退场 | **已修** | `src/overlay.ts:254-271` `useOverlayLifecycle` 返回 `mounted/expanded/zIndex`，Modal:83 与 Drawer:69 共用；`modal-lifecycle.test.tsx`（7 例）+ `drawer-lifecycle.test.tsx`（5 例） | — |
| P1-9 | 全仓 0 处 `scrollIntoView` | **已修** | 非测试命中 7 处（Select/Menu/Dropdown/DatePicker 等键盘导航） | — |
| P1-10 | 写了不存在的 `color-scheme` HTML 属性（伪验证） | **已修** | `src/theme.tsx:133` 改为 `root.style.setProperty('color-scheme', resolvedMode)`；`:121-122` 卸载时还原；旧断言已被替换 | — |
| P1-11 | `UiSpace` 数字 size 是静默空操作 | **已修** | `SoSpace.tsx:56-57` 写 `--so-space-gap`，`styles.css:2324 gap: var(--so-space-gap, 8px)` 消费（另有 :2329/:2333 的 small/large） | — |
| P1-12 | 4 个 token 无消费者且被 README 宣传 | **部分修复** | 复算：51 个中零消费者 **1 个** = `--so-color-on-secondary`；`--so-color-secondary` 仅 `playground/src/playground.css` 1 处；`--so-decoration`/`--so-color-pressed-overlay` 已不在表中；`README.md:80` 已改为诚实说明「no shipped component reads them yet」 | — |
| P1-13 | 打包契约三处名不副实 | **已修** | `exports` 现为 `.` / `./styles.css` / `./tokens.css` / `./package.json`，无 `theme.css` 双指；`./tokens.css` 已可解析 | G0-6（新差距：无组件子路径） |
| P1-14 | 缺 repository/bugs/homepage/author | **已修** | `package.json:7-26` 四字段齐备 | — |
| P1-15 | `pack:check` 只查存在性、无消费侧冒烟 | **已修** | `scripts/check-package.mjs:187-203` 有计数一致性断言；新增 `scripts/verify-peer.mjs` 从注册表实装 + `@types/react@18.2` 冒烟 4 个真实用法；CI 跑 `pack:check --skip-registry` 与 `verify:peer` | G1-10（残留：`@deprecated` 通道仍无） |
| P1-16 | SSR 声明覆盖全部组件、实测只测 1 个 | **已修** | `src/ssr.test.tsx:156-162` 断言「每个 `So*` 导出都在 smokeCases 中」且 `covered.size === 40`；文件级 `@vitest-environment node`；共 45 例 | — |
| P1-17 | 只在 React 19 上验证过 | **已修** | `scripts/verify-peer.mjs` 装 `react@18.2.0 + @types/react@^18.2`、`skipLibCheck: false`，并区分「React 18 独有 / 工作树已有 / 消费方用法」三类诊断；CI 有 Peer contract 步骤 | — |
| P1-18 | README 无浏览器范围、reduced-motion 有漏 | **部分修复** | `package.json:49-54` 有 browserslist；README「Browser and React support」段说明 `color-mix()`/`:where()` 依赖；`@media (prefers-reduced-motion)` 块（styles.css:3472）含 `animation/transition: none !important` 兜底；但 `@supports` 仍 0，无降级路径 | G2-2 |

### 4.3 P2 条目（旧文档判定「不做」，本轮重新给结论）

| 旧编号 | 旧断言 | 复算结论 | 本轮证据 / 新编号 |
| --- | --- | --- | --- |
| P2-1 | 仅 ESM、无 `require` 条件 | **仍在**（产品决策，但需文档配方） | `package.json:29-38`；→ G1-9 |
| P2-2 | 无 CI | **已修** | `.github/workflows/ci.yml`：Node 18/22 矩阵 + Install / gen:tokens 漂移 / typecheck / playground typecheck / test / build / pack:check / peer contract 八段 |
| P2-3 | 无 CHANGELOG / CONTRIBUTING / tag | **部分修复** | `CHANGELOG.md` 633 行、Keep a Changelog + SemVer，0.2.1 段落含字节归因；`git tag` = 2；CONTRIBUTING 仍缺 |
| P2-4 | forced-colors / prefers-color-scheme 缺失 | **仍在** → G2-1（本轮把 forced-colors 上调为「1.0 前应做」，理由：双环 `box-shadow` 焦点环在高对比模式下必然失效，与「a11y-aware」的自我宣称直接冲突） |
| P2-5 | 预设字体依赖非系统字体 | **仍在**（刻意） | `tokens.css:37-38,91-92,133-134` 依赖 Rajdhani/Orbitron/HarmonyOS Sans SC，无 `@font-face`；README 已说明回退 → 维持不做 |
| P2-6 | `rowKey: string` 未收紧 | **仍在** | `SoTable.tsx:61`；→ G1-7（与 `render` 值类型一并处理） |
| P2-7 | 焦点陷阱只拦 Tab，无 `inert` | **仍在** | `src/overlay.ts:103` `trapFocus` 走 keydown；无 `focusin` 兜底、背景无 `inert` → §2.6 上调为「1.0 前应做」（与滚动锁补偿同批） |
| P2-8 | z-index 双源 | **仍在** → G2-3 |
| P2-9 | 4 处 index key | **部分修复** | 现剩 1 处（`SoSteps.tsx:28`）→ G2-4 |
| P2-10 | dist 未压缩 + 随包发 map | **仍在**（刻意） | `dist/index.js.map` 394,853 B / 解包 799,333 B = 49.4% → G2-5 |

**小结.** 旧审计的 6 个 P0 已全部关闭（1 个部分残留），18 个 P1 中 **11 已修 / 5 部分 / 2 仍在**，10 个 P2 中 **1 已修 / 2 部分 / 7 仍在（多数为刻意）**。因此本轮的结论不是「旧账未清」，而是**旧账清在了正确的地方（契约、发布元数据、测试），而接口形态层面的债集中暴露在消费侧**——这正是 §3 里 G0-1…G0-6 的由来。

## §5 三条定位路线

### 路线 A：继续「小而美的三主题全家桶」（扩组件 + 收接口）

- **内涵**: 保持「带样式组件库」形态，把 §2.1 的阻断项补到 55–60 个组件，同时用 `SoConfigProvider` 把默认层补齐。
- **收益**: 复用现有全部资产（3,702 行 CSS、217 测试、5 个发布闸门、命名纪律）；对使用者心智零变更；发版节奏可保持 0.x 小步。
- **成本**: 组件补齐是线性人力（批次 A 约 25–40 人日，批次 B 再 20+），且每补一个组件就多一份 a11y/主题/文案回归面；与 AntD/Mantine 正面竞争覆盖面没有胜算，这是路线本身的天花板。
- **对 G 条目**: 解 G0-5、G1-1；但**不自动**解 G0-1/G0-2/G0-3/G0-4/G0-6（它们与组件数量无关）。

### 路线 B：转「无头 + 主题层」双出口

- **内涵**: 把 DOM 结构与行为抽成无头层（parts、`data-state`、可组合子件），皮肤变成可选 preset；对外同时提供 `soforge-design/headless` 与 `soforge-design/themed`。
- **收益**: 一次性解决 G0-3（parts 天然带来 `classNames`/`styles`）、G1-12（compound + `asChild`）、G0-2（每部件可 ref）；与 Tailwind/shadcn 生态兼容，市场叙事更强。
- **成本**: 40 个组件的 DOM 结构、全部 349 个类名与 a11y 测试断言需重写；`@floating-ui` 的耦合点（8 处内联样式）要重做；这是**一次 1.0 级别的重写**，且新 API 与 0.2.x 完全不兼容。参照物：Radix 把每个原语做成独立包，其成本量级远超一个组件库的常规迭代。
- **对 G 条目**: 覆盖面最广，但唯一能落地的形态是「新版本重写」，不是渐进迁移。

### 路线 C：「shadcn 式可复制源码 + Tailwind 友好」

- **内涵**: 不再以 npm 包为主交付，改提供 registry/CLI 把组件源码复制进项目，配 cva 变体表 + `cn()`。
- **收益**: 彻底消除 G0-6（无 bundle 概念）与 G0-3/G1-12（源码在用户手里）；定制摩擦最低。
- **成本**: **直接放弃本库的两个核心资产**：`createTheme` 运行时 token 替换 + 三套预设皮肤（shadcn 的定制模型是「改源码」，与「改 CSS 变量」互斥）；同时放弃 `--so-*` 体系、CHANGELOG/pack:check/verify-peer 这条发布链，也要重写 3,497 行 CSS 为 Tailwind 类。对一个卖点是「三主题」的库，这是换产品而非改产品。
- **对 G 条目**: 只解样式与产物两类，表单/i18n/覆盖面问题原样存在（shadcn 自身也依赖 react-hook-form + zod 的官方配方）。

### 推荐：A 为主干，吸收 B 的三个机制

**推荐路线 = A（继续带样式组件库），但把 B 的三个机制当作「接口修复」提前做掉：parts 级 `classNames`/`styles` 注入、`unstyled` 开关、图标与文案注入表。同时借 C 的文档做法（每组件 API 表 + playground 即文档）。**

理由（一句话）：当前最大流失点全部发生在**接口形态层**（G0-1…G0-4、G0-6），这些修复不需要改动 DOM 结构和 3,497 行 CSS，而 B/C 两条路线都以废弃「运行时三主题」这一唯一差异化资产为前提——用重写换通用性，等于用定位换工具性。

**判定线（何时该改选路线 B）**: 若产品决策改为「目标用户是 Tailwind/shadcn 工作流而非需要开箱三主题的团队」，则 B 优先；此时应先冻结 0.x 的 props 面（做完 G0-1…G0-4），把无头层作为独立 major 发。

## §6 分期路线图

前提：0.2.1 目前**未发布**（registry `latest = 0.2.0`），建议 0.2.1 按原计划只做门禁与文档校正、不含本轮改动，把本轮项全部排进 0.3.0+。

### 0.3.0 —— 接口形态修复（除 1 项外全为纯增量）

| 项 | 内容 | 性质 |
| --- | --- | --- |
| G0-1 部分 | 6 个控件补真实 `onBlur` 出口；新增 `useSoField()` 适配层；README RHF 配方 | 纯增量 |
| G0-2 过渡 | 32 个组件新增 `rootRef` prop（不动现有 8 个 ref 语义） | 纯增量 |
| G0-3 首批 | Button / Input / Select / Table / Modal 五个高频组件加 `classNames` + `styles`；8 处内联样式移入 CSS | 纯增量 |
| G0-4 | 浮层 `container` / `lockScroll` / `zIndex` props + Portal 目标可配置 + 滚动条补偿 | 纯增量 |
| G1-2 | Select / DatePicker / Popconfirm / Tooltip 接口由 `Pick<AriaAttributes>` 改为 `Omit<HTMLAttributes>` 交叉 | 纯增量（类型放宽） |
| G1-8 部分 | 发 `enUS`；DatePicker 加 `format` / `weekStartsOn` | 纯增量 |
| G1-6 | 自建 `SoPlacement` 联合，接受 `topLeft` 别名，切断 `@floating-ui` 类型外泄 | 纯增量 |
| G1-13 | 图标注册表（`SoConfigProvider.icon`） | 纯增量 |
| G2-4 | `SoStepItem.key` | 纯增量 |
| **G0-6** | **`preserveModules` + `exports` 组件子路径 + `@layer` 包裹** | **`@layer` 属破坏性**（层内优先级变化），其余无感 |
| G1-10 | 建立 `@deprecated` + codemod 通道，为 0.4/1.0 的改名铺路 | 工具，无外部行为 |

### 0.4.0 —— 表单与编排（含破坏性改名，全部先经 deprecation 期）

| 项 | 内容 | 性质 |
| --- | --- | --- |
| G0-5 批次 A | `SoForm` + `SoFormField`（自带 values/errors/touched，可注入 zod/yup） | 纯新增 |
| G0-5 批次 A | `SoInputNumber`、`SoAutoComplete`、`SoNotification` + `useNotification`、`useModalConfirm()` | 纯新增 |
| G1-3 | 受控名统一：`currentPage`→`value`、`activeKey`→`value`、`selectedKey`→`value`、`visible`→`open`；旧名保留为 alias 并标 `@deprecated` | 软破坏（1.0 硬移除） |
| G1-4 | `items[].label` 规范化，`title` 转 alias | 软破坏 |
| G1-5 | 轴向统一 `orientation`；Divider 改 `align` | 软破坏 |
| G1-1 | `SoConfigProvider`（size/disabled/popup container/icon/locale 全局默认），旧三 provider 转 alias | 纯新增 |
| G1-7 | `SoTableColumn<T, K>` 使 `render` 值类型可推导；`rowSelection.type` | 纯增量（泛型加默认参） |
| G0-3 剩余 | 其余 35 个组件的 parts 注入 | 纯增量 |

### 1.0.0 —— 收敛与冻结

| 项 | 内容 | 性质 |
| --- | --- | --- |
| 移除 0.4 的全部 `@deprecated` alias（`currentPage`/`activeKey`/`selectedKey`/`visible`/`title`/`direction`） | 破坏性 | 高 |
| G0-2 终态 | `ref` 统一指向根节点，`rootRef` 合并回 `ref` | 破坏性 |
| G2-1 / §2.6 | forced-colors 适配、背景 `inert`、`focusin` 兜底 | 纯增量 |
| G1-11 | 40 份组件 API 表 + 三页 playground（Form / Locale / 样式覆盖），CI 漂移闸门 | 纯增量 |
| G1-9 | `'use client'` banner + Next/jest 配方文档 | 纯增量 |
| 版本支持矩阵 | 明确 React 18.2/19、Node 18/20/22、浏览器基线与「无 `@supports` 兜底」声明 | 文档 |

**里程碑验收线（可当作 1.0 的 Definition of Done）**: ①`D:/tmp/sforge-consumer/probes/*` 十个探针在 `@types/react@19` 与 `@types/react@18.2` 下合计只剩「刻意拒绝」类报错（enum 探针的 11 条）；②单组件 import 的 min 体积 ≤ 12 KB；③用 soforge + RHF + zod 写一份 CRUD 表单，自写代码 ≤ 200 行且无 `!important`。

## §7 不做清单（及理由）

| 项 | 结论 | 理由 |
| --- | --- | --- |
| Tree / TreeSelect / Cascader / Transfer | **不做** | 四者的正确性成本（虚拟、拖拽、多选半选、搜索、惰性加载）远高于其余组件，合计 ≈ 30 人日；后台场景可用 `react-arborist` 等代偿。写进 README 的「推荐搭配」比实现它更划算 |
| Calendar 独立月视图、Tour、Mentions、Watermark、QRCode | **不做** | 与「三主题表单/展示库」定位无关；外部方案成熟，且需要额外的图形/无障碍工作 |
| Image 预览组、Carousel、Statistic、Rate | **不做**（保留可插槽） | `SoEmpty`/`SoResult` 已允许 `icon`/`children` 注入，视觉件交给业务更合适 |
| Layout / Grid / 12 栅格 | **不做** | `SoSpace` + Tailwind/flex 已足够；内置栅格在 Tailwind 生态里是负债 |
| CJS 双构建 | **不做**（维持 ESM-only） | 与旧 P2-1 决策一致；改为在 README 提供 jest/webpack 配方（G1-9 的一部分） |
| cssinjs / vanilla-extract / 内置 Tailwind 预设 | **不做** | 与「CSS 变量 + 运行时 `createTheme`」互斥，且会引入构建期依赖；本库差异化恰在后者 |
| 内置 `@font-face` / web 字体 | **不做** | 体积与许可成本；`tokens.css:37,91,133` 的字体名回退链已在 README 说明 |
| `prefers-color-scheme` 自动跟随 | **不做** | 与 `theme.tsx:86-92` 的「显式 mode + 受控 + localStorage 持久化」模型冲突；旧 P2-4 的判断成立 |
| 全量 compound parts / `asChild` / 多态 `component` | **不做**（属路线 B） | 需要重写 40 组件 DOM 与全部样式断言；本轮只做 G1-12 的两个低成本替代（`href`/`as` + `soButtonVariants`） |
| 组件级 CSS 拆分（每组件一个 .css） | **不做** | 与 `@layer` + 单文件相比收益低；69,630 B（gzip 10,509 B）单文件可接受 |
| 语义色对比度二次调参 | **不做** | P0-5 复算已达标（5.88–6.72:1），再调属审美范畴 |
| `sideEffects` 精确到文件级 | **不做**（先做 G0-6） | 真实瓶颈是单 chunk 与模块级依赖 import，不是 barrel 的 `sideEffects` 声明 |

## §8 未核实与取证缺口登记

以下结论**未**达到「当场复算」强度，写作时已降级或标注，后续施工前应补齐：

| 编号 | 未核实内容 | 影响面 | 建议补法 |
| --- | --- | --- | --- |
| U-1 | Arco Design / Semi Design / Material UI / Headless UI / Ariakit 的具体 API 名与默认值——本轮只联网核实了 AntD `ConfigProvider`、Mantine Styles API、Radix Tabs、shadcn Button 四处 | §2 对标叙述 | 若要据此定 API，需逐页核实并附 URL |
| U-2 | AntD `Form.Item` 的 `trigger` / `valuePropName` 字段名（按文档口径陈述，未抓取该页）；其 FAQ 关于静态 `message`/`Modal.confirm` 不继承上下文的表述已核实 | G0-5 的建议细节 | 抓 `ant.design/components/form` 与 `config-provider` |
| U-3 | Mantine `unstyled` 在 v7 是否仍对全部组件生效（核实到 Styles API 页与「Unstyled / headless」入口存在） | G0-3 方案取舍 | 读 `mantine.dev/styles/unstyled/` |
| U-4 | Radix 浮层 `side`/`align` 词表、React Aria `I18nProvider`/`useDateFormatter` 名称 | G1-6 / G1-8 | 各抓 1 页 |
| U-5 | `SoSelect` 的 ARIA 组合（`role="combobox"` + `aria-activedescendant` + `aria-expanded` 完整集）、`SoMenu` 的 roving tabindex——只做了 `Escape`/`ArrowDown` 命中数与 `scrollIntoView` 存在性的产物层验证 | §2.6 | 逐组件 APG 对照清单（建议纳入 1.0 DoD） |
| U-6 | 「RHF 的 `field.onBlur` / `field.ref` 被静默丢弃」来自类型面 + 读码（`SoSelect.tsx:45-49` 无 `onBlur` 声明），**未**跑 jsdom 事件时序测试 | G0-1 严重度判定 | 写一条「Select 失焦后 touched 应转 true」的失败测试 |
| U-7 | 真实浏览器视觉回归：高对比模式、RTL、打印、缩放下的焦点环与浮层裁切均未测 | G2-1 / G0-4 | 需浏览器侧取证 |
| U-8 | Next.js App Router 中缺 `'use client'` 的实际后果未实测，只验证源码无顶层 `window` 访问 | G1-9 | 建最小 Next 工程验证 |
| U-9 | 上一轮的「单组件 gzip 前 26,610 B / 全量 import 101,381 B」本轮**未能复现**（三种方法均未得该值，口径亦不同） | §0.3 | 视为历史读数，以 §0.3 表为准 |
| U-10 | lucide 图标 25 个 = `src/components/*.tsx` import 去重，未含 playground；`dist/index.js:4` 的标识符为 26 个 | G1-13 | 以 dist 行作为上限口径 |
| U-11 | 解包 799,333 B 沿用 `npm pack` 口径；本轮新增文件因 `files: ["dist","CHANGELOG.md"]` 不入包，**该推断未重跑 pack 验证** | §0.3 | 施工轮再跑一次 `npm pack` |

## 附录 A 复算脚本与探针清单

**取证未使用任何仓库内新文件**；所有脚本与探针都在仓库外。本轮仓库唯一改动 = 本文件。

| 路径 | 作用 | 重跑 |
| --- | --- | --- |
| `D:/tmp/sforge-consumer/` | 消费侧盲测工程（`soforge-design` 由 `npm pack` 产物安装、`react@19.0.0`、`@types/react@19.3.3`、`react-hook-form`、`zod`、`typescript`） | `cd D:/tmp/sforge-consumer && npm install` |
| `D:/tmp/sforge-consumer/probes/*.tsx` | 10 个探针，对应 §3 引用的报错原文 | 见下行 |
| `D:/tmp/probes-out/*.txt` + `README.txt` | 10 份探针 tsc 输出共 166 行（目录含 README 计 168 行）与重跑命令 | 见下方代码块 |
| `D:/tmp/exports.mjs` | 运行时值 / 类型名 / `So*` 计数（§0.2） | `node /d/tmp/exports.mjs` |
| `D:/tmp/type-export-audit.mjs` | 声明 vs 再导出类型（P1-4 复算） | `node /d/tmp/type-export-audit.mjs` |
| `D:/tmp/token-audit2.mjs` | token 消费者计数（宽松匹配 `var(--x`） | `node /d/tmp/token-audit2.mjs` |
| `D:/tmp/css-orphans.mjs` / `css-orphans2.mjs` | `.so-*` 类可达性（第一版 77 为假阳，第二版 0） | `node /d/tmp/css-orphans2.mjs` |
| `D:/tmp/item-label.mjs` | item/option 字段名分裂表（§2.2） | `node /d/tmp/item-label.mjs` |
| `D:/tmp/prop-matrix.mjs` / `prop-names.mjs` / `api-matrix.mjs` | 每个 `So*Props` 的 props 名与受控轴矩阵 | `node /d/tmp/prop-matrix.mjs` |
| `D:/tmp/i18n-hard.mjs` / `i18n-hard2.mjs` | 组件中文字面量扫描（第一版 6 处命中全为 JSDoc，第二版过滤注释后 0） | `node /d/tmp/i18n-hard2.mjs` |
| `D:/tmp/shake3.mjs` `shake5.mjs` `shake6.mjs` `shake7.mjs` | esbuild 体积与模块归因（含源码 vs dist 对照） | `node /d/tmp/shake7.mjs` |
| `D:/tmp/sforge-consumer/vite.probe.config.js` + `rollup-entry.js` | vite/rollup 口径单组件体积（换 `rollup-entry.js` 的 import 即换探针） | `node D:/code/github/soforge-design/node_modules/vite/bin/vite.js build --config vite.probe.config.js` |
| `D:/tmp/contrast-recheck.mjs` | 用本包 `contrastRatio`/`mixColors` 复算 P0-5 | `node /d/tmp/contrast-recheck.mjs` |
| `D:/tmp/vitest.json` + `D:/tmp/vr.mjs` | 2026-12-12 16:54 全量测试 JSON（22 文件 / 217 用例 / 98 suite） | `npx vitest run --reporter=json --outputFile=D:/tmp/vitest.json && node /d/tmp/vr.mjs` |

探针重跑命令（完整形态）：

```bash
cd D:/tmp/sforge-consumer
for f in form passthrough refs composition styling overlay missing enum table i18n; do
  ./node_modules/typescript/bin/tsc --noEmit --strict --target ES2022 --module ESNext \
    --moduleResolution Bundler --jsx react-jsx --skipLibCheck --lib ES2022,DOM,DOM.Iterable \
    probes/$f.tsx > /d/tmp/probes-out/$f.txt 2>&1
done
```

**只读命令速查**：

```bash
git rev-parse --short HEAD; git status --short
ls src/components/*.tsx | wc -l
grep -rc "= forwardRef" src/components/*.tsx | grep -v ":0"
grep -rn "@deprecated" src dist --include=*.ts --include=*.tsx | wc -l
grep -rn "getPopupContainer\|container?:\|mountNode\|portalContainer" src/*.ts src/components/*.tsx src/*.tsx | wc -l
grep -c ":where(" src/styles/styles.css; grep -c "@layer" src/styles/*.css; grep -c "!important" src/styles/styles.css
grep -c "color-mix" src/styles/styles.css src/styles/tokens.css
wc -l README.md CHANGELOG.md; ls docs/; git tag | wc -l
npm pack --pack-destination /d/tmp        # 只写 /d/tmp，不碰仓库
```

---

## §9 决策与状态追加（2026-12-12 Round 2，追加不覆盖 §0–§8）

> 本节由 Leader 代录用户拍板与实测结论。§0–§8 的正文、编号与读数一律未改写，作为计划时历史保留；与本节冲突处**以本节为准**。

### 9.1 路线与批次

用户选定**路线 A**（保持「三主题皮肤库」定位，先修接口形态），并放行 0.3.0 批次。实施分三棒落地，工作树未提交（HEAD 仍 `3d4737d`，`package.json` version 仍 `0.2.1`）：

| 棒 | 覆盖编号 | 交付面 |
| --- | --- | --- |
| 批次一 | G0-1 部分 / G0-2 过渡 / G1-2 / G2-4 | `onBlur` 出口、`useSoField`、`rootRef`、四接口放宽、`SoStepItem.key` |
| 批次二 | G0-3 首批 / G0-4 / G1-6 / G1-13 | `classNames`+`styles`、`container`/`lockScroll`/`zIndex`、`SoPlacement`、图标注册表 |
| 批次三 | G0-6 非破坏部分 / G1-8 部分 / G1-10 | `preserveModules`+组件子路径、`enUS`、`DatePicker.format`/`weekStartsOn`、codemod 通道 |
| Round 3（样式级联棒，2026-12-12） | G0-6 的 `@layer` 部分 / G2-7 | `so-tokens` < `so-base` < `so-components` 包裹 + 顺序声明、`src/css-layer-support.test.ts`、3 处 `!important` 清除、README 共存配方、真机级联取证 |
| Round 4（文档定稿棒，2026-12-13） | G0-6 §3 的文档面 | 只改文档：README 补 reduced-motion 出口、preflight 覆盖、`@import` 位置陷阱与安全路径、CSSOM 计数口径；CHANGELOG 同步 Breaking/Migration/Provenance 与验证边界；本节 §9.3 改判、新增 §9.6 |


### 9.2 §6 里程碑验收线的实测处置

- **②（单组件 min ≤ 12 KB）达成且大幅超额**：Leader 独立复跑 `npm run bundle:check` 得 `esbuild 1,141 B / vite 1,837 B`、`subpaths 39/39`。
- **①（十探针只剩「刻意拒绝」类报错）判定为 0.3.0 不达成**。根因不是实现缺陷，而是该标准本身需破坏性改动才能闭合：`SoSwitch` / `SoCheckbox` 没有布尔 `value` 属性（继承到原生 `string | number | readonly string[]`），叠加 `SoSwitch.label` 必填，`{...register('x')}` 直排在现契约下恒不可满足。验收棒在 `@types/react@19.3.3` 与 `18.2.0` 双口径下测得 `diff` 为空。
- **用户裁定**：G0-1 的完整闭合与 D-9 一并推到 **0.4.0**，与 G1-3/G1-4 改名同批，走 `@deprecated` + codemod 缓冲期。0.3.0 对外契约定调为「RHF 必须经 `useSoField` / `Controller`」，README 已按此写。
- **③（RHF+zod CRUD ≤200 行）** 留待 0.4.0 判定。

### 9.3 一处对本文建议的更正

§3 G0-6 把 **`@layer` 包裹列为「破坏性、留待放行」**。**该建议已执行**（Round 3 样式级联棒，2026-12-12；用户在 Round 2 授权本轮 0.3.0 就做），结果与实测见 §9.5：`so-tokens` < `so-base` < `so-components` 包裹与顺序声明已落盘，`CHANGELOG.md` 已开 `### Breaking changes` 记录五项后果与迁移配方。因此 §3 `:410` 的「需在 1.0 或 `0.3.0` 的 `### Breaking` 段落声明」与 G0-6 行的「留待放行」自本节起不再是待办。同条建议附带的**「补一轮视觉回归」本轮不做**（用户裁定，理由与代价记在 §9.6 第 2 条与 CHANGELOG → *Provenance and tracking state (0.3.0 target)*），该缺口在验收侧报告点名，不在本文掩盖。

### 9.4 一条被打回的检查结论

验收棒曾判「深路径 `soforge-design/dist/index.js` 由可用变为 `ERR_PACKAGE_PATH_NOT_EXPORTED`，属未登记的破坏性变更」。**该判定的基线不成立**：`git show HEAD:package.json` 的 `exports` 只列 `.`、`./styles.css`、`./tokens.css`、`./package.json`，从未含 `./dist/*`；Node 在 `exports` 存在时即封死未列出的子路径，故改动前同样被拒。修复棒已要求用 `git archive HEAD` 重建基线复现后再裁定，不得据此改 CHANGELOG 的 Breaking 段。

### 9.5 `@layer` 包裹的执行结果与本文数字的更正（2026-12-12 Round 3）

分段（施工清单 `D:/tmp/layer/segments.md`，先定后写）：`src/styles/tokens.css` 整份进 `@layer so-tokens`；`src/styles/styles.css` 把 `html[data-so-theme]` 系的五段页面级 reset（现 `:10-41`）进 `so-base`，其余全部（`.so-*`、`@keyframes`、三段 `@media`）进 `so-components`。两份表最前各有一条 `@layer so-tokens, so-base, so-components;`，位置在 `@import` 之前（`@layer` 语句允许先于 `@import`，规则语句不允许）。真机 CSSOM 形状：`order:so-tokens,so-base,so-components` ×2 + `block:so-tokens:5` / `block:so-base:5` / `block:so-components:508`。

现值（`wc -l` / `stat`，与包裹前对照）：`styles.css` 3,549 → **3,563** 行 / 71,253 → **72,343** B，`tokens.css` 205 → **211** 行 / 8,671 → **9,040** B；`npm run build` 后 `dist/styles.css`、`dist/tokens.css` 与源文件 md5 全等（`751fa84e…` / `c66b1f13…`）。差异是纯插入：`diff` 对包裹前自照 0 删除行（`src/interactions.test.tsx` 断言零缩进原文子串，故不重排缩进）。

三个陷阱的实测结论（宿主页 `D:/tmp/layer/probe/`，Chrome/150.0.7871.250，六变体 6,966 条 computed style 路径比对存 `D:/tmp/layer/readings/compare.md`）：

1. **未分层压过分层**：`body margin-top 0px → 24px`、`html font-family "HarmonyOS Sans SC" → "Host Serif"`、`body background rgb(26,26,26) → rgb(250,250,250)`；特异度让位的最干净一条是 `.so-button--primary`（0,1,0，宿主）压过库的 `.so-button.so-button--primary.so-button--default`（0,2,0）——`ironcore/dark` 由 `rgb(26, 26, 26)`、`ironcore/light` 由 `rgb(255, 255, 255)` 统一翻成宿主的 `rgb(9, 99, 9)`。
2. **层内 `!important` 反转**：库剩两处（`styles.css:3559-3560`，reduced-motion 块内 `animation: none` / `transition: none`）压在宿主非分层 `!important` 之上——headless `--force-prefers-reduced-motion` 对照：入层前 `animation-duration 9s`（宿主赢），入层后 `0s`（库赢），`normal` 腿 9s 作对照证伪「环境没生效」。反证腿 `after-imp`（把三处 flag 加回去）：`td utility padding-left 3px → 8px`、`expanded cell 2px → 16px`，即库重新盖住宿主覆盖，故那三处必须留在库侧不带 flag。
3. **老引擎整块丢弃**：支持地板 Chrome/Edge 99、Safari 15.4、Firefox 97 已写成可执行守卫 `src/css-layer-support.test.ts`（下界逐引擎比对 + 基线引擎必须仍出现在 `browserslist`，删条目也红），README「Browser and React support」同步声明低于地板不受支持；不是散文承诺。

对本文既有数字的更正（§0–§8 作为计划时历史保留，冲突以本节为准）：

- **§0.4-5「`!important` 是 5 处」与 §8 G2-7 行**：现值 **2 处**（`styles.css:3559-3560`，去注释后的产物层计数；源码 `grep -c important` 会多命中本轮新增注释里的 4 次提及，不作口径）。裁决：3 处 padding 覆盖改由复合类 + 源码在后取胜，reduced-motion 2 处刻意保留。
- **G2-7 的「scrollbar 补偿」说法不成立**（工单前提，实测推翻）：`src/**` 内无任何 scrollbar 机械（只有 `styles.css` ~935 一处 `scrollbar-width: thin`）；那两处 `padding-*: 8px !important` 的真实对手是同为 (0,2,0) 的 `.so-table--small/--large .so-table__cell`，与滚动条无关。
- **§0.3 / 附录 A 的 `@layer` 计数**：`grep -c "@layer" src/styles/*.css` 现读 `styles.css` **6** / `tokens.css` **3**（含注释自指），去注释后的出现数是 **3 / 2**（顺序声明 + 各自的块开括）。判「机制在位」请用 CSSOM 层名清单或 `src/css-layer-support.test.ts`，不要用这两条 grep。
- **行号锚点漂移**：本轮对 `styles.css` 的净偏移是 `@import` 以上 +5、`so-base` 体内 +7、`@layer so-components` 开括至表格列规则 +10、其后 +13、表尾 +14；叠加批次一–三既有位移后，本文旧锚点须逐条重算（样本：`styles.css:2324` → 2,386，其中批次二 +52、本轮 +10；`styles.css:1779` → 1,789；`tokens.css` 全体 +5，如 `:50` → `:55`）。`CHANGELOG.md` 的 `styles.css:1779` 与 `src/style-scope.test.ts` 的九个 host-painting 行号已按新值改写；`docs/test-report.md`、`docs/RELEASE-GAPS.md` 是带日期的报告，未回填。
- **§3 G0-6 的 `dist/styles.css` 69,630 B（gzip 10,509）** 与 **§8「不做」行的同值** 均为入层前读数：现读 **72,343 B / gzip 12,323 B**（`tokens.css` 9,040 / 2,278）。增幅是 14 行包裹文本，`@layer` 本身不复制任何选择器。

证据缺口（如实登记）：Qoder 内置浏览器面板处于隐藏状态时 `take_screenshot` 静默 no-op，`NATIVE_BROWSER_VIEWPORT_UNAVAILABLE … visible=false, attached=false`（`activate()` 之后同样），故本轮**没有像素对照**。替代腿是同一 Blink 内核的 computed style + `getBoundingClientRect` 读数（内置浏览器腿与 `--headless=new --dump-dom` 腿各跑一遍，两套 JSON 都在 `D:/tmp/layer/readings/`），以及 `file://` 不可用的教训：`tab.goto` 会剥掉 `file://` 的 query，早先 13 条读数因此全是默认变体，改用 `http://127.0.0.1:5177` 后全部重取。**jsdom 一律不作层叠结论**：jsdom 25.0.1 直接拒绝解析 `@layer`（`Could not parse CSS stylesheet`，`styleSheets[0] === null`），`src/style-props.test.tsx` 因此把包裹行剥掉再喂 jsdom，并由新增 2 例钉住「剥离不动声明」。

未做 / 留给放行决定：`package.json` version 仍 `0.2.1`（bump 属发布提交）；未 commit / push / publish；reduced-motion 的反转是否要改成「库侧也去掉 `!important` + 文档要求宿主自带层」**已由用户裁定为「保留库侧 flag」**，出口配方与九腿实测记在 §9.6 第 1 条；视觉回归 harness 仍无（本轮只交付 `D:/tmp/layer/probe/` 的一次性采样宿主，按约定不进仓），**本轮亦不补像素回归**，裁定与代价见 §9.6 第 2 条。

### 9.6 文档定稿棒的三项决定与一处前提落点（2026-12-13 Round 4）

> 本棒只改文档（`README.md`、`CHANGELOG.md`、本节）；`src/**` 零变更，`scripts/**` 与 `vite.config.ts` 各改一处现读包体积数字（`scripts/check-package.mjs:63`、`vite.config.ts:34`，等宽改写故不改字节数），`src/styles/styles.css` / `src/styles/tokens.css` / `src/css-layer-support.test.ts` 的 md5 与 Round 3 收工值一致（`751fa84e…` / `c66b1f13…` / `139a637a…`，101 文件清单见 `D:/tmp/docs-final/before-src-scripts.md5`：100 OK / 1 FAILED 即 `check-package.mjs`）。

1. **reduced-motion 的两处 `!important` 保留**（用户裁定）。取舍：库的静止状态不可被宿主样式表绕过。代价按实测写清 —— 受影响面只有 `animation` 与 `transition` 两个属性（`styles.css:3537-3562`：21 个选择器、2 条 `!important` 声明，是仓内仅剩的两条；产物层 `grep -o '!important' dist/styles.css` 的 raw 命中是 **6**，多出的 4 次在 `:2433` / `:2480` 两段注释里，口径同 §9.5 第 1 条）。宿主的唯一反向出口是**排在最前的合并顺序声明 + 自有层**，且该语句必须比库自己的顺序声明先被级联图读到：

   ```css
   @layer lvfirst, so-tokens, so-base, so-components;
   @layer lvfirst { .so-spinner { animation: my-spin 9s linear infinite !important; } }
   ```

   九腿实测（宿主页 `D:/tmp/docs-final/rm-exit-lab.html`，驱动 `rm-exit-legs.mjs` / `rm-exit-legs-56.mjs` / `rm-exit-http.mjs`，`--force-prefers-reduced-motion`；读数 `rm-exit-readings-4legs.json` / `rm-exit-readings-http-12456.json` / `rm-exit-readings-http-78.json` / `rm-exit-readings-http-9.json`）：非分层普通声明、非分层 `!important`、排在 `so-components` 之后的自有层、写进 `@layer so-components` 的 (0,2,0) 复合类、同层同特异度 (0,1,0)，以及把宿主表插到库 `<link>` 之前的后两种变体与库前的非分层 `!important` 对照 —— **全部** `animation: none / 0s`；只有 `lvfirst` 腿得 `lvspin / 9s`。reduce 关闭时九腿一律 `lvspin / 9s`，这是「宿主规则本身在位」的对照腿。`@media (prefers-reduced-motion: no-preference)` **不是**出口：该态下宿主块根本不匹配（同页 `outline-style` 探针仍读 `none`，用以区分「没生效」与「被压住」），`CHANGELOG.md` 迁移条目原先给出的这句已删并换成本条配方。
2. **本轮不补像素回归**（用户裁定）。已交付的替代证据是同 Blink 内核的 computed style + `getBoundingClientRect` 读数（6,966 条路径，`D:/tmp/layer/readings/compare.md`，内置浏览器腿与 `--headless=new --dump-dom` 腿各一遍）加上 §9.5 与本条的级联实验。因此「无像素对照」是**已登记的验证边界**而非疏漏：栅格化差异（字形、阴影、渐变）本轮测不出来。该口径已同时写进 `CHANGELOG.md` → *Provenance and tracking state (0.3.0 target)* 的验证段与风险行，视觉回归 harness 仍推 0.4.0。
3. **G2-7「scrollbar 补偿」前提的机制落点**（Round 3 验收棒打回工单前提，§9.5 第 2 条已登记「说法不成立」，本条补齐真实实现所在）：`--so-scrollbar-width` 在 `src/` **0 命中**，仓内从未有过该 token；真实的滚动条补偿是 JS 内联样式 —— `src/overlay.ts:33` `measureScrollbarGap()`（`window.innerWidth - document.documentElement.clientWidth`，`gap > 64` 视为不可信并返回 0）与 `src/overlay.ts:39` `lockBodyScroll()` 写 `body.style.paddingRight`（宿主已有右内边距时累加而非覆盖）。被那轮撤掉的三处 `!important` 与之无关，它们是 `.so-table__header-cell--utility` / `.so-table__cell--utility` 的 `padding-right` / `padding-left` 和 `.so-table__expanded-cell` 的 `padding`（见 §9.5 与 CHANGELOG *Breaking changes* 第 4 项）。

---

### 9.7 `19733cf` 的 CI 首跑与闸门引擎缺陷（2026-12-13 Round 5，工具链修复）

**本节回答的是「新门到底跑没跑到」。** push 事件 run `49060591684`（head `19733cf`，两个矩阵 job、各 13 步，逐行步表存 `D:/tmp/n18fix/steps.txt`）：

| 腿 | job | 06 Typecheck | 07 Typecheck playground | 08 Test | 09 Build | 10 Tree-shaking budget | 11 Package check | 12 Peer contract |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Node 18 | `150910986520` | success | **success** | success | success | **failure** | **skipped** | **skipped** |
| Node 22 | `150910986869` | success | success | success | success | success | success | success |

`Typecheck playground` 两腿都真跑到且通过（0.2.1 轮补的那一步至此才算有 CI 证据）。`Tree-shaking budget` 两腿都跑到：Node 22 绿、Node 18 红，而红那一步把下游 `Package check` 与 `Peer contract` 整条 skip 掉 —— 也就是说在 `engines.node` 自己声明的下限引擎上，这两道门**一次都没有执行过**。§8 登记的「闸门没有跑者」缺口在同一方向再兑现一次：**本地 Node 24 全绿 ≠ 矩阵全绿**，新闸门只有接到 runner 并在下限引擎上跑过一遍，才叫有证据。

**缺陷在闸门脚本，不在产物。** 根因是取 Vite `build` 的方式：原 `:38` 用 ESM 具名解构 `const { build: viteBuild } = await import(...)`。Node 22+ 上 `require.resolve('vite')` 落在 ESM 入口，Node 18 上落在 `node_modules/vite/index.cjs`；动态 `import()` 一个 CJS 模块时具名导出要靠 `cjs-module-lexer` 静态检出，而这个构建只检出 `default` 与 `defineConfig` —— `viteBuild` 因此是 `undefined`，三条 vite 腿 `no output` 并报 `viteBuild is not a function`。红证 `D:/tmp/n18fix/counterfactual.txt` 逐字打印 `vite build API is undefined on node v18.20.8 (resolved: …\vite\index.cjs) — namespace keys: default, defineConfig`。CI 作业日志端点匿名 403，所以这条根因是用 `npx --yes node@18`（v18.20.8）在本地复现的，不是从日志推断。

**处置（用户裁定：保留 Node 18 腿、修闸门本身；`engines.node` 与 CI 矩阵一字未动）。** `scripts/check-tree-shaking.mjs` 由 216 → 236 行（md5 `a93817bd…`），三处改动各有分工：① 取命名空间再兜底 `viteNamespace.build ?? viteNamespace.default?.build`，拿不到就带着 `process.version` 与解析到的路径**先失败**——引擎差异可以是红，不能是「没有读数」；② 版本行改成 `node <版本> / esbuild / vite / rollup`，跨引擎的字节数只有在引擎被点名之后才可比；③ 新增独立锁：六格报告里任何一格为 `null` 就记 `… produced no artifact on node <版本>`，不依赖那圈 `catch` 的口径（将来谁改了 catch，这一条仍拦得住）。

**两道锁都过反向注入。** 注入①：删掉兜底、其余不动 → node@18 下 rc=1，报文即上面那句 `namespace keys`（`D:/tmp/n18fix/counterfactual.txt`）。注入②：保留兜底、把 `statSync(file).size` 改成写 `null`（即「构建全部成功、只是读数没落表」）→ node@24 下 rc=1，三条 `vite.* produced no artifact` 且预算/子路径那两条判据因 `null` 而跳过，证明拦住它的是新锁而不是别的判据（`D:/tmp/n18fix/counterfactual2.txt`）。两次注入都先 `cp` 原文件、跑完复原并 `md5sum -c` 校验回原值（`before.md5`），工作树没有留下注残留。

**跨引擎读数收敛（无产物变化）。** 修复后 node `v18.20.8` 与 `v24.21.0` 打出**同一张表**：esbuild barrel/subpath 各 1,141 B、all 154,546 B；vite barrel/subpath 各 1,837 B、all 234,951 B；39/39 子路径经 Node 自己的 exports 解析器；rc=0（`D:/tmp/n18fix/node18.log` / `node24.log`，`diff` 只差 `node` 版本行与 Vite 那句 CJS 弃用警告）。

**数字与锚点影响登记（照 §9.5 的做法给映射）。** 本棒只动 `scripts/**`、`README.md`、`CHANGELOG.md`、`vite.config.ts`、`.github/workflows/ci.yml` 与本节：`src/**` 与 `dist/**` 无实质变更，`styles.css` / `tokens.css` / `css-layer-support.test.ts` 的 md5 仍是 `751fa84e…` / `c66b1f13…` / `139a637a…`，重建后 `dist/styles.css` / `dist/tokens.css` 与源码同 md5。`ci.yml` 改的全是注释（STATUS 头、两条「NO run has executed it」步骤条目、`STILL unclaimed` 的本地可复现条、以及 `check-package.mjs:217` 这个已失效锚点 → **`:338`** 实测抛出行），矩阵 `node: ['18','22']` 与 11 个 step 一字未动，改后 `npx js-yaml` 解析通过并复核 steps/matrix（`D:/tmp/n18fix/ci-parsed.json`）；该文件不入包故不动任何字节。门集在修复后全量重跑：`tsc --noEmit` rc=0、`typecheck:playground` rc=0、`vitest run` **36 files / 433 tests**、`build` rc=0、`verify-peer` **PASS**、`gen:tokens` 无漂移（`src/preset-tokens.ts` 未变）、`codemod` 预览仍是 54 处 / 2 条 blocked / 5 条 prerelease。行号漂移映射 —— `README.md` 569 → 572 行（旧 `:505` 原位展开为 4 行，其后每行 **+3**：旧 `:511` → 新 `:514`）；`CHANGELOG.md` 1,061 → 1,104 行（旧 `:246` 起 **+34**，旧 `:417` 起 **+42**，旧 `:425` 之后 **+43**：`## 0.2.1` 由 `:435` → **`:478`**，pack 读数行由 `:425` → **`:468`**，指向 `README.md:11` 的那条由 `:947` → **`:992`**）；`scripts/check-package.mjs` 改写成同长两行故**净零**（354 行、`UNPACKED_LIMIT` 仍在 `:66`、`:63` 这个既有引用点不动）；本节让 `docs/API-ERGONOMICS-GAPS.md` 由 876 → 901 行，该文件不入包故不动任何字节。入包文档变长 ⇒ `pack:check` 现读从 `688,689 B` 改到 **692,966 B**（+4,277 B，仍 159 entries / 40 components / 68 runtime exports / 39 子路径，barrel 3,776 B of 243,319 B shipped JS），四处现读点 `README.md:508`、`CHANGELOG.md:468`、`scripts/check-package.mjs:63`、`vite.config.ts:34` 已同步；`UNPACKED_LIMIT = 900_000` 未动，占比 77.0%（余量 207,034 B）。数字是在那之后**等宽改写**（只换位数相同的数字）得到的，连跑两次 `pack:check` 同读 `692966 B` 才算收口。

**仍欠的两件事。** ① 本棒尚未提交——授权只覆盖 `19733cf` 的 push，按追加式历史规矩这次是**独立修复提交**并在提交信息里点名缺陷；② 修复自己的 CI 证据要等新提交触发的那条 run **两腿全绿**才成立，在那之前「发布链在 `>=18` 上成立」仍是未验证主张（`docs/test-report-0.3.0.md:395` 与 `:611` 里的 `688689 B` 是 2026-12-13 早先的带日期快照，按该报告自己的「版本自足」原则不回去改写）。

〔Corrected 2026-12-13，Leader，本棒收口后〕上面那两句都已被实测推翻，按现状重写：**①②均已闭环** —— 修复作为独立提交 `a699876` 提交并快进推送（`19733cf..a699876`），其 run `49070469363` 两腿 `completed / success`：job `150942608325`（`node: 18`）与 `150942608598`（`node: 22`）各 **15 行**，`Tree-shaking budget` / `Package check` / `Peer contract` 在 Node 18 上全部 success（`49060591684` 曾 skip 的那两步这次真跑了），步表存 `D:/tmp/focus-ring/ci-a699876.txt`；默认腿 `npm run pack:check`（不带 `ALLOW_DIRTY`、不带 `--skip-registry`）在该干净树上 rc=0 并自证 `692,966 B`。顺带更正本节前文的一处计数：「两个 job 各 13 步」取自**完成前**的读数 —— 作业跑完后 post 行才出现（编号跳到 23–25），终态是 15 行；`49060591684` 的判决本身不变。这条教训并入 §9.7 的判据：读 CI 步表必须等 `status=completed` 再取，中途读数会把「13 步」写进台账。

### 9.8 焦点指示换载体（A′）的落地结果与新旧数字对照（2026-12-13 Round 6，实现棒）

**四条拍板原样执行，本节不复诉。** ① 采纳 A′：焦点带改由内侧 `outline` 承载（`outline: 2px solid var(--so-color-focus); outline-offset: -2px;`），先例是改前 `styles.css:1406-1409` 的 `.so-table__row:focus-visible`（落地后该先例在 `:1415-1418`）；② 鼠标不对称保持现状——输入面仍用 `:focus-within`、其余仍用 `:focus-visible`，**未**改成 `:has(:focus-visible)`；③ hover→focus 色差本轮接受（数值登记在下方）；④ 基线 `HEAD = a699876`、开工时工作树干净。

**`src/styles/styles.css` 的 12 个 hunk（`git diff -U0` 口径；旧行号 = `a699876`，新行号 = 落地态）。**

| # | 旧 `:…` | 新 `:…` | 规则 | 变更 |
| --- | --- | --- | --- | --- |
| 1 | `100-101` | `91-102` | 9 段焦点组（`.so-button` / `.so-control` / `.so-icon-button` / `.so-tab` / `.so-pagination__item` / `.so-tag` / `.so-switch` / `.so-checkbox__box` / `.so-checkbox__native:focus-visible + .so-checkbox__box`） | `outline: none` + `box-shadow: var(--so-focus-ring)` → 内侧 outline；同 hunk 内插入 #1a、#1b 两条新规则 |
| 1a | 新增 | `104-108` | `.so-control--invalid:focus-within, .so-textarea--invalid:focus-within` | `outline-color: var(--so-color-danger)`（内侧描边压在 2px 边框位，否则会盖掉 danger 边色） |
| 1b | 新增 | `110-115` | `.so-button:focus-visible, .so-icon-button:focus-visible` | `outline-offset: 2px` 外推到边框盒之外 |
| 2 | `488-489` | `500-503` | `.so-textarea:focus-within` | 同 #1 |
| 3 | `549-551` | **删除** | `.so-select__trigger:focus-visible { outline: none; }` | 裸去环规则删掉（hunk 记作 `-549,4`，第 4 行是其后的空行；该节点带 `.so-control`，载体由组规则给） |
| 4 | `1198-1199` | `1206-1209` | `.so-tag__close:focus-visible` | 同 #1 |
| 5 | `1470-1471` | `1478-1482` | `.so-card--interactive:focus-visible` | 拆链式阴影：`box-shadow: var(--so-focus-ring), var(--so-shadow-card-hover)` → `outline` + `box-shadow: var(--so-shadow-card-hover)`，hover 阴影留住 |
| 6 | `2462-2463` | `2472-2474` | `.so-table__expand:focus-visible` | 同 #1 |
| 7 | `2556-2557` | `2566-2568` | `.so-radio__native:focus-visible + .so-radio__control` | 同 #1 |
| 8 | `2639-2640` | `2649-2651` | `.so-segmented__option:focus-visible` | 同 #1 |
| 9 | `2725-2726` | `2735-2737` | `.so-breadcrumb__link:focus-visible` | 同 #1 |
| 10 | `2957-2958` | `2967-2969` | `.so-timeline__button:focus-visible` | 同 #1 |
| 11 | `3077-3078` | `3087-3089` | `.so-menu__trigger:focus-visible` | 同 #1 |
| 12 | `3266-3267` | `3276-3278` | `.so-collapse__trigger:focus-visible` | 同 #1 |

**新旧指纹对照（历史读数不改写，只点名哪些是改前快照）。**

| 文件 | 改前（`a699876`） | 落地态 | 差 |
| --- | --- | --- | --- |
| `src/styles/styles.css` | md5 `751fa84ed2c4ce93850230dd8b357599`、72,343 B、3,563 行 | md5 `910ad363402adb15bfed604756281e89`、73,123 B、3,573 行 | +780 B / +10 行 |
| `src/styles/tokens.css` | md5 `c66b1f130944787b396fb7d17528975b`、9,040 B、211 行 | **同值未变** | 0 |
| `src/preset-tokens.ts` | md5 `536aec743f6238a3736a7b8ba29ed926` | **同值未变**（`npm run gen:tokens` 无漂移） | 0 |

`tokens.css` 未动的证明是两条独立的：`git diff --numstat` 里没有该文件，且 `git show HEAD:src/styles/tokens.css | md5sum` 与工作树 `md5sum` 实测同为 `c66b1f130944787b396fb7d17528975b`。四条 `--so-focus-ring` 定义仍留在 `tokens.css:47 / :98 / :140 / :209`——**未删 token**，但 `styles.css` 里 `var(--so-focus-ring)` 的消费点由 **11 → 0**（`grep -c` 现读 0）。同批不变量按行计数：`!important` HEAD 4 / NOW 4（2 条声明在 `:3569-3570`，其余是注释文字）、`outline: none` HEAD 12 / NOW **0**、`outline-offset` HEAD 1 / NOW 13、`:focus-within` HEAD 2 / NOW 4、`:focus-visible` HEAD 19 / NOW 20（−#3 一条、+#1b 两条）。`playground/**` 与 `package-lock.json` 在 `git status` 里 0 命中，仓库内未 `npm install`。

历史快照点名：§9.5 / §9.6 / §9.7 里出现的 `styles.css` md5 `751fa84e…`、`3,563 行`、reduced-motion `:3559-3560`、`css-layer-support.test.ts` md5 `139a637a…`、以及各处 `styles.css:NNNN` 现读锚点，都是**改前快照**，按「版本自足」不回去改写；本轮之后 `pack:check` 与 `bundle:check` 的字节读数已刷新（见本节末「门禁重跑」），§9.7 的 `692,966 B` 同样是改前读数。

**本轮真正修的缺陷：`.so-button--primary` 在 6 个主题模式里的 4 个上键盘焦点零指示。** 根因是主题级 `html[data-theme-style='ironcore'] .so-button--primary { box-shadow: var(--so-button-shadow-…) }`（改前 `:248-253` / `:286-290`，现读 `:261-266` / `:299-303`，特异性 0,2,1）整条吃掉了焦点组（0,2,0）的 `box-shadow` 载体；换 `outline` 载体后天然免疫。下表的键值都是**在真实落地产物上直读**（`D:/tmp/focus-ring/lib/libLand/`，由 `landlib.mjs` 从仓库工作树构造，宿主零覆盖；`libA3`（patch 腿）与 `libLand` 去注释/去空行后的声明集相等，故两者读数一致）：

| 模式 | 改前 kind / adj | 落地 kind / adj | 改前键盘态 boxShadow | 落地键盘态 outline |
| --- | --- | --- | --- | --- |
| `ironcore:dark` | none / **1.00** | outline:out / 8.10 | 仅按钮自身阴影（无环） | `solid 2px rgb(240,160,48) off 2px` |
| `ironcore:light` | none / **1.00** | outline:out / 6.04 | 同上 | `solid 2px rgb(133,77,14) off 2px` |
| `nexus:dark` | ring / 13.98 | outline:out / 13.98 | 双环（本就可见） | `solid 2px rgb(96,165,250) off 2px` |
| `nexus:light` | ring / 7.14 | outline:out / 7.14 | 双环 | `solid 2px rgb(37,99,235) off 2px` |
| `daylight:light` | none / **1.00** | outline:out / 6.76 | 仅按钮自身阴影 | `solid 2px rgb(21,94,117) off 2px` |
| `daylight:dark` | none / **1.00** | outline:out / 6.76 | 仅按钮自身阴影 | 同上（`daylight:dark` 无 CSS 块，按库做法内联 preset） |

改前那 4 个落点是 idle 与 keyboard 计算值**逐字段相同**（`before-after.mjs`），即焦点态不可见；`indicatorKind=none` 的判定见 `contrast.mjs:127`（真 outline > 等色外环 > 换边色，都没有 = 无指示）。

**相邻对比度汇总（键盘腿，54 个真被 Tab 到达的落点）。** base：`kind=ring` 50 / `kind=none` 4；libLand：`kind=outline:in` 48 / `kind=outline:out` 6。无指示落点 **4 → 0**；`adj`（WCAG 2.4.11 相邻色最差值）区间 **1.00–13.98 → 4.08–13.98**，`adj<3` 落点 **0 → 0**；`selfFill` 只在落地态有定义（内侧载体才与自身填充相邻），最差 **4.08**（`ironcore-dark/input-invalid`，即 danger 描边对输入框渐变顶色）。两条读数口径要点名，否则会以为互相矛盾：`_contrast.txt` 汇总把 base 的 4 个无指示单列，故其 `adj<3` 记 `0/50`；同一批数据按 `adj` 数值统计（`land-numbers.mjs`）是 4 个 <3 落点（都是那 4 个 `adj=1.00` 的按钮）。裁定 3 接受的那组数：非按钮落点的「指示色对 hover 边色」比值 改前 **1.76–2.18** → 落地 **1.11–2.46**，最差 `nexus-dark/input-invalid` 1.11——按 `contrast.mjs` 自己的列义它不计入 <3（hover 边不与指示带相邻），但**验收棒若改立「hover 态与焦点态可分辨」判据，这一处会红**。

**测试侧改动的断言（原值 → 新值，逐条）。**

| 文件 | 位置 | 原值 | 新值 | 性质 |
| --- | --- | --- | --- | --- |
| `src/interactions.test.tsx` | 原 `:94-96` 的循环 → 现 `:94-110` | `for (const p of ['ui-','so-']) expect(tableFocusRule).not.toContain('outline: 2px solid var(--'+p+'color-focus-ring);')` | 三条能变红的载体判据（断言行现读 `:102` / `:106` / `:110`） | 原断言恒真：`--ui-color-focus-ring` / `--so-color-focus-ring` 在 `src/**` 实测 **0 命中**，改前改后都绿 |
| `src/interactions.test.tsx` | 行数 | 263 | 277（`+17/-3`） | 换判据 |
| `src/style-scope.test.ts` | `:360-361` | `{ segments: 655, namespaced: 647, themeGated: 32, hostPainting: 9, leaks: 0 }`（SRC 与 DIST 同值） | `{ segments: 658, namespaced: 650, themeGated: 32, hostPainting: 9, leaks: 0 }` | 净 +3 段 = 新增 4 段（#1a 两条 + #1b 两条）− 删除 1 段（#3）；`themeGated` / `hostPainting` / `leaks` 三项未动 |
| `src/style-scope.test.ts` | 注释锚点 | `styles.css:3345` / `@media one at 3410` / `popconfirm icon (3328)` / `3,563-line file` | 现读 `:11`（追加 `styles.css:3419`）、`:495`（同一 `:3419`）、`:525-527`（`3420` / `3338` / `3,573-line`） | 注释，无断言变化 |
| `src/contrast.test.ts` | 注释锚点 | `:1113 / :1632 / :1913 / :2206 / :1089 / :1016 / :1057 / :201`（inks）、`styles.css:157`（danger hover）、`:214 / :249`（sheen） | `:1179 / :1699 / :1985 / :2278 / :1155 / :1082 / :1123 / :224`、`:180`、`:237 / :272` | 全部是注释；`toHaveLength(7)` / `toHaveLength(2)` 两条断言一字未动 |
| `src/contrast.test.ts` | 行数 | 373 | 374 | 注释换行 |

`:237 / :272` 那处顺带记录一个**既有缺陷**：该注释在改前引用的 `:214 / :249` 就已经是错的（与本轮 +13 无关），本轮按实测改写并注明。

**反向注入红证（每条替代判据都要能变红）。** 脚本 `D:/tmp/focus-ring/inject-red.mjs`：把旧写法注回真实仓库的 `src/styles/styles.css`，每轮跑 `npx vitest run src/interactions.test.tsx --reporter=basic`，跑完立刻还原并核 md5（起始与每轮终态都断言 `910ad363…`，不符即抛错）。产物 `D:/tmp/focus-ring/inject-red.txt`，备份 `D:/tmp/focus-ring/landed_styles_backup.css`。

| 用例 | 注入内容 | 注入后 `--so-focus-ring` 消费点 | 结果 | 变红位置 |
| --- | --- | --- | --- | --- |
| `G0 landed (control)` | 无（落地态） | 0 | 16 passed，rc=0 | — |
| `G-HEAD full revert` | 整份换回 `a699876` 版本 | 11 | 1 failed | `interactions.test.tsx:102` |
| `G1 single pair back` | 只把 9 段焦点组那对声明换回 `outline:none` + `box-shadow:var(--so-focus-ring)` | 1 | 1 failed | `:102` |
| `G4 card rule back` | 只把卡片规则换回链式 `box-shadow: var(--so-focus-ring), var(--so-shadow-card-hover)` | 1 | 1 failed | `:102` |
| `G4b box-shadow focus block` | 插入一条只靠 `box-shadow: var(--so-shadow-button)` 承载、不含 token 消费的焦点规则 | 0 | 1 failed | `:106`（单独证明第 4 条判据） |
| `G5 trigger outline:none back` | 把删掉的 `.so-select__trigger:focus-visible { outline: none }` 注回 | 0 | 1 failed | `:110`（单独证明第 5 条判据） |

即「pristine 全绿 / 旧写法逐条变红」：`G1`/`G4` 撞第一条判据，`G4b` 只撞第二条（:106），`G5` 只撞第三条（:110）。**取证纪律的执行**：jsdom 全程不参与级联结论（jsdom 25.0.1 拒解析 `@layer`），所有形态读数来自 `--headless=new` 的真实 Chrome；注入窗口内并发读仓库会拿到脏锚点（实测一度读到 `!important` 在 `:3573-3574`），故本轮把仓库读全部串行到注入完成之后，终态复核 `!important` 回在 `:3569-3570`、文件 3,573 行、md5 `910ad363…`。

**消费者出口实测（文档里承诺的那一条）。** 落地后宿主想复原改前的外双环，只需**一条未分层、裸选择器**的块（`page.mjs` 的 `libLandHost` 腿，实测 `ironcore-dark` 与 `daylight-light`）：

```css
.so-button:focus-visible, /* …共 19 段… */ .so-collapse__trigger:focus-visible {
  outline: none;
  box-shadow: var(--so-focus-ring);
}
.so-card--interactive:focus-visible { box-shadow: var(--so-focus-ring), var(--so-shadow-card-hover); }
```

键盘态计算值：`input-default` 在两个模式下都回到 `rgb(26,26,26) 0 0 0 2px, rgb(240,160,48) 0 0 0 4px`（与 base 腿逐字段相同），未用 `!important`、未参与特异性竞争（未分层 > 分层）。**一处要点名的不完全等价**：复原态的 `.so-button--primary` 也拿到了双环，而改前它一个都没有——因为未分层块同样压过主题级 `box-shadow` 覆盖。也就是说该出口复原的是「作者意图」，不是「改前那个缺陷」。`forced-colors` 模式仍未处理、仍未测（`@media (forced-colors: active)` 在 `src/**` 0 命中），该缺口按 §2.6 / G2-1 的归口继续开放，本轮不因换载体而收窄，也不因换载体而扩大。

**锚点漂移映射（CSS 三档 + 各文件自身行号）。** `styles.css` 旧行 → 新行：`:1-101` 不变、`:102-552` **+13**、`:553-1471` **+9**、`:1472-3563` **+10**（映射生成器 `D:/tmp/focus-ring/anchor-map.mjs`，读 `git diff -U0`）。据此重导的现读锚点已写进当前态文案：`README.md:443` 的 reduced-motion 块 `3537-3562 → 3547-3572`、`CHANGELOG.md` 的 overlay `z-index` 规则 `1789 → 1799` 与 `3559-3560 → 3569-3570`、`docs/API-ERGONOMICS-GAPS.md:240` 的 `tokens.css:42 → :47/98/140/209` 与 `styles.css:82-92 → :91-102`、`styles.css:3472 → :3547-3572`（那条 `:240` 是原地改写，行数不变）。文件自身行号：`README.md` 572 → 572（`+2/-2`，两处都在原地）、`CHANGELOG.md` 1,104 → **1,207**（`+109/-6`，净 +103；旧 `:13-160` → +2、`:161-278` → +12、`:279-298` → +27、`:299-400` → +32、`:401-` → +103，故旧 pack 读数行 `:468`（§9.7 的现读）→ 现 `:571`）、`src/interactions.test.tsx` 263 → 277、`src/contrast.test.ts` 373 → 374、`src/style-scope.test.ts` 538 → 545、本文件 901 → **999 行**（§9.8 自 `:899` 追加 98 行，页脚 `---` 与审计说明顺延到 `:997` 之后，§9.1–§9.7 的行号与读数不受影响）。入包面：`package.json` 的 `files` 是 `["dist","CHANGELOG.md"]`，但 npm 恒定收 `README.md`（实测最近一次 tarball 里 `package/README.md` 与 `package/CHANGELOG.md` 都在），`docs/**` 不入包——故本节自身不动任何字节，而 README/CHANGELOG 的措辞会变。四处 pack 现读点为 `README.md:508`、`CHANGELOG.md:571`、`scripts/check-package.mjs:63`、`vite.config.ts:34`，本轮以等宽数字改写（`UNPACKED_LIMIT = 900_000` 未动），新读数记在本节末。

**消费者影响与破坏性定级**（完整措辞在 `CHANGELOG.md` 的 *Breaking changes*：token 变成无人读、`--so-focus-ring: none` 那个「一行关环」陷阱消失、宿主 `box-shadow` 不再与库竞争、复原代价是一条未分层块、`forced-colors` 仍未处理），本节不重复正文，只登记台账侧的对应关系。

**门禁重跑读数（落地态，2026-12-13 13:42–13:50）。** `npx vitest run --reporter=basic` **36 files / 433 tests 全绿**，与 §9.6/§9.7 的基线**同数**（本棒没删用例、也没加用例，只换了 `interactions.test.tsx` 里那三条判据的写法）；`npm run build` rc=0，`dist/styles.css` / `dist/tokens.css` 与源码同 md5（`910ad363…` / `c66b1f13…`）；`npm run bundle:check` 在 `v24.21.0` 与 `npx --yes node@18`（`v18.20.8`）上打出同一张表——esbuild `1141 / 1141 / 154546`、vite `1837 / 1837 / 234951`、39/39 子路径经 Node 自己的 exports 解析器，与 §9.7 的跨引擎收敛读数一字不差（本轮未动 JS）；`ALLOW_DIRTY=1 npm run pack:check` 的读数按改写顺序连跑复现：数字同步前 703,127 B（两次同值；对 §9.7 的 692,966 B 净 +10,161 B = `CHANGELOG.md` +8,757 + `README.md` +624 + `styles.css` +780），改写 CHANGELOG 那句相邻对比度以消歧（+79 B）后 703,206 B（两次同值），补一条「测试侧闸的是载体」bullet（+1,180 B）后终值 **705,180 B / 159 files**（两次同值；累计净 +11,420 B，逐文件 = `CHANGELOG.md` +10,016、`README.md` +624、`styles.css` +780，余者 0），40 components / 68 runtime exports / barrel 3,776 B of 243,319 B，即 78.4% 的上限、余量 194,820 B，`UNPACKED_LIMIT = 900_000` 未动；四处现读点（`README.md:508`、`CHANGELOG.md:571`、`scripts/check-package.mjs:63`、`vite.config.ts:34`）都以等宽数字改写并核过字节中性：终态 `README.md` 51,475 B / 572 行、`CHANGELOG.md` 84,766 B / 1,207 行；`node scripts/verify-peer.mjs` **PASS**（third-party lib noise 0）；`npm run gen:tokens` 无漂移（`src/preset-tokens.ts` md5 `536aec74…` 未变，6 模式各 51 token）；`npx tsc --noEmit` 与 `npm run typecheck:playground` 均 rc=0；`node scripts/codemod.mjs src playground` 预览仍是 54 处 / 0 处需复核 / 9 文件、2 条 blocked、5 条 prerelease。`src/css-layer-support.test.ts` 的分层归属断言与 `style-scope.test.ts` 的 hostPainting 9 / leaks 0 两项都在上面的全绿里。

两处顺带登记：① `.github/workflows/ci.yml:168` 引的抛出行写作 `check-package.mjs:338`，实测 `:338` 是 `} catch (error) {`，真正抛「already exists on the registry」的是 **`:337`**，已就地改这一个数字（`ci.yml` 仍 180 行、11 steps、矩阵 `node: ['18','22']` 未动，`npx js-yaml` 复核通过，解析产物 `D:/tmp/focus-ring/ci-parsed-round6.json`）；② 未跟踪的 `docs/DOCSITE-PLAN.md:299` 仍写「预期仍 159 entries / 692,966 B」——那是文档站的待办基线，不在本棒授权面内，故未编辑，留给该文档的下一棒按 703,127 B 更新。

**仍欠验收棒独立复测的清单。** ① `docs/test-report-0.3.0.md` 归验收棒，本棒 0 编辑；② `@media (forced-colors: active)` 下的 `outline` 行为未实测；③ 焦点环在 `prefers-reduced-motion` 与 `pointer: coarse` 两条媒体查询叠加下的表现未重测（两处现读 `:3547-3572`、`:3419`）；④ 探针只覆盖到 `radius` 2–8px 的控件（`libLand` 腿实测 10 个探针分别是 4/8/6/2px），而 `.so-switch` 在 `styles.css:795` 用 `border-radius: 999px`、`.so-tag` / `.so-segmented__option` / `.so-pagination__item` 也都在改动组里却没进探针集，胶囊/小尺寸控件上内侧描边的贴合与可见性未立数值判据；⑤ 验收棒若按「hover 与焦点可分辨」立判据，`nexus-dark/input-invalid`（1.11）需要先给结论；⑥ 本棒未提交、未 push、未 publish。

### 9.9 焦点带全内收（B′）的落地结果、三腿对照与算术上限（2026-12-13 Round 7，实现棒）

**三条裁决照办，本节不复诉。** ① 「所有情况都不要有外部额外的高亮边框」→ 撤销 §9.8 #1b 那条 `outline-offset: 2px` 按钮外推；负判据三条：`styles.css` 正向 `outline-offset` 声明 = 0、全部可见探针 computed offset ≤ 0、`0 0 0 Npx` 双档分离环 = 0。② A′-F1 只能靠换色解决（不许靠位移到盒外）。③ 本棒只把树做到可提交，提交 / push / bump / publish 由用户执行。

**机制与落点。** 载体组 `styles.css:91-112` 由 9 段扩到 **16 段**（新增 `.so-control__clear` `:103`、`.so-date-picker__day` `:104`、`.so-option` `:105`、`.so-dropdown__item` `:106`、`.so-mobile-nav__item` `:107`、`.so-table__sort` `:108`、`.so-tabs__panel` `:109`），声明仍是 `outline: 2px solid var(--so-color-focus); outline-offset: -2px;`（`:110-111`）；另有 11 处同名规则各自承载（`:525-528` / `:1231-1234` / `:1440-1443` / `:1503-1507` / `:2496-2499` / `:2590-2593` / `:2671-2676` / `:2759-2762` / `:2991-2994` / `:3109-3114` / `:3298-3303`），全文件 12 条 `outline-offset` 声明实测全是 `-2px`。新增那 7 段是本轮真正的覆盖面扩张：它们此前在 `styles.css` 里没有任何焦点规则，键盘焦点露出的是 **UA 环**——UA 环画在 border box 之外而 computed `outline-offset` 仍是 `0px`（`outline-style: auto`），所以「正向 offset 计数」这一条判据单抓不到它，必须靠载体清单（表①）+ 像素帧差补齐。invalid 对 `:114-121` 写成两条 (0,3,0) 复合类名路径（A′-F2 根因是 `:525` 的 `.so-textarea:focus-within` 同 (0,2,0) 且用 `outline` 简写在后复位颜色）；强调态组 `:123-140` 共 10 段、`(0,3,0)`～`(0,4,0)`，声明在 `:139` 读派生令牌 `--so-color-focus-on-accent`（定义在 `tokens.css:29 / :86 / :128 / :174 / :207`，5 处，生成表 6 模式各 52 个令牌）。未动项：`@layer so-tokens < so-base < so-components`、真 `!important` 仍 2 条声明（`:3594-3595`）、载体不回 `box-shadow`、不用 `color-mix()` 作唯一焦点色来源（地板 Firefox 97 / Safari 15.4 也不用 `:has()`）。

**三腿基线。** `before` = 由 `git archive a699876` 重建（**未用 stash**），`prev` = §9.8 落地的 A′ 态，`now` = 本轮工作树。驱动器 `D:/tmp/focus-ring2/probe3.mjs`（CDP 9423，profile `chrome-profile3`，:5299 起静态页），两趟像素腿：先取静止态截图，再发真 `Input.dispatchKeyEvent`（`key=Tab`，非 `el.focus()`）后取键盘态截图 + 计算样式，逐目标做帧差。视口高度按内容实测高（`contentH`）设置，故无滚动：六腿 `采样时滚动过的目标=0`，`contentH` 分别是 `ironcore` 两模式 2,665、`nexus` 两模式 2,652、`daylight-light` 2,657、`daylight-dark` 2,777（每腿 `focusable=37 / reached=35`，20 份 JSON 全在 `readings3/`）。

**表① 载体清单（`node census3.mjs` → `out/census.txt`；六模式同值，点名差异另列）。** 每腿 35 个走焦落点。

| 腿 | 三元组分布（width/style/offset） | 正值 offset | `outline-style:auto` | 双档分离环 | 盒外像素 > 0 的落点数（峰值） |
| --- | --- | --- | --- | --- | --- |
| `before` | `3px/none/0px`×26 + `1px/auto/0px`×9 | 0 | **9** | **25** | 28–33 / 模式（9,634–12,725 px） |
| `prev`（A′） | `2px/solid/-2px`×23 + `1px/auto/0px`×9 + `2px/solid/2px`×3 | **3**（`btn-primary#0` / `btn-default#1` / `icon-button#31` 各 +2px） | 9 | 0 | 6–11 / 模式（1,698–4,122 px） |
| `now` | `2px/solid/-2px`×35 | **0** | **0** | **0** | **0（六模式全清）** |
| `ctl`（已知答案对照） | 33×`-2px` + 1×`+6px` + 1×`-3px` | 1 | 0 | 0 | 1（`btn-primary#0` = 3,128 / 3,135 px） |

`ctl` 腿是**采样前**跑的判据力对照（同一探针、同一页、同一流程）：把 `.so-button--primary` 的环改成外推洋红 `+6px` → 越界 3,128 px / 近环 2,798 px / 盒内 0；改成内收绿 `-3px` → 盒内 1,522 px / 越界 0。两向都按预期分流，探针有判别力，之后才读 `before` / `prev` / `now`。两次运行（`readings3-run1/` 与 `readings3/`）的判定一致，run 1 崩在 `probe3.mjs:171` 的 `docH` 残名（重命名为 `contentH` 后 `node --check` 通过再跑），崩溃日志保留 `probe3-crash.log`。

**表② 强调态的带色与盒内帧差（`node emph3.mjs` → `out/emph3.txt`，截图口径）。** 摘 `ironcore-dark` 全 7 行，其余模式给 `btn-primary`。

| label | `before` 带色 / 盒内px | `prev`(A′) 带色 / 盒内px | `now` 带色 / 盒内px |
| --- | --- | --- | --- |
| `btn-primary` | rgb(26,26,26) / **0** | rgb(240,160,48) / 52 | rgb(255,255,255) / **1,499** |
| `pager-active` | rgb(26,26,26) / 0 | rgb(240,160,48) / 39 | rgb(255,255,255) / 1,324 |
| `day-selected`(复刻) | rgb(16,16,16) / 397 | rgb(16,16,16) / 397 | rgb(255,255,255) / 806 |
| `checkbox-checked` | rgb(26,26,26) / 0 | rgb(240,160,48) / **16** | rgb(255,255,255) / 444 |
| `radio-checked` | rgb(212,208,200) / 40 | rgb(240,160,48) / 294 | rgb(255,255,255) / 403 |
| `tab-selected` | rgb(240,160,48) / 21 | rgb(240,160,48) / 1,206 | rgb(255,255,255) / 1,206 |
| `switch-on` | rgb(212,208,200) / 763 | rgb(240,160,48) / 1,142 | rgb(255,255,255) / 1,144 |

`prev` 那一列就是 A′-F1 的形状：**带色 == 自身填充**（`rgb(240,160,48)` 是 ironcore 暗皮 primary 渐变的顶停色），盒内帧差只有 16–52 px，即只有粗细变化。`nexus:dark` 同列：`btn-primary` 139 → 14 → **1,494**，`checkbox-checked` 0 → 17 → 444，`tab-selected` 0 → 686 → 1,240。其余模式的 `btn-primary` 三腿：`ironcore-light` 0 → 52 → 1,498、`nexus-light` 221 → 14 → 1,506、`daylight-light` 0 → 42 → 1,485、`daylight-dark` 0 → 40 → 1,587（两 daylight 腿的令牌与表④ 的逐边比值逐字段相同，帧差却不同：`contentH` 分别是 2,657 与 2,777，页面几何本身不一样）。

**表③ 错误态描边（`out/tables-now.txt` 表③ + `out/sum-now.txt`）。** 6/6 模式两条路径都读到该模式的 danger 令牌值：`ironcore-dark` rgb(255,143,143)=`#ff8f8f`、`nexus-dark` rgb(248,113,113)=`#f87171`、`ironcore-light` / `nexus-light` / `daylight-*` rgb(153,27,27)=`#991b1b`。表里的「描边/danger = 1.00」是**同色命中**（1.00 = 完全相等），不是缺陷信号——它与表⑤ `prev` 列那个 1.00 语义相反，读表必须点名。

**表④ 渲染像素逐边相邻（`node fillprobe.mjs now` → `out/fill-now.txt`）。** 每边取「带 / 带内侧 4px / 带外侧 4px」三条中段像素带取中位数，并把该边带色与计算 `outline` 颜色不符（差 > 24/通道）的边判为「该边没画出环」而不参与比值。强调态的 `带/内` 最差值，`带/外` 跟在斜杠后：

| 模式 | btn-primary | checkbox | radio | tab-selected | pager-active | switch-on | day-selected | 被剔除的边 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ironcore-dark` | 1.76 / 17.58 | 2.15 / 17.40 | 4.14 / 17.40 | 17.40 / 17.40 | 2.15 / 17.40 | 4.60 / 17.40 | 2.14 / 13.20 | `switch-on` left |
| `ironcore-light` | 2.46 / 16.92 | 3.07 / 18.51 | 7.52 / 18.51 | 18.51 / 18.51 | 3.07 / 18.51 | 9.28 / 18.51 | 3.00 / 18.51 | `switch-on` left |
| `nexus-dark` | 2.74 / 3.18 | 4.12 / 3.39 | 1.70 / 3.39 | 2.89 / 3.28 | 4.12 / 3.39 | 1.52 / 3.39 | 4.12 / 3.00 | `switch-on` left |
| `nexus-light` | 2.23 / 18.28 | 2.69 / 19.18 | 6.93 / 19.18 | 16.32 / 18.13 | 2.69 / 19.18 | 9.46 / 19.18 | 2.65 / 19.77 | `switch-on` left |
| `daylight-light` = `daylight-dark` | 2.89 / 19.53 | 2.89 / 19.53 | 7.28 / 19.53 | 17.52 / 19.53 | 2.89 / 19.53 | 10.40 / 19.53 | 2.85 / 19.95 | `switch-on` left |

**表⑤ 反事实：若沿用 `--so-color-focus` 作带色（`node emph6.mjs` → `out/emph6.txt`）。** 「焦点色 / 自身填充」列在**每个模式**都是 `pager-active` / `day-selected` / `checkbox-checked` / `tab-selected` = **1.00**（`btn-primary` 只在 daylight 也是 1.00，其余模式 1.30–1.64 或 n/a，因为渐变按钮的 `background-color` 计算值是 transparent），换用派生令牌后同一批落点变成 2.15 / 3.07 / 4.12 / 2.69 / 2.89（按模式），`带/底` 全部 ≥ 3.39。这一列把 A′-F1 从「上一轮的实测缺陷」升级为「本轮可复算的算术事实」：同色带的里侧比值恒等于 1.00，与偏移方向无关。

**表⑥ 单色内侧带双侧 3:1 的可达性（`node bound.mjs now` → `out/bound.txt`）。** 设带亮度 L、邻侧亮度 `Lfill` / `Lpage`：`L` 落在两者之间时两侧比值之积恒为 `R=(Lhi+.05)/(Llo+.05)`，故最差侧上限 = `√R`；`L` 在区间外时上限是纯墨（`墨/填`）或纯白（`白/底`）。全局上限 = `max{墨/填, 白/底, √R}`；上限 < 3 时**任何颜色都做不到双侧 ≥3**。

| 模式 | 带色 | 填充（带内侧 6px 像素中位） | 页面底 | `R` | 上限 | 达成最差侧 | 双侧 ≥3? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ironcore-dark` | rgb(255,255,255) | rgb(240,162,51) | `#1a1a1a` | 8.22 | 2.87（`√R`） | 2.12 | 不可能 |
| `ironcore-light` | rgb(0,0,0) | rgb(134,79,17) | `#eef1f3` | 5.90 | 3.14（`墨/填`） | 3.14 | **已达成** |
| `nexus-dark` | rgb(95,95,158) | rgb(0,212,226) | `#0a0a14` | 10.80 | 3.29（`√R`） | 3.18 | **已达成** |
| `nexus-light` | rgb(0,0,0) | rgb(0,82,93) | `#f1f5fa` | 8.11 | 2.85（`√R`） | 2.36 | 不可能 |
| `daylight-light` | rgb(0,0,0) | rgb(21,94,117) | `#f4f7fa` | 6.76 | 2.89（`墨/填`） | 2.89 | 不可能（已在上限） |
| `daylight-dark` | 同上（light-only 皮肤） | 同上 | 同上 | 6.76 | 2.89 | 2.89 | 不可能 |

取舍要写明（这一段是表⑥ 的算术 + 表④ 的现读，没有新采样）：`ironcore-dark` 选纯白（实测达成 2.12）而不是 `√R` 均衡色（理论上限 2.87），理由有两条。① 均衡那一档只对 `btn-primary` 一个落点的填充求解，而组里 10 个强调落点的填充各不相同（渐变按钮 / 选中 tab 底 / switch 轨道 / 日历格），没有哪个色能同时把它们的填充侧抬到 3。② 走均衡色意味着两侧同时压在 2.87，也就是**页面侧会从 17.40 掉到 2.87**——17.40 是 `ironcore-dark` 强调组「带 / 外侧 4px」的最差值（把 `day-selected` 复刻落点算进来是 13.20），而页面那一侧才是键盘用户找环的位置。纯墨 / 纯白保住了这一侧：强调组（含复刻落点）的带/外最差值 `ironcore-dark` 13.20、`ironcore-light` 16.92、`nexus-light` 18.13、`daylight` 两腿 19.53；唯一低的是 `nexus-dark` 3.00–3.39，因为该预设的页面底本身就是同族青色。这条不是「已达标」，是「双侧不可达时保住规范那一侧」，登记为 G-1 / G-2。

**判据分类（读数 vs 截图）。** 靠 computed 读数下的判定：表① 全部（宽度 / 样式 / 偏移 / 双档环 / `auto`）、表③ 的颜色相等、表⑤ 的令牌比值。靠像素下的判定：盒外像素 > 0 的落点计数、表② 的帧差、表④ 与表⑥ 的邻侧填充与环色。截图全部落盘：`shots3/` 1,400 张（三腿各目标的 kbd + idle），已知答案腿在同一目录（`ctl__*`）；本轮没有「只有截图未落盘」的判定，第一次运行的 1,402 张归档在 `shots3-run1/`。

**反向注入红证（`node inject3.mjs`，只动 `D:/tmp/focus-ring2/sandbox`；日志 `inject-out/*.log`）。** 沙盒副本的 `node_modules` 是指向仓库的 junction，脚本不写它；注入前 `sandbox` 与 `pristine/` 三文件 md5 逐字节相等，每轮跑完立刻还原并复核 md5（终态 `styles.css 2c86b717…` / `tokens.css 8d06efc3…` / `preset-tokens.ts b1d05c7b…` 全一致，`final md5 … (基线 …)` 三段同名）。下表是在注释改写（`styles.css:125`，见本节末）之后的**终态文件**上重跑的读数：六腿仍全红、还原后 md5 仍与基线一致，`sandbox/src` 的五个测试文件与仓库同名文件 md5 逐字节相同（`interactions.test.tsx f0523bcc…` 等）。

| 腿 | 注入内容 | 命中的门 | 实际断言产物（摘录） | 结果 |
| --- | --- | --- | --- | --- |
| I-1 | 载体组 offset `-2px` → `2px` | `interactions.test.tsx:146` | `expected [ 2 ] to deeply equal []` | 红 |
| I-2 | 错误态拆回两条、textarea 改 `outline` 简写 | `:163` | `expected '\n  outline: 2px solid var(--so-color…' to contain 'outline-color: var(--so-…'` | 红 |
| I-3a | `tokens.css:86` 派生带色塌回 `#00f0ff`（authored 源） | `preset-tokens.test.ts:105` | `"nexus:dark --so-color-focus-on-accent: preset-tokens.ts=#5f5f9e tokens.css=#00f0ff"` | 红 |
| I-3b | 同值塌色注进 `preset-tokens.ts:133`（门的真实输入） | `contrast.test.ts:257` | `"nexus:dark: --so-color-focus-on-accent equals --so-color-focus (#00f0ff)"` | 红 |
| I-4 | 载体组补 `box-shadow: 0 0 0 2px bg-page, 0 0 0 4px focus` | `:152` | `expected [ '0 0 0 4px var(--so-color-focus' ] to have a length of +0 but got 1` | 红 |
| I-5 | 从载体组删掉 `.so-tabs__panel:focus-visible` | `:~205` | `.so-tabs__panel: expected [ '.so-button', '.so-control', …(24) ] to include '.so-tabs__panel'` | 红 |

一条方法论要点（本棒踩到的）：**I-3 第一版只注 `tokens.css`，`contrast.test.ts` 全绿**——该门的调色板来自 `import { PRESET_TOKENS } from './preset-tokens.js'`，读的是生成表而不是 authored 源，注入打在门的输入之外就是假绿。拆成 I-3a（drift 门，证明源侧改色必被拦）+ I-3b（对比度门，证明同色塌缩必被拦）两条腿，才把 A′-F1 的两侧都钉住。`-t` 过滤串还踩过一次坑：vitest 把它当正则，含 `(drift guard)` 的用例名匹配不到 → `12 skipped` 的假绿，缩短过滤串后才见红。

**未走焦的两个落点不是判据漏检（非恒真解释）。** 清单选择器是 `a[href],button,input,textarea,select,[tabindex]` 再滤掉 `disabled` / `tabindex="-1"` / `aria-hidden="true"`（`reader2.js:21-22`），37 条里有 2 条是 `SoSelect` / `SoDatePicker` 内部承载值的 `<input type="hidden">`（索引 23 / 25）——HTML 规定 hidden 输入不可聚焦，Tab 环永不落在其上，故 `hop:null`；同组件的可见焦点落点 `.so-select__trigger`(24) 与 `.so-date-picker__trigger`(26) 都已到达并读数（表④ 的 `select-trigger#24`、`control-default#26`）。`reached=35` 是「可聚焦者全到」，不是「35/37 待补」。

**门禁重跑读数（2026-12-13，Node v24.21.0）。** `npm run typecheck` rc=0、`npm run typecheck:playground` rc=0、`npx vitest run --reporter=basic` **36 files / 435 tests 全绿**（基线 433 + 本棒两条新门）、`npm run build` rc=0 且 `dist/styles.css` / `dist/tokens.css` 与源码同 md5（`2c86b717…` / `8d06efc3…`，源码终态 `styles.css` 3,598 行 / 75,117 B）、`npm run bundle:check` 通过（SoButton-only 1,141 / 1,837 B 不变，`esbuild.all` 154,546 → 154,780 B、`vite.all` 234,951 → 235,221 B，增量全部来自生成的 `src/preset-tokens.ts` 多一个令牌）。产物计数复测：`src/styles/styles.css` 与 `dist/styles.css` 同为 `outline-offset:` 12 / `var(--so-focus-ring)` 0 / `outline: none` 0 / `!important` 4 行（真声明 2 条）。Node-18 的 `bundle:check` 腿未重跑（本轮未动 JS 与脚本，§9.7 的双腿收敛读数对应当时的步骤表），登记为未执行项。取证腿之后只剩一次注释改写（`styles.css:125` 把 A′-F1 的 24px 归给勾选态、primary 按钮改记实测 52px，+28 B）：剥掉全部 `/* */` 后新旧两份都是 60,309 字符且逐字节相同，`diff` 只出这一行，故表①–⑥ 的像素与 computed 读数无需重取；注入腿随后在这份终态上重跑过一遍（六腿仍全红，见上方注入段）。

**缺口清单（§9.9 落盘时的状态；G-4 / G-6 已由 §9.10 关闭并就地改写，其余仍开放）。**
- **G-1** `ironcore:dark` 强调带的填充侧渲染比值 1.76（4px 采样）/ 2.12（6px 采样），低于 3:1；表⑥ 上限 2.87 ⇒ 该模式下「带色同时与自身填充和页面底都 ≥3」对任何颜色都不可能（`R=8.22 < 9`）。
- **G-2** `nexus:light` 达成 2.36（上限 2.85）、`daylight` 达成 2.89 = 上限；同理不可能。三处都保住了页面侧 ≥ 13.2。
- **G-3** `.so-switch` 胶囊（`border-radius: 999px`）的左缘中段在 6/6 模式都读不到带色像素，被表④ 的带色命中过滤剔除 ⇒ 该落点的环周长只有三条边被像素证明，第四条边靠声明推断。
- **G-4**（**§9.10 已关闭**）invalid 落点的带色 == 控件自身 1px 边色（表③ 的同色命中，token 口径 `border=1.00`）⇒ 走焦后 danger 边与环并成一条 3px 同色线，形态上与 A′-F1 的「只有粗细」同类。现状：两条 invalid 焦点规则的 `outline-color` 改用**既有**派生带色 `--so-color-focus-on-accent`（`src/styles/styles.css:119-122`），本轮令牌面 0 改动、没有新增第三个带色令牌；渲染像素的 带/自身边框 从恒等 `1.00`（Δrgb 0）抬到 **2.10–2.53**，令牌口径 带/自身边框 ≥ 2.10、带/自身填充 ≥ 2.05、带/页面底 ≥ 3.39（门在 `src/contrast.test.ts:272`）。错误态的语义继续由 danger 边框 + `aria-invalid` + 文案承载。被撤下的候选 (a)（撤掉覆写、回 `--so-color-focus`）在该轴只有 1.02–1.96，读数与选型过程写在 §9.10。
- **G-5** 默认落点里 `.so-control__clear` / `.so-tag__close` / `.so-table__sort` / `.so-mobile-nav__item` / `.so-icon-button` 的带色 == 自身 focus 边色（渲染口径 1.02–1.33），但静止态边框是灰色，状态变化里含换色，故与 G-4 不同级。
- **G-6**（**§9.10 已关闭**）`SoDropdown` 的库自有触发器 `<span role="button" tabIndex>` 曾无任何 class，按类名匹配的载体组覆盖不到它 ⇒ 该触发器吃 UA 的盒外环。现状：`src/components/SoDropdown.tsx:281` 带 `className="so-dropdown__trigger"`，选择器 `.so-dropdown__trigger:focus-visible` 并进 `src/styles/styles.css:91-113` **既有**载体组（在 `:107`，未新写规则 ⇒ `outline-offset:` 声明总数仍 12）。真键盘像素腿六模式：该落点新指示像素 盒内 1,040 / 盒外 **0**，修复前同一节点是 `outline: auto 1px / offset 0px` 且盒外越界像素 108（`ironcore:light` 578）——读数与截图见 §9.10 表①。**边界判断（连同修复结果登记）**：`children` 是宿主自带元素时走 `cloneElement`（`SoDropdown.tsx:274-277`），焦点呈现归宿主，库**不注入 class、不并类名**；该分支的 `className` 在两腿读数里保持宿主原值（渲染门 `interactions.test.tsx:250-` 断言 + 注入腿 J-5 红证），库侧不承诺宿主元素的环几何（其计算值两腿同为 `outline-style: auto`）。
- **G-7** `@media (forced-colors: active)` 在 `src/**` 仍 0 命中，未实测。
- **G-8** 浮层类落点（`.so-option` / `.so-dropdown__item` / `.so-date-picker__day`）用的是复刻 markup（`ov-*`），非组件挂载产物；复刻与真实挂载的等价性未单独证明。
- **G-9** `daylight:dark` 是 light-only 皮肤的映射（`preset-tokens.test.ts:144` 断言），故六腿实际只有 **5 组独立读数**：daylight 两腿的令牌与表④ 逐边比值 15/15 行逐字段相同，但**不是同一份像素**——`contentH` 2,657 vs 2,777，表② 的帧差随之不同（`btn-primary` 1,485 vs 1,587）。
- **G-10** 宿主用 `colors.primary` 自定义主色时，`src/theme-config.ts:156` 会把 `--so-color-focus` 一起改写，但**不写** `--so-color-focus-on-accent` ⇒ 派生带色仍是皮肤预设的中性色；若与自定义强调色相撞，需按 `README.md:82` 那句改 `tokens: { '--so-color-focus-on-accent': … }`。
- **G-11** 本棒未提交、未 push、未 bump、未 publish；`docs/test-report-0.3.0.md` 归验收棒，本棒 0 编辑。
- **G-12** 本棒的 pack 增量 **+16,354 B** 无法逐项复算：§9.8 记的终态每文件字节（CHANGELOG 84,766 / README 51,475 / styles.css 73,123 / tokens.css 9,040）加出来是 +16,770，与实测差 416 B，且 A′ 态的 `CHANGELOG.md` / `README.md` 已不在盘上、无法重取。当前态的每文件入包字节可用 `npm pack --dry-run --json` 复算（本节末），只有「对上一轮的差值」这一条是残缺的。

**锚点漂移与本文数字更正。** `styles.css` 的 A′ → 本轮映射是**统一 +25**（逐段清单写在 `CHANGELOG.md:177-191`，本棒逐条核对：`91-102 → 91-112`、invalid `105-108 → 114-121`、按钮外推 `112-115` **删除**、textarea `500 → 525`、tag-close `1206-1209 → 1231-1234`、table row `1415-1418 → 1440-1443`、card `1478-1482 → 1503-1507`、overlay `z-index` `1799 → 1824`、expand `2471-2474 → 2496-2499`、radio `2565-2568 → 2590-2593`、segmented `2646-2651 → 2671-2676`、breadcrumb `2734-2737 → 2759-2762`、timeline `2966-2969 → 2991-2994`、menu `3084-3089 → 3109-3114`、collapse `3273-3278 → 3298-3303`、reduced-motion `3569-3570 → 3594-3595`（块 `3572-3597`））；`tokens.css` 内四条 `--so-focus-ring` 定义 `47/98/140/209 → 52/105/148/219`（+5 / +7 / +8 / +10）。三处对既往断言的实测更正：① §9.8 末段写「本文件 901 → 999 行」——`git show HEAD:docs/API-ERGONOMICS-GAPS.md | wc -l` 复核确为 **901**，但 §9.8 落盘后是 **1,001**（追加本节前的 `wc -l` 实读），故那句少算 2 行；② §9.8 表 #1b 描述的 `outline-offset: 2px` 规则本棒已删除，其 `:110-115` 锚点自本节起只作历史快照；③ §9.8 记「barrel 3,776 B of 243,319 B」，本棒派生令牌使 shipped JS 变成 **243,589 B**（+270 B），`CHANGELOG.md:118` 那句已就地改分母（等宽），§9.7/§9.8 两处保留为当时的快照。四处 pack 现读点（`README.md:508`、`CHANGELOG.md:700`、`scripts/check-package.mjs:63`、`vite.config.ts:34`）与本节末的 `pack:check` 读数在下条所述顺序里等宽改写。

**pack:check 收口读数（2026-12-13，Node v24.21.0 / npm 11.19.0；日志都在 `D:/tmp/focus-ring2/`）。** 按改写顺序连跑复现：散文初冻首跑 rc=0 读 **719,485 B / 159 files**（`pack1.log`）；补两条 provenance 状态条（证据目录 + 工作树状态更正）后读 **721,312 B**（`pack4.log`，当时 `CHANGELOG.md` 97,902 B）；第一轮等位数字改写后连跑两次同值（`pack5.log` / `pack6.log`）；但紧接着又补了一句 JS 侧手改清单（`CHANGELOG.md` +222 B），`pack7.log` 因此读 **721,534 B**——于是把 `README.md:508`、`CHANGELOG.md:700`、`vite.config.ts:34`、`scripts/check-package.mjs:63-64` 的数字再改一次（`705,180`→`721,534`、`194,820`→`178,466`、`78.4%`→`80.2%`、barrel 分母 `243,319`→`243,589`，脚本逐一核过改写前后字节相同：README 52,040 / CHANGELOG 98,124 / check-package 16,193 / vite.config 2,891），**`pack8.log` 与 `pack9.log` 同读 721,534 B / 159 files（均 rc=0）⇒ 数字收口成立**。教训记在这里：等宽数字改写必须排在散文彻底冻结之后，本棒因此跑了三轮才闭合。

同一条 `npm pack --dry-run --json` 的 `unpackedSize` 实测等于 159 个 `files[].size` 之和（721,534 = Σ），即它是**逐文件真实字节和**而非 tar 块对齐值；该口径在本棒得到一次相邻核验：最后两次 `pack:check` 之差 721,534 − 721,312 = 222 B，与 `CHANGELOG.md` 那次编辑的字节增量（98,124 − 97,902）逐字节相等。入包现读：`CHANGELOG.md` 98,124 / 1,336 行、`README.md` 52,040 / 572 行、`package.json` 5,294、`dist/styles.css` 75,117、`dist/tokens.css` 9,893、`dist/preset-tokens.js` 15,644（其 map 5,901）、barrel `dist/index.js` 3,776 of 243,589 B shipped JS = 1.55%（门在 10%）。对 §9.8 的 705,180 B 净 **+16,354 B**；本节仍**不给逐项归因**：拿 §9.8 记的终态每文件字节去加（CHANGELOG 84,766 / README 51,475 / styles.css 73,123 / tokens.css 9,040）得到 +16,770，比实测多 **416 B**，而 A′ 态的两份文档已不在盘上、无法重取，登记为 G-12。`UNPACKED_LIMIT = 900_000` 未动，现占 80.2%、余量 178,466 B；40 components / 68 runtime exports / 39 子路径未动。pack 全程 `--dry-run`（不落 tarball），仓库根目录 `.tgz` 计数 0；`D:/tmp/soforge-design-0.2.1.tgz` 是 12-12 的旧归档，本棒未覆盖。本节让本文件由 1,001 行增至 1,102 行（含下面那段 `ci.yml` 登记），该文件不入包故不影响上面的任何字节数。

**本棒对 `.github/workflows/ci.yml` 的编辑（§9.8 之后，全部注释行）。** §9.8 只登记了 `check-package.mjs:338 → :337` 那一个数字的就地更正，没有登记本棒随后对这份 workflow 的另外两处：① 顶部 STATUS 段原先写「no run has yet executed THIS content」，该 caveat 已按实测关闭——`a699876` 的 run `49070469363` **双腿** completed/success（jobs `150942608325` `node: 18` / `150942608598` `node: 22`），逐步骤表读自不鉴权 jobs 端点、存在 `D:/tmp/focus-ring/ci-a699876.txt`（13:52 落盘，`ci.yml` 13:53 改）；② 那次写进去的结论句最初是「Any content change to this file or to the gates it runs starts that certification over」，它与本编辑自身冲突（改注释也是改这份文件），已重写为「改 **step 或 step 的命令** 才算」，并给出可判据：`git diff -U0 .github/workflows/ci.yml` 现读 **14 条变更行、其中非注释行 0**（本棒以 `grep -vc '^[[:space:]]*#'` 实跑，输出存 `D:/tmp/focus-ring2/ciyml-diff.txt`），`npx js-yaml` 复核解析产物（`D:/tmp/focus-ring2/ci-parsed-final.json`）仍是 **1 job `gates` / 11 steps / 矩阵 `node: ['18','22']` / `node-version: ${{ matrix.node }}`**，与 HEAD 那份结构一致——即 `49070469363` 对这份文件执行的步骤表依然成立。文件本身从 HEAD 的 **180 行** 增至 **188 行**（+8 行全是注释），故 §9.8 末段那句「`ci.yml` 仍 180 行」与它引的锚点 `:168` 都只作 13:50 的快照；本棒复扫时该句注释已在 **`:176`**。这份 workflow 不入包（`npm pack` 的 159 条里没有它），故对本节 pack 读数无影响；但工作树里它带 diff，属于上面「14 tracked paths」中的第 13 条，验收棒按 `git status` 复算时不要漏。

---

### 9.10 B 桶两条的落地：G-6 载体类名 + G-4 invalid 带色（2026-12-13 Round 8，实现棒）

**范围与基线。** 输入基线 `cd7dd90`（工作树干净），本轮只做 §9.9 名单里的 **G-6**（必做）与 **G-4**（发布前修）两条，全部落在样式层 + 一个类名。**本棒不 commit / push / publish / 打 tag / `npm version`**；四处入包现读点（`README.md:508`、`CHANGELOG.md:700`、`scripts/check-package.mjs:63-64`、`vite.config.ts:34`）一字未动，等宽改写与终值由发布提交统一重测；`docs/test-report-0.3.0.md` 本棒 0 编辑。取证全部落在 `D:/tmp/b-bucket/`（未复用上一棒的 `D:/tmp/accept-b/`）。用户裁断沿用：「所有情况都不要有外部额外的高亮边框」，且本轮**不新增第三个带色令牌**。

**改动清单（HEAD → 工作树）。**

| 文件 | HEAD | 工作树 | Δ |
| --- | --- | --- | --- |
| `src/styles/styles.css` | 3,598 行 / `2c86b717cb4ee3c1550e0d853c1ba662` | 3,599 行 / `c7a0901432ba9ab59ce11db8300e709e` | +6 / −5 行（+97 B） |
| `src/components/SoDropdown.tsx` | 377 行 / `4e587feee94d5e6b8831523d1e646d2b` | 382 行 / `474c21a9204f850a974aa72b27076cc2` | +6 / −1 行 |
| `src/interactions.test.tsx` | 383 行 / `f0523bcc5a80628063b921bfbc5168ec` | 431 行 / `e607bede413dadcd542e68c620b2d925` | +54 / −6 |
| `src/contrast.test.ts` | 432 行 / `5972e3b0025ecd0067d4b03bd36e8150` | 502 行 / `26fda86f548ff5e230cd89de86086f75` | +70 / −0 |
| `src/style-scope.test.ts` | 551 行 / `4473d206cffde71437683e9af21dbed5` | 554 行 / `26fa4e710015f6f1c470f7cd8af78bea` | +11 / −8（常量与注释锚点） |
| `docs/API-ERGONOMICS-GAPS.md` | 1,102 行 / `f03ea33ed3f538ece1bc3f237938a88d` | 见本节末 | 不入包 |

`npm run gen:tokens` **重跑过**：打印 `ironcore:dark=52 … daylight:dark=52` 后 `src/preset-tokens.ts` 无 diff ⇒ 令牌面（含生成表）本轮 0 改动，与「不新增带色令牌」一致。

**G-6 的三处落地。** ① 组件：`SoDropdown.tsx:278-288` 的库自有触发器加 `className="so-dropdown__trigger"`（`:281`）。② CSS：选择器 `.so-dropdown__trigger:focus-visible` 并进 `styles.css:91-113` **既有**载体组的 selector 列表（新行 `:107`），声明块未复制 ⇒ `outline-offset:` 声明总数仍 **12**，`interactions.test.tsx:146` 的 `toHaveLength(12)` 与 `:145` 不必改（另起规则会变 13，注入腿 J-4 已实测）。③ 门：`interactions.test.tsx:216` 把该类列入载体清单、`:226-232` 断言 `.so-dropdown__trigger:focus-visible` 规则体含 `outline: 2px solid var(--so-color-focus)` + `outline-offset: -2px` **且**在 `.so-button:focus-visible` 那一条组里（共享声明，不是新规则）。**分支口径**：`SoDropdown` 只有当 `children` 是字符串/数组时才渲染这条 span（`childTrigger` 判定在 `:112`：单个有效元素走 `cloneElement`），故组件侧渲染门 `interactions.test.tsx:250-` 用字符串 children 产出 span 并断言其带类，同时反向断言宿主分支的 `className` 逐字等于宿主原值。

**像素腿（真键盘）。** 宿主是两份 esbuild 打包的最小应用（`D:/tmp/b-bucket/host/{now,before}`）：`now` = 工作树源码，`before` = `git archive HEAD` 解出的树（LF 归一后 `styles.css` md5 与 blob 相同）；六探针挂真实组件（`SoDropdown` / `SoInput` / `SoTextarea` / `SoCheckbox` / `SoButton`），`ThemeProvider` 走正常入口，模式来自 `?mode=style:mode`；脚手架样式只排布、不碰 `border` / `outline` / `box-shadow`。视口 640 CSS px、`deviceScaleFactor = 2`（页面自读 `window.devicePixelRatio` = 2），`contentH` 按最后一个探针底部定高 ⇒ 采样期间 `scrollY` 恒 0、`rectDrift` 全 0；12 腿（2 × 6）全部 `mounted=true`、`focusable=8`、`reached=8`。焦点推进只用 `Input.dispatchKeyEvent` 的 Tab keyDown/keyUp（**未调用 `el.focus()`**——UA 环在它下不出现，会造出假绿）。帧差判据：`Δrgb > 16` 记为新指示像素，紧贴载体边界 1 CSS px 记为抗锯齿带、不计入任一侧；「越界」= 既不在载体盒内也不在任何祖先载体盒内。产物：截图 192 张（12 腿 × 8 落点 × kbd/idle）在 `D:/tmp/b-bucket/shots/`，命名 `{leg}__{mode}__h{hop}-{label}-{i}-{kbd|idle}.png`；读数 `D:/tmp/b-bucket/readings/{leg}__{mode}.json`；脚本 `build-host.mjs` / `host-app.mjs` / `entry-*.mjs` / `reader-b.js` / `classify-b.js` / `serve-b.mjs`（127.0.0.1:5399，`file://` 下跨表 `cssRules` 会抛 SecurityError）/ `probe-b.mjs` / `sum-b.mjs`，日志 `probe-b.log`。

**表① G-6 落点 `dd-span`（库自有 `<span role="button">`，hop 恒为 1）。**

| 模式 | 腿 | 载体签名 | 计算 outline | 盒内新像素 | 盒外 | 越界 | 越界像素主色（kbd 帧） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ironcore-dark` | now | `span.so-dropdown__trigger` | solid 2px / −2px | 1,040 | **0** | **0** | （无） |
| `ironcore-dark` | before | `span.`（无类名） | auto 1px / 0px | 610 | 108 | 108 | `238,238,238×100`（`above`） |
| `ironcore-light` | now | 同上 | solid 2px / −2px | 1,040 | **0** | **0** | （无） |
| `ironcore-light` | before | `span.` | auto 1px / 0px | 614 | 578 | 578 | `255,255,255×470 16,16,16×100`（above 330 / left 72 / right 72 / below 104） |
| `nexus-dark` | now | 同上 | solid 2px / −2px | 1,040 | **0** | **0** | （无） |
| `nexus-dark` | before | `span.` | auto 1px / 0px | 611 | 108 | 108 | `238,238,238×100`（`above`） |
| `nexus-light` | now | 同上 | solid 2px / −2px | 1,040 | **0** | **0** | （无） |
| `nexus-light` | before | `span.` | auto 1px / 0px | 614 | 108 | 108 | `16,16,16×100` |
| `daylight-light` | now | 同上 | solid 2px / −2px | 1,040 | **0** | **0** | （无） |
| `daylight-light` | before | `span.` | auto 1px / 0px | 614 | 108 | 108 | `16,16,16×100` |
| `daylight-dark` | now | 同上 | solid 2px / −2px | 1,040 | **0** | **0** | （无） |
| `daylight-dark` | before | `span.` | auto 1px / 0px | 614 | 108 | 108 | `16,16,16×100` |

now 腿的盒内新像素主色就是该模式的 `--so-color-focus` 渲染值：`ironcore-dark` `240,160,48`、`ironcore-light` `133,77,14`、`nexus-dark` `0,240,255`、`nexus-light` `0,91,102`、`daylight` 两腿 `21,94,117`（各 ×1040）。before 腿的越界色是 **UA 中性环色**（白/黑，随模式翻转），与库内任何令牌都不同名——这正是「外部额外高亮边框」本身。左缘扫描线（`readings` 里 `scan.cells`，d 为设备像素序号、rect 左缘 = d0）逐格对照：now 腿 `d=-1`（盒外 0.5 CSS px）idle `26,26,26` = kbd `26,26,26`（Δ0），`d≥0` 全部翻成带色；before 腿 `d=-2/-1` 从 `26,26,26` 翻成 `238,238,238`（Δ212）而 `d≥2` Δ0。

**宿主分支的读数（边界）。** `dd-host`（`children` = 宿主 `<button class="host-trigger">`）两腿计算值完全相同：`outline-style: auto`、`width 1px`、`offset 0px`、环色 `rgb(238,238,238)`（dark）/ `rgb(16,16,16)`（light），`in=1,724 / out=0`——即本轮修复**没有**给宿主元素注入类名或改变其计算值，`cloneElement` 路径逐字未动。一处读数口径要写明：宿主按钮的 UA 环画在它自己的边框盒内侧（`d≥0` 变 `238,238,238`），盒外只有 1 设备像素的抗锯齿晕（`16,16,16` vs 底 `26,26,26`，Δ10 < 阈值 16 ⇒ 未计入「盒外」）；该环的几何由浏览器与宿主样式决定，不属库的承诺面。

**表② G-4 invalid 落点的渲染像素（左缘扫描线，dpr 2）。** now 腿（`styles.css:119-122` 生效后）：

| 模式 | 探针 | 焦点 `outline-color`（计算） | 静止自身边框 | band px | border px | fill px | R(带/框) | Δrgb | 盒内新像素 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ironcore-dark` | control | `rgb(255,255,255)` | `255,143,143` / 2px | `255,255,255` | `255,143,143` | `63,60,60` | 2.19 | 112 | 10,428 |
| `ironcore-dark` | textarea | 同上 | 同上 | `255,255,255` | `255,143,143` | `51,48,48` | 2.19 | 112 | 6,972 |
| `ironcore-light` | control / textarea | `rgb(0,0,0)` | `153,27,27` / 2px | `0,0,0` | `153,27,27` | `255,255,255` | 2.53 | 153 | 10,429 / 6,976 |
| `nexus-dark` | control / textarea | `rgb(95,95,158)` | `248,113,113` / 1px | `95,95,158` | `248,113,113` | `39,40,60` / `26,26,48` | 2.10 | 153 | 10,428 / 6,944 |
| `nexus-light` | control / textarea | `rgb(0,0,0)` | `153,27,27` / 1px | `0,0,0` | `153,27,27` | `255,255,255` | 2.53 | 153 | 10,440 / 6,959 |
| `daylight-light` = `daylight-dark` | control / textarea | `rgb(0,0,0)` | `153,27,27` / 1px | `0,0,0` | `153,27,27` | `255,255,255` | 2.53 | 153 | 10,415 / 6,944 |

before 腿（HEAD）在同一批落点上：**12/12 条**（6 模式 × 2 探针）算出的 `outline-color` 与静止 `border-color` **逐通道相等**（`ironcore-dark` `255,143,143`、`ironcore-light` / `nexus-light` / `daylight` `153,27,27`、`nexus-dark` `248,113,113`）⇒ R(带/框) = **1.00**、Δrgb = **0**，把验收报告 `docs/test-report-0.3.0.md:697` 那句「焦点描边色与边框色都是 `--so-color-danger`，比值恰为 1.00（6/6 模式）」在渲染像素口径上复现了一遍（引文在 A′ 独立验收章节：章节 `docs/test-report-0.3.0.md:614-793`、其「判据 4 对比度」起于 `:670`、该腿复现入口 `invalid.mjs` 列在 `:788`）。更直白的是变化量：`textarea-invalid` 在 `ironcore` 两模式聚焦后整帧只有 **123** 个盒内新像素（总 135，主色 `212,208,200` = 光标/字形，不是环——危险带 2px 的边框正好把 offset −2px 的内侧带盖在自己的 danger 像素上，扫描线 `d=0..3` 全 Δ0），其余模式 4,467–4,488 像素的变化也只是把填充翻成**边框同色**。

**G-4 的选型记录（不新增令牌）。** 候选 (a)「撤掉 invalid 覆写、回宿主组默认的 `--so-color-focus`」：`node g4-candidates.mjs` → `g4-candidates.json` 实测带/自身 danger 边在六模式只有 **1.02–1.96**（色相不同但亮度近平），等于把 A′-F1 刚撤销过的「近同色」形状原样留在 error 落点，不采。候选 (b)「复用既有派生带色 `--so-color-focus-on-accent`」：先验再看——`src/contrast.test.ts:272` 新门（沿用 `BAND_ON_FILL = 2` 那道标尺）实测六模式 带/自身 danger 边 ≥ **2.10**、带/自身填充 ≥ **2.05**、带/页面底 ≥ **3.39** ⇒ 过关，故选 (b)。**一处前提更正**：派工时的担心「浅色皮肤上白带压浅填充会塌」在本库是反的——`tokens.css` 里 light 块把该令牌写成 `#000000`，dark 块写 `#ffffff`（`ironcore`）/ `#5f5f9e`（`nexus`）。错误态语义仍由 danger 边框 + `aria-invalid` + 文案承载，本轮不依赖带色表达「非法」。§9.9 的 G-4 行原句里那两个针对旧态的缓解读数（内侧邻 ≥ 5.5、外侧页面 ≥ 7.12）在此转录以免随改写丢失，它们已被表② 取代。

**三道门与反向注入红证。** 三层各自独立：拼写锁（`interactions.test.tsx:167-168`）、令牌名不等式（`:170-174`，新增的结构性断言：生效的 `outline-color` 令牌名必须与该规则所在元素自己的 `border-color` 令牌名不同）、数值带（`contrast.test.ts:272`）。脚本 `inject-b.mjs` / `inject-b6.mjs` / `inject-b7.mjs` / `inject-b3.mjs`，日志 `inject-b.log` / `inject-b2.log` / `inject-b3.log` / `inject-b7.log`：注入前对 `styles.css c7a09014…` / `SoDropdown.tsx 474c21a9…` / `interactions.test.tsx e607bede…` 核基线（漂移即中止），每腿跑完立刻还原并复核 md5（终读 `restored md5 equal: true`，与 `D:/tmp/b-bucket/pristine/` 逐字节一致）。

| 腿 | 注入内容 | 命中的门 | 实际断言产物（原文摘录） | 结果 |
| --- | --- | --- | --- | --- |
| J-1 | 从载体组删掉 `.so-dropdown__trigger:focus-visible` | `interactions.test.tsx:123` | `.so-dropdown__trigger: expected [ '.so-button', '.so-control', …(25) ] to include '.so-dropdown__trigger'` | 红 |
| J-2 | 删掉 `<span>` 的 `className` | `:250` | `lib-owned trigger span carries no focus-carrier class: expected null not to be null` | 红 |
| J-3 | invalid 带色改回 `--so-color-danger`（结构腿） | `:123` | `.so-control.so-control--invalid:focus-within: expected '\n  outline-color: var(--so-color-dan…' to contain 'outline-color: var(--so-color-focus-o…'` | 红 |
| J-3 | 同值注进 CSS（数值腿） | `contrast.test.ts:272` | `expected [ …(2) ] to deeply equal []`，两行 = `".so-control.so-control--invalid:focus-within: band token is --so-color-danger, the token its own border uses"` + 同形的 textarea 行 | 红 |
| J-4 | 不并入组、另起一条同名规则 | `:146` | `expected [ Array(13) ] to have a length of 12 but got 13` | 红 |
| J-5 | 在 `cloneElement` 分支并上库类名 | `:250` | `childTrigger branch must not merge library classes: expected 'so-dropdown__trigger host-trigger' to be 'host-trigger' // Object.is equality` | 红 |
| J-6 | 带色换成 `--so-color-border`（名字与 danger 不同、值与自身填充近平） | `contrast.test.ts:272` | `expected [ …(20) ] to deeply equal []`，样例 `"ironcore:dark .so-control.so-control--invalid:focus-within: band(#444040) vs own fill = 1.14 < 2"`（六模式 × 两路径共 20 条） | 红 |
| J-7 | 只让不等式暴露：把 `.so-control--invalid` 的 `border-color` 注成带色令牌，**同时**删掉测试里 `toBe('--so-color-danger')` 那一行 | `interactions.test.tsx:174` | `.so-control.so-control--invalid:focus-within must not re-use its own border token: expected '--so-color-focus-on-accent' not to be '--so-color-focus-on-accent' // Object.is equality` | 红 |

两条方法论要点，记在这里以免下一棒重踩：**J-6 在同一次注入下结构门也红**——`:167` 是拼写锁（带色必须写成 `--so-color-focus-on-accent`），它先于值判据命中，所以 J-6 证的是「数值带独立立证」（20 条填充侧违规）而不是不等式本身。**J-7 是必需的**：`:173`（自身边框必须是 danger）在逻辑上遮蔽 `:174`（带色 ≠ 边框令牌）——任何让不等式成立的注入都会先打红 `:173`，所以要删掉前一行才能看见 `:174` 真的会失败，否则那条新断言就是死代码。

**既有断言的改写（唯一一处）。** `interactions.test.tsx` 的 R3 循环：original 是 `expect(findRule(invalid).body, invalid).toContain('outline-color: var(--so-color-danger);');`（HEAD `:163`），new 是 `:167` 的 `toContain('outline-color: var(--so-color-focus-on-accent);')` + `:168` 的 `not.toContain('outline-color: var(--so-color-danger)')`；配套把 `for (const [invalid, host] of …)` 的元组扩成三元组（加 `.so-control--invalid {` / `.so-textarea--invalid {` 的边框规则锚）以支撑 `:170-174`。理由：这条断言锁的正是 G-4 判定为缺陷的那个拼法，保留它等于把 1.00 比值钉死；同组另两条（宿主 `outline` 简写、`(0,3,0)` 特异性）原样保留，`:178-180` 的源码顺序断言未动。`style-scope.test.ts` 的 selector 计数常量随 CSS 多一行而 bump：`segments 673 → 674`、`namespaced 665 → 666`（SRC 与 DIST 同步，DIST 口径需先 `npm run build` 重出 `dist/styles.css`）。

**闸门终值（2026-12-13，Node v24.21.0 / npm 11.19.0 / esbuild 0.25.12 / vite 6.4.6 / rollup 4.70.2）。** `npx tsc --noEmit` rc=0、`npx tsc --noEmit -p playground/tsconfig.json` rc=0（两份日志 0 字节）、`npx vitest run` **36 files / 437 tests 全绿**（§9.9 的 435 + 本棒两条新门）、`npm run build` rc=0 且 `dist/styles.css` 与 `src/styles/styles.css` **同 md5**（`c7a09014…`，75,214 B / 3,599 行）、`npm run bundle:check` 通过（`esbuild.barrel` / `subpath` 1,141 B、`esbuild.all` 154,813 B、`vite.barrel` 1,837 B、`vite.all` 235,302 B、39/39 子路径经 Node 自己的 exports 解析器）、`ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` rc=0 读 **159 files / 721,783 B**、40 components / 68 runtime exports / barrel 3,776 B of 243,688 B shipped JS、`UNPACKED_LIMIT = 900_000` 未动。

**pack 增量 +249 B 的逐项归因（本轮做到项级）。** 对 §9.9 登记的 721,534 B：`dist/styles.css` **+97**、`dist/components/SoDropdown.js` **+99**、`dist/components/SoDropdown.js.map` **+53**，其余 156 项 0（`dist/tokens.css` 9,893、`dist/preset-tokens.js` 15,644、barrel `dist/index.js` 3,776 均未变），97 + 99 + 53 = 249 与总差吻合；`unpackedSize` 再次等于 159 个 `files[].size` 之和。归因方法：把 HEAD 树在 `D:/tmp/b-bucket/head/` 里独立 `npm run build` + `npm pack --dry-run --json`，与工作树产物逐文件比差（`head-pack.json` / `now-pack.json`）——该 scratch 腿读出 **723,603 B**，比 `cd7dd90` 在仓库里的 721,534 B 多 **2,069 B**，差额逐文件核对是 `git archive` 的 CRLF 导出（`CHANGELOG.md` +1,336 = 其行数、`README.md` +572 = 其行数、`package.json` +140、`LICENSE` +21，四者恰为 2,069）⇒ 差值只在入包文本文件的行尾，不影响本轮的项级归因结论；这也复用了 §9.9 的教训：**基线腿一律用 `git archive`，不 `stash`**。

**产物计数复扫。** `src/styles/styles.css`：`outline-offset:` 声明 **12** 条、正值命中 **0**（全为 `-2px`）、`outline: none` **0**、`var(--so-focus-ring)` 消费 **0**（声明仍在 `tokens.css:52/105/148/219` 四条，U-9 未清、按裁决留给后续）、`!important` **4** 行而真声明只有 reduced-motion 的 **2** 条（`:3595` `animation` / `:3596` `transition`，另两行是 `:2469` / `:2516` 的注释）；`@media (prefers-reduced-motion: reduce)` 在 `:3573`。

**锚点漂移映射（本轮 CSS 净 +1 行）。** 载体组 `:91-112` → **`:91-113`**（新选择器在 `:107`）、invalid 规则 `:114-121` → **`:115-122`**（注释四行 `:115-118`，选择器 `:119-120`，声明 `:121`）、强调态组 `:123-140` → **`:124-141`**、`.so-control--invalid` `:425` → **`:426`**、`.so-textarea:focus-within` `:525` → **`:526`**、`.so-tag__close` `:1231-1234` → **`:1232-1235`**、table row `:1440-1443` → **`:1441-1444`**、card `:1503-1507` → **`:1504-1508`**、overlay `z-index` `:1824` → **`:1825`**、expand `:2496-2499` → **`:2497-2500`**、radio `:2590-2593` → **`:2591-2594`**、segmented `:2671-2676` → **`:2672-2677`**、breadcrumb `:2759-2762` → **`:2760-2763`**、timeline `:2991-2994` → **`:2992-2995`**、menu `:3109-3114` → **`:3110-3115`**、collapse `:3298-3303` → **`:3299-3304`**、`.so-popconfirm__warning > svg` `:3363` → **`:3364`**、`@media (pointer: coarse), (max-width: 640px)` `:3444` → **`:3445`**（其内层体 `:3445` → **`:3446`**）、reduced-motion 声明 `:3594-3595` → **`:3595-3596`**（块 `:3572-3597` → **`:3573-3598`**）、文件 3,598 → **3,599** 行。除上面点名的 invalid 注释与本轮新行外，`:1-106` 的行号不变，故 §9.5–§9.8 的历史读数一律按「快照 + 该轮映射」理解，不按现读。`src/style-scope.test.ts` 里的注释锚点（`:3445` / `:3446` / `:3364` / `3,598-line`）已随本轮改写。

**本轮未取证 / 仍开放的（点名给下一棒）。** ① 带/页面底那一轴只有令牌口径（`contrast.test.ts` ≥ 3.39），**渲染像素未测**：宿主脚手架没铺 `--so-color-bg-page`（`body` 无背景），扫描线取到的「盒外」像素是白底，故 `readings` 里 `ratios.band_vs_page` 全部为 `null`——这一条登记为缺口而不是判据。② `dd-label` / `dd-host` 两个对照落点的 `scan.picked.band` 采样规则（d > 边框后、盒内 9 CSS px 内 Δ 最大的格子）在无边框或 UA 环元素上会采到边框本身，故表② 只取 invalid 两探针；对照落点的用途限于 `pixels.outside == 0` 与计算值。③ `@media (forced-colors: active)`（G-7）仍未实测。④ Node-18 的 CI 腿未重跑（本轮动了 JS 与 CSS，`bundle:check` 只在 `v24.21.0` 上跑过单引擎），与 §9.9 同口径登记为未执行项。⑤ 本棒未提交：`.github/workflows/ci.yml` 的 step 表在下一跑会第一次执行**含本轮内容**的流水线，按该文件头部的裁决口径，认证重新起算。⑥ 四处入包现读点仍是 §9.9 的 `721,534` 口径，与本轮实测 `721,783` 不一致——**按裁决由发布提交等宽改写**，本棒不改。

**本文数字。** 追加本节让 `docs/API-ERGONOMICS-GAPS.md` 由 **1,102** 行增至 **1,190** 行（追加前 `wc -l` 实读 1,102，与 §9.9 末段的自计句吻合；落盘后 `git diff --numstat` 读 **+91 / −3**，那三条删除是 §9.9 缺口清单的表头行与 G-4 / G-6 两行的原地改写）。该文件不入包（`package.json` 的 `files` 是 `["dist","CHANGELOG.md"]`，实测 159 条里没有它），故上面任何字节数不受影响。

---

*本文为 2026-12-12 只读审计产物（§0–§8）。所有「现状」数字均可用 §0 与附录 A 的命令复算；对标 API 凡未逐条核实者已在 §8 标注。实现与设计不在本轮范围——后续施工与其结论见 §9。*
