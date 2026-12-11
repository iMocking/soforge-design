# soforge-design 全量前缀改名 `Ui` → `So`：可执行清单与风险边界（RENAME-SO-PLAN）

- 产出角色：需求分析（Researcher）棒，**只读**。除本文件外未修改任何既有文件、未跑 build、未 commit/push/tag、未动 npm 配置或注册表。
- 取证快照：`2026-12-11T20:22:14Z`（本地 2026-12-12 04:22），`git rev-parse --short HEAD` = **`9bdceae`**
- 快照时工作树状态（`git status --porcelain`）：
  `M README.md`、`M docs/RELEASE-GAPS.md`、`M src/components/{UiButton,UiDrawer,UiModal,UiTable}.tsx`、`M src/style-scope.test.ts`、`M src/utils.ts`、`?? .github/`、`?? CHANGELOG.md`、`?? src/{controllable-state,naming-vocabulary,overlay-close-channel,table-alias}.test.tsx`
- **本文件所有数字绑定上述快照。** 该工作树正被其他 agent 并发写入：我在 04:05／04:14／04:22 三次普查分别得到 88／89／**90** 个源文件与 2090／2094／**2115** 处 `Ui[A-Z]`。任何后续施工必须**先重跑 §1.1 的普查**再据此改名，不得引用本文数字作为改后判据。
- **本文件自身也在普查口径内**：写完本文件后同一条命令给出 **91 files / 2192 occ**，而 2192 − 2115 = **77** 恰等于本文件内的 `\bUi[A-Z]` 出现数（`node` 直读本文件重算得 77）。⇒ §6 G1 的「0 命中」**必须**带上 §6 的例外清单，否则计划文档自己就会把闸门弄红；这也是 G2「例外文件保留旧名」可机器验证的实例。（本文件内 `--ui-`／`data-ui-theme` 的自计数不在此钉死——每次增补都会漂 1，属自指计数器，只给复算命令：`grep -o -- '--ui-' docs/RENAME-SO-PLAN.md | wc -l`。）
- 探针脚本（在仓库外，不污染工作树）：`%TEMP%\so-rename-probe\p1..p7.mjs`。本文每条数字都同时给出可复算的 shell 命令，命令与 node 探针实测**逐条相等**（见 §1.1 对账）。

---

## 0. 结论摘要（给 Leader 的三句话）

1. **改名本身是字节中性的**：四层前缀的替换全部是 2→2 字符（`Ui`→`So`、`ui-`→`so-`、`--ui-`→`--so-`、`data-ui-theme`→`data-so-theme`）。工单基线里「`--ui-`→`--so-` 每处省 1 字节、产物体积必然变化」**不成立**；`pack:check` 的 `B unpacked` 在「只改名、不改内容」的前提下应**逐字节相等**（这本身就是一条验收判据，见 §6 G5）。
2. **可以用 4 条锚定正则完成 99% 的工作，但必须带一张排除表**：`\bUi[A-Z]`→`So`、`\bui-`→`so-` 两条就覆盖 2115 + 2969 处命中（`--ui-`／`.ui-`／`data-ui-theme`／`@keyframes ui-*` 都是 `\bui-` 的子集）。**盲跑 `s/ui/so/` 会破坏 8 类不该动的串**（§2），其中 `menuitem`（ARIA role，13 处）、`ui-monospace`（CSS 关键字，3 处）、`system-ui`（3 处）、`Segoe UI`（6 处）、`@floating-ui/react`（12 处）是**静默失败**，编译与测试都不会红。
3. **真正的风险不在改名脚本，在「门的自证」上**：`src/style-scope.test.ts`（样式隔离门）、`scripts/gen-preset-tokens.mjs:22`（token 生成器）、`scripts/check-package.mjs:165`（组件计数门）三处把前缀**硬编码进判据**；它们中的 4 条是 `not.toContain` / `not.toMatch` 型**负断言**，改名后不会变红、只会**变成永真**——门还在、探针已经瞎了（§4.3）。

---

## 1. 分层改名映射与替换模式

### 1.1 普查命令与实测（scope = 源树，排除 `dist/`、`dist-playground/`、`node_modules/`、`.git/`、`coverage/`、`package-lock.json`）

```bash
cd D:/code/github/soforge-design
SRC="--include=*.ts --include=*.tsx --include=*.js --include=*.mjs --include=*.cjs \
--include=*.css --include=*.json --include=*.md --include=*.html \
--exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist --exclude-dir=dist-playground \
--exclude=package-lock.json"

grep -rl . $SRC -r . | wc -l                                  # 文件数        → 90
grep -roh $SRC -E '\bUi[A-Z][A-Za-z0-9]*' . | wc -l            # L1 → 2115
grep -rl  $SRC -E '\bUi[A-Z][A-Za-z0-9]*' . | wc -l            #      files → 71
grep -roh $SRC -e  '--ui-' . | wc -l                           # L2 → 1443
grep -rl  $SRC -e  '--ui-' . | wc -l                           #      files → 25
grep -roh $SRC -E '\.ui-[a-z0-9_]' . | wc -l                   # L3 → 943
grep -rl  $SRC -E '\.ui-[a-z0-9_]' . | wc -l                   #      files → 16
grep -roh $SRC -e  'data-ui-theme' . | wc -l                    # L4 → 87
grep -rl  $SRC -e  'data-ui-theme' . | wc -l                    #      files → 13
grep -roh $SRC -E '\bui-' . | wc -l                            # L5 → 2969
grep -rl  $SRC -E '\bui-' . | wc -l                             #      files → 70
grep -roh $SRC -E '\bSo[A-Z]' . | wc -l                         # 目标命名空间占用 → 0
grep -roh $SRC -e  '--so-' . | wc -l                           #      → 0
grep -roh $SRC -E '\.so-[a-z0-9_]' . | wc -l                    #      → 0
```

**目标命名空间冲突 = 0**（`\bSo[A-Z]`、`--so-`、`.so-` 全 0 命中）⇒ 不存在「已有 `Sort`/`Source` 类标识撞车」的问题，改名不需要中间态。

### 1.2 与工单基线对账（逐条给出差异解释）

| 项 | 工单基线 | 我实测 | 差异解释 |
| --- | --- | --- | --- |
| 扫描文件数 | 90 | **90** | 一致（我早两次快照是 88／89，因 4 个未跟踪测试文件与 `CHANGELOG.md` 在 04:05–04:17 之间陆续出现） |
| `\bUi[A-Z][A-Za-z0-9]*` | 2058 / 69 files | **2115 / 71 files** | +57 occ、+2 files = 未跟踪新测试（`naming-vocabulary.test.tsx` 12、`table-alias.test.tsx` 12、`overlay-close-channel.test.tsx` 10、`controllable-state.test.tsx`）+ `CHANGELOG.md`（`Ui*` 出现 5 次）+ 并发的 README／RELEASE-GAPS 编辑。无法逐处归因（他人未提交），登记为快照漂移 |
| `--ui-` | 2620 / 27 | **1443 / 25（源树）** | **精确对上了**：1443（源树）+ 1177（`dist-playground/` 打包 CSS）= **2620**。⇒ 基线口径 = 排除 `dist/` 但**包含** `dist-playground/`。文件数 27 = 25 + distpg 的 2 个资产文件 |
| `.ui-` | 1706 / 17 | **943 / 16（源树）** | 同上：943 + 763（distpg）= **1706**；文件数 16 + 1 = 17 |
| `data-ui-theme` | 90 / 15 | **87 / 13（源树）** | −3 occ、−2 files 属基线快照在我快照**之后**（他人正在删改文档中的旧示例）；`dist` 11、`dist-playground` 12 若并入则为 98／110，与 90 都不等 ⇒ 基线同样是「源树 + distpg」口径，差 3 属实时编辑。**不可调和，按 §1.1 重测为准** |
| `\bSo[A-Z]` | 0 | **0** | 一致 |
| 公开面 | 40 `Ui*` 组件 / 59 运行时导出 | **40 / 59**（见 §1.3） | 一致。注意组件**文件**只有 39 个：`src/components/UiRadio.tsx` 同时导出 `UiRadio` 与 `UiRadioGroup` |

### 1.3 公开 API 面（决定「这是不是 breaking」）

| 层 | 实测 | 产生方式 |
| --- | --- | --- |
| `Ui*` 运行时导出 | **40** | `node --input-type=module -e "import('./dist/index.js').then(m=>console.log(Object.keys(m).filter(k=>/^Ui[A-Z]/.test(k)).length))"`（当前 `dist` 为 04:22 构建） |
| 全部运行时导出 | **59** | `scripts/check-package.mjs:92-152` 硬编码名单长度 = 59；`:154-162` 双向断言；实测 `pack:check` 自报 59 |
| `Ui*` 标识符（值 + 类型 + 内部） | **158 distinct / 2115 occ**（源树） | 见 §1.1；其中 **157/158 跨文件出现**（只有 1 个是单文件私有）⇒ 改名不可能「只改一处」 |
| `src/index.ts` 的导出说明符 | **179 unique 名**，仅 `UiCardShellProps`、`UiFieldChildProps` 两个未从 barrel 导出 | 探针 p3（解析 `export ... { }` 说明符集） |
| `--ui-*` token | **65 distinct / 1443 occ**（源树，含文档与测试字面量） | §1.1 L2 + p3 |
| `--ui-*` 仅在 `tokens.css` 定义 | **52 distinct**（`src/styles/*.css` + `src/*.ts` 定义集，探针 p5 I1） | 与 `docs/RELEASE-GAPS.md` §7.6 记的「tokens.css 51 键」不同口径：我算的是**全 src 定义并集**（含 `styles.css` 里的 `--ui-avatar-size` 等） |
| `.ui-*` 类选择器（CSS 侧） | **349 distinct**，其中 254 个不在 TS/MD/HTML 里以字面量出现（靠插值组装） | 探针 p5 H1 |
| `ui-*` / `--ui-*` 字符串字面量（TS 侧） | **274 distinct**，其中 9 个类名在任何 CSS 里都没有对应规则（`ui-collapse__item--disabled`、`ui-menu__submenu`、`ui-menu__item--disabled`、`ui-select__control`、`ui-option__body`、`ui-option__check`、`ui-table__body`、`ui-table__row--expanded`、`ui-table__expanded-row`） | 探针 p5 G1/G2 |
| `@keyframes ui-*` | **5 个**：`ui-spin`(`styles.css:1952`)、`ui-button-sheen`(`:1956`)、`ui-progress-indeterminate`(`:1960`)、`ui-skeleton`(`:1965`)、`ui-message-in`(`:1970`)；消费者 4 个（`:1193`、`:1488`、`:1563`、`:1896`）| `grep -n '@keyframes' src/styles/styles.css` |
| `data-ui-theme` | **87 / 13 files** | §1.1 L4 |

**消费方可见性分类**（改名影响面）：

- **公开契约（消费者会写到自己的代码/CSS 里）**：40 个组件值名、全部类型名（`Ui*Props`、`UiThemeName`…）、`--ui-*` token（用户 `tokens: {}` 覆盖 + 自有样式 `var()`）、`.ui-*` 类名（用户覆写样式）、`data-ui-theme`（用户可能写 `[data-ui-theme]` 选择器）、`src/index.ts` barrel、`package.json` 的 `exports` 子路径（**不含**组件文件路径——`files:["dist"]` 且 `exports` 只暴露 `.`/`./styles.css`/`./tokens.css`/`./package.json`，故 `dist/components/UiButton.d.ts` 不是公共入口）。
- **文档示例面（改了必须同步，否则文档骗人）**：`README.md`（`UiButton` 示例 108 处 root scope 中的大部分）、`docs/RELEASE-GAPS.md`、`docs/test-report.md`、`CHANGELOG.md` 的 **0.2.0 新条目**。
- **纯内部（改了无外部后果）**：`src/components/*.tsx` 内部函数/局部变量（`uiTheme` 键名 `src/theme.tsx:108`）、`src/style-scope.test.ts:229` 的 `UI_NAMESPACE` 常量名、探针/台账（`scripts/props-census.mjs`、`scripts/token-census.mjs`）、测试夹具里的假 token（`--ui-invented-token`、`.ui-x`、`.ui-y`、`div.ui-thing`）。
- **产物层（禁止手改，只能重建）**：`dist/` **51 文件**（`find dist -type f`：2 css + 1 js + 1 map + 47 d.ts），`dist/components/` 39 个 `Ui*.d.ts`，`dist-playground/` 3 文件（含哈希文件名 `assets/index-BmnqsSO-.css`）。**`.map` 里也全是旧名**：`dist/index.js.map` 内嵌 `sourcesContent`，含 `Ui[A-Z]` **542**、`--ui-` **394**、`.ui-` 5、`data-ui-theme` 3 处（命令：`node -e "const t=require('fs').readFileSync('dist/index.js.map','utf8');console.log((t.match(/\bUi[A-Z][A-Za-z0-9]*/g)||[]).length)"`）——普查时**不要**用 `grep -c`，`.map` 是**单行文件**，`grep -rc -- '-ui-' dist/index.js.map` 只报 **1 行**而实际 394 处（我自己踩到，已改为 `grep -o | wc -l`）。

### 1.4 替换模式（建议的最小集合，按序执行）

| 序 | 模式 | 替换 | 覆盖 | 必须排除 |
| --- | --- | --- | --- | --- |
| P1 | `\bUi([A-Z][A-Za-z0-9]*)` | `So$1` | 2115 occ / 158 名 | `docs/*.md`、`CHANGELOG.md` 的**历史条目**、`README.md` 描述句里的 `React UI primitives`（那是 `\bUI\b` 不是 `\bUi[A-Z]`，天然安全） |
| P2 | `\bui-([a-z0-9_-])` | `so-$1` | 2969 occ（含 `--ui-`、`.ui-`、`data-ui-theme`、`@keyframes ui-*`、`ui-space-gap` 等全部） | **`ui-monospace`**（3 处，CSS 关键字）、**`spaceforge-react-ui-theme`**（5 处，localStorage 键，见 §2 G 与 §5 决策 D2） |
| P3 | `Ui\*`（文档通配） | `So*` | 26 occ / 5 files（命令 `grep -roh $SRC -F 'Ui*' . \| wc -l`） | 历史文件 |
| P4 | `--ui-\*`（文档通配） | `--so-*` | 42 occ | 历史文件 |
| P5（可选，纯内务） | `\bUI_NAMESPACE\b` | `SO_NAMESPACE` | 2 occ（`src/style-scope.test.ts:229,263`） | — |

**大小写与多轮结论（工单明确要求判定）**：

1. **必须区分大小写**。同族存在三种形态且语义不同：`Ui`+大写（标识符，2115）、小写 `ui-`（CSS/属性前缀，2969）、独立大写 `UI`（英文单词，`\bUI\b` **12 处**：`README.md:3` "React UI primitives"、`package.json:4` description、`package.json:10` keywords 的 `"ui"`、`playground/src/main.tsx` 1、以及 **`"Segoe UI"` 字体名 6 处**（`src/styles/tokens.css:37,91` + `src/preset-tokens.ts:42,95,148,201`）`。一条不分大小的 `s/ui/so/gi` 会把字体族写成 `"Segoe So"`、把宣传语写成 "React SO primitives"。
2. **必须多轮**，原因不是「一次替换不完整」，而是**排除集不同**：P1/P2 作用于源树与 README，但 `docs/`＋`CHANGELOG.md` 的历史记录**必须保留旧名**（§2 H）；产物层 `dist/`、`dist-playground/`、`src/preset-tokens.ts` **必须重建而非文本替换**（§3 R6）。因此至少三轮：① 源树+配置（带排除表）→ ② 重跑 `npm run gen:tokens` 与 `npm run build` 重生表层 → ③ 文档「现状」段与迁移表单独写。
3. **P2 是安全的单向覆盖**：`\bui-` 不会命中 `@floating-ui/react`（`ui` 后是 `/`）、`system-ui`（`ui` 在词尾）、`menuitem`（`ui` 非词首）、`require`/`build`/`built-in`。也就是说：**只要不用裸 `s/ui/so/`，§2 里 A–F 六类误伤里只有 `ui-monospace` 一类会中招**。这是本清单给施工方的核心减负结论。

---

## 2. 误伤清单（盲跑 `s/ui/so/` 与 `s/Ui/So/` 会坏什么）

### 2.1 穷尽枚举方法与结果

方法（探针 `p4.mjs`）：先把四层真前缀（`--ui-…`、`Ui[A-Z]…`、`data-ui-…`、`ui-…`、`@keyframes …`）**按长度打掩码**，再对全文抓 `[A-Za-z0-9_-]*ui[A-Za-z0-9_-]*`。剩下的是**枚举而非抽样**：**35 个词形 / 228 处**（该快照下）。完整清单如下（`form=occ`，出现位置为首个样本）：

`ui=47`（独立词形，= `Ui*` 通配 26 + `\bUI\b` 12 + npm keyword `"ui"` 1 + 其余 8）｜`--ui-=42`（文档通配 `--ui-*`）｜`build=26`｜`menuitem=13`｜`floating-ui=12`｜`require=10`｜`ui-=10`｜`built-in=7`｜`required=7`｜`built=6`｜`menuid=6`｜`menuitems=5`｜`builds=4`｜`submenuid=3`｜`system-ui=3`｜`acquireoverlay=2`｜`quick=2`｜`require_ok=2`｜`required_tokens=2`｜`suite=2`｜`ui_namespace=2`｜`uitheme=2`｜`build_exit=1`｜`err_require_esm=1`｜`genuinely=1`｜`menuitemcheckbox=1`｜`mui=1`｜`nonui=1`｜`quietly=1`｜`rebuilding=1`｜`require_err=1`｜`requirement=1`｜`uithemeattr=1`｜`uivars=1`｜`unbuilt=1`

按危害分类（「静默」= 编译、测试、pack 全绿但行为错）：

| 类 | 串 | 处数 / 位置 | 盲改后果 | 是否静默 | 排除方式 |
| --- | --- | --- | --- | --- | --- |
| **A 第三方依赖** | `@floating-ui/react` | **12** / `package.json:72`、`vite.config.ts:39`（externals）、`src/components/{UiDatePicker,UiDropdown,UiMenu,UiPopconfirm×2,UiSelect,UiTooltip×2}.tsx`、`README.md:233`、`docs/test-report.md` | import 说明符与 `dependencies` 键被改 → `ERR_MODULE_NOT_FOUND`／构建失败 | 否（会红） | 用 P2 而非裸 `ui`；或先掩码 `@floating-ui` |
| **B CSS 关键字** | `ui-monospace` | **3** / `src/styles/styles.css:1117`、`playground/src/playground.css:192,224` | 变成不存在的族名 → **系统 mono 回退整条失效**，字体视觉上悄悄退化，无任何报错 | **是** | P2 的**显式例外**（`grep -e 'ui-monospace'` 必须仍为 3） |
| | `system-ui` | **3** / `src/styles/tokens.css`（1）、`src/preset-tokens.ts`（2） | 同上，且 `system-ui` 是**主字族回退** | **是** | 只在裸 `s/ui/so/` 下受影响 |
| **C 字体族名** | `Segoe UI` | **6** / `src/styles/tokens.css:37,91`、`src/preset-tokens.ts:42,95,148,201` | Windows 字体丢失 → 中文/拉丁回退改变 | **是** | 禁止对 `UI` 做大小写不敏感替换 |
| **D ARIA 角色/属性** | `menuitem`、`menuitemcheckbox` | **14** / `src/components/UiDropdown.tsx:347`（`role={checkbox ? 'menuitemcheckbox' : 'menuitem'}`）、`UiMenu.tsx`、`src/overlay-navigation.test.tsx` 等 | role 值非法 → **屏幕阅读器把菜单读成普通元素**；jsdom 的 `getByRole('menuitem')` 会红，但**消费者侧**无任何门 | **半静默** | 用 P2；裸 `ui` 必炸 |
| **E 标识符内嵌 `ui`**（改了无害但不该改） | `menuId`(6)、`submenuId`(3)、`menuItems`(5)、`uiTheme`(2, `src/theme.tsx:108` 的 `previous` 对象键)、`UI_NAMESPACE`(2)、`acquireOverlay`(2, `src/overlay.ts:23`)、`uiVars`/`nonUi`/`uithemeattr`(台账/探针文本) | 见 §2.1 | 仅内部命名，改不改都不影响行为；但 P1/P2 **不会**命中它们（除 `ui_namespace` 需 P5） | — | 不需处理 |
| **F 英文单词** | `build`(26)、`require`(10)、`built-in`(7)、`required`(7)、`built`(6)、`builds`(4)、`suite`(2)、`quick`(2)、`rebuilding`(1)、`unbuilt`(1)、`quietly`(1)、`genuinely`(1)、`requirement`(1)、`language`(3)、`mui`(1，`docs/RELEASE-GAPS.md:130` 提的 antd/MUI/Radix) | 见 §2.1 | `buld`/`reqore`/`b-` 等垃圾词，**且会污染 `package.json` 脚本名、`README` 命令、CHANGELOG 语义** | 部分是（文档字符串不会被类型门抓到） | 用 P1/P2；**禁用**裸 `ui` 模式 |
| **G 持久化标识** | `spaceforge-react-ui-theme` / `…-ui-theme-mode` | **5** / `src/theme.tsx:35`（定义）、`src/theme.test.tsx:57,61`、`src/custom-theme.test.tsx:186,192` | P2 **会**把它改成 `spaceforge-react-so-theme` → 老用户 localStorage 里的主题/模式**静默丢失**（每次刷新回到默认皮肤）。这是浏览器侧状态，**不在任何测试或普查门里** | **是** | 决策 D2（§5）：默认**不改键值**，只改常量名；若要改键则必须写读迁移 |
| **H 历史记录** | `CHANGELOG.md:15-35`（`data-ui-theme`、`Ui*` 导出、`html[data-ui-theme] body` 修复叙述）、`docs/test-report.md`（`UiSelect`/`activeId:"ui-select-_r_0_-option-39"` 等真机读数）、`docs/RELEASE-GAPS.md`（`--ui-color-success:#27ae60` 等取证值）、**本文件** | 文档 scope 实测 `Ui[A-Z]` **545** occ（2 个 docs 文件）+ `CHANGELOG.md` 5 | 改写历史 = 让「已发布 0.1.0 的事实」变成假陈述；`docs/test-report.md` 的 shasum/字节与旧名是**绑定的证据** | — | **P1/P2 的文件排除集**：`docs/**`、`CHANGELOG.md`、`docs/RENAME-SO-PLAN.md` 自己 |
| **I npm 元数据** | `package.json:10` keywords 里的独立 `"ui"`、`:4` description 的 `React UI primitives` | 2 | 关键词 `so` 失去检索意义；宣传语变成病句 | 否（但无人工门） | 手工判定，**不进批量替换** |

### 2.2 排除表充分性证明

- 判定标准：「`ui` 出现在**非前缀**语境」的**全集** = §2.1 的 35 词形 / 228 处，因为它是对**掩码后残余**的穷举正则抓取（`[A-Za-z0-9_-]*ui[A-Za-z0-9_-]*`，大小写不敏感），不存在抽样。
- 与 P1/P2 的交叉验证：P1 只匹配 `Ui`+大写字母（`menuId`、`require`、`built-in`、`UI`、`ui-monospace` 均不符合 `Ui[A-Z]`——注意 `Ui` 后必须紧跟大写，`uit`/`ui-`/`UI` 都不命中）；P2 只匹配词首 `ui-`。因此 §2.1 中除 **B(`ui-monospace`)、G(storage key)、D 里含 `ui-` 的形（实测 0）** 之外，**A/C/E/F/I 五类在 P1+P2 下天然免疫**。
- 所以**必须写进排除表的只有 2 条**：
  1. `ui-monospace`（3 处，全在 CSS）——P2 例外。
  2. `spaceforge-react-ui-theme`（5 处）——P2 例外，或按 D2 显式改名 + 迁移。
- 反证探针（施工后跑）：`grep -rn 'so-monospace' src playground dist` 必须 **0 命中**；`grep -rn 'so-item\b\|soitem\|reqsoe\|b-ild\|mensotem' src dist` 必须 **0 命中**；`grep -rn 'so-react-ui-theme\|-so-theme-mode' src` 按 D2 判定。

---

## 3. 跨引用配对表（静默破坏风险最高的一节）

「配对双方是否都能静态匹配」列 = 该配对能否被一次文本替换同时带走。**「只在一侧出现字面量」或「两侧字面量在不同文件且无共享常量」= 改名会静默劈开**。

| # | 配对 | A 侧（写入/定义） | B 侧（读取/选择器/断言） | 静态可匹配 | 说明 |
| --- | --- | --- | --- | --- | --- |
| R1 | 主题属性 DOM ↔ CSS 选择器 | `src/theme.tsx:125` `root.setAttribute('data-ui-theme', currentTheme)`；读 `:108`；复原 `:115` | `src/styles/styles.css:3,13,22,23,24,28,32,3345`（8 处）；`playground/index.html:2`；`src/test/setup.ts:10` | **是**（双方都是 `data-ui-theme` 字面量，P2 一并带走） | 但 `data-theme-style` / `data-theme-mode`（73 处）**不含 ui**、**不改**；改名后 `[data-so-theme]` 与 `[data-theme-style]` 仍混用，肉眼审计会以为漏改 → 在迁移表里写明「只有 `data-ui-theme` 变」 |
| R2 | 主题属性 ↔ 门判据（**正则里的旧名**） | 同上 | `src/style-scope.test.ts:102` `/\[data-(ui-theme\|theme-style\|theme-mode)\b/i`（**门本身**）；`:301-309` 基线 9 串；`:351,354-358,364,370,373,425,434,435` 夹具；`src/ssr.test.tsx:190` `not.toMatch(/data-ui-theme/)`；`src/interactions.test.tsx:60,61` | **是，但必须人工复核**：这些是**判据**而非事实，P2 会把它们改成 `so-theme`，门才继续有效；若排除表错误地把 `src/*.test.*` 当历史文件跳过 → **门静默失效** | ⚠️ 全仓最高危的一格。`ssr.test.tsx:190` 是**负断言**：改名后若仍是 `/data-ui-theme/`，测试变成永真（详见 §4.3） |
| R3 | 生成的元素 id ↔ aria 引用 | `src/components/UiSelect.tsx:142` `const selectId = id ?? \`ui-select-${autoId}\``；`UiDatePicker.tsx:196` `const pickerId = id ?? \`ui-date-picker-${autoId}\`` | 同一变量的下游派生：`UiSelect.tsx:271` `` `${selectId}-option-${activeIndex}` ``、`:552` `` id={\`${selectId}-option-${index}\`} ``、`:452/:530` `aria-controls={menuId}`；`UiDatePicker.tsx:546,593` | **是（且天然安全）** | **好消息**：全仓 `id="…"` 字面量只有 3 处（`playground/index.html:10`、两个测试的 `id="asset-name"`/`id="modal-node"`），其余 id 全部**从单一变量派生**，静态改名不可能劈开 aria 配对。`UiCollapse.tsx:88` `` `${instanceId}-panel-${index}` `` 与 `UiTabs.tsx:119` 用的是裸 `useId()`（无 `ui-` 前缀），不受影响 |
| R4 | **组件内 DOM 选择器字面量 ↔ 同类名拼接**（真风险） | `src/components/UiDatePicker.tsx:299` `'.ui-date-picker__day--selected:not(:disabled)'`、`:302` `…--today…`、`:304` `'.ui-date-picker__day:not(:disabled)'`（`querySelector` 字符串，**独立副本**） | 类名生成点 `UiDatePicker.tsx:648-650,705-707`（`'ui-date-picker__day'`、`` 'ui-date-picker__day--selected' ``）；定义在 CSS `src/styles/styles.css`（`.ui-date-picker__day*`） | **是，但两侧字面量分离** | 若只改 TSX 拼接而不改 `querySelector` 字面量（或反之），日历键盘导航**静默失效**（焦点不落到 day，无报错、无断言）。18 个 `useId()` 站点、`UiDatePicker.tsx` 是唯一在 JS 里写 CSS 选择器的组件 |
| R5 | **跨组件借用类名** | `src/components/UiDatePicker.tsx:568` `'ui-select__value'`、`:569` `'… ui-select__value--placeholder'`、`:575` `className="ui-select__caret"` | 定义方 `src/styles/styles.css`（`.ui-select__value`、`.ui-select__caret` `:554-557`）；同族消费者 `UiSelect.tsx` | **是** | ⚠️ DatePicker 的输入框外观**依赖 Select 的类**。若按文件分工给多个 agent 并行改名，这类跨组件引用最容易只改一半。建议：**整仓一次性改**，不要分文件/分人切分 |
| R6 | `--ui-*` 定义 ↔ 生成器 ↔ 生成表 ↔ 公开 API | 源定义 `src/styles/tokens.css`（`:root` 唯一块 + 4 个皮肤块）、`src/styles/styles.css`（`--ui-avatar-size` 等） | **`scripts/gen-preset-tokens.mjs:22` `/^\s*(--ui-[a-z0-9-]+)\s*:/`** → 生成 `src/preset-tokens.ts`（`PRESET_TOKENS`，含 `'--ui-font-body': '"…", "Segoe UI", sans-serif'` 等）→ `src/theme-config.ts:2,127` `PRESET_TOKENS[...]` → 公开 `getPresetVars()` | **部分** | ⚠️ **改 tokens.css 而忘改生成器正则 = 生成表变空**。且 `:65,68` 的模板里还写着 `import type { UiTheme, UiThemeMode }`，生成文件也带前缀 ⇒ 必须**改生成器 → 重跑 `npm run gen:tokens`**，而不是手改 `src/preset-tokens.ts`。CI 的 `git diff --exit-code src/preset-tokens.ts`（`.github/workflows/ci.yml` 步骤 "Generated tokens are in sync"）会抓到这一步，这是唯一有门保护的一环 |
| R7 | `--ui-*` 定义 ↔ `var()` 消费者 | 52 distinct 定义（src CSS+TS） | 58 distinct `var(--ui-*)` 消费；**7 个 var() 名在 src 无任何定义**（`--ui-badge-offset-x`、`--ui-badge-offset-y`、`--ui-description-span`、`--ui-descriptions-columns`、`--ui-skeleton-size`、`--ui-table-max-height`、`--ui-table-min-width` —— 它们由 TS 内联写入、CSS 只 `var(...,fallback)` 读）；**1 个定义无 var() 消费者**（`--ui-color-on-secondary`，与 `docs/RELEASE-GAPS.md` P1-12 一致） | **是** | 内联写侧站点（`src/components/{UiBadge.tsx:49,50, UiDescriptions.tsx:47,72, UiAvatar.tsx:71, UiSkeleton.tsx:39, UiSpace.tsx:57, UiTable.tsx:131}`）与读侧必须同时改；写侧漏改 = 变量名不匹配 → **静默回到 fallback 值**（间距/列数/尺寸失效但不报错） |
| R8 | 类名常量 ↔ CSS 选择器 ↔ 测试 `querySelector` | TS 侧 274 distinct `ui-*` 字面量（含 9 个无 CSS 规则的孤儿，见 §1.3） | CSS 侧 349 distinct `.ui-*`（254 个只以插值形式被引用）；测试断言 `src/behavior.test.tsx:121,152,156`（`toHaveClass('ui-option')`、`classList.contains('ui-pagination__item')`）、`src/display-primitives.test.tsx:22,104,108,159,192,193,199`、`src/drawer-lifecycle.test.tsx:31,43,53,84,93,99`、`src/interactions.test.tsx:38` | **是** | 插值形式（`` `ui-button--${variant}` `` 等，共 **129 个插值站点**）里前缀在模板头部，P2 会命中 ⇒ 安全。真正的风险是**孤儿类名**与**只改测试不改实现**造成的假绿/假红 |
| R9 | `@keyframes ui-*` ↔ `animation:` 简写 | `src/styles/styles.css:1952,1956,1960,1965,1970`（5 个） | `:1193` `animation: ui-spin 700ms linear infinite`、`:1488` `ui-progress-indeterminate 1.2s`、`:1563` `ui-skeleton 1.4s`、`:1896` `ui-message-in 180ms` | **是**（同一文件内两侧都是字面量） | ⚠️ 但**改名错配是纯静默**：CSS 里 animation 名找不到 keyframes **不报错也不警告**，只是动画不动。`ui-button-sheen`（`:1956`）**全仓 0 消费者**（`grep -rn "sheen" --include=*.css --include=*.tsx .` 只命中定义行）——改名前先决定是否顺手删，别把它当「有消费者的动画」 |
| R10 | 测试夹具里的假 token ↔ 校验器 | `src/preset-tokens.test.ts:26-36` `REQUIRED_TOKENS = ['--ui-color-success', … 9 项]`、`src/custom-theme.test.tsx` 的 `--ui-invented-token`、`src/style-scope.test.ts:344-346` 的 `.ui-x`/`.ui-y`/`div.ui-thing` | `src/theme-config.ts:50` `const TOKEN_RE = /^--[a-z][a-z0-9-]*$/i`（**前缀无关**） | **是** | ✅ **更正工单基线的一个前提**：`TOKEN_RE` **不硬编码 `ui`**，所以「用户写 `--so-*` 会被 `createTheme` 拒掉」**不成立**，改名后自定义 token 照样通过。剩下的是**文案**：`src/theme-config.ts:101` 的报错串 `must be a custom property name such as --ui-color-primary` 与 `:37,113,132` 注释仍写 `--ui-*`，属「文档骗人」而非功能坏 |
| R11 | localStorage 键 ↔ 恢复逻辑 ↔ 测试 | `src/theme.tsx:35` `THEME_STORAGE_KEY = 'spaceforge-react-ui-theme'`；读 `:51`（主题）与 `:62`（`` `${storageKey ?? THEME_STORAGE_KEY}-mode` ``）；写 `:158-163` | `src/theme.test.tsx:57,61`、`src/custom-theme.test.tsx:186,192`；`README.md:40` 承诺「persisted to localStorage」 | **是（但对象是外部状态）** | 见 G 类与决策 D2。**顺带登记既存债**：键里的产品名 `spaceforge-react` 与包名 `soforge-design` 已不一致，改名轮是修它的唯一低成本窗口 |
| R12 | 组件计数门 ↔ 前缀正则 | `scripts/check-package.mjs:165` `actualExports.filter((name) => /^Ui[A-Z]/.test(name)).length` | 声明面：`package.json:4` description「40 a11y-aware components」、`README.md:3`「40 a11y-aware components」；匹配正则 `:171` `/(\d+)\s+(?:a11y-aware\|accessible)\s+components/gi` | **是** | 计数 40 不变，但 `/^Ui[A-Z]/` 若不改 → 改后 bundle 里 `Ui*` 导出为 **0** → `componentCount=0` → `:177-183` 对 `README.md:3` 的 40 直接抛错（**这条会红，属于好事**）。同型正则还有 `src/ssr.test.tsx:158`（不改则断言的 `exported.length` 变 0） |
| R13 | 双向 59 名契约 ↔ 产物 | `scripts/check-package.mjs:92-152`（40 个 `Ui*` + 19 个非 `Ui*` 名），`:154-156` 缺失即抛错，`:157-162` 多余即抛错 | `dist/index.js` 实际导出（59） | **是** | 名单里 40 个 `UiXxx` 必须逐个变 `SoXxx`；`:157` 的**反向**断言保证「忘改」和「多留别名」都会红（见 §5 别名分析） |
| R14 | playground 与 peer 验证夹具 | `playground/src/main.tsx`（229 处 `Ui[A-Z]`、56 处 `--ui-`、3 文件里含 `data-ui-theme`）、`scripts/verify-peer.mjs:65,159-183`（消费者视角 TSX 源码模板，含 `UiButton`/`UiButtonProps`/`UiTable`/`UiTableColumn`/`UiModal`） | 打包产物 `dist/index.js`、`dist/*.d.ts` | **是** | `verify-peer.mjs` 是**消费者契约的镜像**：不改它 → `npm run verify:peer` 编译失败（红，能抓到）。`dist-playground/` 与 `dist/` 一样**只能重建**（资产名带内容哈希） |

**「只在运行时拼接、静态改名会漏」的模式清单（穷尽，探针 p3 的插值站点正则）**：`\bui-\$\{`、`\$\{[^}]*\}-ui`、`['"]ui-['"]\s*\+`、`\+\s*['"]-ui`、`` `ui- ``、`` `--ui- ``、`ui-\w*-\$\{` → **129 处**（04:14 快照）。逐类判定：

- **模板头部含前缀**（`` `ui-button--${variant}` ``、`` `ui-select-${autoId}` ``、`` `ui-date-picker-${autoId}` ``）：**不会漏**，P2 命中字面头部。
- **后缀拼接不含前缀**（`` `${selectId}-option-${i}` ``、`` `${itemId}-submenu` `` `UiMenu.tsx:195`、`` `${instanceId}-panel-${index}` ``）：**不含 `ui`**，无需改，且与定义侧同源变量 ⇒ 不会劈开。
- **真正会漏的只有一类**：`src/theme.tsx:62` 的 `` `${storageKey ?? THEME_STORAGE_KEY}-mode` `` —— 完整键只在运行时成形，静态普查只能看到 `THEME_STORAGE_KEY` 常量（R11）。
- **无法静态证明的行为**：R4/R7/R9 的错配都**只影响运行时**。见 §6.2 的运行时门。

---

## 4. 改名后必然失效、必须同步的断言与文档口径

### 4.1 逐条（file:line + 当前值 + 处置）

| 文件:行 | 当前值（实测原文） | 改名后行为 | 必须改成 |
| --- | --- | --- | --- |
| `scripts/check-package.mjs:92-152` | 59 项名单，其中 40 项为 `'UiAlert'`…`'UiTooltip'` | 正向断言 `:155` 逐个 `throw runtime entry does not export ${name}` | 40 项改 `So*`（**必须重测**，名单长度仍应为 59） |
| `scripts/check-package.mjs:157-162` | `unregistered = actualExports.filter(name => !runtimeExports.includes(name))`，非空即抛 | 反向断言：改名不完整时同样红 | 同上（这条是**别名方案的判门**，见 §5） |
| `scripts/check-package.mjs:165` | `/^Ui[A-Z]/.test(name)` → `componentCount`（当前 **40**） | 改后为 **0** → `:177-183` 抛 `README.md claims 40 accessible components, but the bundle exports 0 Ui* symbols` | `/^So[A-Z]/`，并把抛错文案里的 `Ui*` 改掉 |
| `scripts/check-package.mjs:171` | `/(\d+)\s+(?:a11y-aware\|accessible)\s+components/gi` 匹配 `package.json:4` 与 `README.md:3` 的「40」 | **不受改名影响**（两条声明都不含 `Ui`，且计数仍是 40） | 不改（登记为「已核对，无需同步」） |
| `scripts/check-package.mjs:85-89` + `:9` | `UNPACKED_LIMIT = 900_000`；实测解包 **749,043 B**（已发布 0.1.0 口径；他人 04:1x 复算当前树 **760,306 B**） | 改名是字节中性 → **数值不应变**；但工作树有其他改动 | **必须重测**（`ALLOW_DIRTY=1 npm run pack:check` 两行对比，见 §6 G5） |
| `src/style-scope.test.ts:102` | `return /\[data-(ui-theme\|theme-style\|theme-mode)\b/i.test(segment);` | P2 改成 `data-(so-theme\|...)` 后**仍然正确**；若被排除在外 → 所有 `html[data-so-theme]` 不再算闸门 → **泄漏普查假红一片** | 同步为 `so-theme`（或写成 `(ui\|so)-theme` 过渡） |
| `src/style-scope.test.ts:229` | `const UI_NAMESPACE = /\.ui-[a-z0-9_-]/i;` | P2 改成 `/\.so-[a-z0-9_-]/i` 后正确；否则 `gatedBy` 永远为 `null` → `:454` `expect(leaks).toEqual([])` 变红 | 同步（常量名可选 P5） |
| `src/style-scope.test.ts:300-310` | `STYLESHEET_BASELINE` **9 条**字面串（含 `'html\|html[data-ui-theme]'`、`'svg\|.ui-popconfirm__warning > svg'`） | 门判据，`:456` 逐条比对 | 全部同步（**必须重测**：条数应保持 9，因为改名不改变选择器结构） |
| `src/style-scope.test.ts:336-378,422-438` | 合成 CSS 夹具：`div.ui-thing`、`.ui-x, a, .ui-y`、`html[data-ui-theme]`×9、`@keyframes ui-spin`、`hostTargets('html:not([data-ui-theme]) body …')` 等 | 夹具自洽（两侧同改）则仍绿；**单侧改会让「敏感度守卫」变成永真** | 同步 + 人工读一遍断言意图 |
| `src/style-scope.test.ts:399,411` | 用例名 `limits tokens.css :root to --ui-* custom properties only`；判据 `/^--ui-[a-z0-9-]+\s*:/i` | P2 同步为 `--so-`；`:415` `expect(declarations.length).toBeGreaterThan(40)` **不变**（token 数不因改名而变） | 同步；标题文案一并改 |
| `src/style-scope.test.ts:148,152` 注释 | 「the 615 component rules」「`ui-`-namespaced class」 | 注释性计数（不是断言） | 口径同步为 `so-`；615 属**既存旧数**（他人复算现为 648 选择器段），登记为文档待修，不阻塞 |
| `src/ssr.test.tsx:158` | `const exported = Object.keys(library).filter((name) => /^Ui[A-Z]/.test(name));` | 改后为空数组 → 相关断言变红或变**永真**（取决于后续 `expect` 形态） | `/^So[A-Z]/` |
| `src/ssr.test.tsx:190` | `expect(html).not.toMatch(/data-ui-theme/);` | ⚠️ **永真陷阱**：SSR 若真的写出了 `data-so-theme`，这条**依然绿** | 改为 `/data-(ui\|so)-theme/`（改名轮之后可收窄为 `/data-so-theme/`）——这是本清单**唯一一条「必须扩大而非替换」**的判据 |
| `src/interactions.test.tsx:49` | `expect(styles).not.toContain('.ui-button--loading .ui-button__content');` | ⚠️ 永真陷阱（改名后必然不含旧串） | 同步为 `.so-…` |
| `src/interactions.test.tsx:60` | `expect(styles).not.toContain('html[data-ui-theme] button {');` | ⚠️ 同上 | `html[data-so-theme] button {` |
| `src/interactions.test.tsx:45,61,88` | `readStyleRule(styles, '.ui-button:disabled,')`、`expect(styles).toContain(':where(html[data-ui-theme]) :where(button, input, textarea, select)')`、`not.toContain('outline: 2px solid var(--ui-color-focus-ring);')` | 前两条随 P2 同步仍有效；`:88` 又是负断言永真 | 全部同步；`:88` 改后**必须人工确认它还在防什么** |
| `src/contrast.test.ts:15-34` | `PALETTES`（5 个皮肤:模式）+ `SEMANTIC_INKS = ['--ui-color-success','--ui-color-warning','--ui-color-danger','--ui-color-info','--ui-color-primary']`；`:20-24` 注释里写死 `styles.css` 行号（`:1113`、`:1632`、`:1913`、`:2206`、`:1089`、`:1016`、`:1057`、`:201`） | `SEMANTIC_INKS` 是**取值键**，与 CSS 同步改名才有效；若只改 CSS 不改它 → 取不到变量 → 对比度断言拿 `undefined` 变红（能抓到） | 名单同步；注释里的行号**改名+重建后可能整体位移** → 标为**必须重测** |
| `src/contrast.test.ts:312-337` | `readStyleRule(stylesSource(), '.ui-space {')` + 10 项选择器名单（`.ui-control`、`.ui-textarea`、`.ui-select__caret`、`.ui-switch__track`、`.ui-switch__thumb`、`.ui-card`、`.ui-modal`、`.ui-modal-overlay`、`.ui-drawer`、`.ui-drawer-overlay`） | 读的是**源 CSS 文本**，与 P2 同步即绿 | 同步；**必须重测**：`prefers-reduced-motion` 名单是否仍覆盖同样的规则 |
| `src/contrast.test.ts:345-354` | `readStyleRule(tokens, ':root {')` + `expect(...).not.toMatch(/color-scheme/)`；4 个 `html[data-theme-style=…]` 选择器 | **不含 `ui`** ⇒ 不受改名影响（`:347` 是负断言但对象是 `color-scheme`，非前缀） | 不改（登记为「已核对」） |
| `src/preset-tokens.test.ts:26-36` | `REQUIRED_TOKENS` 9 项 `--ui-*` | 名单与生成表比对 → 不同步必红 | 同步 |
| `src/preset-tokens.test.ts:229` | `expect(Object.keys(vars).length).toBeLessThan(40)` | 与改名无关（token 数不变） | 不改 |
| `src/custom-theme.test.tsx:119,148,186,192` | `toHaveAttribute('data-ui-theme', …)`×2、`localStorage.setItem('spaceforge-react-ui-theme', …)`×2 | 前者随 P2 同步；后者若 D2 选「保留旧键」则**必须不改**，选「改键」则同步 + 加迁移用例 | 按 D2 |
| `src/public-types.test.ts:29,40,53-59,63-75` | 双向差集（`declared` vs barrel）+ 硬编码 11 个名字名单（`UiCheckboxValue`、`UiCheckboxGroupOrientation`、`UiCheckboxGroupOption`、`UiCheckboxOption`、`UiDropdownPlacement`、`UiInputSize`、`UiPaginationRange`、`UiStepStatus`、`UiTextareaSize`、`UiTextareaResize`、`UiMessageHostProps`） | 差集断言**前缀无关**（改名自动跟上）；名单是硬编码 → 不同步即红 | 名单同步 |
| `src/naming-vocabulary.test.tsx`（未跟踪新文件） | 12 处 `Ui[A-Z]` 类型名 + `@ts-expect-error` 指令（`UiButtonProps`、`UiTableColumn`、`UiModalProps`、`UiDrawerProps`） | ⚠️ `@ts-expect-error` 在**名字被改错**时会从「预期错误」变成「未使用的抑制」→ `npm run typecheck` 红（好）；但若只改一侧变成「真错误」，报错信息会指向类型名而非前缀，容易被误判成回归 | 同步；改后**必须重跑 typecheck** 并确认红的性质 |
| `scripts/gen-preset-tokens.mjs:22,65,67,68` | `/^\s*(--ui-[a-z0-9-]+)\s*:\s*(.+?);\s*$/`、模板里的 `import type { UiTheme, UiThemeMode }`、注释 `--ui-*`、`\`Record<\${UiTheme}:\${UiThemeMode}, …>\`` | 不改生成器 → `src/preset-tokens.ts` 变空表 → `preset-tokens.test.ts` 与 CI 漂移门红 | 同步 + 重跑 `npm run gen:tokens` |
| `scripts/token-census.mjs:24,34,38,44,47,53` | `/^\s*(--ui-[a-z0-9-]+)\s*:/gm`、`var(--ui-x)` 前缀匹配、`'--ui-[a-z0-9-]+':` | 审计脚本（不在 `prepublishOnly` 链里）→ 不改只会**输出错误的普查数字**，不会红 | 同步；否则 §6 的普查会自相矛盾 |
| `scripts/props-census.mjs` | 读 `src/components/Ui*.tsx` 路径（`grep` 未见 `ui-` 前缀字面量） | 组件**文件名**改后脚本找不到文件 → 静默 0 行输出 | 同步 + 跑一次比对前后行数 |
| `scripts/verify-peer.mjs:65,159-183` | 消费者夹具源码含 `UiButton`、`UiButtonProps`、`UiTable`、`UiTableColumn`、`UiModal`（`:285` `<UiModal …>`）；`:65` 注释正则 `some/path/UiAlert.d.ts(4,18)` | `npm run verify:peer` 的 `tsc --noEmit` 直接失败（红） | 同步 |
| `playground/src/main.tsx` | 229 `Ui[A-Z]` / 56 `--ui-` / 3 `data-ui-theme` 相关 | `npm run build:playground` 失败（红） | 同步 |
| `README.md:3` | 「Three-theme React UI primitives — design tokens, theming and **40 a11y-aware components**…」 | 数字仍 40 → 门绿；但同文件 26 处 `Ui*`/`--ui-*` 示例会变成不存在的 API（**文档骗人**） | 示例同步；`React UI primitives` 的 `UI` 是英文词，**保留**（见 I 类） |
| `README.md:61,88,196,231,41,69-78` | `data-ui-theme="<name>"` 说明、`tokens: { '--ui-color-bg-page': '#0b0d12', '--ui-radius-card': '12px' }`、`--ui-color-*` 派生表、`--ui-*` 通配 | 全是**用户会照抄**的示例 | 同步 |
| `README.md:237` | 「`color-mix()` (57 declarations: 39 in the component stylesheet, 18 in `tokens.css`) and `:where()` (4)」 | 计数与改名无关（P2 不改函数名） | 不改（但若同轮动 CSS 需重测） |
| `README.md` 安装示例 | 实测 `grep -n "npm i\|install soforge-design"` → 只有 `README.md:6 npm install soforge-design`，**无任何版本号** | ⇒ **「README 安装示例里的版本号要改」这条工单前提不成立** | 无需动；版本字符串只在 `package.json:3` 与 `CHANGELOG.md:7` |
| `docs/RELEASE-GAPS.md:764,772,773` 与 `docs/test-report.md:503,506` | 发布台账：`54 文件 / 749,043 B / 155,222 B / shasum c63add03…`、`18 文件 / 186 用例`、`40 Ui* 组件 / 59 运行时导出` | **历史事实，不得回改**（H 类） | 不改；在 CHANGELOG 0.2.0 里另起一条说明「0.1.0 台账中的 `Ui*` 名与指纹属改前状态」 |
| `.github/workflows/ci.yml:8` 注释 | 「npm test 21 files / 211 tests passed」（实测当前 src 下 test 文件 **22** 个） | 注释性、无门；数字**已是既存旧数** | 不改（登记为文档待修），改名轮**不要**顺手重写他人台账 |

### 4.2 预测值（明确标注，不得当作实测）

| 项 | 预测 | 依据 / 风险 |
| --- | --- | --- |
| `pack:check` 的 `B unpacked` | **与改名前同树实测值逐字节相等**（0.1.0 提交态是 749,043 B；当前脏树他人报 760,306 B） | §1.4 的 2→2 字符算术；**必须重测**（G5） |
| `pack:check` 的 `files` | **54 不变** | 改名不新增/删除入口 |
| `componentCount` / 运行时导出数 | **40 / 59 不变** | 名单与实现同步改，一一对应 |
| tarball `shasum` 与 `package size` | **必变**（内容不同 → gzip 输出不同；0.1.0 的 `c63add03…` 不可复现也不应复现） | 确定性事实，但仍要重取指纹 |
| `dist-playground/assets/index-*.css\|js` 文件名哈希 | **必变** | 内容变 ⇒ 资产名变 ⇒ 任何引用旧哈希名的文档/快照失效 |
| `tokens.css` 内 `--so-*` 键数 | **51 不变**（他人 §7.6 口径） | 改名不删键 |
| `Ui[A-Z]` 命中（排除历史文件后） | **0** | §6 G1 |
| `.map` 内旧名命中 | 重建后 **0**（`dist/index.js.map` 的 542/394 随 `sourcesContent` 一起重生） | 只要 `dist` 重建，不需手工 |

### 4.3 「永真化」专列（工单未点名，但我判定为一类独立风险）

`not.toContain` / `not.toMatch` 的断言对象是**旧名字符串**。改名后两侧都不再含旧串，断言**无条件成立**，门看起来在跑、实际已经空转。全仓此类共 **4 条**：`src/ssr.test.tsx:190`、`src/interactions.test.tsx:49,60,88`。处置：改判据时必须**逐条确认它防的对象**并写成新名（或 `ui|so` 并行），并在 §6 G6 里为每条找一条正向替代品。

---

## 5. 版本与发布链影响（0.2.0 路径）

### 5.1 前置条件逐条实测

| 前置 | 实测现状 | 改名轮要做 | 门 |
| --- | --- | --- | --- |
| 版本字符串 | `package.json:3 "version": "0.1.0"`（**唯一代码位**）；`CHANGELOG.md:7 "## 0.1.0"` | 改 `package.json:3` → `0.2.0`；`CHANGELOG.md` **追加** `## 0.2.0` 条目（不改 `:7` 历史条目） | `check-package.mjs:186-205` 的 registry 查重：`soforge-design@0.2.0` 未发布 → E404 → 绿 |
| README/docs 安装示例版本 | **无版本号**（`README.md:6 npm install soforge-design`） | 无需改 | — |
| `prepublishOnly` 链 | `package.json` 内 `"prepublishOnly": "npm run typecheck && npm test && npm run build && npm run pack:check"` | 改名后**四段都要跑**：typecheck 抓 `naming-vocabulary`/公开类型；test 抓 `style-scope`/`contrast`/`ssr`/`interactions`；build 重生 `dist`；pack:check 抓 59 名契约与 `/^So[A-Z]/` 计数 | 链本身**不因改名而结构失效**（静态判定）。**未验证**：本棒不得跑 build，故「改名后全链仍绿」只有实测能证 |
| `pack:check` 洁净门 | `check-package.mjs:26-36`：脏树抛错，`ALLOW_DIRTY=1` 跳过。当前树**脏**（§快照） | 施工必须在**自己的提交态**跑，或用 `ALLOW_DIRTY=1` 明确标注口径 | 红/绿取决于提交纪律，与改名无关 |
| CI | `.github/workflows/ci.yml`（未跟踪，**从未执行过**）：`npm ci` → `gen:tokens` 漂移 → typecheck → test → build → `pack:check -- --skip-registry` → `verify:peer` | 改名轮**唯一能自动抓到「生成器与源不同步」的环节**是 gen:tokens 漂移步；`--skip-registry` 是必需的（0.2.0 未发布时可省，但 0.1.0 已发布不影响） | **未验证**（本机无 GitHub Actions；CHANGELOG.md:56-63 自己写明「has never been executed」） |
| `exports` 子路径 | `.`、`./styles.css`、`./tokens.css`、`./package.json` | **不改**（子路径名不含 `ui`） | `check-package.mjs:57-83` 两条断言不受影响 |
| `files` / `sideEffects` | `["dist"]`、`["**/*.css"]` | 不改 | — |
| npm keywords | `package.json:10` 独立 `"ui"` | 与决策相关：改名轮的动机是「去掉泛用 `Ui` 的所有权歧义」，而 keyword `"ui"` 是**故意**的检索词，保留合理；若要加 `"soforge"` 属另一事 | 无门 |

### 5.2 CHANGELOG 与迁移表（BREAKING 记录要求）

改名对 **0.1.0 消费者是 breaking**（40 个值名、全部类型名、`--ui-*` token、`.ui-*` 类、`data-ui-theme` 属性都在公共面）。`CHANGELOG.md` 已声明遵循 Keep a Changelog + SemVer（`:3-5`），因此 0.2.0 条目必须含：

1. `### Breaking changes` 小节，**逐类**列出五个改名面（组件与类型名前缀、token 前缀、类名前缀、主题属性、（按 D2）localStorage 键），并明确「无 `Ui*` 兼容别名」或「别名的移除窗口」。
2. **迁移映射表（需要，且应是全量 158 名 + 65 token 的机器生成表）**：不要手写。建议由普查脚本输出 `old,new` 两列 CSV，来源 = 改名前后 `\bUi[A-Z][A-Za-z0-9]*` 与 `--ui-[a-z0-9-]+` 的 distinct 集合差。理由：0.1.0 已发布，用户需要可 grep 的对照；且这张表同时是 §6 例外清单里「允许出现旧名的唯一位置」。**注意**：`--so-` 与 `.so-` 是 2→2 字符，迁移**可以**用 sed 一键完成，这点应在 CHANGELOG 里明写（降低消费者抱怨）。
3. **不回改 `:7-63` 的 0.1.0 条目**（H 类）：其中 `data-ui-theme`、`Ui*` 导出、`html[data-ui-theme] body` 都是「0.1.0 实际发布了什么」的事实陈述。

### 5.3 保留 `Ui*` 兼容别名 —— **已由用户拍板：不加别名、不做 deprecate**（下表保留为判定依据）

| 维度 | 实测后果 |
| --- | --- |
| 59 名双向契约 | **直接冲突**。`check-package.mjs:157` 的 `unregistered` 断言会把任何新增 `Ui*` 导出判为契约外 → 立刻红。要让别名合法，名单必须从 59 扩到 **99**（40 `So*` + 40 `Ui*` + 19），`:165` 的 `/^Ui[A-Z]/` 计数也会变成「40 个**已废弃**名」而非「40 个组件」→ 该断言的语义作废，必须重写为 `/^So[A-Z]/` |
| 类型面 | 别名不止值导出：`src/index.ts` 有 179 个说明符（含 `export type`），`src/public-types.test.ts:53-59` 是**双向差集**（「src 声明的每个类型都要在 barrel」+「barrel 不得导出 src 不再声明的类型」）→ 加 `Ui*Props` 别名等于新增声明源，两向都要改 |
| 体积 | 40 个值别名 + 类型别名 → `dist/index.js`/`.d.ts` 增长，`dist/index.js.map` 同步增长（当前 map 占解包 51.9%，见 RELEASE-GAPS §6.4） |
| 与改名动机的一致性 | 改名的既定动机是「去掉泛用 `Ui*` 的所有权歧义」；别名把同一个歧义**再发布一次**，且 `README`/CSS 面（`.ui-*`、`--ui-*`、`data-ui-theme`）**无法用别名兼容**（CSS 无前向兼容层）→ 结果只能是「JS 面半兼容 + 样式面全 breaking」，正是用户明确拒绝的「半改名」形态 |
| 现实成本 | 0.1.0 发布于 2026-12-11，`docs/RELEASE-GAPS.md:288` 记「0.1.0 尚无用户」；无已知下游 → 别名保护的是一份**尚不存在的存量** |
| 我的推荐默认（仍由 Leader/用户拍板） | **不加别名**，breaking 一次性做完 + 提供机器生成的全量迁移表；若之后出现真实下游，再在 0.3.x 以 `deprecated` 名义回收 |

---

## 6. 验收闸门判据（可执行的「改干净了」判定）

### 6.1 静态普查门（全部给期望值；命令以 §1.1 的 `$SRC` 为准）

| 门 | 命令 | 期望 |
| --- | --- | --- |
| G1 源树旧名 0 命中 | `grep -roh $SRC -E '\bUi[A-Z]' . \| wc -l`；`grep -roh $SRC -e '--ui-' . \| wc -l`；`grep -roh $SRC -E '\.ui-[a-z0-9_]' . \| wc -l`；`grep -roh $SRC -e 'data-ui-theme' . \| wc -l`；`grep -roh $SRC -F 'Ui*' . \| wc -l` | 前 3 条 = **0**；`data-ui-theme` 与 `Ui*`/`--ui-*` 只允许出现在**例外清单**内（见下） |
| G2 例外清单精确命中数（**不是 0**） | `grep -rc -E '\bUi[A-Z]\|data-ui-theme\|--ui-\|Ui\*' CHANGELOG.md docs/test-report.md docs/RELEASE-GAPS.md docs/RENAME-SO-PLAN.md` | 必须 > 0 且**与改前逐项相等**（用改前留档做集合差，不比对总数）：`git stash` 或 `git show 9bdceae:<file>` 取旧集合，断言 `旧名集合 − 例外文件新内容 = ∅` |
| G3 大小写旁路 | `grep -roh $SRC -E '\bUI\b' . \| wc -l`（当前 **12**）；`grep -rc $SRC 'Segoe UI' .`（当前 **6 行**）；`grep -roh $SRC 'ui-monospace' . \| wc -l`（当前 **3**）；`grep -roh $SRC 'system-ui' . \| wc -l`（当前 **3**）；`grep -roh $SRC '@floating-ui' . \| wc -l`（当前 **12**）；`grep -roh $SRC 'menuitem' . \| wc -l`（当前 **13**） | **全部与改前逐条相等**。这是「反普查」门：旧名该留的地方必须**还在**（`ui-monospace` 从 3 变 0 = 事故） |
| G4 产物层 | `find dist -type f \| wc -l`（当前 **51**，含 `index.js.map`）；对**每个** dist 文件跑 `grep -o -E '\bUi[A-Z]\|--ui-\|\.ui-\|data-ui-theme' <f> \| wc -l` | **全 0**。⚠️ 禁止用 `grep -c`：`dist/index.js.map` 是单行文件（实测 `grep -c -- '-ui-'` 报 1，`grep -o \| wc -l` 报 394） |
| G5 字节中性 | `ALLOW_DIRTY=1 npm run pack:check`（改名前）与改名后各一次，比对两行的 `B unpacked` | **相等**（§4.2 算术）。不等即说明改名里混进了内容改动，必须逐文件 `diff` 归因 |
| G6 命名空间已就位 | `grep -roh $SRC -E '\bSo[A-Z]' . \| wc -l`（改前 **0**）、`grep -roh $SRC -e '--so-' . \| wc -l`、`grep -roh $SRC -E '\bso-' . \| wc -l` | 分别 ≈ **2115 / 1443 / 2969 − 3（ui-monospace）− 5（storage key，若 D2 保留）**。⚠️ 不要用等式硬卡：文档历史例外会改变分母，用「与 G1 旧名计数的集合差」判定 |
| G7 关键脚本口径自洽 | `npm run gen:tokens` 后 `git diff --exit-code src/preset-tokens.ts`（CI 同步）；`node scripts/token-census.mjs` 输出的定义数/键数与 `grep -c` 复算一致 | 生成器与源**同步**； census 脚本已改前缀（否则数字自相矛盾，属静默失真） |

**强制例外清单（允许并应当保留旧名的唯一位置）**：`CHANGELOG.md` 的 0.1.0 条目、`docs/test-report.md`（他人验收台账，整文件保留）、`docs/RELEASE-GAPS.md`（历史轮次与已发布口径）、`docs/RENAME-SO-PLAN.md`（本文件）、CHANGELOG 0.2.0 的**迁移映射表**小节、以及 D2/D3 决策选定的「保留旧名」项（如 `spaceforge-react-ui-theme`、`ui-monospace`）。除此之外任何文件出现旧名都算漏改。

### 6.2 文本普查**证明不了**的项（必须用测试/运行时补）

| 项 | 为什么普查不够 | 必须补的证据 |
| --- | --- | --- |
| ARIA 关联（R3/R4） | id 由变量派生，两侧文本都合法；错配只在 DOM 里体现 | 已有：`src/interactions.test.tsx`、`src/selection-navigation.test.tsx`、`src/overlay-navigation.test.tsx` 走 `getByRole`/`aria-controls`。**新增一条正向断言**：对 Modal/Drawer/Select/DatePicker/Collapse/Tabs 逐个 `expect(doc.getElementById(el.getAttribute('aria-controls'))).not.toBeNull()`（当前**无任何测试**这样断言，**未验证**） |
| 动画改名后是否还在动（R9） | CSS 里 animation 名找不到 keyframes **不报错、不警告、测试不红** | 新增：jsdom 只能读 `animationName` 字符串，证明不了关键帧存在 ⇒ 需真机 `getComputedStyle(el).animationName === 'so-spin'` **且**实测有位移（`docs/test-report.md` §8.5 已有同类真机口径可复用）。当前状态：**未验证** |
| 主题属性真的写上了（R1/R2） | 文本层无法证明 DOM 属性存在 | 已有 `src/theme.test.tsx:31-55`、`src/custom-theme.test.tsx:119-182`（`toHaveAttribute`）。改名后**必须重跑**；另把 `src/ssr.test.tsx:190` 收窄为 `data-(ui\|so)-theme` 以恢复灵敏度（§4.3） |
| 内联 CSS 变量真的被消费（R7） | 写侧/读侧都可能是悬空字符串 | 真机 `getComputedStyle(container).getPropertyValue('--so-space-gap')`（`docs/RELEASE-GAPS.md` §7 记过同类取证：真机 `gap: 24px`）。当前仅 jsdom 断言 inline style 对象 ⇒ **半验证** |
| localStorage 迁移（R11/G 类） | 键值正确性与「老用户能否恢复」是运行时+历史状态 | 新增用例：`localStorage.setItem('spaceforge-react-ui-theme','daylight')` → 挂载 `ThemeProvider` → 断言恢复出 `data-so-theme="daylight"`（仅在 D2 选「改键 + 迁移」时需要）。当前**无此门** |
| 字体族仍然解析（B/C 类） | `ui-monospace`/`Segoe UI` 属「不该改」，普查只能证明文本没变，不能证明浏览器解析 | G3 的旁路计数 + 一次真机 `getComputedStyle` 字族读数（可选，风险低） |
| 打包链整体 | 任何静态推断都不等于跑过 | `npm run typecheck && npm test && npm run build && ALLOW_DIRTY=1 npm run pack:check && npm run verify:peer`（**本棒未跑，禁止当作已通过**） |

---

## 7. 未验证 / 假设登记

| # | 陈述 | 状态 | 补证方式 |
| --- | --- | --- | --- |
| U1 | 「改名后 `prepublishOnly` 四段仍全绿」 | **未验证**（本棒不得跑 build/test） | §6.2 最后一行的命令串 |
| U2 | 「解包体积逐字节不变」 | **静态算术推论，非实测**（0.1.0 的 749,043 B 是他人台账值，我在脏树只读到 `find dist -type f` 的体积，未跑 `npm pack --dry-run --json`） | G5 |
| U3 | 「40 `Ui*` 运行时导出」 | 半实测：`scripts/check-package.mjs:92-152` 名单里数得 40 个 `Ui*` 项、组件文件 39 个且 `UiRadio.tsx` 双导出（静态成立）；对 `dist/index.js` 的动态读取**未在本快照执行**（04:0x 曾读到 40，属另一快照） | 跑 §1.3 的 `node --input-type=module` 命令 |
| U4 | 「`Ui*` 标识符 158 distinct、157 跨文件」 | 实测（探针 p3/p7），但**含 docs 与台账里的名字提及**，非纯 API 面 | 若要「纯公开 API 名」口径，限定 scope 到 `src/`+`playground/`+`scripts/` 重算 |
| U5 | 「`.ui-*` 中 254 个只以插值形式被引用」 | 实测（探针 p5 H1）按「TS+MD+HTML 文本不含该字面量」判定，**未验证**它们是否真的都可由插值到达（可能存在死 CSS 规则） | 需浏览器侧类名覆盖扫描 |
| U6 | 「`TOKEN_RE` 前缀无关，用户 `--so-*` 不会被拒」 | 实测（`src/theme-config.ts:50`）；但**未验证** `UNSAFE_VALUE_RE`/`NAME_RE` 在其他层是否另有前缀假设 | 跑一次 `createTheme({tokens:{'--so-x':'1'}})` 断言不抛 |
| U7 | 「无 CI」这一既存事实已被推翻 | `.github/workflows/ci.yml` 现为**未跟踪新文件**，与 `docs/RELEASE-GAPS.md:655` 的「本仓库没有任何 CI 工作流」矛盾 | 属他人施工，本棒只登记差异，不改他人文档 |
| U8 | 「工作树数字在动」 | 已实测三次漂移（88/89/90 文件、2090/2094/2115 命中） | 施工前重跑 §1.1 |

---

## 8. 交回 Leader 的开放决策（附推荐默认与影响）

| # | 决策 | 推荐默认 | 影响 |
| --- | --- | --- | --- |
| **D1** | 新前缀字面量是否就用 `So`/`so-`/`--so-`/`data-so-theme`（而非 `Sf`/`soforge-`） | **是**，`So`+大写名、`so-` 前缀、`data-so-theme` | `So` 与 `Sort`/`Size`/`Space` 等以 `So` 开头的英文词**在 `So[A-Z]` 判定下当前 0 冲突**（实测）；若选 `soforge-` 则 token 变长（**打破 §4.2 的字节中性预测**，且 sed 迁移不再是等长替换） |
| **D2** | `spaceforge-react-ui-theme` 键是否改 | **本轮不改键值**，只把常量名/注释同步，并登记为技术债 | 改键 = 静默丢全部存量用户偏好（G 类）；不改 = G3 例外清单多一条、命名不一致继续存在 |
| ~~D3~~ **已定** | 是否加 `Ui*` 兼容别名 | **不加别名、不加 deprecate 标记**（用户拍板，见 §5.3） | 落地要求：`scripts/check-package.mjs:92-152` 名单直接替换为 `So*`（不扩到 99）、`:165` 改为 `/^So[A-Z]/`、源码与 `src/index.ts` 不出现任何 `Ui*` 残留；改名是**硬切**，兼容性只由 CHANGELOG 迁移表承担 |
| **D4** | `src/components/Ui*.tsx` 文件名是否一并改（39 个文件 + `dist/components/Ui*.d.ts`） | **一并改**（`git mv`，保持 2→2 等长；`dist` 靠重建） | 文件名不在公共入口（`exports` 只有 `.`/`./styles.css`/`./tokens.css`），但 `docs/` 与 `scripts/verify-peer.mjs:65` 里有 `UiAlert.d.ts` 形态的路径示例需同步 |
| **D5** | `--ui-color-on-secondary` 等惰性/孤儿对象是否借改名轮清理 | **不在改名轮动**（另立工单） | 混做会让 G5「字节相等」与「计数相等」两条门同时失去判据，事后无法区分「改名引入」与「清理引入」 |
| **D6** | 历史文档（`docs/test-report.md`、`docs/RELEASE-GAPS.md`）是否加「以下为 0.1.0 旧名口径」抬头 | **加**（一处一句，不改正文） | 不加则下游读者会把 `[data-ui-theme]` 当成 0.2.0 的可用写法 |
| **D7** | 施工切分方式 | **单 agent 一次性整仓改 + 一次 rebuild**，不按组件/文件分人 | §3 R5（DatePicker 借用 Select 类名）、R6（生成器跨文件）、R1（属性名跨 13 文件）都存在跨切分配对；分人并行会把配对劈开 |

---

## 9. 本棒的执行边界声明

- 未执行：任何改名、`git add/commit/push/tag`、`npm install/pack/build/publish`、npm 配置或注册表读写、格式化。
- 唯一写入文件：`docs/RENAME-SO-PLAN.md`（本文件）。
- 只读证据来源：`git status`/`rev-parse`、`grep`/`find`/`ls`、以及仓库外探针 `%TEMP%\so-rename-probe\p1..p7.mjs`。
- 探针的 scope 与文件扩展集定义在脚本内（`.ts .tsx .js .mjs .cjs .css .json .md .html`，排除 `node_modules .git coverage dist dist-playground package-lock.json`），与 §1.1 的 `$SRC` 等价，已逐条对账相等。
