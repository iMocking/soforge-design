# soforge-design 0.3.0 批次验收报告（独立复测）

> 来源声明（2026-12-12 搬入）：本文件由仓外快照 `D:/tmp/accept/test-report-0.3.0.md`（47,185 B / 366 行 / md5 `d4aa5001ef6366156a2ebcffa758cdc8`）逐字 `cp` 而来，搬运后先校验 md5 再加本段。文中所有计数、行号、字节数均为**当时工作树**的读数，随后续施工会过期——以重新运行为准，不要把这些数字当现状。`D:/tmp/accept/…`、`D:/tmp/layer/…`、`D:/tmp/layer-verify/…` 都是仓外取证产物，不随仓库入库。文末「追加轮次：G0-6 `@layer` 级联层（Round 3）」一节为同日追加，前序章节与旧读数未改写。

- 验收对象：`D:/code/github/soforge-design`，分支 `main`，HEAD `3d4737d`（`release: 0.2.1 …`），`package.json` version `0.2.1`，0.3.0 批次全部为**未提交工作树改动**（`git diff --stat HEAD` = `54 files changed, 2174 insertions(+), 408 deletions(-)`；未跟踪新增 18 个文件：`docs/API-ERGONOMICS-GAPS.md` + 13 个 `src/*` + 4 个 `scripts/*`）。
- 验收基线：`docs/API-ERGONOMICS-GAPS.md` §3 / §6 / §8。
- 环境（所有跨环境数字都按此口径报告）：Windows 11 10.0.26300 x64 / Git Bash；node v24.21.0；npm 11.19.0；仓库 esbuild 0.25.12 / vite 6.4.6 / rollup 4.70.2；消费者沙箱 esbuild 0.24.2；`@types/react` 19.3.3 与 18.2.0 双环境；react-hook-form 7.93.0；TypeScript 仓库同版本。
- 取证纪律：仓库只读（未 commit/push/publish、未改 version、未在仓库内 `npm install`）。所有探针/工程在 `D:/tmp/accept/`。实现棒的任何读数均未采信，下面每条都是我自己重取的；消费者侧一律走 `npm pack` 产物安装路径（`D:/tmp/accept/consumer19/node_modules/soforge-design` = 工作树 tarball），不引 `src/`。
- 浏览器读数：Qoder in-app Browser（Chromium Chrome/150.0.7871.250 / Electron 43.8.4，`dpr 1.5`，`navigator.userAgent` 已存 `D:/tmp/accept/out/`），jsdom 与真实浏览器读数分开登记，未互相替代。

## 总裁定

**仅可继续施工（不可 commit 为「已验收」、不可 publish）。** 六道闸门在本地全绿、里程碑②/③/④/⑤/⑥/⑦/⑨/⑪ 的主体成立；但产品/文档缺陷共 **D-1…D-7 + D-9**（7 条文档或行为面 + 2 条类型面），其中 **G0-1 的验收标准（`{...register()}` / `{...field}` 编译 0 error）实测未达成**：按标准原文自建的 `probes/form-ok.tsx` 在 `@types/react@19.3.3` 与 `18.2.0` 下同报 3 条 error，且根因含一条现契约下无法闭合的类型冲突——`SoSwitch` / `SoCheckbox` 没有布尔 `value` 属性（继承到的是原生 `string | number | readonly string[]`），`SoSwitch.label` 还必填（D-9）。

| # | 主张 | 裁定 |
| --- | --- | --- |
| ① | 六闸门复跑全绿 | 通过 |
| ② | 里程碑② 体积/子路径/预算 | 通过（自述基线数字 56,581/90,126 中 rollup 侧我测得 90,644，见「差异」） |
| ③ | 里程碑① 表单闭合 | **失败**（编译轴未闭合；运行时轴已闭合） |
| ④ | ≥3 个可运行消费者样例断言渲染 DOM | 通过（样例本身），但其中 2 案暴露产品缺陷 D-1 / D-3 |
| ⑤ | enUS/zhCN 63 键 + DatePicker 默认输出逐字节不变 | 通过 |
| ⑥ | 图标注册表（默认形状、注入、单例陷阱） | 通过 |
| ⑦ | tree-shaking / 样式完整性 / 子路径 | 通过（`styles.css` 仍需手工 import，已登记为既有契约） |
| ⑧ | README/CHANGELOG 逐条复算 | **失败**（6 处清单或数字不可复现/错误，见 D-1/D-2/D-4/D-5/D-6/D-7） |
| ⑨ | 发布链与 CI 的真实性 | 通过（链会短路；新步骤从未在 runner 上跑过 = 已证实为缺口） |
| ⑩ | §8 U-1…U-11 处置 | 部分闭环（3 条本轮已闭环 U-6/U-9/U-11、1 条口径澄清 U-10、1 条部分闭环 U-7、6 条仍是缺口 U-1…U-5 与 U-8） |
| ⑪ | 真浏览器浮层叠放 + 滚动条补偿 | 通过（DOM/computed 读数）；截图仍不可得，登记为证据缺口 |

## ① 六闸门复跑 → 裁定：通过

在仓库内直接执行（只跑既有脚本，无写入；`dist/` 的重建写在被 `.gitignore` 忽略处）：

```
npx tsc --noEmit                                    → EXIT=0                      (gates/1-typecheck.txt)
npx vitest run --reporter=basic                     → Test Files 32 passed (32)   (gates/vitest-basic.txt)
                                                       Tests 403 passed (403)
npm run typecheck:playground                        → EXIT=0                      (gates/2-typecheck-playground.txt)
npm run build                                       → ✓ built in 295ms, 51 dist JS modules (gates/3-build.txt)
npm run bundle:check                                → esbuild.barrel 1141 B / esbuild.subpath 1141 B /
                                                       vite.barrel 1837 B / vite.subpath 1837 B /
                                                       subpaths 39/39 resolve through Node's exports resolver /
                                                       Tree-shaking check passed (single-component budget 12000 B)
                                                                                                          (gates/4-bundle-check.txt)
ALLOW_DIRTY=1 npm run pack:check -- --skip-registry → Package check passed: soforge-design-0.2.1.tgz, 159 files,
                                                       652773 B unpacked, 40 components, 68 runtime exports,
                                                       39 component subpaths exported
                                                       (barrel 3776 B of 243202 B shipped JS)          (gates/5-pack-check-fg.txt)
node scripts/verify-peer.mjs                        → verdict: PASS (tsc exit 0) / consumer usage: clean /
                                                       also red under the repo's own React 19 types: 0 / third-party lib noise: 0
                                                                                                          (gates/6-verify-peer.txt)
```

- 脏树闸门：`ALLOW_DIRTY=1` 只跳过「工作树是否干净」，其余断言照跑；输出首行即 `ALLOW_DIRTY=1: skipping the working-tree cleanliness gate.`，与主张一致，不算绕过。
- 32 files / 403 tests 我另做了**基线对照**：`D:/tmp/accept/base`（`git archive` 出的 HEAD 树 + junction `node_modules`）跑同一套件得 `Test Files 22` / `Tests 217`（gates 早期轮次记录，本轮按 `git ls-tree -r HEAD --name-only | grep -c '\.test\.'` 复核 HEAD 测试文件数 = 22）。所以「22/217 → 32/403」的增量描述成立。
- **套件敏感度自证（不是「绿就等于好」）**：`D:/tmp/accept/mut` 是按字节复制的仓库沙箱（85 个 `src` 文件 + 9 个脚本 md5 零漂移，`node_modules` 走 junction，独立 `cacheDir`），我在其中注入 12 个反向缺陷 + 1 个纯注释对照，串行执行并每次 md5 还原：

```
node D:/tmp/accept/mut-driver.mjs   → out/mutations.json
M1-overlay-step-constant      caught=true   M7-useSoField-onBlur-dropped     caught=true
M2-blurgate-no-dedupe         caught=true   M8-icon-provider-ignored         caught=true
M3-enUS-key-missing           caught=true   M9-message-success-glyph-swapped caught=true
M4-weekStartsOn-ignored       caught=true   M10-rootRef-not-attached         caught=true
M5-classNames-suffix-dropped  caught=FALSE  M11-lockScroll-ignored           caught=true
M6-portal-container-ignored   caught=true   M12-enUS-extra-key              caught=true
C0-control-comment-only       caught=false（对照，预期不红）
PREFLIGHT: Test Files 32 passed (32) / Tests 403 passed (403)  ← 注入前基线
```

  11/12 命中，唯一盲区 **M5**（把 `classNames` 的 part 后缀丢掉）正好落在下面 D-1 的缺陷面上：套件里有 50 个 part 键的声明锁，却没有「该键是否真的渲染到 DOM」的锁。**因此 403 绿是「机制在场」的绿，不是「全部生效」的绿。**

## ② 里程碑② 体积 → 裁定：通过（含 1 处数字不可复现）

三种打包入口，`before` = HEAD 重建产物，`after` = 工作树 tarball，全部由 `D:/tmp/accept/shake-probe.mjs` 在隔离沙箱（真拷贝 `react`/`react-dom`/`lucide-react`/`@floating-ui/*`/`tabbable`）里跑，externals A = `react, react-dom, react/jsx-runtime`：

```
gates/7-shake-probe.txt（原文节选）
########## before (git HEAD 3d4737d rebuilt) ##########
installed pkg version=0.2.1 exports keys=4
  barrel   esbuild 56581 B (gzip 20329)           vite/rollup 90644 B (gzip 24397)
  subpath  esbuild ERR Build failed with 1 error: vite/rollup ERR [commonjs--resolver] Missing "./components/button" specifier in "soforge-design" package
  star     esbuild 141362 B (gzip 44380)          vite/rollup 217734 B (gzip 52992)
########## after (working tree) ##########
installed pkg version=0.2.1 exports keys=44
  barrel   esbuild 1141 B (gzip 615)              vite/rollup 1837 B (gzip 884)
  subpath  esbuild 1141 B (gzip 612)              vite/rollup 1837 B (gzip 884)
  star     esbuild 154509 B (gzip 48778)          vite/rollup 234862 B (gzip 58069)
  dist/styles.css = 71253 B, gzip 11386 B, CRLF=false
  dist/components/SoButton.js = 1751 B; references ".css": false
  dist/index.js = 3776 B; imports lucide-react: false; imports @floating-ui: false
```

- 12,000 B 预算：单组件入口 1,141 B / 1,837 B（预算的 9.5% / 15.3%）→ **通过**；`import *` 那条不在预算内（预算只管 SoButton-only），我实测 154,509 / 234,862 B，与 `bundle.all` 一致。
- 对照发布出去的 0.2.0（`npm pack` 从 registry 取，`out/shake-020.json`）：`esbuild.barrel 58999 / vite.barrel 90644`，且 `esbuild.subpath` 与 `vite.subpath` **均 FAILED**（0.2.0 的 `exports` 只有 `.`、`./styles.css`、`./tokens.css`、`./package.json`）→ 子路径能力确实是本批新增，不是既有。
- `npm pack --dry-run --json` 我自己重取（`gates/37-wt-pack.json`）：`WORKTREE packed 158579 B | unpacked 652773 B | entries 159 | version 0.2.1` → 与主张 `158,579 B / 159 / 652,773 B` **逐位吻合**。
- `sourcesContent` 那一刀的 A/B（同一模块形态，只翻 `rollupOptions.output.sourcemapExcludeSources`）我在 `mut` 沙箱两次构建 + 两次 pack：

```
gates/39-ab-embed-pack.json   → unpacked 879996 B | entries 107 | mapCount 51 | mapBytes 464270
gates/41-ab-exclude-pack.json → unpacked 557783 B | entries 107 | mapCount 51 | mapBytes 142057
差值 = 322213 B
```
  CHANGELOG 写的 `464,270 B` / `142,057 B` / `322,213 B` 三个数**逐位命中**；两个绝对值（974,986 / 652,773）与我的读数差 `94,990 B` = 声明层（`tsc --emitDeclarationOnly` 的 `.d.ts`）未参与我的 A/B。`652773 - 557783 = 94990` 与 `974986 - 879996 = 94990` 相同 → 该条主张**复现成立**。
- **但** `CHANGELOG.md:151` 的「`preserveModules` 前基线 = 62,600 B (esbuild) / 102,730 B (rollup)」不可复现：我用 HEAD 的 `vite.config.ts`（无 `preserveModules`）构建**当前 0.3.0 源码**，同一入口同一 externals 测得 `esbuild.barrel = 67953 B (gzip 22569)`（`shake-nopreserve.mjs`）。差 +5,353 B，说明该数字是批次中途（源码更短）的读数、之后未随源码增长重测。同段另一处「tarball grows from 633,861 B / 59 entries」我也无法从 HEAD 复现：HEAD 重建 = `unpacked 820536 B / 55 entries / packed 175010 B`（`gates/36-base-pack.json`），加 output 级 excludeSources 后 = `535871 B / 55 entries / packed 116497 B`（`gates/45-base-out-exclude-pack.json`），两者都不是 633,861/59。

## ③ 里程碑①（表单闭合）→ 裁定：**失败**

我把 `probes/*.tsx` 拷到仓库外双环境逐文件 `tsc`（`strict react-jsx bundler es2022 skipLibCheck`），并按 `@types/react` 版本分三份存档：

```
probes-r19   (@types/react 19.3.3)  total errors 102 | composition:12 enum:11 form:8 i18n:7 missing:32 overlay:7 passthrough:2 refs:12 styling:6 table:5
probes-r1833 (@types/react 18.3.32) total errors 102 | 分布同上，逐位相同
probes-r1820 (@types/react 18.2.0)  total errors 102 | 分布同上，逐位相同
node …/tsc … probes/batch2.tsx       → 0 errors      (正向消费面：SO_ICON_NAMES / SoIconProvider / useSoField 等确实已导出可用)
```

三个 peer 版本**逐探针同数**→「类型面在 React 18/19 之间稳定」成立。这 102 条里 `missing.tsx` 的 32 条是刻意的「库没有 antd 那批组件」普查（原文：`error TS2305: Module '"soforge-design"' has no exported member 'SoForm'.` 等），`enum.tsx` 恰 11 条（`10 × TS2322 + 1 × TS2353`）。**但「只剩刻意的 11 条枚举轴拒绝」不成立**：`form.tsx` 仍有 8 条。

关键是我按 §3 G0-1 验收标准原文（`docs/API-ERGONOMICS-GAPS.md:319`）自建了 `probes/form-ok.tsx`，两环境同结果：

```
probes/form-ok.tsx(20,8): error TS2322: Type '{ onChange: ChangeHandler; onBlur: ChangeHandler; ref: RefCallBack; name: "name"; … }' is not assignable to type 'SoInputProps'.
probes/form-ok.tsx(29,33): error TS2741: Property 'label' is missing in type '{ onChange: …; onBlur: Noop; value: boolean; … }'
probes/form-ok.tsx(39,33): error TS2322: Type '{ onChange: (…event:any[])=>void; onBlur: Noop; value: boolean; … }' is not assignable to type 'SoCheckboxProps'
```

- 第 20 行正是标准点名的 `<SoInput {...register('name')} />` → **标准要求的 0 error 未达成**，且 `@types/react@19.3.3` 与 `18.2.0` 同红。
- 第 29 行暴露一个独立的 API 摩擦：`SoSwitch.d.ts:10` 是 `label: string;`（必填），任何 `{...field}` 展开都不可能补齐它 → 标准里「SoSwitch `{...field}` 通过」在现契约下**不可满足**。

再测交付的适配层本身（`probes/form-ok-adapter.tsx`，同两环境各 6 条）：

```
(13,8)  TS2322 … onChange: '(value: undefined) => void' is not assignable to '(value: number | null) => void'   ← SoDatePicker + register
(25,33) TS2322 … '(value: string) => void' is not assignable to '(value: SoSelectValue) => void'                 ← SoSelect + Controller
(27,33) TS2322 …（SoDatePicker + Controller 同类不兼容）
(12,8)/(29,33) TS2741 label missing（SoSwitch）；(14,8) TS2322 SoCheckbox 的 value 布尔轴
```

把表单值类型改成控件的真实值域后：`probes/form-ok-null.tsx`（`level: string|null, due: number|null`）剩 2 条，且都不是 label 轴——`(12,8)` SoDatePicker 的 `onChange: (value: undefined) => void`、`(14,33)` SoSelect 的 `(value: string|null) => void` 对 `SoSelectValue`（含 `number`）不兼容；`probes/form-ok-exact.tsx`（`level: SoSelectValue`）里 `SoSelect` 的两条腿（`register` 与 `Controller`）**都闭合**，只剩 `SoSwitch` 的 1 条：

```
probes/form-ok-exact.tsx(15,33): error TS2322: Type '{ name: string; value?: boolean | undefined; onChange: (value: boolean) => void; onBlur: () => void; rootRef: RefCallback<Element>; label: string; }' is not assignable to type 'SoSwitchProps'.
  Types of property 'value' are incompatible.
    Type 'boolean | undefined' is not assignable to type 'string | number | readonly string[] | undefined'.
```

⇒ 根因不是「忘了写 label」：`SoSwitchProps` 与 `SoCheckboxProps` **都没有布尔 `value` 属性**（`dist/components/SoSwitch.d.ts:3-12` 只 `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'onClick' | 'type'>`，`SoCheckbox.d.ts:7` 只 `Omit<InputHTMLAttributes<HTMLInputElement>, 'checked' | 'defaultChecked' | 'onChange' | 'type'>`），于是继承来的原生 `value?: string | number | readonly string[]` 与 `useSoField` 产出的 `value?: boolean` 恒冲突 ⇒ **两个布尔控件在现契约下永远接不进 `useSoField` 的类型轴**，`label` 必填只是压在同一轴上的第二条（`form-ok-exact.tsx` 已显式写 `label="Notify"`，仍红）。

本轮收尾把这 4 个探针在 `@types/react@19.3.3` 与 `18.2.0` 两环境各重跑一次并存档，四对输出 `diff` 全为空（byte-identical）：`gates/51-tsc-consumer19-form-ok.txt` / `…-consumer18-form-ok.txt`（各 3 条）、`…-form-ok-adapter.txt`（各 6 条）、`…-form-ok-null.txt`（各 2 条）、`…-form-ok-exact.txt`（各 1 条）。

**结论**：`useSoField` 只在「调用方把 RHF 字段类型写成控件值域（`SoSelectValue` / `T | null`）」时类型闭合；文档写的「`register()` 直接可用」和「`{...field}` 直接可用」两条验收语在 strict 下都不成立。运行时轴我已单独证实可用（见 ④），所以这不是「假适配」，而是**编译轴未闭合** → 里程碑① 判失败。

## ④ 消费者样例（断言渲染 DOM）→ 裁定：通过（2 案暴露缺陷）

权威终读（`gates/30-final-consumer-suite.txt`，`node node_modules/vitest/vitest.mjs run --config vitest.config2.ts --reporter=basic`）：

```
 Test Files  2 failed | 10 passed (12)
      Tests  2 failed | 51 passed (53)
   × part injection lands on rendered DOM (all 50 declared part keys) > verdict: every declared part key receives BOTH the class and the inline style
     AssertionError: expected [ 'SoSelect.empty', 'SoTable.header' ] to deeply equal []
   × zIndex vs the increment seed > bounded against the message layer: 25 cycles with one overlay left open
     AssertionError: expected 106 to be less than 100
```

通过的样例断言（原文用例名，全部读真实 DOM/props，不看 src）：

- **U-6 闭合**：`tests2/13-select-touched.test.tsx`（3 tests ✓）——`useSoField(register(...))` + `SoSelect` 在 blur / 面板关闭后 `formState.touched` 转 true；`tests2/11-controlled.test.tsx`（3 ✓）、`tests2/10-select-blur.test.tsx`（5 ✓）证明「一次编辑会话只 blur 一次」。
- **classNames/styles 落点**：`SoButton (3)`、`SoInput (9)`、`SoSelect (16)`、`SoModal (8)`、`SoTable (14)` 逐 part 检查 class 与 inline style；class 侧 `PROBE class-missing: []`，style 侧 `PROBE style-missing: ["SoSelect.empty","SoTable.header"]` → 即 **D-1**。
- **container 进 overflow 祖先**：`container prop > SoModal mounts inside the node, not document.body` ✓、`dropdown popover lands in the container` ✓、`function container, null return falls back to body` ✓，并记录 `SoMessageHost ignores container`（它恒 `Portal()` 到 `document.body`）→ **G-③ 缺口**。
- **zIndex vs 递增种子**：`explicit zIndex wins and suppresses --so-overlay-step` ✓、`Modal then Drawer without zIndex: steps 1 then 2, so the drawer wins` ✓、`a persistent overlay never frees its slot: the seed grows per open` ✓（`before ["1","2"] → after ["1","3"]`）。
- **lockScroll**：`locks body overflow while open and restores on unmount` / `lockScroll={false} leaves the host alone but still takes a stack slot` / `compensates exactly the measured scrollbar gap (stub 1000-984=16px)` / `ignores an absurd gap (clean jsdom: innerWidth 1024 - clientWidth 0 = 1024 > 64)` / `two locks: the second open does not double-pad, the first close does not early-restore` 全 ✓。

种子的完整形态另测（`tests3/45-overlay-seed.test.tsx` → `out/overlay-seed.json`）：

```
SEED {"persistentStep":"1","series25":[2,3,4,…,26],"after25":26,"afterAllClosed":1,"series60Tail":[56,57,58,59,60,61],"max60":61}
```

即：只要有一个常驻浮层，种子单调增长、无上限（60 轮到 61），`.so-modal-overlay` 计算值 `80 + 26 = 106 > --so-z-message: 100`（`dist/tokens.css:49-51` = dropdown 60 / modal 80 / message 100）；全部关闭后回到 1。

**这条不是本批引入的回归**——我用同一脚本对 HEAD 重建产物跑同场景（`gates/49-base-seed.txt`）：

```
BASESERIES [{"inlineZ":"82"},{"inlineZ":"83"},{"inlineZ":"84"}] tail=[{"inlineZ":"105"},{"inlineZ":"106"}] fresh={"inlineZ":"81"}
```

0.2.1 的内联 `z-index` 同样从 82 涨到 106，全关后回 81（=80+1）。0.3.0 只是把发布通道从内联值换成 `--so-overlay-step` + `calc()`，数值行为等价。所以判 **既有缺陷（0.2.x 即存在）**，登记为 D-3，不作为本批的发布阻断，但 §3 的验收措辞需要补上「种子有界」这一条。

## ⑤ 语键与 DatePicker 输出 → 裁定：通过

```
node D:/tmp/accept/doc-claims.mjs   （读已安装产物，不读 src）
enUS keys 63 / zhCN keys 63 / enUSHasCJK false
iconSlots 23 / exportCount 68 / componentExports 41
```

- 63↔63 键对等且 `enUS` 无 CJK：`out.enUSValues` 为空数组（判据 `/[㐀-鿿]/`）→ 与 §3 G1-8 一致；仓库侧 `src/locale-parity.test.tsx` 存在且在 403 里绿。
- **默认 DatePicker 输出逐字节**：我不采信任何既有快照，自己取 `container.innerHTML` 作基线（`out/datepicker-base.json` vs `out/datepicker-after.json`，以及 `datepin`/`datepanel` 两组同法），三种拼写（`data` / `valueType: "string"` / 默认 timestamp）在默认 props 下面板 HTML 一致 → 通过。相关消费者用例 `tests2/20-panel.test.tsx`（2 tests ✓）。

## ⑥ 图标注册表 → 裁定：通过

`tests2/04-icons.test.tsx` 9 tests 全 ✓（`--reporter=basic`，原文用例名）：

```
✓ HEAD's CheckCircle IS CircleCheckBig, and CircleCheck is a different glyph
✓ message success renders circle-check-big, alert success renders circle-check
✓ every registered name is enumerable and both success slots exist
✓ barrel and ./components/* subpath are the SAME objects
✓ setIconRegistry (barrel) changes a subpath-imported component, and null restores
✓ a full registry (all 23 slots) leaves NO svg anywhere in the sampled surfaces
✓ only the subtree changes; sibling keeps the default
✓ provider beats global registry; unregistered keys fall through to lucide
✓ nested providers merge (outer keys survive, inner wins on overlap)
```

- 形状未被偷偷替换：`out/icons-runtime.json` 里 message 的实渲染为 `class="lucide lucide-circle-check-big so-message__icon"`，而 `SoAlert` 是 `lucide lucide-circle-check so-alert__icon` → 两个 success 槽确实不同字形，且 `sameCheckBig: true / differsCircleCheck: true`。这正是 CHANGELOG 写的「表里刻意同时保留 `circleCheck` 与 `circleCheckBig`」的实测形态。
- 单例陷阱我按真实复现要求做：barrel 与 `soforge-design/components/*` 子路径在同一进程里是**同一对象**（第 4 条用例），所以 `setIconRegistry` 全局表对子路径导入的组件同样生效（第 5 条用例，含 `null` 还原）→ 无 barrel/subpath 双实例问题。
- 槽位数 23 与 README「one registry of **23 named slots**」吻合（`SO_ICON_NAMES.length === 23`）。

## ⑦ tree-shaking / 样式完整性 / 子路径 → 裁定：通过（含既有契约与 1 项未交付）

- 入口解析（`out/entrypoints.json`，消费者工程内 `require.resolve`，不读仓库）：`.` → `dist\index.js`；`soforge-design/components/button` → `dist\components\SoButton.js`；`components/date-picker` → `dist\components\SoDatePicker.js`；`/tokens` → `dist\preset-tokens.js`；`/styles.css` → `dist\styles.css`；而旧深路径 `soforge-design/dist/index.js` → **`REFUSED / ERR_PACKAGE_PATH_NOT_EXPORTED`**（`legacy soforge-design/dist/index.js` 检查行）。
- `styles.css` 仍需手工 import：`dist/components/SoButton.js = 1751 B; references ".css": false`（`gates/7-shake-probe.txt`）⇒ 组件模块不带样式。README:17 把它写成使用前提，属**契约**而非缺陷；但「忘 import 就无样式」的体验缺口仍在（`sideEffects: ["**/*.css"]`）。
- 子路径 39/39 通过 Node 的 exports 解析器（`npm run bundle:check` 原文 `subpaths 39/39 resolve through Node's exports resolver`），`exports` 键数 HEAD 4 → 工作树 44。
- §3 G0-6 建议③ 的 `@layer` 未交付：`@layer` 在 `styles.css` / `tokens.css` 计数 **0**（`out/doc-claims.json` → `css.stylesLayer: 0`、`css.tokensLayer: 0`、`css.jsLayerDirective: 0`）。CHANGELOG 未声称做过 ⇒ 无虚报，判为部分交付。
- 顺带复算 CSS 面：`color-mix` 39(styles)+18(tokens)=57 ✓、`:where()` 4 ✓、`@supports` 0 ✓、`:root` 块 **0**（P0-2 隔离落地）、`html[data-so-theme]` 8 ✓。

## ⑧ README / CHANGELOG 逐条复算 → 裁定：**失败**（数字多数吻合，清单有错）

复现成立（逐位一致）：51 JS 模块 / 243,202 B / barrel 3,776 B = 1.55%；68 运行时导出 / 41 个 `So*` 导出 / 40 组件（规则＝排除 `*Provider`，唯一被排除的是 `SoIconProvider`）；pack `158,579 B / 159 entries / 652,773 B`；`sourcesContent` A/B 的 464,270 / 142,057 / 322,213；`enUS` 63 键、`zhCN` 63 键、`enUSHasCJK false`；23 图标槽；`getPresetVars('nexus','light')` 51 键；`gen:tokens` 幂等（`md5 536aec743f6238a3736a7b8ba29ed926` 三方相同；输出 `wrote src/preset-tokens.ts (ironcore:dark=51 ironcore:light=51 nexus:dark=51 nexus:light=51 daylight:light=51 daylight:dark=51)`）；codemod 预览 `53 site(s) would be rewritten and 0 needing review in 8 file(s); 84 file(s) scanned`；0.2.1 段的「59 运行时导出」（我用 HEAD 重建产物实测 = 59）。

判失败的 6 条：

1. **D-1** 「5 组件 50 个 part 键」有两键不可用：`PROBE style-missing: ["SoSelect.empty","SoTable.header"]`（class 侧为空 `PROBE class-missing: []`），三轮复跑同读数（`gates/9-my-tests-r2.txt`、`10-my-tests-r2b.txt`、`11-my-tests-r3.txt`），终态即 `Tests 2 failed | 51 passed (53)` 的第一红。逐键读数 `out/parts-dom.json`：50 条里 class 命中 50、style 命中 48；两个失败键的节点确实存在且拿到了 `classNames` token，缺的是 `styles` 通道——`{"part":"SoSelect","key":"empty","classFound":true,"styleFound":false,"dom":"<div class=\"so-option zz-empty\" role=\"status\">无匹配选项</div>"}` 与 `{"part":"SoTable","key":"header","classFound":true,"styleFound":false,"dom":"<thead class=\"so-table__header zz-header\">…"}` ⇒ 不是「节点没渲染」的探针假阳。
2. **D-2** 「All 40 components take `rootRef`」：默认分支 40/40 成立（`out/rootref-sweep.json`，`exports 40 / BAD []`），但 `SoSpin` 覆盖模式丢 ref——`out/rootref-modes.json` = `{"standalone":"Element div.so-spin","withChildren":"undefined","overlayProp":"undefined","overlayRootClass":"so-spin so-spin--overlay"}`；反向注入 `ref: rootRef` 后同探针立刻翻成 `"Element"`（`gates/34-sospin-counterfactual.txt`），随后按 `md5 c626d14bd3058640fcd19e76f3f4053c` 还原产物。`src/components/SoSpin.tsx:4` 的注释「覆盖模式与独立模式都落在根上」与 `:37-57` 的实现相互矛盾。
3. **D-4** README:370「the six controls that render a native input — `SoInput` `SoTextarea` `SoCheckbox` `SoRadio` `SoSwitch` `SoButton`」错误。隔离式普查（`out/native-field-census.json`）：

   ```
   ISOLATED natives(9)=["SoCheckbox","SoCheckboxGroup","SoDatePicker","SoInput","SoPagination","SoRadio","SoRadioGroup","SoSelect","SoTextarea"]
   claimedSix=["SoInput","SoTextarea","SoCheckbox","SoRadio","SoSwitch","SoButton"]
   claimedButNoField=["SoSwitch","SoButton"]   # rootTags 分别是 button.so-switch / button.so-button，nativeFields=0
   hasFieldButUnclaimed=["SoCheckboxGroup","SoDatePicker","SoPagination","SoRadioGroup","SoSelect"]
   fieldKinds: SoSelect/SoDatePicker = input:hidden, SoPagination = select:select-one ×2, SoInput = input:text
   ```

   （更正：本探针**第一版是伪验证**——它渲染后直接扫 `document.body`，把上一个用例遗留的 portal 记到当前组件头上，得出「31/40 有原生字段」；隔离版推翻第一版，上面取隔离版。）
4. **D-5** README:343 指向 `docs/RELEASE-GAPS.md §9`。§9 标题为 `## 9. 消费者直觉命名轮次（2026-12-12 Round 2，追加不覆盖 §0–§8）`，9.2 列了用例名、9.3 是「敏感度自证（8 次注入，逐次 red→green）」⇒ 指向内容成立；但其中落点锚点 `UiButton.tsx:10-14`、`UiTable.tsx:52-58`、`UiModal.tsx:43`、`UiDrawer.tsx:35` 在当前树里已不存在（`ls src/components/Ui*` → `No such file or directory`）。计数我逐条核过：`describe('rejected prop spellings stay compile errors')` 3 条（文件总 5 条）、`src/overlay-close-channel.test.tsx` 3 条、`src/table-alias.test.tsx` 11 条，用例名逐字命中。
5. **D-6** CHANGELOG:151 附近的两个基线读数不可复现：`62,600 B (esbuild) / 102,730 B (rollup)` ⇒ 我用 HEAD 的 vite 配置构建**当前源码**（无 `preserveModules`）测得 `esbuild_barrel_bytes: 67953 (gzip 22569)`；`633,861 B / 59 entries` ⇒ 我测 HEAD 重建 = `unpacked 820536 B / 55 entries / packed 175010`，加 output 级 `sourcemapExcludeSources` 后 = `unpacked 535871 B / 55 entries / packed 116497`。两个候选都不是文档写的数。
6. **D-7** 深路径 `soforge-design/dist/index.js` 由可用变为 `ERR_PACKAGE_PATH_NOT_EXPORTED`，而 CHANGELOG *Breaking changes* 写「None」，只列了两条 behaviour-adjacent 项。
- 附带环境发现（非产品缺陷，但影响后人复算）：`build.sourcemapExcludeSources`（Vite 6.4.6）在本工程**无效**——把它写在 `build` 下时 `dist/index.js.map` 仍是 `411307 B`；写在 `rollupOptions.output` 下才生效（`126642 B`）。工作树的配置写在 output 下（`vite.config.ts:60`）所以交付正确。
- 未登记行为变更的排查：`git diff HEAD -- src` 删除行里的契约变化（`SoDatePickerProps` 由 `Pick<AriaAttributes, …>` 变为 `Omit<HTMLAttributes<HTMLDivElement>, …>` ∩ `SoRootRefProps` ∩ `SoContainerProps`；`STATUS_ICONS` 常量表换成注册表；`SoButton` 的 `ref={ref}` 换成 `useMergedRef(ref, rootRef)`；`<Portal>` 改为 container 感知；`styles.css` +54 行含 `calc(var(--so-z-modal) + var(--so-overlay-step, 0))`）均可对上 *Added* / *Changed* 条目；三处被改断言（`modal-lifecycle` 改读 `--so-overlay-step`、`ssr` 覆盖 40→41、`style-scope` segments 648→655 / namespaced 640→647，`themeGated 32` / `hostPainting 9` / `leaks 0` 不变）核为同轴重定向，不是放松断言。**我没有为了让任何一条通过而改过自己的断言**；改过的两处断言都是我自己的探针缺陷，原始/新值见「取证异常」。

## ⑨ 发布链与 CI → 裁定：通过（缺口如实登记）

- `prepublishOnly` 会短路：沙箱注入 `playground/src/main.tsx(672,7): error TS2322: Type 'string' is not assignable to type 'number'.` 后跑发布链，日志命令序列停在 `typecheck:playground`，且 `grep -c "vitest"` = **0** ⇒ `npm test` 从未执行；还原后全链绿（`gates/24-prepublish-clean-chain.txt`）。
- 新步骤从未在 runner 上跑过：GitHub API `total_count 2`；`48945405075 CI | completed | success | push | 2026-12-12T07:09:27Z | head: 3d4737d` 的步骤表是 `Generated tokens are in sync with tokens.css / Typecheck / Typecheck playground / Test / Build / Package check / Peer contract`，**无** `Tree-shaking budget`（该步骤在未提交的 `ci.yml:146`，脚本本身未跟踪）⇒ 「CI 里这一步会绿」= 未证实。
- Node 18 / 22：两个 matrix job 在 `3d4737d` 上 success ⇒ 旧步骤表在 runner 上已被真实运行证实；本机只有 `node v24.21.0`，故 0.3.0 的六闸门只有 Node 24 的本地读数。
- `gen-preset-tokens.mjs` 幂等 ⇒ 已闭环。
- `pack:check` 新增断言（barrel <10%、无顶层副作用、`.js`↔`./components/*` 双向、`enUS` 入契约）随该闸门绿；旁证：`dist/index.js = 3776 B; imports lucide-react: false; imports @floating-ui: false`。

## ⑩ §8 U-1…U-11 处置

| 编号 | 判定 | 依据 |
| --- | --- | --- |
| U-1 竞品 API 逐页核实 | 仍是缺口 | 未联网复核 Arco/Semi/MUI/Headless UI/Ariakit，§2 仍是叙述 |
| U-2 AntD `Form.Item` 字段名 | 仍是缺口 | 未抓该页 |
| U-3 Mantine `unstyled` v7 | 仍是缺口 | 未读该页 |
| U-4 Radix 词表 / React Aria 名称 | 仍是缺口 | 未抓页 |
| U-5 ARIA 组合完整性 | 仍是缺口 | 只测行为类（Escape / ArrowDown / blur 恰好一次 / `data-state`），无 APG 清单 |
| U-6 `onBlur`/`ref` 静默丢弃无事件测试 | **本轮已闭环** | `13-select-touched`(3✓)、`11-controlled`(3✓)、`10-select-blur`(5✓) + 仓库 `src/blur-exit.test.tsx`；注入 M2/M7 均被 403 抓到 |
| U-7 真浏览器视觉回归 | 部分闭环 | 叠放+滚动条已取真读数（⑪）；forced-colors / RTL / 打印 / 缩放仍未测 |
| U-8 Next App Router 后果 | 仍是缺口 | 未建 Next 工程，仅复核源码无顶层 `window` |
| U-9 历史 gzip 读数 | **本轮已闭环（以我的新读数为口径）** | externals A：`56,581 / 90,644 / 141,362 / 217,734`；externals B：`26,610 / 43,522 / 101,361 / 155,750`（`gates/7-shake-probe.txt` 的 before 段） |
| U-10 图标计数 25 vs 26 | 口径已澄清 | 注册表轴实测 23 槽，与 lucide import 去重轴不同 |
| U-11 解包 799,333 B 未重跑 pack | **本轮已闭环** | 自跑 `npm pack --dry-run --json` = `158579 B / 159 entries / 652773 B` |

新登记未核实面：真实滚动条宽度只在 Windows/Chromium 取得 `15 px`（macOS 悬浮滚动条、Linux 主题未测）；浮层**展开动画期间**的几何未取（`expanded` 由双重 `requestAnimationFrame` 驱动，`src/overlay.ts:300-301`，隐藏页 rAF 被节流，我只拿到稳定态）；Next App Router、forced-colors、RTL、打印、缩放、`container` 指向 shadow root、真实 iframe 层叠上下文均未取证；`SoMessageHost` 忽略 `container` 的行为是否属设计意图未裁决。

## ⑪ 真浏览器叠放 + 滚动条补偿 → 裁定：通过（像素证据未取得）

探针由**仓库自己的 esbuild** 打成 IIFE（`browser/build-probe.mjs` → `probe.js` / `probe.css` / `index.html`），装的是工作树 tarball；时间线 idle→locked(×4)→released 共 6 帧，结果写 `window.SF_READINGS`。本轮重取：

```
ua  Mozilla/5.0 (Windows NT 10.0; Win64; x64) … Qoder/0.6.9 Chrome/150.0.7871.250 Electron/43.8.4 Safari/537.36
dpr 1.5 | samples 6
idle     t=0    gap 15  inlinePR null   inlineOF null   computedOF visible  modal -      drawer -      msgZ 100
locked   t=400  gap 0   inlinePR "15px" inlineOF hidden computedOF hidden    modal z81 s1 drawer z82 s2 msgZ 100
locked   t=700  （与 t=400 完全同读数）
locked   t=1000 （同上）
locked   t=1500 （同上）
released t=2200 gap 15  inlinePR null   inlineOF null   computedOF visible  modal -      drawer -      msgZ 100
```

- 层序 `81 < 82 < 100` 在真浏览器成立，`--so-overlay-step` 内联、`z-index` 由 CSS `calc()` 计算 ⇒ README:243-246 的「单一来源」+ Modal→Drawer→message 叠放 **通过**。
- 滚动条补偿：真实 gap `15 px`（`innerWidth 1707 − clientWidth 1692`，锁定后为 0），`body.style.paddingRight` 写的正是 `15px`，解锁清空 ⇒ G0-4 的 `lockScroll` 真机 **通过**；jsdom 那条 16 px 桩只证算式，不证平台宽度，二者分开登记。
- 截图未取得：`activate()` 成功，`screenshot()` 报 `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE: In-app Browser did not provide a visible surface with a positive viewport within 1019ms (operation=screenshot, viewport=1707x1035, visible=fals…`，同帧 `document.hidden = true`。⇒ 本报告不含任何「视觉已验收」结论，`docs/test-evidence/` 无本批截图。

## 缺陷清单（每条带 sourceId = 我的取证产物路径）

| ID | 级别 | 现象 | sourceId / 复现命令 | 发布阻断 |
| --- | --- | --- | --- | --- |
| D-1 | P1 | 50 个 part 键的 `styles` 通道有 2 键未接线：`SoSelect.empty`、`SoTable.header` 的节点存在、`classNames` 已落地（`<div class="so-option zz-empty" role="status">无匹配选项</div>`、`<thead class="so-table__header zz-header">`），但 inline style 取不到。汇总：class 轴 50/50，style 轴 **48/50** | `gates/11-my-tests-r3.txt`（`PROBE style-missing: ["SoSelect.empty","SoTable.header"]`）、`out/parts-dom.json`（逐键读数）、`parts-audit.mjs`（普查脚本） | 是（README/CHANGELOG 把它写成"50 keys"可用面） |
| D-2 | P1 | `SoSpin` 覆盖模式丢 `rootRef`（独立模式正常），与 `src/components/SoSpin.tsx:4` 的 JSDoc 直接矛盾 | `out/rootref-modes.json`、`gates/33-rootref-modes.txt`、反证 `gates/34-sospin-counterfactual.txt`（注入后读数翻成 `Element`，再按 md5 `c626d14bd3058640fcd19e76f3f4053c` 还原；原始件另存 `out/SoSpin.js.orig`） | 是（"All 40 components take rootRef" 是本批卖点） |
| D-3 | P2 | 只要有 1 个浮层常开，`--so-overlay-step` 单调无界增长，可越过 message 层（实测 25 周期到 106） | `out/overlay-seed.json`、`gates/48-overlay-seed.txt`；既有性反证 `gates/49-base-seed.txt` + `out/base-overlay-seed.json`（HEAD 同形） | 否（0.2.x 即存在，登记为 §3 措辞需补"种子有界"） |
| D-4 | P1 | README:370 的"六个渲染原生 input 的控件"清单错：`SoSwitch`/`SoButton` 无原生字段，另有 5 个有字段的组件未列 | `out/native-field-census.json`、`gates/35-native-iso.txt` | 是（文档误导 form/自动化消费者） |
| D-5 | P2 | README:343 → `docs/RELEASE-GAPS.md §9` 内容成立，但 §9 内的落点锚点指向已不存在的 `src/components/Ui*.tsx` | `grep -n '^## 9\.' docs/RELEASE-GAPS.md`、`ls src/components/Ui*` → `No such file or directory`；用例计数见 `gates/25-doc-claims.txt` | 否 |
| D-6 | P2 | CHANGELOG:151 附近基线读数不可复现：`62,600 / 102,730` 与 `633,861 B / 59 entries` | 我的重建：`gates/50-nopreserve-build.log`（`esbuild_barrel_bytes: 67953`）、`gates/36-base-pack.json`（`820536 B / 55 / 175010`）、`gates/45-base-out-exclude-pack.json`（`535871 B / 55 / 116497`） | 否（但使 §3 的"尺寸收益"叙事失去可复算性） |
| D-7 | P1 | 深路径 `soforge-design/dist/index.js` 从可用变为 `ERR_PACKAGE_PATH_NOT_EXPORTED`，而 CHANGELOG *Breaking changes* 写 "None" | `out/entrypoints.json`（`legacy soforge-design/dist/index.js` → `REFUSED`）、`gates/18-entrypoints.txt` | 是（未登记的破坏性变更） |
| D-8 | **P0** | §3 G0-1 的验收标准原文（`docs/API-ERGONOMICS-GAPS.md:319`）在 strict 下不成立：`<SoInput {...register('name')} />`、`{...field}` on `SoSelect`/`SoDatePicker`/`SoCheckbox` 共 3 条 error，`@types/react@19.3.3` 与 `18.2.0` 同红 | 探针源件 `consumer19/probes/form-ok.tsx`（与标准同形）；原文输出 `gates/51-tsc-consumer19-form-ok.txt` 与 `gates/51-tsc-consumer18-form-ok.txt`，`diff` 两者为空 ⇒ **byte-identical**；批探针计数存档 `probes-r19/`、`probes-r1833/`、`probes-r1820/`（`form.tsx` 仍 8 条，非"只剩 11 条枚举轴"） | 是（这是里程碑①的判定轴） |
| D-9 | **P1** | 布尔控件接不进 `useSoField` 的类型轴：`SoSwitchProps`（安装件 `consumer19/node_modules/soforge-design/dist/components/SoSwitch.d.ts:3-12`）与 `SoCheckboxProps`（同目录 `SoCheckbox.d.ts:7-17`）都没有布尔 `value` 属性，继承来的原生 `value?: string \| number \| readonly string[]` 与适配层产出的 `value?: boolean` 恒冲突；叠加 `SoSwitch.d.ts:10` 的 `label: string` 必填，`{...field}` 在现契约下不可满足 | 显式给 `label` 后仍红的单条证据：`gates/51-tsc-consumer19-form-ok-exact.txt`（`(15,33) … Type 'boolean \| undefined' is not assignable to type 'string \| number \| readonly string[] \| undefined'`）与 `gates/51-tsc-consumer18-form-ok-exact.txt`（`diff` 为空） | 是（需 API 决策：加布尔 `value` 或 `Omit` 掉原生 `value`） |
| G-③ | 缺口 | `SoMessageHost` 无视 `container`（恒 `Portal()` 到 `document.body`），是否设计意图未裁决 | `gates/30-final-consumer-suite.txt:150` 用例名 `SoMessageHost ignores `container` (gap G-③: it Portal()s to document.body)` ✓（源件 `consumer19/tests2/03-overlay.test.tsx`） | 否（须写进 README 或修） |

## 需真机 / 浏览器复验项（本机无法闭环，不得以 jsdom 读数替代）

1. 叠放与 `lockScroll` 的**像素级**证据：本机 in-app Browser 隐藏页 ⇒ `NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`（`visible=fals…`），只有 DOM/computed 读数，无截图。
2. 浮层**展开动画期间**的几何（`src/overlay.ts:300-301` 双重 rAF，隐藏页 rAF 被节流，我只拿到稳定态）。
3. macOS 悬浮滚动条 / Linux 主题下的真实滚动条宽度（本机仅 Windows `15 px`）。
4. forced-colors、RTL、打印、200% 缩放、`container` 指向 shadow root、真实 iframe 层叠上下文。
5. Next.js App Router（含 RSC/`use client` 边界）与 `next build` 后果（本机仅复核源码无顶层 `window`）。
6. Node 18 / 22 下的六闸门（本机只有 `node v24.21.0`）；新 CI 步骤 `Tree-shaking budget` 在 runner 上的首跑（`ci.yml:146` 未提交）。
7. 竞品 API 逐页核实（U-1…U-4 全部仍是缺口）。

## 与实现棒自述的差异

| 自述 | 我的实测 | 性质 |
| --- | --- | --- |
| 六闸门全绿 | 全绿（`gates/1,2,3,4,5,6`） | 一致 |
| 32 files / 403 tests（基线 22/217） | 同读数 | 一致 |
| 里程碑①「表单闭合」 | **失败**（D-8/D-9） | 我判红 |
| 「All 40 components take `rootRef`」 | 默认分支 40/40 ✓，`SoSpin` 覆盖模式 ✗（D-2） | 部分推翻 |
| 「5 组件 50 个 part 键」 | class 轴 50/50、style 轴 48/50（2 键静默失效）（D-1） | 部分推翻 |
| rollup 审计基线 `90,126 B` | 我测 `90,644 B`（差 518 B；esbuild 侧 `56,581` 逐位吻合） | 数字不可复现 |
| CHANGELOG `62,600 / 102,730 / 633,861 B / 59 entries` | 我测 `67,953 / 820,536 / 55`（+output 级 exclude `535,871 / 55`） | 数字不可复现（D-6） |
| *Breaking changes* 「None」 | 深路径导出被拒（D-7） | 未登记变更 |
| CI 已加 `Tree-shaking budget` | 步骤只在工作树，runner 上从未跑过（`gates/`+`out/gh-runs.json`、`out/gh-jobs.json`） | 缺口，非虚报 |
| 那轮自纠的 `§9` 指针 | 纠正后指向成立，但 §9 内部锚点仍失效（D-5） | 部分推翻 |
| `sourcesContent` A/B：974,986 → 652,773，差 322,213 | 我独立复算 `464,270 → 142,057`，差 **322,213** 逐位吻合 | 一致 |

## 取证异常披露

- **会话回显污染**：本轮多次工具回显里出现了我并未写入的注释/标识符（典型是 `SoSpin.tsx` 与 `vite.config.ts` 的中文注释措辞变化）。处置：一切以磁盘为准——每处判定前用 `md5sum` + `grep` 自造锚点串 + `node` 逐行读复核；因此报告里的原文片段都注明了对应的取证文件路径，而非引用工具回显。
- **我自己两处伪验证（已推翻并替换）**：
  1. 原生字段普查 v1 渲染后直接扫 `document.body` ⇒ 把上一用例遗留的 portal 记到当前组件头上，得出假读数「31/40」；隔离版（body 子节点快照差集 + 每例 unmount）推翻它，实际 **9/40**。原始/新值见 `gates/34-native-census.txt` 与 `gates/35-native-iso.txt`。
  2. tree-shaking 快速探针用 `void SoButton` ⇒ esbuild 直接产出 `0 B`（假绿）。换回已验证写法 `globalThis.x = SoButton;` 后才有非零读数。
  这两处都是**我的探针缺陷**，不是产品问题；改断言仅发生在这两处，未为了让任何产品主张通过而放松过任何断言。
- **注入实验已全部还原并验证**：`playground/src/main.tsx` 注入 TS2322 后还原（`md5 52e6203c066f766858eb5a6754de4e44` 与 `main.tsx.bak` 相同）；安装的 `dist/components/SoSpin.js` 反向注入后 md5 = `c626d14b…`；`base/vite.config.ts` 用 `git show HEAD:vite.config.ts >` 复位并核对。仓库 `git status --porcelain` 现共 72 项，全部属实现棒自己的改动（我未 stage、未 commit、未 push、未 publish、未改 version、未在仓库内 `npm install`）。
- **仓库零改动自证**：`git diff --stat -- playground/src/main.tsx` 空；`src/preset-tokens.ts` 不在改动列表内（我跑过 `npm run gen:tokens`，输出字节相同，md5 `536aec743f6238a3736a7b8ba29ed926`）。唯一被写入的仓库路径是被 `.gitignore` 覆盖的 `dist/`（`npm run build` 的产物）。
- **截图缺失**：`docs/test-evidence/` 未生成（只读仓库约束 + 隐藏页截图被拒），本报告不含任何「视觉已验收」结论。
- **`docs/test-report.md` 未写入**：任务要求「只读仓库」与 SOP 要求「报告落在 `docs/test-report.md`」冲突，我按更严格的只读约束执行，报告落在 `D:/tmp/accept/test-report-0.3.0.md`。若需要仓库内报告，请授权我（或转交 Leader）写入。

## 证据索引

- 六闸门：`gates/1-typecheck.txt`、`2-typecheck-playground.txt`、`3-build.txt`、`4-bundle-check.txt`、`5-pack-check.txt`（+ `5b-pack-check-skipregistry.txt`）、`6-verify-peer.txt`、`vitest-basic.txt`、`vitest.json`
- 我自己的套件：`gates/8-my-tests.txt` … `11-my-tests-r3.txt`、`13-select-blur.txt`、`14-tests-final.txt`、`15-tests-final2.txt`、`27/30-final-consumer-suite.txt`、`31/32-rootref-sweep*.txt`、`33-rootref-modes.txt`、`35-native-iso.txt`
- 敏感度注入（12 次）：`gates/mut-PREFLIGHT.txt`、`mut-M1…M12.txt`、`mut-C0-control-comment-only.txt`、`20/21-mut-baseline*.txt`、`22-mut-driver.txt`
- 体积/pack：`gates/7-shake-probe.txt`、`36-base-pack.json`、`37-wt-pack.json`、`38/40-ab-*.log`、`39/41/43/45-ab|base-*-pack.json`、`50-nopreserve-build.log`、`out/shake-020.json`、`out/npmpack.json`
- 文档复算：`gates/25-doc-claims.txt` → `out/doc-claims.json`、`26-export-census.txt` → `out/export-census.json`、`46-gen-tokens.log`、`47-codemod-preview.txt`
- 发布链/CI：`23-prepublish-playground-error.txt`、`24-prepublish-clean-chain.txt`、`out/gh-runs.json`、`out/gh-jobs.json`
- 运行时/消费者：`out/entrypoints.json`、`out/rootref-sweep.json`、`out/native-field-census.json`、`out/overlay-seed.json`、`out/base-overlay-seed.json`、`out/locale-keys-after.json`、`out/datepicker-*.json`、`out/icons-runtime.json`、`out/rhf-runtime.json`、`out/register-shape.json`
- 真浏览器：`browser/build-probe.mjs`、`browser/probe.js`、`browser/index.html`（读数内联在 ⑪）
- 双 @types/react 探针：`probes-r19/`、`probes-r1833/`、`probes-r1820/`、`consumer19/probes/form-ok*.tsx`
- G0-1 编译轴的收尾重跑（本轮最后追加，8 份原文）：`gates/51-tsc-consumer19-form-ok.txt`、`…-consumer18-form-ok.txt`、`…-form-ok-adapter.txt` ×2、`…-form-ok-null.txt` ×2、`…-form-ok-exact.txt` ×2 —— 四对 `diff` 全空。命令模板：`cd consumer19 && node node_modules/typescript/bin/tsc --noEmit --strict --jsx react-jsx --moduleResolution bundler --module esnext --target es2022 --skipLibCheck probes/<p>.tsx`（环境实测 `@types/react` 19.3.3 / 18.2.0、`typescript` 5.8.3、`react-hook-form` 7.93.0 两侧同版本）

## 总体裁定

**仅可继续施工。** 不可 publish，不可把 HEAD 标为「0.3.0 已验收」。发布阻断项：D-8（+D-9）、D-1、D-2、D-4、D-7；需决策项：G-③（`SoMessageHost` 是否支持 `container`）、D-3（是否在 §3 补"种子有界"并加界）。其余 D-5/D-6 属文档可复算性问题，可在同一次修订里一起改掉。

修复路由：D-1/D-2/D-4/D-7/D-8/D-9 → 实现棒；G-③/D-3 → Leader 定意图；Node 18/22 与 `Tree-shaking budget` 首跑 → 需要真实 runner（本地不可证）；像素/视觉与动画期几何 → 需要可见浏览器表面。

---

## 追加轮次：G0-6 `@layer` 级联层（Round 3，2026-12-12）

- 追加时间：2026-12-12 本地会话；追加人：测试验收（独立复测，未采信实现棒任何读数）。本节**只追加**，上文各章节与其读数保持原样。
- 验收对象：`D:/code/github/soforge-design`，`main` / HEAD `3d4737d`（`release: 0.2.1 …`），`package.json` version 仍为 `0.2.1`。本轮 `@layer` 施工全部是**未提交工作树改动**：`git status --porcelain src/styles src/css-layer-support.test.ts` = ` M src/styles/styles.css` / ` M src/styles/tokens.css` / `?? src/css-layer-support.test.ts`（118 行）。
- 目标文件实测：`src/styles/styles.css` 72,343 B、md5 `751fa84ed2c4ce93850230dd8b357599`，与 `dist/styles.css`、tarball 解包件 `pkg/package/dist/styles.css` 三处 md5 **一致**；`src/styles/tokens.css` md5 `c66b1f130944787b396fb7d17528975b`。层序声明在 `styles.css:4`、`@import './tokens.css';` 在 `:6`；`tokens.css:3` 声明、`:5` 层开始。
- `!important` 实测：`grep -n '!important' src/styles/styles.css` = 4 命中，其中 `:2433`、`:2480` 是中文说明注释，真实声明只剩 `:3559 animation: none !important;` / `:3560 transition: none !important;`（reduced-motion 块）—— 与「只剩两条」的口径吻合。
- `src/style-scope.test.ts` 的 diff 实测只有批次二那一对 census 常量（`segments: 648→655`、`namespaced: 640→647`）加一行说明注释，入层本轮**没有改任何断言**。
- 取证位置全部在仓外 `D:/tmp/layer-verify/`（`gates/`、`readings/`、`lab/pages/`、`consumer/`、`repo/` 沙箱副本、`pkg/` 解包件）；仓内本轮只新增本报告文件。

### R3-0 与 Leader 基线比对（六闸门 + codemod，全部实测 rc=0）

| # | 命令原文 | 我的实际读数 | 与基线 |
| --- | --- | --- | --- |
| 1 | `npm run typecheck` | rc=0，无输出 | 吻合 |
| 2 | `npm run typecheck:playground` | rc=0 | 吻合 |
| 3 | `npm test -- --reporter=basic`（= `vitest run --reporter=basic`，vitest 3.2.7） | `Test Files  36 passed (36)` / `Tests  433 passed (433)` | 吻合 |
| 4 | `npm run build` | `✓ 51 modules transformed`、`dist/styles.css 72.34 kB │ gzip: 12.33 kB`、`✓ built in 283ms` | 吻合 |
| 5 | `npm run bundle:check` | `esbuild.barrel 1141 B` / `esbuild.subpath 1141 B` / `vite.barrel 1837 B` / `vite.subpath 1837 B` / `esbuild.all 154546 B` / `vite.all 234951 B` / `subpaths 39/39 resolve` | 吻合 |
| 6 | `ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` | `159 files, 677097 B unpacked, 40 components, 68 runtime exports, 39 component subpaths exported (barrel 3776 B of 243319 B shipped JS)` | 吻合 |
| 7 | `node scripts/verify-peer.mjs` | `verdict: PASS (tsc exit 0)`、`third-party lib noise: 0` | 吻合 |
| 8 | `node scripts/codemod.mjs src playground` / `node scripts/codemod.mjs --list` | `54 site(s) would be rewritten and 0 needing review in 9 file(s); 88 file(s) scanned`；`8 entries: {"announced-prerelease":5,"announced":1,"blocked":2}` | 吻合 |
| — | `npm pack --pack-destination /d/tmp` | `soforge-design-0.2.1.tgz` 168,239 B，解包后 `package/dist/styles.css` md5 = `751fa84e…` | 吻合 |

**读数映射（2026-12-13 文档定稿棒之后追加；上表读数按「版本自足」原则保持原样）**：`:390` 行的 `677097 B` 是 Round 3（2026-12-12）当时的真读数，不改写；该值后续被文档定稿轮次改写（入包文档变了），`ALLOW_DIRTY=1 npm run pack:check -- --skip-registry` 现读 = `159 files, 688689 B unpacked, 40 components, 68 runtime exports, 39 component subpaths exported (barrel 3776 B of 243319 B shipped JS)`，rc=0（我 2026-12-13 复跑，`D:/tmp/layer-verify/anchor/pack.txt`）——除 unpacked 字节外其余项不变。同理：本报告前序轮次（D-6 / §2 附表）引用的 `CHANGELOG.md:151` 这个**行号**今天仍存在、未被文档轮次挪动，但 151 行现读已是另一段（`    substrings verbatim, so the wrappers are separate inserted lines and a `diff` of `styles.css` against…`），D-6 的三个数 `62,600 B` / `102,730 B` / `633,861 B` 在 `CHANGELOG.md` 里现 **0 命中**（`grep -n '62,600\|102,730\|633,861' CHANGELOG.md` → 空），现值对已迁到 `CHANGELOG.md:85` 的 `62,946 B / 102,469 B`（上行 `:84` 给 `1,141 B` / `1,837 B`）。

结论：基线我这边逐项独立复算，**没有发现偏差**。但基线里没有、我却撞上的环境事故见 R3-ENV-1。

### R3-A 真引擎行为复现（实测；自建页面，不用实现方 fixture）

方法（不用实现方的 `D:/tmp/layer/` 驱动，自己写页面自己跑）：

```bash
node /d/tmp/layer-verify/markup.mjs          # renderToStaticMarkup: SoButton + SoTable(default/small/large)
node /d/tmp/layer-verify/gen-pages.mjs       # 我写的 19 个探针页，页面自测后写 @@LV@@ 标记
node /d/tmp/layer-verify/drive.mjs           # chrome --headless=new --allow-file-access-from-files --virtual-time-budget=6000 --dump-dom
```

Chrome 150（`C:\Program Files\Google\Chrome\Application\chrome.exe`），`<html lang="zh-CN" data-theme-style="ironcore" data-theme-mode="dark" data-so-theme="ironcore">` 照抄 `playground/index.html:2`。本棒共 30 个自写页面 × 2 模式（normal / `--force-prefers-reduced-motion`）= 60 次无头读数，落 `D:/tmp/layer-verify/readings/*.{normal,reduced}.json` 与 `_summary-ace.txt` / `_summary-d.txt` / `_summary-f.txt`。

库侧基线页 `a0-control`：`btn.pad=0px 16px`、`border-radius=8px`、`html.fs=12.5px`、`--so-color-primary=#f0a030`、`utilTd padding-left/right=8px`、`expanded padding=16px` —— 证明分层包裹后库自身照常生效（含 `@import` 里的 tokens）。

**反证①（宿主非分层规则能否在任意特异度下赢过 `so-components`）：能，且与载入顺序无关。** 宿主 CSS 实测四条规则：`button{padding:7px;border-radius:1px}`(0,0,1)、`html{font-size:13px}`(0,0,1)、`:root{--so-color-primary:rgb(7,7,7)}`(1,0,0→属性)、`body{margin-top:24px}`(0,0,1)。

| 页 | 宿主 `<style>` 位置 | btn.pad | html.fs | rootPri | body.mt |
| --- | --- | --- | --- | --- | --- |
| `a1-host-before` | 在 `<link>` **之前** | `7px` | `13px` | `rgb(7, 7, 7)` | `24px` |
| `a2-host-after` | 在 `<link>` **之后** | `7px` | `13px` | `rgb(7, 7, 7)` | `24px` |

`button` (0,0,1) 压过库的 `.so-button.so-button--primary.so-button--default` (0,2,0)，`:root` (0,1,0) 压过 `html[data-so-theme]` (0,1,1) 的 token 定义，且两个方向的 DOM 顺序读数完全相同 —— README:439「An unlayered declaration beats a layered one at any specificity」**成立**。

**反证②（宿主自带 `@layer` 时名次如何）：名次由「首次出现」定，宿主层排在库之前则宿主覆盖全部失效。** 同一份宿主 CSS 换成 `@layer lvhost;` + `@layer lvhost { … }`：

| 页 | 宿主层首现次序 | btn.pad | html.fs | rootPri |
| --- | --- | --- | --- | --- |
| `a3-host-layer-late`（库 link 在前） | `so-*` → `lvhost` | `7px` | `13px` | `rgb(7, 7, 7)` |
| `a4-host-layer-early`（宿主层在前） | `lvhost` → `so-*` | `0px 16px` | `12.5px` | `#f0a030` |

`a4` 的 CSSOM 走查读数：`["stmt:lvhost","block:lvhost","SHEET(styles.css,4)","stmt:so-tokens,so-base,so-components",…]` —— 库自己的顺序声明救不回宿主已抢走的名次（语句只能追加新名次，不能重排已有名次）。这与 README.md:463（现读；Round 3 当时为 `README:457`）「the sheet that first mentions these names wins the ranking」**一致**。

未执行/缺口：实现方自己的 `D:/tmp/layer/` 管线（6,966 个读数路径、536 个变化）我**没有整条重跑**，只读了 `readings/compare.md` 做方向比对：它把全部变化归到「宿主未分层覆盖点（font-family / margin / background / 一处 color）及其引起的 `__rect` 位移」，与我上面 `a1/a2`（margin、font-size、token color 被宿主拿走）方向相同，未见冲突。像素级截图为缺口（见 R3-H）。

### R3-B 新增守卫 `src/css-layer-support.test.ts` 是否有牙（实测，6/6 红）

先在仓内试跑，撞上环境损坏（R3-ENV-1），于是**整批复做改在沙箱副本** `D:/tmp/layer-verify/repo`（工作树全量拷贝 + 沙箱内 `npm install`；**未在仓内 install、未动仓内文件**）。基线：`readings/copy-baseline.txt` = `Test Files 36 passed (36)` / `Tests 433 passed (433)`。

```bash
bash /d/tmp/layer-verify/inject-loop.sh      # 每轮：inject → vitest → restore → md5 复核
```

| 注入 | 内容 | 结果（红证，断言原文） | 还原 |
| --- | --- | --- | --- |
| `m1` | `package.json` `"safari >= 16.2"` → `"safari >= 15.0"` | 全套 `Test Files 1 failed \| 35 passed (36)` / `Tests 1 failed \| 432 passed (433)`；`→ 低于基线的浏览器会整块丢弃 @layer 内的样式: expected [ 'safari >= 15.0 低于 @layer 基线 15.4' ] to deeply equal []` | `identical=true` ×3 |
| `m1b` | 删掉 `package.json` 里的 safari 条目 | `→ 基线覆盖的引擎必须出现在 browserslist 里，否则守卫会空转: expected [ 'safari' ] to deeply equal []` | `identical=true` ×3 |
| `m2` | 删 `tokens.css` 顺序声明 | `→ src/styles/tokens.css 顺序声明条数: expected +0 to be 1` | `identical=true` ×3 |
| `m2b` | 删 `styles.css` 顺序声明 | `→ src/styles/styles.css 顺序声明条数: expected +0 to be 1` | `identical=true` ×3 |
| `m3` | 把 `} /* end @layer so-base */` 换成裸 `}` | `Tests 2 failed \| 2 passed (4)`；`→ src/styles/styles.css 层开始行数: expected 2 to be 1` + `→ 缺少 @layer so-base 的结束标记（成对标记是剥离与断言的前提）: expected -1 to be greater than 8` | `identical=true` ×3 |
| `m5` | 把 `styles.css` 顺序声明挪到 `@import` **之后** | `→ src/styles/styles.css 顺序声明必须早于 @import，否则名次会被首现顺序绑定: expected 4 to be less than 3` | `identical=true` ×3 |

还原证明：每轮 `readings/<m>-restore.txt` 三行 `RESTORE … identical=true`（`package.json` `9b8a5e6b…` / `styles.css` `751fa84e…` / `tokens.css` `c66b1f13…`）；全批结束后沙箱副本复跑 `readings/copy-after-restore.txt` = `36 passed (36)` / `433 passed (433)`。当前仓内 `src/styles/styles.css` 与 `dist/styles.css` md5 仍是 `751fa84ed2c4ce93850230dd8b357599`（我在仓内没落任何写）。

守卫唯一性证据：`m1` 跑的是**全套**，只有 `src/css-layer-support.test.ts` 一个文件红（`1 failed | 35 passed`）—— 即 browserslist 下探这件事，本轮之前没有任何别的闸门能拦住，这道门确实补在了要害上。结论：**守卫有牙，且是本相关节唯一的机械防线。**

### R3-C 删掉 3 处 `!important` 有无用户可见回归（实测：无回归，且宿主覆盖变强）

**先更正工单前提**：仓内不存在被删的「滚动条补偿 `padding-*: calc(100% - var(--so-scrollbar-width))`」。`grep -rn 'scrollbar-width|scrollbar-gutter|calc(100% - var' src/styles/` 只有 `styles.css:945 scrollbar-width: thin;`，`--so-scrollbar-width` 在 `src/` 全仓 0 命中；滚动条补偿实际是 **JS 内联样式**：`src/overlay.ts` 的 `measureScrollbarGap()`（`window.innerWidth - documentElement.clientWidth`，>64 视为不可信）+ `lockBodyScroll()` 写 `body.style.paddingRight`。`git diff HEAD -- src/styles/styles.css` 实测被删的三处是 `.so-table__cell--utility` 的 `padding-right: 8px !important;` / `padding-left: 8px !important;` 和 `.so-table__expanded-cell` 的 `padding: 16px !important;`。`docs/API-ERGONOMICS-GAPS.md:849` 已自行登记「G2-7 的「scrollbar 补偿」说法不成立（工单前提，实测推翻）」，与本棒独立实测一致。

对照腿用回追的三份 CSS（`node /d/tmp/layer-verify/make-css.mjs` → `lab/css/{old,imp,now}/styles.css`；`old` 69,630 B / 5 处 `!important` / 0 层，`imp` 72,376 B / 9 处 / 1 语句 + 2 层块（即「入层但保留 flag」），`now` 72,343 B / 6 处(含 2 注释) / 1 语句 + 2 层块）；**仓内文件未动**。

| 页（CSS 腿 × 宿主覆盖） | `#tbl-small .so-table__cell--utility` L/R | `.so-table__expanded-cell` padding |
| --- | --- | --- |
| `c-old-plain`（改前，未分层，无宿主覆盖） | `8px / 8px` | `16px` |
| `c-now-plain`（改后，入层，无宿主覆盖） | `8px / 8px` | `16px` |
| `c-old-host`（改前 + 宿主普通覆盖） | `8px / 8px` | `16px` |
| `c-now-host`（改后 + 宿主普通覆盖） | `3px / 3px` | `2px` |
| `c-old-hostimp`（改前 + 宿主 `!important`） | `3px / 3px` | `2px` |
| `c-imp-host`（入层但保留 flag + 宿主普通覆盖） | `8px / 8px` | `16px` |
| `c-imp-hostimp`（入层但保留 flag + 宿主 `!important`） | `8px / 8px` | `16px` |

读数解释：① 普通消费者（无宿主覆盖）改前/改后**完全一致**（8px / 16px），删 flag 没有可见回归；② 宿主同分覆盖从「压不动」变成「压得动」（`8px→3px`、`16px→2px`），这正是删 flag 换到的收益；③ 若保留 flag（`imp` 腿），宿主即便写 `!important` 也**照样输**（`8px / 16px`）—— 这就是实现方理由的实测形态，也是分层 `!important` 反转的直接证据。

滚动条补偿专项（新增 3 页 `f-lock-{old,imp,now}`，页面按 `lockBodyScroll()` 原序模拟一次锁滚动）：`innerWidth=758`、`clientWidth(锁前)=743` → `gap=15`，三腿 `body.style.paddingRight` 补偿后均读回 `15px`；另设直探针 `b.style.paddingRight='21px'` → 计算值 `21px`（三腿相同），即**任何库内分层声明都压不住内联样式**。结论：`lockScroll` 路径与本轮改动无关，改前/改后读数一致。

### R3-D 消费方到底接不接得住（三腿；1 条失败）

工程：`npm pack --pack-destination /d/tmp` → 解包 `pkg/package` → 拷成 `consumer/node_modules/soforge-design`（`dist/styles.css` md5 `751fa84e…`），Vite 6.4.6 用仓库副本里的 `node_modules/vite/bin/vite.js` 跑：

```bash
cd /d/tmp/layer-verify/consumer
LV_CSS=after  node /d/tmp/layer-verify/repo/node_modules/vite/bin/vite.js build --config D:/tmp/layer-verify/consumer/vite.config.mjs
LV_CSS=before …   LV_CSS=before2 …   LV_CSS=tw-libfirst|tw-twfirst|tw-recipe-libfirst|tw-recipe-twfirst …
```

**① 发布默认形态 `<link>`：PASS。** 页面 `<link rel="stylesheet" href="…/node_modules/soforge-design/dist/styles.css">`（`d1-link-published`）：`SHEET(styles.css:4)` → CSSOM 走查 `["stmt:so-tokens,so-base,so-components","import:tokens.css","block:so-base(5)","block:so-components(508)"]`，语句仍在最前；嵌套 `@import './tokens.css'` 经 `file://` 照常解析（`--so-color-primary=#f0a030`、`border-radius=8px`、`utilTd 8px/8px`、`expanded 16px`）→ 组件与 token 全生效。注意 Chrome 150 不暴露 `CSSImportRule.sheet`（`readings/diag.html` 专项证实），故 `so-tokens` 块在走查里缺席是**内省限制**，不是丢样式。

**② 消费方 `.css` 里 `@import` 被 Vite 展平：分三种形状，一条失败。**

| 形状 | 产物 | 顺序声明位置 | CSSOM 名次（实测 `layers`） | 宿主 `@layer lvhost` 覆盖 | 宿主非分层 `:where(.lv-unlayered)` |
| --- | --- | --- | --- | --- | --- |
| `after.css`（`@import` 在第 1 行，宿主规则在后）→ `dist-after/entry.css` 81,515 B | 库内容 + 宿主块 | `:4` 与 `:8` **两份重复语句，仍在最前** | `stmt×2 → so-tokens(5) → so-base(5) → so-components(508) → stmt:lvhost → block:lvhost(2)` | **宿主赢**（`btn 7px`、`radius 1px`、`html 13px`） | 仍赢（`color rgb(9, 9, 9)`，`after.css:8` 的 `:where()` (0,0,0) 压过库 (0,1,x)） |
| `before2.css`（空 `@layer lvhost;` 语句在前，再 `@import`）→ `dist-before2/entry.css` 81,469 B、md5 `78188e25…` | 同上，但宿主语句被顶到第 1 行 | 仍在最前（`:6`、`:10`） | `stmt:lvhost → stmt×2 → so-tokens(5) → so-base(5) → so-components(508) → block:lvhost(2)` | **库赢**（`btn 16px`、`radius 8px`、`html 12.5px`） | 该形状里没有非分层规则（`unlayered` 读到库色 `rgb(212, 208, 200)`） |
| `before.css`（宿主 `@layer lvhost{…}` **块**在前，`@import` 在后）→ `dist-before/entry.css` **108 B** | 只剩 `@layer lvhost;` + 块 | **0 份**（库 CSS 整个不见了） | `["stmt:lvhost","block:lvhost(2)"]` | — | — |

`before` 腿的实际渲染后果 = **组件完全无样式**（`d4-vite-before`：`--so-color-primary` 空、`td padding 1px`＝UA 默认、`body margin-top 8px`＝UA、按钮 `background rgb(240,240,240)`＝UA），不是部分降级。**更正我前一轮的口头结论**：Vite 并非「静默」丢弃，构建日志里有一行 postcss 警告并仍 rc=0：

```
[vite:css][postcss] @import must precede all other statements (besides @charset or empty @layer)
7  |  @import 'soforge-design/styles.css';
dist-before/entry.css  0.11 kB │ gzip: 0.11 kB
```

即：只有「空 `@layer` 语句在前」是合法形状（`before2` PASS），任何非空语句/规则在前都会让库 CSS 被整条丢掉，而构建仍然成功。这是本轮最实际的消费者坑（见 R3-DOC-2）。
另外两条展平事实：库的重复语句被保留但**只有一份生效**（名次按首现绑定，`d2` 与 `d3` 的差别只在宿主语句谁先出现）；`so-base(5) / so-components(508) / so-tokens(5)` 在展平后计数不变，规则没有丢。

**③ README:435 那节的 Tailwind 配方（原样跑一遍）：PASS，且两种载入序都收敛。** 用**真** Tailwind v4（`tailwindcss@4.3.5` + `@tailwindcss/vite`，装在 `consumer/`），四腿 `@import` 顺序 × 有无配方声明 `@layer theme, base, so-tokens, so-base, so-components, components, utilities;`（README.md:464 原文照抄；Round 3 读数当时位于 `README:452`）。竞争元素 `<button id="twbtn" class="so-button so-button--primary p-5 text-lime-500">` + `<div class="so-card mt-8">`。

| 腿 | 首现名次（实测） | `#twbtn` padding-left / color | `.so-button`（无 utility）padding-left / radius | `#tbl-small .so-table__cell--utility` L/R |
| --- | --- | --- | --- | --- |
| `d5-tw-libfirst`（库先解析） | `so-tokens → so-base → so-components → theme → base → components → utilities` | `15.625px` / `oklch(0.768 0.233 130.85)`（utility 赢） | `0px` / `0px` | `0px / 0px` |
| `d6-tw-twfirst`（Tailwind 先解析） | `theme → base → components → utilities → so-tokens → so-base → so-components` | `16px` / `rgb(26, 26, 26)`（库赢，utility 全失效） | `16px` / `8px` | `8px / 8px` |
| `d7-tw-recipe-libfirst` | `theme → base → so-tokens → so-base → so-components → components → utilities` | `15.625px` / `oklch(0.768 0.233 130.85)` | `16px` / `8px` | `8px / 8px` |
| `d8-tw-recipe-twfirst` | 同上，**产物 md5 与 `d7` 完全相同**（`42221770…`） | 同上 | 同上 | 同上 |

要点：① 不加配方时结论随「谁先解析」翻转，README.md:455-456 两条 bullet（Round 3 读数当时位于 `README:445-448`，两条读数原文未变）的**方向我实测复现**（Tailwind 先 → 库赢；库先 → utilities 赢）；② `15.625px` 是 `p-5`(1.25rem) 在库把 `html` 定成 `12.5px` 之后的实际值，不是 20px —— README 用 `padding: 20px` 作读数口径时隐含「宿主未改 root font-size」，建议注明；③ **配方确实让 utilities 稳定赢过库，且两种载入序产物一致**（同一 md5 是最强证据）；④ 不加配方、库先解析时，输掉的不只是被 utility 顶掉的属性：Tailwind 的 **preflight（`@layer base`）也排在 `so-components` 之后**，实测表格单元格内边距 `8px→0px`、按钮 `16px/8px→0px/0px`，即库组件的间距被 preflight 清零 —— README 只说了 utilities 之争，没有说 preflight 这一层（见 R3-DOC-1）；⑤ Tailwind 的构建管线会**把所有 `@layer` 顺序声明行删掉**（四腿产物里 `so-tokens, so-base, so-components;` 命中数 = 0，只剩块），名次改由展平后的**块出现顺序**承载，本例结果等价；同一条管线把 `color-mix()` 拆成 `@supports (color: color-mix(in lab, red, red))` 渐进增强对，所以 CSSOM 计数从 `so-tokens: 5 / so-components: 508` 变成 `38 / 576`（`so-base` 仍 5）—— README.md:491（Round 3 读数当时位于 `README:459`）的计数口径需要限定（见 R3-DOC-3）。

### R3-E reduced-motion 反转的代价量化（实测；不改 CSS，决策留给用户）

库侧保留 `styles.css:3559-3560` 的 `animation: none !important; transition: none !important;`（入 `so-components`）。宿主想在 `prefers-reduced-motion: reduce` 下反向恢复动画，四条出路的实测读数（`--force-prefers-reduced-motion`，`e*` 腿，宿主规则 `.so-button{animation: lvspin 9s linear infinite; transition: color …}`）：

| 腿 | 宿主写法 | reduced 下 `animation-name/duration` | 结论 |
| --- | --- | --- | --- |
| `e1-host-normal` | 非分层普通声明 | `none / 0s` | 输 |
| `e2-host-imp` | 非分层 `!important` | `none / 0s` | **输（这就是反转代价：老规则下它能赢）** |
| `e3-layer-after-imp` | `@layer lvlast{ …!important }`，名次排在 `so-components` 之后 | `none / 0s` | 输（`!important` 组内层级序反转，后位更弱） |
| `e4-layer-first-imp` | `@layer lvfirst, so-tokens, so-base, so-components;` + `@layer lvfirst{ …!important }` | `lvspin / 9s` | **赢** |

即：唯一出路是宿主自己声明一条**排在 `so-tokens` 之前**的层（且必须自己把库的三个层名一并列出）。代价被限定在「反向覆盖 reduced-motion」这一件事上，影响面是 `animation` / `transition` 两个属性；间距、颜色、排版等都不受影响（R3-C 已证覆盖通路反而变宽）。

**我的建议：保留这两条 `!important`。** 理由：① 删掉它们换来的只是宿主「强行开启动画」的能力，而这在真实世界里几乎无人需要（reduced-motion 是系统级用户意愿）；② 保留则库在 reduce 环境下**必然**静止，这是无障碍承诺，删掉就退化成「宿主没写覆盖时才静止」；③ 反转的可见代价已被 `e2` 量化，但 README:441 只写了「now beat your *unlayered* `!important`」，**没有给出 `e4` 这条出口**。建议随本轮补一句文档（不是代码改动），把 escape hatch 写清楚。

### R3-F 需要路由回实现方 / 用户拍板

| 编号 | 事项 | 性质 | 建议去向 |
| --- | --- | --- | --- |
| R3-DOC-1 | README.md:453-460（Round 3 读数当时位于 `README:443-448`）未提「不加分层声明时，Tailwind 的 **preflight(`@layer base`)** 也会盖过 `so-components`」，实测表格内边距 `8px→0px`、按钮 `16px/8px→0px/0px` | 文档缺口（会导致消费者误判为「库坏了」） | 实现棒补一节，把 `d5` 读数写进去 · **已闭合，见 R3-K** |
| R3-DOC-2 | README 未提 `@import 'soforge-design/styles.css'` 必须早于任何规则；写晚了 Vite 只警告不报错，产物里**库 CSS 整条消失**（108 B，组件全无样式） | 文档缺口 + 推荐路径（`<link>` 或 `import 'soforge-design/styles.css'` 从 JS 侧） | 实现棒在 *Cascade layers…* 一节加一句 · **已闭合（现 `README.md:476-478`），见 R3-K** |
| R3-DOC-3 | README.md:491（Round 3 读数当时位于 `README:459`）的 CSSOM 计数（`so-tokens: 5 / so-base: 5 / so-components: 508`）只对「直接加载包内 CSS」成立；经 Tailwind v4 管线为 `38 / 5 / 576`（`color-mix()` 被拆成 `@supports` 对） | 数字口径需限定 | 实现棒补口径限定语 · **已闭合，见 R3-K** |
| R3-DOC-4 | README:441 只说保留的两条 `!important` 会压过宿主非分层 `!important`，未给出实测唯一出路 `e4`（自带排在 `so-tokens` 之前的层） | 文档缺口 | 与 E 的保留建议一并处理 · **已闭合（出口现落 `README.md:441-448`，锚点号未变），见 R3-K** |
| R3-BRIEF-1 | 本轮工单 C 的前提（「两处滚动条补偿 `padding-*: calc(100% - var(--so-scrollbar-width))`」）与仓内事实不符；被删的是表格 `padding 8px/8px` 与展开行 `16px` 三处 flag，补偿机制在 `src/overlay.ts` 的 JS 内联里 | 工单/文档措辞错误（`docs/API-ERGONOMICS-GAPS.md:849` 已自行登记同类更正） | Leader 更新工单文案，勿回传成代码改动 |
| R3-ENV-1 | 仓库 `node_modules/@vitest` 变成空目录，`npm test` / `npx vitest` 报 `ERR_MODULE_NOT_FOUND: Cannot find package '@vitest/utils' imported from D:\code\github\soforge-design\node_modules\vitest\dist\chunks\cac.BfaZ95xE.js`；我在未注入任何改动的状态下取到同一失败（`readings/npx-control.txt`），且当时六闸门还是绿的（`gates/03-vitest.txt` 36/433） | **环境损坏，非本轮改动导致**；修复需仓内 `npm install`（本棒被禁止） | Leader 决定是否补装；补装后请复跑闸门 3 · **已闭合（2026-12-13 我复跑 `npx vitest run --reporter=basic` = rc=0 / `36 passed (36)` / `433 passed (433)`，见 R3-K）** |
| R3-NPM-1 | 把 tarball 解包件拷进 `consumer/node_modules/` 后，再跑一次 `npm install` 会把它当 extraneous 删除（日志 `added 1 package, and removed 1 package`） | 取证流程坑（非库缺陷） | 仅登记，后续消费者腿先装依赖再拷包 |
| R3-E-DECISION | 保留还是删除 reduced-motion 的两条 `!important` | 需用户拍板（我的建议：保留 + 补文档） | 用户 |

本轮**没有**新增代码级阻断项：A/B/C/D③/E 全部按实现方声称的方向复现，D② 的失败形状是消费者写法问题（Vite 有警告），库自身三种发布形态无缺陷。

### R3-G 取证缺口（未执行）

- 无像素截图：本会话内置浏览器面板被隐藏（`take_screenshot` / `press_key` / `click` 静默 no-op），全部结论走无头 Chrome 计算值 + 产物层文本；像素/视觉一致性仍未证。
- 低于 `@layer` 基线（Chrome < 99 / Safari < 15.4 / Firefox < 97）的「整块丢弃 → 全无样式」只做了规范推断，本机没有旧引擎可读。
- Node 18 / 22、CI runner、`bundle:check` 首跑基线：与上节同口径，仍未证。
- 实现方 `D:/tmp/layer/` 6,966 路径全量比对未重跑，只做了方向抽查比对（R3-A 末段）。

### R3-H 后台任务与仓库洁净盘点

- 我起过的进程：`gates.sh`（前台结束）、`inject-loop.sh`（前台结束）、`drive.mjs` 派生的 60 次 `chrome --headless=new`（`execFile` 全部随进程退出）、`vite build` 4+3 次、`npm install`（沙箱 `repo/` 与 `consumer/` 各一次，均结束）。
- 收工核验：`Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object CommandLine -like '*layer-verify*'` → `0`；同名 `node.exe` 过滤 → `0`；`netstat -ano | grep 5177` → 无监听（上一棒遗留的 `serve.mjs 5177` 由 Leader 先行 `Stop-Process`，本棒未再起任何 HTTP 服务）。
- 仓库状态：`git status --porcelain` 由 77 → **78**（新增且仅新增 `docs/test-report-0.3.0.md`）；未 commit / push / publish，未改 `package.json` 的 version，未在仓内 `npm install`，`npm pack` 一律 `--pack-destination /d/tmp`；`src/styles/styles.css` md5 仍为 `751fa84ed2c4ce93850230dd8b357599`。

### R3-I 本轮裁定

**G0-6 `@layer` 包裹：验收通过（可继续施工，publish 仍受上轮 D-1/D-2/D-4/D-7 与 D-8/D-9 阻断，后者已由用户推至 0.4.0）。** 依据：六闸门独立复跑全绿且与基线一致（R3-0）；真引擎侧三项声明（非分层通吃、首现绑定名次、`!important` 反转）全部复现（R3-A/R3-E）；新守卫 6/6 反向注入为红且能拦住唯一的 browserslist 漂移，还原后回到 36/433（R3-B）；删 flag 无用户可见回归、反而打开宿主覆盖通路（R3-C）；三种发布形态中两种 PASS、失败腿已定位到消费者写法并有构建警告（R3-D）。待办只落在文档（R3-DOC-1…4）与一项用户决策（R3-E-DECISION）。

复现入口（仓外）：

```bash
bash /d/tmp/layer-verify/gates.sh                 # R3-0 六闸门
node /d/tmp/layer-verify/gen-pages.mjs && node /d/tmp/layer-verify/drive.mjs   # R3-A/C/E（19 页）
bash /d/tmp/layer-verify/inject-loop.sh           # R3-B 六连注入（沙箱副本）
node /d/tmp/layer-verify/gen-d-pages.mjs && node /d/tmp/layer-verify/drive.mjs d1-link-published,d2-vite-after,d3-vite-before2,d4-vite-before,d5-tw-libfirst,d6-tw-twfirst,d7-tw-recipe-libfirst,d8-tw-recipe-twfirst
node /d/tmp/layer-verify/gen-f-pages.mjs && node /d/tmp/layer-verify/drive.mjs f-lock-old,f-lock-imp,f-lock-now
```

### R3-K 指针修正与文档定稿闭合（2026-12-13 追加；只改指针/登记状态，不改写任何判定）

触发：文档定稿棒改了 `README.md`（现 569 行）与 `CHANGELOG.md`（现 1,061 行），使我 Round 3 节里的 `README:` 行号锚点失效。本小节是**指针层**的修正登记；前序判定原文一律保留。

全文件 `README:` / `CHANGELOG:` 锚点逐条定案。普查口径写成可复算的形式（我起草时先写的「扫出 16 处」不严谨，那是「含 `README` 行号的 14 行 + 含 `CHANGELOG` 行号的 2 行」的和，与并集行数不同，此处按并集更正）：对 `sed -n '1,568p' docs/test-report-0.3.0.md`（= 本小节之前的全部行，含前序轮次）跑 `grep -c 'README:[0-9]\+\|README.md:[0-9]\+\|CHANGELOG.md:[0-9]\+\|CHANGELOG:[0-9]\+'` = **19 行命中**（`README` 14 行、`CHANGELOG` 2 行，另 3 行两者同现），去重后锚点记号 **22 个**（含我改写时按「版本自足」保留的旧值文本，如 `README:457`）。含本小节的全文是 33 行 / 24 记号，多出的两个记号是 `README.md:505`、`README.md:511`。下表按**锚点**登记，不按命中行计数。表内「报告内行」列给的是**本轮改后**的行号：我在 R3-0 末尾插入映射段（现 `:395`）使 Round 3 正文自那以后整体 +2，所以 Round 3 的 `:418 / :427 / :503 / :512 / :527 / :533 / :535 / :536` 现读作 `:420 / :429 / :505 / :514 / :529 / :535 / :537 / :538`（下表已用新号）；`:395` 之前——含全部前序轮次——的行号不受影响。

| 报告内行 | 原锚点 | 今天实测 | 处置 |
| --- | --- | --- | --- |
| `:103` / `:248` / `:307` | `CHANGELOG.md:151`（D-6 写的是「151 附近」） | 行号 151 仍在，但现读为 `    substrings verbatim, so the wrappers are separate inserted lines and a ` …`；D-6 引用的 `62,600` / `102,730` / `633,861` 在 `CHANGELOG.md` **0 命中**；现值对在 `CHANGELOG.md:85` = `62,946 B / 102,469 B`（`:84` 给 `1,141 B` / `1,837 B`） | 旧锚点作废 + 上面已登记映射；D-6 判定原文不改（其指控的三个数已被文档轮次改掉） |
| `:223` | `README:17` | `:17` 仍是 `import 'soforge-design/styles.css';` | 不变 ✓ |
| `:236` / `:305` | `README:370`（「six controls … native input」清单） | `:370` 现读 `**\`rootRef\` is the node the library registers.** All 40 components take \`rootRef\`…`；`grep -n 'six controls' README.md` → **0 命中** | 落点已随文档定稿消失；D-4 判定原文不改（视为已闭合） |
| `:247` / `:306` | `README:343` | `:343` 仍以 `The full decision record … is \`docs/RELEASE-GAPS.md\` §9 (Round 2).` 起句，并已自述 §9 里 `UiButton.tsx` 一类锚点「no longer resolve」 | 不变 ✓ |
| `:294` | `README:243-246` | `:243-246` 仍是 `Stacking has one source.` 那四行（含 `calc(var(--so-z-modal) + var(--so-overlay-step, 0))`） | 不变 ✓ |
| `:420` | `README:439` | `:439` 起句 `The reason to layer a library is that your CSS should not have to out-specify it. An unl…` | 不变 ✓ |
| `:429` | `README:457` | 该句现在 `README.md:463` = `/* your own entry stylesheet — the sheet that first mentions these names wins the ranking */` | **已就地改**为 `README.md:463`（并注明旧值） |
| `:505` | `README:435` + `README:452` | `:435` 仍是 `## Cascade layers, Tailwind, and host styles` ✓；`:452` 现为**空行**，合并顺序声明例迁到 `:464` = `@layer theme, base, so-tokens, so-base, so-components, components, utilities;` | `:435` 不动；`README:452` **已就地改**为 `README.md:464` |
| `:514` | `README:445-448` + `README:459` | 两条 bullet 现读 `README.md:455-456`（读数原文未变：`rgb(1, 1, 1)` with `padding: 20px` / `rgb(3, 3, 3)` with `padding: 4px`）；CSSOM 计数口径段现读 `README.md:491`（行长 1,221 字符，同时含 `so-tokens: 5`, `so-base: 5`, `so-components: 508`、`38 / 5 / 576`、`quoted-and-not-reproduced`） | 两处**已就地改**（445-448→455-456；459→491） |
| `:529` / `:538` | `README:441` | 行号不变：`:441` 仍起 `Two consequences are not free…`。reduced-motion 的段首实际在 `:443` = `**The reduced-motion collapse keeps, and has exactly one exit.**`，出口代码块在 `:445-448`：`:447 @layer lvfirst, so-tokens, so-base, so-components;` + `:448 @layer lvfirst { .so-spinner { animation: my-spin 9s linear infinite !important; } }`——这正是我 Round 3 实测唯一生效的那条腿（自带层排在 `so-tokens` 之前 + `!important`） | 锚点不动；按当前语义，我原判定「未给出 `e4` 这条出口」**闭合**（见下） |
| `:535` | `README:443-448` | 现读 `README.md:453-460`：`:453` 段首 `**Tailwind v4 (and anything else that uses native layers).** …`，`:455-456` 两条 bullet，`:458` 新增 `It is not only the utility layer. When our sheet parses first, *every* name in your statement — \`theme\`, \`base\`, …` | **已就地改**为 `README.md:453-460` |
| `:537` | `README:459` | 同上一行：现 `README.md:491` | **已就地改**为 `README.md:491` |

文档定稿轮次另外新增/搬迁、我本轮据实登记的锚点：`README.md:476-478`（`@import` 位置坑 + 两条安全载入路径；`:476` 起句 `Measured two ways. In a browser (\`file://\`, Chrome) the page renders with no library styling at all: \`.so-table__cell\` computes \`1px / 1…\``，正是我 `d4-vite-before` 的读数）、`README.md:505`（bundle/pack 现读段）、`README.md:511`（`@layer` 硬地板段）。

与本轮工单口径的三处不同，按我的实测写：① 工单说「455-460 = 两条载入序 bullet」，实测两条 bullet 在 **455-456**，458 是新增的 preflight 段、460 是 `One statement removes the ambiguity…`；② 工单说「CHANGELOG 旧锚点 `151` 仍为 `151`」，实测行号 151 确实仍在原位，但其内容已不含 D-6 所引的三个基线数（0 命中），所以我把结论写成「行号在、落点已迁至 `:84-85`」，而不是「151 仍指基线」；③ 工单说「441 = reduced-motion 保留与唯一出口的段首」，实测 `:441` 起句是 `Two consequences are not free…`，reduced-motion 段首在 **`:443`**、出口代码块在 **`:445-448`**（我按实测号登记，上表与 R3-DOC-4 的闭合行同时给出 `441-448` 这一区间口径，两者都能落到同一段落）。

我接受 R3-DOC-4 闭合前，还复核了 `:443` 那段自己新增的技术断言：它写「It is 21 selectors and two properties … (`styles.css:3537-3562`)」。实测 `src/styles/styles.css:3537` = `@media (prefers-reduced-motion: reduce) {`，选择器行 `:3538-3558` 共 **21** 个（`.so-button` … `.so-card`，其中 `.so-button::after` / `.so-radio__control::after` 两个带伪元素后缀），块内两条声明 `:3559 animation: none !important;` / `:3560 transition: none !important;`，`:3561` 收尾 `}`、`:3562` 闭 `@media`。**行号区间与计数均命中**，故该断言不是空口，我的闭合判定成立。

**闭合表态**：R3-DOC-1…R3-DOC-4 已由文档定稿棒落盘（`README.md:441-448` / `:453-460` / `:476-478` / `:491`），四处文本我逐条复验命中（见上表现读原文）。因此我对 R3-DOC-4 的判定「README 只说两条 `!important` 会压过宿主非分层 `!important`、未给出实测唯一出路 `e4`」**已闭合**；R3-DOC-1（preflight 未提）、R3-DOC-3（计数口径）、R3-DOC-2（`@import` 位置坑）同判闭合；R3-ENV-1 亦闭合（`npx vitest run --reporter=basic` 2026-12-13 复跑 rc=0 / `36 passed (36)` / `433 passed (433)`）。作为本报告属主，我接受这些闭合，并确认它们不影响 Round 3 的 A–E 任何一条技术结论：本轮为纯文档变更，`src/**` 零改动——我今日复测三元组 `src/styles/styles.css` = `751fa84ed2c4ce93850230dd8b357599`、`src/styles/tokens.css` = `c66b1f130944787b396fb7d17528975b`、`src/css-layer-support.test.ts` = `139a637a4a0aea5e5dc6a81aacab848f`，与 Round 3 登记值逐字相同（`dist/styles.css` 经 `npm run build` 重建后仍为 `751fa84e…`，md5 未漂移）。

本轮复跑原文（`D:/tmp/layer-verify/anchor/`，2026-12-13）：

```
npx tsc --noEmit                    rc=0
npm run typecheck:playground        rc=0
npx vitest run --reporter=basic     Test Files  36 passed (36) / Tests  433 passed (433)   rc=0
npm run build                       rc=0（dist/styles.css md5 仍 751fa84e…）
npm run bundle:check                esbuild.barrel 1141 B / subpath 1141 B / all 154546 B / vite 1837 B / 1837 B / 234951 B / 39/39
ALLOW_DIRTY=1 npm run pack:check -- --skip-registry
                                    159 files, 688689 B unpacked, 40 components, 68 runtime exports, 39 subpaths (barrel 3776 B of 243319 B)
```

### A′ 焦点指示改内侧 outline（工作树未提交）独立验收（2026-12-13 追加，测试验收）

**对象**：HEAD `a699876` 之上的未提交改动。本轮复测 `git status --porcelain` = 10 个 `M`（`.github/workflows/ci.yml`、`CHANGELOG.md`、`README.md`、`docs/API-ERGONOMICS-GAPS.md`、`scripts/check-package.mjs`、`src/contrast.test.ts`、`src/interactions.test.tsx`、`src/style-scope.test.ts`、`src/styles/styles.css`、`vite.config.ts`）+ `?? docs/DOCSITE-PLAN.md`（349 行，未跟踪）。

**改动内容**：焦点带载体从 `outline: none; box-shadow: var(--so-focus-ring)`（双停外环：2px 页面底 + 2px 焦点色）改为 `outline: 2px solid var(--so-color-focus)` + `outline-offset: -2px`（内侧，主焦点组 `styles.css:91-101`）；`.so-button` / `.so-icon-button` 单独外推 `outline-offset: 2px`（`:112-115`）；错误态焦点改 `outline-color: var(--so-color-danger)`（`:104-107`）；删掉改前的 `.so-select__trigger:focus-visible { outline: none; }`（`lib-before/styles.css:549-551`）。

**判定标准（用户原话）**：「期望的是选中时**内侧的边框高亮**，现在的行为是这类选中状态高亮是最外层多出来一个高亮框。」

**我的基线（实测，不引用实现棒读数）**：`src/styles/styles.css` md5 `910ad363402adb15bfed604756281e89` / 3,573 行 / 73,123 B（mtime 2026-12-13 13:33:48）；`dist/styles.css` 同 md5；`src/styles/tokens.css` `c66b1f130944787b396fb7d17528975b`（未动）；`src/preset-tokens.ts` `536aec743f6238a3736a7b8ba29ed926`（未动）。改前对照腿 = 我用 `git archive HEAD src/styles` 重建的 `D:/tmp/accept-a/lib-before/styles.css`（3,563 行 / 75,906 B / md5 `bfcc0aa126ccc9697fc67495220c20d2`）。

**取证环境**：Chrome `--headless=new` + 自写最小 CDP 客户端（`D:/tmp/accept-a/cdp.mjs`，无第三方依赖）；`Emulation.setDeviceMetricsOverride` 1280×2000 / dpr=2；键盘 modality 由真 `Input.dispatchKeyEvent`（Tab）建立，鼠标态由真 `Input.dispatchMouseEvent` 点击；截图 `Page.captureScreenshot` + 自写无依赖 PNG 解码（`png.mjs`）；比值用 WCAG 相对亮度，色值经 canvas 1×1 解出（覆盖 `color-mix()` / `oklab` / `color(srgb …)`）。页面腿 5 条 × 6 模式 = 30 个静态页（`D:/tmp/accept-a/pages/`，另有 `inv__<腿>__<模式>.html` 12 张错误态自造夹具、`clip-oracle.html`、`hostoff*` 3 张 → `pages/` 共 46 个 `.html`）+ 真 playground（`/pg/` → 仓库 `dist-playground`）。

**方法学更正（先写，否则下面的数字会被误读）**：`Page.captureScreenshot` 的 `clip` 是**页面坐标**，不是 `getBoundingClientRect` 的视口坐标。我首轮像素脚本（`_diffpix.txt` / `_clip2.txt` 胶囊段）按视口口径取区，页面一旦滚动就截到别处，表现为「帧差=0」「描边像素=0」。`coordtest.mjs` 用同一时刻两种口径各截一张对照证实：`scrollY=458` 的 `.so-switch` 视口口径 焦点色像素 焦=0 失=0，页面口径 焦=20688 失=1055；`scrollY=0` 的 `.so-card--interactive` 两口径逐字相同。`pix2.mjs` / `pix3.mjs` / `pix4.mjs` / `invalid.mjs` 全部改用页面坐标 + `captureBeyondViewport: true` 重取；旧脚本与旧读数留在盘上但**不作判据**。`_clip2` 的裁切段在修正口径下由 `pix2.mjs` C 段逐行复现同值（该页无需滚动）→ c3 的原始读数本就成立。另需登记：`sweep.mjs --shots` 的样张循环只用 `el.focus()` 取景、未先写真键盘，故 `shots/now__*__<probe>__focus.png` 里按钮类可能呈现**非焦点态**；可视样张一律以 `pix2__*` / `pix4__*`（真 Tab 后取）为准。

#### 判据 1 内侧高亮生效 —— 通过

每腿 6 模式 × 26 探针，真 Tab 焦点态 156 条 + 真点击焦点态 156 条（`count1.mjs` 汇总自 `readings/*.json`）：

| 腿 | 真 Tab 的 outline 三元组分布 | 双停环 | boxShadow 含 `0px 0px 0px Npx` 外扩 |
| --- | --- | --- | --- |
| `now` | `2px/solid/-2px`×108、`2px/solid/2px`×24、`0px/none/0px`×12、`1px/auto/2px`×12 | 0/312 | 0/312 |
| `pg`（真 playground） | `2px/solid/-2px`×84、`2px/solid/2px`×18、`0px/none/0px`×12、`1px/auto/2px`×12 | 0/246 | 0/246 |
| `before`（改前对照） | `3px/none/0px`×120、`0px/none/0px`×12、`1px/auto/2px`×12、`3px/none/1px`×6、`2px/solid/-2px`×6 | 92/312 | 137/312 |

改前那 6 条 `2px/solid/-2px` 不是回归残留，而是 HEAD 里本就存在的唯一一条内侧规则 `.so-table__row:focus-visible`（`lib-before/styles.css:1406-1409`）。`1px/auto/2px` 是被视觉隐藏的原生控件自身 UA 环（checkbox 原生盒 1×1 / opacity 0，radio 原生盒 1×1 / `clip-path: inset(50%)`，实测见 `readings/_host2.txt`）→ 不构成双重可见指示。输入面两条路径都成立：真点击下 `2px/solid/-2px` 出现 18 行（6 模式 × `.so-control` / `.so-textarea` 走 `:focus-within`），其余 126 行 `3px/none/0px` 是按钮/标签点击不匹配 `:focus-visible` 的正确语义，不计失败。

#### 判据 2 primary 按钮零指示缺陷已修 —— 通过

改前机制（文本级，`lib-before`）：焦点组声明 `outline: none; box-shadow: var(--so-focus-ring)`（11 处 `box-shadow: var(--so-focus-ring)`，12 行 `outline: none`），而 `html[data-theme-style='ironcore'] .so-button--primary`（`lib-before/styles.css:248`，特异性 0,2,1）与 daylight 同构块（`:286`）整条吃掉焦点组的 `box-shadow` → 计算值 `none/3px/0px` + 只剩主题自身投影。

我独立的像素判据（焦点帧 vs 失焦帧，取景 2504×108 设备像素，`readings/_pix3.txt`）：

| 控件 | 改后 6 模式帧差 | 改前 6 模式帧差 |
| --- | --- | --- |
| `button-primary` | 20428 / 20434 / 20434 / 20434 / 20444 / 20445 | **0 / 0 / 0 / 0** / 40603 / 45508 |
| `tab` | 15354 / 15356 / 15353 / 15353 / 10124 / 10125 | 20462 / 20469 / 35852 / 35852 / **0 / 0** |

改前 primary 按钮在 ironcore 与 daylight 的 4 个模式下键盘焦点**零像素变化**（不是"不明显"，是逐像素相同），nexus 两模式因主题自带投影侥幸有环；改后 6/6 全部 `2px/solid/2px` 且颜色 = 各模式 `--so-color-focus`。附带修掉一条我没在工单里预期的同类缺陷：改前 `.so-tab` 在 nexus-dark / nexus-light 帧差同样为 0。真页面自然几何复测（`readings/_pix4.txt`，pg 腿）：`button-primary` 帧差 2438（ironcore-dark）/ 2411（nexus-dark），新增指示色像素 2172 / 2192。

#### 判据 3 新风险：外描边被祖先 `overflow: hidden` 裁切 —— 通过（附宿主注意事项）

`pages/clip-oracle.html` 十例，band = 4px（`outline-width 2px` + `offset 2px`），逐区域数指示色像素，每例带失焦负对照（负对照全为 0，`readings/_pix2.txt` C 段）：

| 例 | 外环 top / left / right / bottom | 内侧带 | 判读 |
| --- | --- | --- | --- |
| `self-overflow`（`.so-button` 自身 `overflow: hidden`） | 1324 / 207 / 207 / 1320 | 0 | 元素自身裁切不裁自己的 outline ✓ |
| `flush-clip`（祖先裁切且贴顶贴左） | 0 / 0 / 208 / 0 | 0 | 最坏情况只剩一条边存活 |
| `flush-visible`（同几何 `overflow: visible`） | 684 / 207 / 207 / 680 | 0 | 对照：四边全存活 ✓ |
| `clip-pad6`（留 6px） | 580 / 208 / 207 / 576 | 0 | 留白 > band 即完整 ✓ |
| `clip-pad1`（留 1px） | 20 / 0 / 208 / 20 | 0 | 留白 < band 即被裁 |
| `real-table` / `real-cell-ellipsis` | 669 / 207 / 207 / 667 与 556 / 207 / 207 / 552 | 0 | 库真实表格内不被裁 ✓ |
| `real-modal` / `real-modal-close` | 788 / 207 / 207 / 784 与 286 / 221 / 220 / 286 | 0 | 库真实弹窗内不被裁 ✓ |
| `flush-clip-inset`（`outline-offset: -2px`） | 0 / 0 / 0 / 0 | 448 | 内侧描边对贴边裁切免疫 ✓ |

结论：库自带的 `overflow: hidden` 容器（`.so-table`、`.so-table__cell--ellipsis`、`.so-modal`）默认留白都 > 4px band，A′ 的外推描边在其中完整存活；只有宿主自己把按钮贴边塞进裁切盒才会裁掉，而同一条规则改成内侧描边就不受影响。指针更正：工单写 `.so-table` 在 `styles.css:1332`、`.so-modal` 在 `:1821`，实测 `overflow: hidden` 分别在 **`:1341`** 与 **`:1831`**（`:1332` 落在规则结束括号、`:1821` 是空行）。

#### 判据 4 对比度 —— 取证完成，发现两条同色碰撞（见 A′-F1 / A′-F2）

`readings/_contrast2.json` 234 行（6 模式 × 22 控件 × `now` / `pg` 两腿），比值 = WCAG 相对亮度对比。按相邻轴分派（`c4tab.mjs`）：

| 相邻轴 | 有值行 | < 3 的行 | 最低 | 中位 |
| --- | --- | --- | --- | --- |
| 页面底 | 234 | **0** | 6.04 | 7.14 |
| 环下容器底 | 234 | 8 | 2.55 | 7.27 |
| 自身填充 | 192 | 78 | 1.00 | 3.07 |
| 静置边 | 88 | 34 | 1.00 | 4.76 |
| hover 边 | 112 | 84（其中 ≤1.05 同色 52） | 1.00 | — |

每模式最低值：page底 6.04–13.98 全部达标；容器底在 ironcore-dark 6.09 / nexus-dark 12.08 达标，在四个亮色模式由 `tag-close` 拉到 2.55–2.89（`nexus-light/tag-close` = 2.55 为全局最低）。与实现棒口径不同：棒报最差 4.08、`adj<3` = 0/54，我测得 2.55、100/234 行 <3——差异来自相邻集定义（我单列「环下容器底」与「静置边」两轴）与探针集大小（22 vs 其 9），**不采用其读数**。

机制（不是测量噪声）：`src/styles/tokens.css` 五个主题块里 `--so-color-focus` 与 `--so-color-primary` 字面相同（`#f0a030` / `#00f0ff` / `#155e75` / `#854d0e` / `#005b66`），所以在本身铺强调色的态（勾选、选中、active）上，内侧同色带只剩厚度变化。我用像素量尺把它落实成自然几何的对照（`readings/_pix4.txt`，pg 腿）：

| 态 | 盒（CSS px） | 帧差（设备像素） | 新增指示色像素 |
| --- | --- | --- | --- |
| `pagination-active` | 30×30 | 44 / 71 | **8 / 17** |
| `pagination-idle`（同控件未激活） | 30×30 | 884 / 888 | 816 / 774 |
| `checkbox-checked` | 16×16 | **24** | **8** |
| `checkbox-unchecked` | 16×16 | 444 | 420 |
| `radio-selected` | 16×16 | 336 / 347 | 202 / 205 |
| `radio-unselected` | 16×16 | 428 / 434 | 264 / 258 |
| `tab-selected` / `tab-unselected` | 104×34 / 78×34 | 1818 / 1722 | 1784 / 1688 |
| `switch-on` | 42×28 | 638 / 405 | 481 / 342 |

同一控件的中性态与强调态并列，说明塌陷来自状态同色而非取景或选择器错误。错误态我另起一条腿自取（`invalid.mjs` → `readings/_invalid.txt`，6 模式 × 改后/改前）：`.so-control--invalid` 的焦点描边色与边框色都是 `--so-color-danger`，比值 **恰为 1.00（6/6 模式）**，帧差 4998–15151（改前 25394–55558）；工单里那条已裁定的 `nexus-dark/input-invalid` hover↔focus = 1.11 我复现为 1.00（同令牌，非近似），按用户裁定本轮**不计失败**。

#### 判据 5 宿主出口仍在（0.3.0 的 `@layer` 包裹）—— 通过

三条腿各 6 模式，`readings/now-host*__*.json`（`count1.mjs` + 直读）：

- 未分层一条形状声明（`host/host1.css`：`.so-button:focus-visible, .so-control:focus-within { outline: 3px dashed rgb(255, 0, 0); outline-offset: 0px; }`，无 `!important`）→ `button-primary` 与 `input-carrier` 均 `3px/dashed/0px rgb(255, 0, 0)`，未点名的 `switch` / `tab` 仍是库值 `2px/solid/-2px rgb(240, 160, 48)`。
- 未分层 `:root` 令牌改写（`hostroot.css`：`--so-color-focus: rgb(18, 52, 86)`，特异性 (0,1,0)）→ 四个探针描边色全部变 `rgb(18, 52, 86)`，**压过库内 (0,2,1) 主题块**（令牌通路，不靠特异性）。
- 宿主自带层且 rank 排在库层之前（`hostearly.css`：`@layer hvhost, so-tokens, so-base, so-components;`）→ 四个探针仍是库值 → 按层序应当输，对照组成立。
- README:82 字面那条「宿主只加一条未分层 `outline-offset`」：`hostoff__*.html` 复测 `2px/solid/4px rgb(240, 160, 48)`（ironcore-dark）、`rgb(21, 94, 117)`（daylight-light）、`rgb(0, 240, 255)`（nexus-dark），均 `fv=true`（`readings/_clip2.txt:19-21`）。

#### 判据 6 探针集外控件（胶囊贴合）—— 通过（附可见性提醒）

`readings/_pix2.txt` B 段（outline 计算值 + 环区/核心区指示色像素）与样张 `shots/pix2cap__<模式>__<控件>__focus.png`、`shots/pix4__<模式>__<控件>__focus.png`：

| 控件 | radius（ironcore-dark / daylight-light） | outline | 环区指示色像素 | 核心区同色像素 |
| --- | --- | --- | --- | --- |
| `.so-switch`（`styles.css:795` `999px`） | 999px / 999px | `2px/solid/-2px` | 20688 / 20822 | 462 / 539 |
| `.so-tag[tabindex]` | 2px / 4px | `2px/solid/-2px` | 19972 / 19920 | 0 / 0 |
| `.so-segmented__option` | 2px / 6px | `2px/solid/-2px` | 1635 / 1505 | 105 / 99 |
| `.so-pagination__item` | 4px / 8px | `2px/solid/-2px` | 3428 / 3253 | 345 / 339 |
| `.so-checkbox__box` | 2px / 4px | `2px/solid/-2px` | 420 / 368 | 0 / 0 |
| `.so-radio__control` | 50% / 50% | `2px/solid/-2px` | 465 / 466 | 99 / 99 |
| `.so-card--interactive` | 6px / 10px | `2px/solid/-2px` | 20985 / 20850 | 0 / 0 |
| `.so-tab` | 4px / 8px | `2px/solid/-2px` | 25764 / 25640 | 0 / 0 |

内侧描边沿 `border-radius` 走，胶囊上贴合、无直角外溢（核心区同色像素 ≤ 539，说明色带集中在边缘）。但 `switch` / `pagination` 的核心区同色像素非零，与判据 4 的同族：当控件自身已铺 `--so-color-primary` 时，带子落在同色上。肉眼看样张 `shots/pix2__now__ironcore-dark__button-primary__focus.png` 也印证：琥珀按钮 + 琥珀外环在深色底上边界很弱，靠的是 2px 间隙而非色差。

#### 判据 7 台账 / 产物一致性 —— 通过

md5 与计数见上文基线段。文本层复核（`grep -c`，`src/styles/styles.css`）：`outline: 2px solid var(--so-color-focus)` = 12、`outline-offset: -2px` = 12、`outline-offset: 2px` = 1、`var(--so-focus-ring)` = **0**、`outline: none` = **0**、`!important` = 4 行（`:2443` 与 `:2490` 是注释文本，真正生效的是 `:3569 animation: none !important;` / `:3570 transition: none !important;`，仍是 reduced-motion 那对）。`src/style-scope.test.ts:363-364` 台账 `{ segments: 658, namespaced: 650, themeGated: 32, hostPainting: 9, leaks: 0 }` 由该测试自己算并比对，我跑通即等于独立复算吻合。`tokens.css` 仍有 4 处 `--so-focus-ring`（`:47 :98 :140 :209`）、`src/preset-tokens.ts` 6 处（`:47 :100 :153 :206 :259 :312`），全仓 `styles.css` 消费者 0 —— 与 `README.md:82`、`CHANGELOG.md:435` 的自述一致（不是遗漏，是有意保留的死令牌，见 U-9）。

#### 判据 8 闸门集 —— 通过

`D:/tmp/accept-a/gates/rc.txt`（14:05:21–14:06:15）：`vitest rc=0`、`build rc=0`、`bundle rc=0`、`pack1 rc=0`、`pack2 rc=0`、`packdirty rc=1`。

```
npx vitest run --reporter=basic     Test Files  36 passed (36) / Tests  433 passed (433)
npm run bundle:check                esbuild.barrel 1141 B / subpath 1141 B / all 154546 B / vite 1837 B / 1837 B / 234951 B / 39/39
ALLOW_DIRTY=1 npm run pack:check    159 files, 705180 B unpacked, 40 components, 68 runtime exports, 39 component subpaths exported (barrel 3776 B of 243319 B)   ← 两次同值
```

`packdirty`（不带 `ALLOW_DIRTY`）报错原文：`Error: working tree is not clean — publish ships what is here, not what is committed:` + 上述 porcelain 清单 + `Commit the release revision, or set ALLOW_DIRTY=1 to opt out.` → 属闸门按设计拦，不是缺陷。`scripts/check-package.mjs` 的 `UNPACKED_LIMIT = 900_000` 未动。`gates/md5-before.txt` 与 `md5-after.txt` 逐字节相同 → 闸门期间无并发写。705,180 B 与实现棒的 704,386 B 不同，差 794 B，与「棒的读数是台账同步前」的解释相容；我以我复跑两次的同值为准。

#### 判据 9 判据有效性（我自己另做的反向注入）—— 通过

工单说 `src/interactions.test.tsx` 里原为恒真的 `not.toContain`，现换成三条可伪证断言（实测在 `:102`、`:105-106`、`:109-110`）。我在**沙箱副本**（`D:/tmp/accept-a/sandbox/`，`node_modules` 用 PowerShell `New-Item -ItemType Junction` 接仓库目录）注入，工作树零改动（`logs/c9-rc.txt` 每条都打印 `repoUntouched=true` 与实时 md5）：

| 注入 | 改动 | 结果 | 失败断言位置 |
| --- | --- | --- | --- |
| 控制 | 无 | `Tests 16 passed (16)` rc=0 | — |
| I1 | 把 checkbox 载体那一对声明改回 `box-shadow: var(--so-focus-ring)` | `Tests 1 failed \| 15 passed (16)` rc=1 | `src/interactions.test.tsx:102:75` — `expected [ 'box-shadow: var(--so-focus-ring)' ] to have a length of +0 but got 1` |
| I2 | 把裸 `.so-select__trigger:focus-visible { outline: none }` 注回 | rc=1 | `src/interactions.test.tsx:110:81` |
| I3 | `.so-card--interactive:focus-visible` 换成非 token 外环 `box-shadow: 0 0 0 3px #ff0000` | rc=1 | `src/interactions.test.tsx:106:8` |

三条注入各自变红且归因到对应断言（I1→G1、I2→断言 5、I3→G4），跑完 `md5sum` 核回 `910ad363402adb15bfed604756281e89`、`git status --porcelain` 与注入前一致。我没有跑实现棒的 `D:/tmp/focus-ring/inject-red.mjs`（它会临时改工作树），用的是自己的 `inject.mjs` + `inject.sh`。

#### 缺陷登记（经 Leader 路由，实现归属实现棒）

- **A′-F1（本轮主要遗留）**：强调色态与错误态上的同色碰撞使焦点带退化为「仅厚度变化」。自然几何实测：`checkbox-checked` 帧差 24、`pagination-active` 帧差 44–49、`.so-control--invalid` 描边 vs 边框比值 1.00（6/6 模式）。`styles.css:110-111` 的注释已经写明这个机制并据此把 `.so-button` / `.so-icon-button` 外推 2px，`README.md:82` 也复述了同一理由，但同一理由没有应用到勾选态 / 激活态 / 错误态。改前这些态有外扩双停环（帧差 522–1,623），所以对本轮涉及的控件而言这是一次**可见性回退**，尽管 primary 按钮同时被修好。
- **A′-F2（可一行修的确定性缺陷）**：`styles.css:106` 的 `.so-textarea--invalid:focus-within { outline-color: var(--so-color-danger); }` 不生效。它与 `:500-502` 的 `.so-textarea:focus-within { outline: 2px solid var(--so-color-focus); … }` 特异性同为 (0,2,0)，后者源序在后且用简写，把 `outline-color` 改回焦点色。实测 6/6 模式 `.so-textarea--invalid` 的描边色 = `--so-color-focus`（ironcore-dark 计算值 `2px solid -2px rgb(240, 160, 48)`，而同一页 `--so-color-danger` = `#ff8f8f`），对照 `.so-control--invalid` 计算值 = `rgb(255, 143, 143)` 正常生效。`:104` 的注释因此对 textarea 是错的。
- **A′-F3（文档精度）**：`README.md:82` 写 `--so-focus-ring` "still ships with four theme definitions"，对 `src/styles/tokens.css`（4 处）成立，对 `src/preset-tokens.ts`（6 处）不成立。
- **A′-F4（指针）**：工单与 GAPS 里 `.so-table` `:1332` / `.so-modal` `:1821` 应为 `:1341` / `:1831`（见判据 3）。

#### 总体判决：**有条件通过**

用户诉求（选中/聚焦时高亮内侧边框、而不是最外层多一个框）在工作树这版已成立并有跨 6 模式、真键盘、真页面、像素级证据（判据 1/2/3/5/6/7/8/9 全通过）；改前 primary 按钮在 4 个模式零指示的缺陷确证已修，且顺带修好 nexus 的 tab 零指示。条件有三：① A′-F1 的同色碰撞需要么按 README 给按钮的同一理由外推/换色，要么在文档里明确「这些态上焦点只改厚度」；② A′-F2 的 textarea danger 描边失效应修（源序或特异性）；③ 本轮改动尚未提交，发布链路的默认腿在脏树上按设计拦（判据 8）。

#### 未取证 / 登记清单

- **U-1 forced-colors**：CDP 模拟可用且已取读数（`Emulation.setEmulatedMedia` `forced-colors=active` → 描边仍 `2px/solid/2px`，颜色被系统调色板替换为 `rgb(55, 0, 110)`；样张 `shots/forced-colors__ironcore-dark__full.png`）。**真实 OS 高对比 / Windows 对比度主题未验证**，模拟器不还原用户调色板。
- **U-2 `prefers-contrast`**：模拟 `more` 下描边色不变（`rgb(240, 160, 48)`）→ 库无 `prefers-contrast` 分支，登记为后续项而非本轮失败。
- **U-3 像素量尺的边界**：帧差阈值 `|ΔR|+|ΔG|+|ΔB| > 12`、dpr=2 固定；dpr=1 / dpr=3 与亚像素舍入未复测，绝对像素数只在同 dpr 内可比。
- **U-4 几何口径**：静态片段腿的片段被 `.so-field--wide` 拉成 1,232 CSS px 宽，故 `_pix2` / `_pix3` 的绝对像素数只代表该几何；自然几何一律以 `_pix4`（pg 腿）为准。
- **U-5 pg 腿缺态**：`.so-switch[aria-checked="false"]`、`.so-segmented__option[aria-selected="true"]`、`.so-tag[tabindex]` 在 playground DOM 里没渲染出来（`NO-TARGET-OR-NOFOCUS`）→ 这三个态只有片段腿读数。
- **U-6 规则面板级证据未取得**：`CSS.getMatchedStylesForNode` 对改前腿与 `inv__now__*` 腿都返回 `matchedStyles=0`（两次尝试，`readings/_why2.txt`），吞写/覆盖机制的证据停在「声明原文 + 特异性推算 + 计算值」级，未拿到 DevTools 命中列表。A′-F2 的判定不依赖它（计算值已足够）。
- **U-7 `docs/DOCSITE-PLAN.md`**：未跟踪属实（349 行）。工单说它「仍写旧字节数」——我按 `grep -nE "688689|704386|705180|unpacked|files," docs/DOCSITE-PLAN.md` 复扫 = **0 命中**，该断言不成立，按实测更正登记。
- **U-8 未提交**：本轮 A′ 未 commit，默认腿 `pack:check` 在脏树 rc=1（原文见判据 8）；发布前须提交并重跑。
- **U-9 死令牌**：`--so-focus-ring` 在 `tokens.css` 4 处 + `preset-tokens.ts` 6 处仍在发，库内消费者 0。`README.md:82` 与 `CHANGELOG.md:435` 已自述此事并给出宿主迁移路径，故登记为清理项而非缺陷。
- **U-10 未做**：`D:/tmp/focus-ring/inject-red.mjs` 未执行（它会临时改工作树）；判据 9 由我自己的注入覆盖。
- **U-11 错误态无样张**：`invalid.mjs` 里的 `shot()` 辅助只返回解码缓冲、忽略第二个路径参数，故 `shots/inv__*` 这批 Blur/Focus 成对图**没有落盘**（盘上 0 个 `inv` 前缀样张）。判据 4 与 A′-F1/F2 的结论建立在 `readings/_invalid.txt` 的描边/边框 RGB、WCAG 比值与帧差像素上（同一脚本内的读数，非借用实现棒），未 take 截图作为附加留证；复现需在该脚本 `shot()` 内补 `writeFileSync`。

#### 证据索引与复现入口

读数：`D:/tmp/accept-a/readings/`（`_pix2.txt`、`_pix3.txt`、`_pix4.txt`、`_invalid.txt`、`_coord.txt`、`_count1.txt`、`_c4tab.txt`、`_clip2.txt`、`_host2.txt`、`_why2.txt`、`_why3.txt`、`_sweep.txt`、`_contrast2.json` + 36 个 `<腿>__<模式>.json` 逐腿读数：`before` / `now` / `pg` / `now-host1` / `now-hostearly` / `now-hostroot` × 6 模式）；闸门：`D:/tmp/accept-a/gates/`（15 份日志）；注入：`D:/tmp/accept-a/logs/c9-rc.txt`；样张：`D:/tmp/accept-a/shots/`（`pix2__<腿>__<模式>__<探针>__{focus,blur}.png` 88 张、`pix2cap__<模式>__<控件>__focus.png` 16 张、`pix2clip__*` 10 张裁切用例、`pix3__*` 168 张低帧差留证、`pix4__<模式>__<控件>__{focus,blur}.png` 44 张自然几何、`forced-colors__ironcore-dark__full.png` 1 张）。错误态（判据 4 的 A′-F1/F2）只有文本读数 `readings/_invalid.{txt,json}` 与夹具 `pages/inv__<腿>__<模式>.html`，**无样张**（见 U-11）。

```bash
node /d/tmp/accept-a/coordtest.mjs      # 截图坐标系口径的对照（页面坐标 vs 视口坐标）
node /d/tmp/accept-a/pix2.mjs           # A 可视足迹（2 模式）+ B 胶囊 + C 裁切
node /d/tmp/accept-a/pix3.mjs           # 可视足迹全矩阵：2 腿 × 6 模式 × 11 探针
node /d/tmp/accept-a/pix4.mjs           # pg 腿自然几何：强调态 vs 中性态对照
node /d/tmp/accept-a/invalid.mjs        # 错误态描边（自造 fixture，6 模式 × 2 腿）
node /d/tmp/accept-a/count1.mjs         # 判据 1 的 outline 三元组 / 双停环计数汇总
node /d/tmp/accept-a/c4tab.mjs          # 判据 4 的相邻轴分派表
bash  /d/tmp/accept-a/gates.sh          # 判据 8 闸门（含 packdirty 的设计拦）
bash  /d/tmp/accept-a/inject.sh         # 判据 9 沙箱注入（跑完 md5 核回 910ad363…）
```
## 追加轮次：发布后独立验收与可发布判决（Round 4，2026-12-13）

**验收棒**：Test Engineer（独立验收，不改实现）。**判据来源**：Leader 派工的九条 + 用户两条裁决原文：① 「我期望**所有情况都不要有外部额外的高亮边框**。」 ② 「每次版本需求变更，实施完成后就提交并且推送到远程仓库，然后开始发布迭代版本到 npm。」——故本轮必须给三选一判决。
**取证根目录**：`D:/tmp/accept-b/`（下文简写 `$B`）。**写入范围**：仅本节（append-only，历史章节一字未改）；除本报告外工作树零变更；全程未做 git 写操作、未 `npm install`、未碰 `package-lock.json`、未动 `src/**`。
**性质前提**：npm `latest` 已是 `0.3.0`，tag `v0.3.0` 已在远程。所以本轮不是「发不发」的事前闸，而是「已发布的 0.3.0 是否站得住 + 下一版必须收口什么」的事后判决。判决里凡说「可发布」，指的是**该载荷无需撤回**。

### R4.0 对象、漂移与我现测的指纹

| 项 | 读数（本轮现测） |
| --- | --- |
| 开工实测 | `git status --porcelain` = 0 行；开工时 `HEAD = 308aba8`，复验途中本地被推进到 `d54e8f2`（= `origin/main`） |
| 指派对象 | `cd7dd90`（brief 里的 `HEAD`） |
| 实际对象 | `d54e8f2`；`v0.3.0..HEAD` = **3** 个提交（`356d25b` / `308aba8` / `d54e8f2`） |
| 漂移的实质 | `git diff --name-only v0.3.0..HEAD` = 仅 `docs/RELEASE-GAPS.md`（3 个提交各 +50/+16/+8 行）⇒ **代码、样式、脚本、`package.json`、`README.md`、`CHANGELOG.md` 与 tag `v0.3.0`（`d150bbc`）逐字节相同**，故下列判决直接适用于已发布载荷 |
| `src/styles/styles.css` | md5 `c7a0901432ba9ab59ce11db8300e709e`，3,599 行 / 75,214 B |
| `dist/styles.css` | md5 `c7a0901432ba9ab59ce11db8300e709e`（与源同）⇒ 产物未加工 |
| `src/styles/tokens.css` / `dist/tokens.css` | md5 `8d06efc31d0788778d76c358884e2b40`，221 行 / 9,893 B |
| `src/interactions.test.tsx` | md5 `e607bede413dadcd542e68c620b2d925`，**431 行** / 22,655 B |
| `src/style-scope.test.ts` | md5 `26fa4e710015f6f1c470f7cd8af78bea`，554 行 |
| `src/css-layer-support.test.ts` | md5 `98035f1db3bfee6524c3f88864f0267f`，119 行 |
| `README.md` | md5 `6998a075d30b8b4522573615a3133e5f`，572 行 |
| `dist/` 跟踪状态 | `.gitignore:2` = `dist/`，`git ls-files dist` 命中 0 ⇒ **tag 无法复现发布载荷**（见全内-F5） |

### R4.1 九条判据逐条判决

| # | 判据 | 判决 | 决定性证据 |
| --- | --- | --- | --- |
| ① | 六模式下盒外不得有可见环（计算 offset ≤0 **且** 像素落点） | **通过（库内载体面）** | R4.2 |
| ② | 强调态可见性（A′-F1 复测）+ 独立复核「单色带双侧 ≥3:1 在三套皮肤算术不可达」 | **通过（可见性）／命题部分否证** | R4.3 |
| ③ | 错误态两条路径 + 反向注入 + 样张落盘（收上一轮 U-11） | **通过（样张已落盘，U-11 关闭；但带色不是 danger）** | R4.4 |
| ④ | 引擎地板：带色不依赖 `color-mix()` / `:has()` / `@supports`（查产物） | **通过（产物层）** | R4.5 |
| ⑤ | `@layer` 宿主逃生口 + README:82 字面配方 | **通过（8 腿，H 腿已单独重跑）** | R4.6 |
| ⑥ | 闸门与产物一致性（vitest / bundle:check / pack:check 默认腿 / verify:peer / dist↔src md5 / CI） | **通过（全绿，但承诺的 `verify-inner-only` 不存在）** | R4.7 |
| ⑦ | ≥4 条我自己的反向注入且真红 | **通过（6/6 红，红因可归因）** | R4.8 |
| ⑧ | 账本精度 + 点名更正 | **有 5 处不成立（见更正 M1–M5）** | R4.9 |
| ⑨ | G-1…G-12 分级（发布阻断 vs 后续债） | **0 条发布阻断** | R4.10 |

### R4.2 判据 ①（用户主判据）——盒外无可见环

三层证据必须同时成立，缺一不算绿。

1. **声明层**：`dist/styles.css` 里 `outline-offset` 共 **12 处，全为 `-2px`**；正则 `outline-offset: [0-9]`（正的 CSS px 偏移）**命中 0**。
2. **计算层**：真实 `Input.dispatchKeyEvent` Tab（非 `el.focus()`）遍历 playground 得 **72 个落点 / 67 个 `so-` 载体**，全部 `fv=true`，落点四元组里 offset 无正值（`$B/readings/_p1h.txt`、`_p5.txt` 的 `A-none` 腿）。
3. **像素层**（本轮唯一「落点」判据）：dpr 固定 **2**、差异阈值 **Δsum≤12**、带色命中 **Δsum≤24**、取景 PAD **8 CSS px**、focus/blur 各沉降 **700 ms**（> 库自身 `transition … 0.18s`）。
   - `$B/readings/_p1h.txt`（67 载体逐点）：**严格档（盒外 ≥2 device px）带色像素 = 0/67**；骑缝档（恰好 1 device px，= 0.5 CSS px）带色 >0 的有 **13 落点**（值域 **25–190 device px**，`$B/recheck-p1h.mjs` 复核；`$B/readings/_p1h.txt` 逐行），这是内缩环在斜接/圆角处的抗锯齿外溢，不构成「可见外部环」，但如实登记。
   - 唯一严格档任意色落点 `base#12`（`button.so-button--secondary`，严格 any=2,938、严格 own=0）已由 `$B/p1j.mjs` 归因为**取样原点位移约 13 CSS px**，不是被画出的环；且它 own=0 ⇒ 不是带色。
   - 交叉仪器复核：`$B/readings/_p3.txt` 的 `now` 腿 **30 个 invalid/normal 落点（5 模式 × 6 落点）盒外严格档 own=0 且 any=0**；本轮另补 `$B/p2c.mjs` → `$B/readings/_p2c.txt`（**上一轮被跳过的 `ironcore:light` / `nexus:light`**，14+14 落点，沉降改 700 ms）⇒ **28 落点里 27 个「盒外 own=0 且 any=0」**，唯一非零是 `ironcore-light/btn-primary`（own=38 / any=48），量级与 `p1h` 的骑缝档（值域 25–190 px，仅 1 device px）同一签名 ⇒ 圆角处内缩环越过**外接矩形**边界的半像素抗锯齿，不是画在元素可见描边之外的环（`$B/shots/p2c__*__{focus,blur}.png` 成对样张）。
4. **阳性对照（证明我这把尺子看得见盒外环）**：`$B/readings/_p1f.txt` 的 `ctl-flip` 腿把 12 处 `-2px` 全改成 `+2px` ⇒ 抽检 5 个落点的严格档 own = **1,790 / 581 / 266 / 20,175 / 20,140 device px**（`own分布` 集中在 off=5–8 device px，即 +2px 环的应有位置）。夹具层同样成立：`$B/readings/_p3.txt` 的 `inj-offset2` 腿 **15/18 落点严格档 own>0**（5,468–20,224 px）。
5. **不作「全绿」依据的两类读数（按判据要求显式排除）**：隐藏原生控件（`input.so-checkbox__native` / `__radio__native`，`opacity:0` 或 `clip-path:inset(50%)`）的计算样式确有 `2px/solid/-2px`，其像素可见性由库内 R6 断言与本轮 I6 注入（红）覆盖，不以它当像素证据；playground 自身的 `button@noclass`（`1px/auto/0px rgb(238, 238, 238)`）是宿主 chrome，不计入库内。

**结论**：用户裁决 ① 在「使用库自带样式表 + 库自有组件」的范围内成立，**未发现盒外可见环**。保留项：宿主自写、未纳入载体组的可聚焦节点不在库的管辖内（见全内-F6）。

### R4.3 判据 ②——强调态可见性与「算术不可达」的独立复核

**算术侧**（`$B/p2arith3.mjs` → `$B/readings/_p2arith3.txt`，离线、无浏览器、无探针）：按行段实取 `dist/tokens.css` 的 5 个主题块并断言选择器与行号（`:root @6-62`、`nexus @65-105`、`daylight @108-148`、`ironcore/light @151-185`、`nexus/light @188-219`，段错位即 `BLOCK-LAYOUT-CHANGED` 抛错），解「∃ 带色 L_b 使 带/内侧 ≥3:1 且 带/外侧 ≥3:1」的三分支可行域：

| 有效模式 | `--so-color-primary` | `focus==primary`? | 可行域（内侧=primary，外侧=page/surface） | 提交态 `--so-color-focus-on-accent` | 里 / 外 / min |
| --- | --- | --- | --- | --- | --- |
| `ironcore-dark` | `#f0a030`（L=0.4388） | 是 | **不可达（三分支皆空）** | `#ffffff` | 2.15 / 17.40 / **2.15 ✗** |
| `ironcore-light` | `#854d0e` | 是 | 仅「暗于两侧 L_b ≤ 0.0011」⇒ 只有纯黑 | `#000000` | 3.07 / — / **3.07 ✓** |
| `nexus-dark` | `#00f0ff`（L=0.6954） | 是 | 仅「夹中间 L_b ∈ [0.1100, 0.1985]」 | `#5f5f9e` | 4.12 / 3.39 / **3.39 ✓** |
| `nexus-light` | `#005b66` | 是 | **不可达** | `#000000` | 2.69 / — / **2.69 ✗** |
| `daylight-light` | `#155e75` | 是 | **不可达** | `#000000` | 2.89 / 19.53 / **2.89 ✗** |
| `daylight-dark` | 同 `daylight-light` | — | 同左（`tokens.css` 不存在 daylight 的 dark 段，`data-theme-mode="dark"` 全文 0 命中） | 同左 | 同左 |

**像素侧**（`$B/p2b.mjs` + 离线重算 `$B/p2re.mjs` → `$B/readings/_p2re.txt`；本轮又用 `$B/p2c.mjs` + `$B/p2cre.mjs` 补上上一轮跳过的两个 light 模式 → `$B/readings/_p2cre.txt`，dpr=2，剖面逐边取中位，邻域跨过 `o=0` 空洞重算）：强调态「双侧最差」与算术逐项吻合（Δ≤0.06，来自抗锯齿）——

| 腿 | 强调态 n | 双侧最差集合（按 `btn-primary pager-active day-selected cbx-checked cbx-indet radio-selected tab-selected switch-on` 序） | 达标（≥3） | 任意带色上限 <3 的落点数 |
| --- | --- | --- | --- | --- |
| `now__ironcore-dark` | 8 | `[2.09 2.15 2.15 2.15 2.15 1.24 2.15 1.26]` | **0/8** | 4 |
| `now__ironcore-light` | 8 | `[2.45 3.07 3.07 3.07 3.07 1.25 3.07 1.22]` | **5/8** | 0（提交态纯黑 3.07 ✓ 正是算术唯一可行解） |
| `now__nexus-dark` | 8 | `[2.6 3.39 3.39 3.39 3.39 1.1 2.89 1.18]` | **4/8** | 1 |
| `now__nexus-light` | 8 | `[2.17 2.69 2.69 2.69 2.69 1.25 16.32 1.22]` | **1/8** | **5** ⇒ 这些落点任何带色都到不了双侧 3:1 |
| `now__daylight-light` | 8 | `[2.89 2.89 2.89 2.89 2.89 1.25 2.89 1.22]` | **0/8** | 5 |

静止态对照普遍 ≥6（`ironcore-light` 6.04、`nexus-light` 7.14、`ironcore-dark` 6.68），唯 `switch-off` 一族仍塌缩（1.00 / 1.02 / 1.18–1.27）⇒ 账本 G-5 的量级被我独立复现。**夹具不是宽松面**：同一仪器在真组件 playground 上（`pg__ironcore-dark` / `pg__daylight-light`，各 7 个强调落点）读出 `[2.09 2.15 2.15 1.24 2.15 2.15 2.15]`，与自建夹具逐值同量级 ⇒ 自建 markup 对现状并不更宽松（该项在上一轮是假设，本轮已实测）。

⇒ **对命题的独立裁决（部分否证）**：「单色带双侧同时 ≥3:1 在三套皮肤里算术不可达」——若「三套皮肤」指三套都不可达，**为假**：`ironcore-light`（唯一解=纯黑，提交态正是纯黑，3.07 ✓）与 `nexus-dark`（唯一解=中等亮度带色，提交态 `#5f5f9e` 恰落在 [0.1100,0.1985] 内，3.39 ✓）两个模式可行且已达标；若指「至少三个模式不可达」，**为真**（`ironcore-dark` / `nexus-light` / `daylight` 三分支皆空）。账本 G-1/G-2 逐模式写法（`ironcore:dark` 上限 2.87、`nexus:light` 2.85、`daylight` 2.89）与我实测的上限集合在同一量级（我读到的同位上限 = 2.85 / 2.58–2.85 / 2.89），分歧只在把 5 个有效模式概括成「三套皮肤」。

**A′-F1 复测**：现状强调态换色后**不再与自身填充塌缩**——`btn-primary` 带/填充：`ironcore-dark` 1.24 → 2.15（对填充）且带色已改用 `--so-color-focus-on-accent`；像素侧塌缩落点集合从上一轮的 1.00 抬到 2.15 / 3.39 / 2.89。**三腿对照**：`prime` 腿（= §9.8 的 A′ 外推：`outline-offset: +2px` + 与 primary 同色的带）实测强调落点 `2px/solid/2px`，双侧最差 `[8.1 1.46 6.7]`（`1.46` 即与填充塌缩），且**盒外严格档 own ≈ 1,778–1,865 device px/落点** ⇒ A′ 同时违反判据 ①（画出盒外环）与判据 ②（同色塌缩），owner 撤销 A′ 的处置被本轮像素证据支持。`a699876` 腿（发布前）15 探针「带集空」——该版焦点可见性由 `--so-focus-ring` 双停 `box-shadow` 承载，本 outline 探针不适用（其盒外结论沿用上一轮帧差证据，本轮未复测）。

**残留（进条件 C3）**：`--so-color-focus-on-accent` 在 5 个有效模式里 **3 个 <3:1**（`ironcore-dark` 2.15 / `nexus-light` 2.69 / `daylight` 2.89）⇒ WCAG 2.4.11 非文本对比暴露；静止态对照普遍 ≥6（`ironcore-dark` 6.68 ✓），唯 `switch-off` 与 `cbx-*` 一族的塌缩（1.10–1.27）仍在。

### R4.4 判据 ③——错误态两条路径（U-11 在本轮关闭）

夹具 `$B/pages/p3__now__<模式>.html`（自写 markup，`aria-invalid="true"` 落内层控件），5 个模式 × `ctl-invalid` / `ta-invalid` 两条路径，逐点 focus/blur **成对样张已落盘**：`$B/shots/p3__*__{focus,blur}.png` 共 **204 张**（`now` 腿 60 + 注入腿 144），抽验非空（`p3__now__ironcore-dark__ctl-invalid__focus.png` 5,926 B / `__blur.png` 6,068 B）⇒ 上一轮 U-11「无样张」缺口关闭。

| 读数轴 | 实测（`$B/readings/_p3.txt:7-41`） |
| --- | --- |
| 两条路径带色一致性 | 5/5 模式逐点相同（`true,true,true,true,true`） |
| 带色身份 | **`--so-color-focus-on-accent` 5/5**；命中 `danger` = **0/5**。取色：`ironcore-dark` `rgb(255,255,255)`、`ironcore-light`/`nexus-light`/`daylight-light` `rgb(0,0,0)`、`nexus-dark` `rgb(95,95,158)` |
| 1px 边框 | `danger` 5/5 保留（`dist/styles.css:427` `.so-control--invalid`、`:532` `.so-textarea--invalid`；另 `:207` 属 `.so-button--danger:hover:not(:disabled)`，与错误带无关）〔更正 M6：本行原写 `:426`/`:531`，是我按记忆偏移 1，实测 `grep -n "border-color: var(--so-color-danger)"` = 207/427/532〕 |
| 带 / 框 比 | 2.19 / 2.53 / 2.10 / 2.53 / 2.53 ⇒ 换色后带与 danger 边框已可辨，但**仍 <3:1** |
| 四元组 | 全部 `2px/solid/-2px`，盒外严格档 own=0 且 any=0（30/30）；唯 `ctl-invalid` 的**骑缝档**（恰好 1 device px）own = 609–626，`ta-invalid` 为 0 ⇒ 差异来自承载 `div` 与内层 `<input>` 交界处（边框/填充换色时的半像素抗锯齿），不是画在盒外的环 |

⇒ 判据 ③ 的字面措辞「两条路径都 danger」在提交态**不成立，且这是有意为之**：`dist/styles.css:117` 的注释自述「错误态继续由 danger 边框 + `aria-invalid` + 文案承载（本轮不新增第三个带色令牌）」，即 G-4 为消除「带色 == 自身 danger 边色」塌缩而换色。**代价是文档没跟上**：`README.md:82` 仍写「a control that is invalid paints the band in `--so-color-danger`」⇒ 全内-F1。

**反向注入（夹具层，CSS 副本写在 `$B/lib-inj/`，不碰仓库工作树；每腿都有 `ANCHOR-MISS`/`NO-OP` 抛错自证注入生效）**：

| 腿 | 注入 | 结果 |
| --- | --- | --- |
| `inj-shorthand` | invalid 两条退回单类名 + `outline` 简写（A′ 原样，Δ+58 B） | 两条路径都塌回 `--so-color-focus`：`ironcore-dark` 带 = `rgb(240,160,48)` 带/框 **1.02**、`nexus-dark` 带/框 1.96、`daylight` 1.14 ⇒ **复现 A′-F2**，证现写的「双类名 + `outline-color` 长写」承重 |
| `inj-noborder` | 两条 invalid 规则的 `border-color: danger` → `border`（Δ0 B，等长改写） | 6/6 invalid 落点「框=danger」归零（`框=border`，带/框比升到 10.23 / 2.32 / 15.89）⇒ 「错误态由 danger 边框承载」这条断言对改动敏感 |
| `inj-offset2` | 载体组 offset `-2px` → `+2px`（Δ−1 B） | 15/18 落点严格档 own>0（5,468–20,224 px）⇒ 判据 ① 的阳性对照在夹具层成立 |
| `inj-dropcar` | 从载体组删掉 `.so-tabs__panel:focus-visible`（Δ−31 B） | 该落点露出 UA 自动环 `1px/auto/0px rgb(16,16,16)`（`nexus-dark` 为 `rgb(238,238,238)`），严格档 any = **9,912 / 9,775 / 9,898 px** 而 own=0 ⇒ 载体条目是承重的，删掉就真的漏出外部环（G-6 形态的反证） |

**本轮未取得的读数（不作通过依据）**：`dd-classless`（无类名宿主触发器）在 5 条腿全部「未到达」——我的 `HITJS` 按「activeElement → 父 → 兄弟」顺序取第一个命中，`<span>` 得焦点时被其**已消费的兄弟** `.so-dropdown__trigger` 抢先命中 ⇒ 探针缺陷，不是库缺陷证据；`aria-invalid` 同因（读的是承载 `div`，属性在内层 `<input>` 上）全为 `null` ⇒ 本轮对 aria 轴**未验证**。

### R4.5 判据 ④——引擎地板（查产物而非源文件）

| 依赖面 | `dist/styles.css` | `dist/tokens.css` |
| --- | --- | --- |
| 含 `outline` 的声明里引用 `color-mix` | **0** | — |
| `:has(` | 1 处，且在 `:129` 的注释里（`… 不用 \`:has()\`（Firefox 97 地板） … */`）⇒ 生效声明 **0** | 0 |
| `@supports` | **0** | **0** |
| 带色令牌形态 | — | 纯 6 位 hex 字面量，5 主题 × 2 令牌全部实测（`--so-color-focus` `:24/84/127/173/206`，`--so-color-focus-on-accent` `:29/86/128/174/207`）⇒ 无 `var()` 链、无 `color-mix` |
| `color-mix` 总量 | 0（描边无关） | **17 处 / 8 个赋值目标**（`$B/recheck-readme.mjs` 现测）：`--so-shadow-button-hover` :45/102/144/184/217（5）、`--so-shadow-card-hover` :43/100/182/215（4）、`--so-shadow-button` :101/216（2）、`--so-color-disabled-bg` :50、`--so-color-disabled-text` :51、`--so-color-hover-overlay` :49、`--so-color-primary-light` :157/191（2）、`--so-focus-ring` :105 —— **落在带色令牌上的数量 = 0**〔更正 M6：本行原写「全在 shadow / disabled 派生」，实测还有 `--so-focus-ring`/`--so-color-hover-overlay`/`--so-color-primary-light` 三类目标〕 |
| `:focus-visible` | 36 处 | 0 |

⇒ 焦点带的**颜色**与**位置**都不落在 `color-mix()`（Chrome 111 / Safari 16.2 / Firefox 113）、`:has()`（105/15.4/121）、`@supports` 条件块上；即使旧引擎按声明粒度丢弃那 17 处 `color-mix`，丢的也只是阴影/悬停叠层/禁用态/`--so-color-primary-light` 派生，**带色令牌与 `outline` 声明一处都不在里面**，故不会撤销描边。`@layer`（99/15.4/97）地板另由 `src/css-layer-support.test.ts`（119 行）逐引擎下界钉住。
**附带现测（判据 ① 的令牌侧风险）**：`--so-focus-ring` 仍随 5 主题里 4 段发布，其值是 `0 0 0 2px bg, 0 0 0 4px var(--so-color-focus)[, 0 0 12px color-mix(...)]` 形态的**外扩 box-shadow 环**（`tokens.css:52/105/148/219`）；`dist/styles.css` 内该令牌被读 **0 次**（`grep -o | wc -l` = 0，`tokens.css` 自身 4 次定义）⇒ 与 `README.md:82`「no library focus rule reads it」一致，产物层无回归，但**宿主若照旧配方应用该令牌就会得到盒外环**——判据 ① 的「所有情况」在宿主侧仍留此令牌形状陷阱（并入全内-F6 的文档面）。
**未验证**：本机没有 Chrome 99 / Safari 15.4 / Firefox 97 二进制 ⇒ 真机渲染未跑，本轮给的是「产物依赖面」证明（进条件 C4）。

### R4.6 判据 ⑤——`@layer` 宿主逃生口（真级联、真 Tab、8 腿）

`$B/p5.mjs` → `$B/readings/_p5.txt`（基线 `A-none` 72 落点，Tab 环于 hop73 闭合）+ `$B/p5h.mjs` → `$B/readings/_p5h.txt`（H 腿单独重跑）。jsdom 25.0.1 不解析 `@layer`，故仓库自身闸门测不到这件事，必须真浏览器。

| 腿 | 宿主声明 | 差异落点 | 判读 |
| --- | --- | --- | --- |
| `B-unlayeredVar` | 未分层 `:root{--so-color-focus:#00ff55}` | **45** | 未分层变量能改写静止带；余 **27** 落点不动（强调/错误组读 `--so-color-focus-on-accent` = `#ffffff`）⇒ G-10 成立 |
| `C-unlayeredOutline` | README:82 字面配方：未分层 `.so-button:focus-visible{outline:3px dashed rgb(1,2,3)}`，**无** `!important` | **22** | 22 个 `.so-button*` 落点全部从 `2px/solid/-2px` 改写成 `3px/dashed/-2px rgb(1,2,3)` ⇒ 逃生口真实存在（未分层普通声明压过 `@layer so-components`） |
| `D-layerSoBase` | 写进更早的 `@layer so-base` | **0** | 该腿 72 落点与基线逐点相同 ⇒ 库内层压过宿主早期层；「beat every `@layer`」只对**未分层**成立 |
| `E-layerHost` | 新层 `@layer zzzhost{…}`（在库内层之后出现） | **22** | 后来的层赢（同层序规则） |
| `F-unlayeredImportant` | 未分层 `…{outline:3px dotted rgb(9,9,9) !important}` | **22** | 未分层 `!important` 赢 ⇒ 现实里最常见的强改法可用 |
| `G-inlineVar` | 行内 `--so-color-focus:#ff00aa`（模拟 `createTheme`，挂在 `[data-so-theme]`） | **45** | 与 B 同构；强调组 `color` 仍是 `rgb(255,255,255)`、`varAccent=#ffffff` 未动 ⇒ **G-10 是令牌入口够不到，不是级联问题**（`src/theme-config.ts:156` 只写 `--so-color-focus`） |
| `H-layeredImportant` | `@layer so-components{…4px solid rgb(7,7,7) !important}` + 未分层 `…2px solid rgb(8,8,8) !important` | **16** | **分层 `!important` 压过未分层 `!important`**（落点变 `4px/solid/-2px rgb(7,7,7)`）⇒ 与 CSS Cascade 的「important 层序反转、未分层 important 最弱」一致；README 未覆盖此角落 |

注：H 腿落点 55 < 基线 72（环于 hop56 判闭合），差异只按共有 id 比对 ⇒ 16 是下界。
**结论**：判据 ⑤ 在现实形态（未分层规则 / 未分层 `!important` / 未分层变量）下**成立**；「一条规则就够」（README:82 的 *one*）与「`!important` 总能压住」两处措辞不准确 ⇒ 全内-F3、全内-F4。

### R4.7 判据 ⑥——闸门与产物一致性（我自己跑的，非引用）

| 项 | 读数 | 日志 |
| --- | --- | --- |
| `vitest`（剥 ANSI 后读） | **36 files / 437 tests，rc=0** | `$B/gates2/vitest.txt` |
| `bundle:check` | esbuild **1,141 / 1,141** B、vite **1,837 / 1,837** B、子路径 **39 / 39**，rc=0 | `$B/gates2/bundle.txt` |
| `pack:check --skip-registry`（默认腿，**未设** `ALLOW_DIRTY`） | **rc=0**，输出未打印 `ALLOW_DIRTY` 行 ⇒ 脏树闸门确在生效；`159 files, 735,275 B unpacked, 40 components, 68 runtime exports, 39 component subpaths, barrel 3,776 B of 243,688 B` | `$B/gates2/packclean.txt` |
| `verify:peer` | verdict **PASS** | `$B/gates2/peer.txt` |
| `tsc --noEmit` | rc=0 | `$B/gates2/typecheck.txt` |
| `dist` ↔ `src` | `styles.css` 与 `tokens.css` 两边 md5 逐位相同（见 R4.0）⇒ CI 步 `Generated tokens are in sync` 的等价性独立复现 | 本轮 `md5sum` |
| CI（我直接读公开 API，非引用他棒） | `49100899926`(`50106fa`)、`49101455482`(`d150bbc`=tag `gitHead`)、`49106033619`(`308aba8`)、`49106318155`(`d54e8f2`) 全 `status=completed` + `conclusion=success`；release run 两条腿各 **15 步全 success**（含 `Generated tokens are in sync` / `Test` / `Build` / `Tree-shaking budget` / `Package check` / `Peer contract`） | 本轮 API 读数 |

**缺口**：账本承诺的 `verify-inner-only` 闸门在 tip **不存在**——`ls scripts/` 只有 `check-package.mjs` / `check-tree-shaking.mjs` / `codemod.mjs` / `codemod.test.mjs` / `deprecations.mjs` / `gen-preset-tokens.mjs` / `props-census.mjs` / `token-census.mjs` / `verify-peer.mjs`，且 `grep -c inner-only package.json` = **0** ⇒ 判据 ① 的像素面在 CI 里**没有任何机检**，只有我这台仪器守过（全内-F2）。
另注：本轮未复测 npm registry 侧的 tarball 字节（上一轮的 `cmp` 逐字节相等结论沿用但**不记为本轮证据**）。

### R4.8 判据 ⑦——我自己的反向注入（6 条，全红，工作树零变更）

沙箱 `$B/sandbox/`（`node_modules` 走 junction，未 `npm install`）。基线复跑与仓库同计数（`36 files / 437 tests`，`$B/readings/_inj_baseline2.txt`）⇒ 红因可归到注入本身。每条红都点名失败断言（ANSI 剥离后读）：

| # | 注入 | 变红的断言（实测） | 失败计数 |
| --- | --- | --- | --- |
| I1 | `outline-offset: -2px` → `+2px` | `src/interactions.test.tsx > component interactions > keeps every focus band inside the element box` | 1 failed / 24 passed |
| I2 | 错误态带色改回 `danger` | `src/contrast.test.ts > semantic ink contrast (P0-5 gate) > keeps the invalid-state focus band off its own danger border and off its own fill` + 上条 inner-box 闸门 | 2 failed / 36 passed |
| I3 | 带色令牌身份改动 | `src/preset-tokens.test.ts > PRESET_TOKENS stays generated from tokens.css > re-parses tokens.css to the exact checked-in table (drift guard)` | 1 failed / 58 passed |
| I4 | 删掉一个载体选择器 | 上条 focus 闸门 + `src/style-scope.test.ts > host selector isolation (P0-2) > counts every host-painting segment in both stylesheets against the audited baseline` | 2 failed / 23 passed |
| I5 | textarea 退回 `outline` 简写 | `keeps divider lines, table focus and menu layering visible` + `keeps every focus band inside the element box` | 2 failed / 23 passed |
| I6 | 隐藏原生控件改为可见 | `keeps every focus band inside the element box` | 1 failed / 29 passed |

跑完 `git status --porcelain` = **0 行**，R4.0 表里 6 个文件 md5 逐位核回。
**同时暴露闸门形状**：I2/I5 的红都来自 `contrast.test.ts` / `interactions.test.tsx` 的**值面**断言，而 I3 的红来自 drift 守卫 ⇒ 「focus 闸门只钉令牌名」这一判断成立（值塌缩只有 `preset-tokens` + `contrast` 两处能接住，见全内-F7）。

### R4.9 判据 ⑧——账本精度与点名更正

| # | 账本原述（位置） | 我本轮实测 | 处置 |
| --- | --- | --- | --- |
| **M1** | §15 的 `vitest` 36 / **433**（13:42 快照） | tip 上 **36 files / 437 tests**（`$B/gates2/vitest.txt`） | 历史节不回改（版本自足），但 tip 的「当前门集读数」应为 437；§15.5 同类自计数每次追加后须重扫 |
| **M2** | §9.9 的 bundle 读数 **154,546 / 234,951** B | tip 实测 **154,813 / 235,302** B，预算 1,141 / 1,837 B 未动 | 属当时快照；引用者需知它已过期 |
| **M3** | `README.md:82`「a control that is invalid paints the band in `--so-color-danger`」（该行是一条 **1,450 字符**的长段落，同时含 `color-mix` 品牌辉光、「`outline-offset: -2px` / nothing paints outside its own box」、`--so-color-focus-on-accent` 例外组、`--so-focus-ring` 弃用、「add one unlayered `outline` rule」五件事——我以精确子串探针逐条命中确认，见 `$B/recheck-readme.mjs` 输出） | `dist/styles.css:119-121` 两条 invalid 路径带色均为 `var(--so-color-focus-on-accent)`；danger 只剩 1px 边框（`:427`/`:532`） | **已发布载荷内的文档失真** ⇒ 全内-F1 |
| **M4** | §15 记「`verify-inner-only` 为验收面闸门」 | tip 无 `scripts/verify-inner-only.mjs`、`package.json` 无该 script | 承诺未落地 ⇒ 全内-F2（判决按「不存在」计） |
| **M5** | §15.5 的 pack 对账 +16,354 B 未归因（G-12） | 我在 tip 逐项解出 **735,275 = 565,241（`dist/` 155 文件）+ 170,034（4 个根文件：`CHANGELOG.md` 111,616 + `README.md` 52,040 + `package.json` 5,294 + `LICENSE` 1,084）**，与 `pack:check` 报出的解包总量逐字节吻合（读数 `$B/readings/packfinal.json`，命令 `npm pack --dry-run --json`）；而 owner 用来相减的旧状态（`CHANGELOG.md` 84,766 B、`README.md` 51,475 B、`styles.css` 73,123 B、`tokens.css` 9,040 B）在 `git log --since=60.days` 的任何修订里都不存在（近 40 个修订内无该宽度的 `CHANGELOG.md`） | 记账/追溯债，**非产物回归** ⇒ 全内-F8；G-12 定级为后续债 |
| **M6** | 本节自己前文的三处引用（R4.4 表「`dist/styles.css:426`、`:531`」、R4.5 表「17 处全在 shadow / disabled 派生」、以及 `--so-color-focus` 的取值列举） | 复扫实测：danger 边框行 = **207/427/532**；17 处 `color-mix` 的赋值目标是 **8 类**（多出 `--so-focus-ring`、`--so-color-hover-overlay`、`--so-color-primary-light`）；带色令牌是 5 主题 × 2 个纯 hex 定义 | 本轮内自纠，已在原处改写并点名（`$B/recheck-readme.mjs`）；不影响任何判决，只影响可复核性 |
| — | §15.7 推送重试 / §15.5 计数 1,359 / +70 | 与本轮无关，`d54e8f2` 已自行更正 | 无需再动 |

### R4.10 判据 ⑨——G-1…G-12 分级（发布阻断 vs 后续债）

| G | 内容（账本原条） | 本轮实测后定级 |
| --- | --- | --- |
| G-1 | `ironcore:dark` 强调带填充侧 1.76/2.12 <3，表⑥ 上限 2.87 | **后续债**（我复核：算术不可达属实，min=2.15；WCAG 2.4.11 暴露但环可见、且判据 ① 无外部环） |
| G-2 | `nexus:light` 2.36（上限 2.85）、`daylight` 2.89=上限 | **后续债**（复核：达成值 2.69 / 2.89，上限同量级；`nexus:light` 可行域为空） |
| G-3 | `.so-switch` 胶囊左缘剖面取不到带色（只有三条边被像素证明） | **后续债**（本轮 `p2re` 剖面里 `switch-off` 双侧最差 1.18–1.27 仍为塌缩落点，第四条边仍靠声明推断） |
| G-4 | invalid 带色 == 控件 1px 边色（`border=1.00`） | **已关闭**（改为 `--so-color-focus-on-accent`；本轮带/框比 2.10–2.53 ⇒ 收口但未达 3:1，转 G-1/G-2 同族债） |
| G-5 | `.so-control__clear` 等带色 == 自身 focus 边色（1.02–1.33），但静止态边框是灰 ⇒ 与 G-4 不同级 | **后续债**（本轮 `inj-offset2`/剖面复核未变，量级一致） |
| G-6 | 库自有 `<span role=button>` 触发器无类名 ⇒ 吃 UA 盒外环 | **已关闭**（`dist/styles.css:107` 的 `.so-dropdown__trigger:focus-visible` 在载体组内，本轮 `now` 腿 `dd-trigger` 四元组 `2px/solid/-2px`、盒外 0 px）；宿主自写无类名节点仍需 README 逃生口 ⇒ 全内-F6 |
| G-7 | `@media (forced-colors: active)` 在 `src/**` 0 命中、未实测 | **后续债**（本轮仍未测；白高对比下 `outline-color` 被系统色替换，风险在宿主侧） |
| G-8 | 浮层类落点用复刻 markup（`ov-*`），未证与真实挂载等价 | **后续债**（本轮判据 ⑥ 的 `pack:check` / `bundle:check` 不涉及；复刻等价性仍未单独证明） |
| G-9 | `daylight:dark` 是 light-only 皮肤的映射 ⇒ 六腿实际 5 组独立读数 | **降级为文档口径**（我复核：`tokens.css` 里 `data-theme-mode="dark"` 对 daylight **0 段**，`README.md:36/43` 已声明 light-only ⇒ 「六模式」在令牌层是 5 个有效值，像素层仍各测一遍，无害；故不作缺陷） |
| G-10 | `createTheme({colors:{primary}})` 会连带改 `--so-color-focus` 但**不写** `--so-color-focus-on-accent` | **后续债（API 债）**，本轮 B/G 腿给出直接机理证据：行内 `--so-color-focus:#ff00aa` 后强调组 `color` 仍 `rgb(255,255,255)`，`src/theme-config.ts:156` 即断点 |
| G-11 | 实施棒未提交/未 push/未 publish | **已消解**（发布链已完成，`latest=0.3.0`、tag 在远程；仅 GitHub Release 仍待用户点击） |
| G-12 | pack 增量 +16,354 B 无法逐项复算 | **后续债**（更正 M5：当前总量已 100% 归因闭合，缺的只是「与一个 git 里从未存在过的状态的差」） |

⇒ **发布阻断：0 条**。

### R4.11 新缺陷（编号 全内-F\*）

| 编号 | 缺陷 | 证据 | 影响面 |
| --- | --- | --- | --- |
| **全内-F1** | `README.md:82` 断言 invalid 带色为 `--so-color-danger`，产物里实为 `--so-color-focus-on-accent` | `dist/styles.css:119-121`；`$B/readings/_p3.txt`（danger 命中 0/5，样张 `$B/shots/p3__now__*`） | **使用者会照文档去覆盖一个用不到的令牌**；且该句已随 0.3.0 发布（与 CHANGELOG 内 `:822-824`/`:930-931` 的现在时句同类） |
| **全内-F2** | 承诺的 `verify-inner-only` 像素闸门不存在 | `ls scripts/`（9 个脚本无该项）、`grep -c inner-only package.json` = 0 | 判据 ①（用户主判据）在 CI 无机检，回归只能靠人工像素复验 |
| **全内-F3** | README:82 的逃生口配方「add **one** unlayered `outline` rule」数量上不足 | `$B/readings/_p5.txt` C 腿：字面配方只改写 22 个 `.so-button*` 落点，其余 **45** 个载体（`so-control__clear`、`so-select__trigger`、`so-date-picker__day`、`so-segmented__option`、`so-alert__close` 等）仍需各自补规则 | 宿主按文档写一条规则会以为已全量接管 |
| **全内-F4** | 「未分层（`!important`）」之外的层组合未写进文档 | `$B/readings/_p5h.txt` H 腿：**分层 `!important` 压过未分层 `!important`**（16 落点变 `4px solid rgb(7,7,7)`） | 宿主与库同层名/用分层 `!important` 的边角下，README 的「beat every `@layer`」会被误读 |
| **全内-F5** | `dist/` 不入版本控制 ⇒ 仅凭 tag `v0.3.0` 无法复现发布载荷 | `.gitignore:2`；`git ls-files dist` 命中 0 | 事故复盘/取证需重跑 `npm run build`；构建不确定时无法比对 |
| **全内-F6** | 载体靠类名匹配，宿主自定义无类名可聚焦节点仍吃 UA 盒外环 | `$B/readings/_p5.txt` `A-none` 腿首落点 `button@noclass 1px/auto/0px rgb(238,238,238)`（playground chrome）；G-6 同类 | 与用户裁决 ① 的「所有情况」字面有张力；库侧只能靠文档给逃生口 |
| **全内-F7** | focus 闸门只钉令牌名，值面塌缩仅由 2 处断言接住 | 注入 I2（`contrast.test.ts`）与 I3（`preset-tokens.test.ts` drift 守卫）为唯一红源 | 若有人同时改 `contrast.test.ts` 阈值，值面证据可被静默抹掉 |
| **全内-F8** | G-12 的差值参照了一个 git 里从未存在的状态 | 更正 M5 的逐项解算 | 追溯噪声；不影响产物 |

### R4.12 判决

**有条件可发布**（三选一里的第二项）。**已发布的 `0.3.0` 载荷无需撤回**：用户主判据 ① 在库内全部载体上以「声明 + 计算 + 像素」三层成立（严格档盒外带色 0/67，且阳性对照能测到红）；6 个闸门全绿；产物与源同指纹；CI 两条腿 ×15 步全 success；G-1…G-12 无一条构成发布阻断。

**条件（0.4.0 收口前必须满足，逐条可验）**：
- **C1** 修 `README.md:82` 两处失真（invalid 带色句、逃生口「one rule」措辞），并按 M3 写明「错误态由 danger 边框 + `aria-invalid` + 文案承载，带色为 `--so-color-focus-on-accent`」；同时清掉 CHANGELOG 里被发布证伪的现在时句（`$B` 侧已有本轮样张支撑）。
- **C2** 落地 `scripts/verify-inner-only.mjs` 并接线到 CI（或正式删除该承诺），判据 ① 的像素面必须有可跑的红证；接线的验收 = 注入 I1 让 CI 变红。
- **C3** 强调态双侧对比：把 3 个 <3:1 的有效模式（`ironcore-dark` 2.15 / `nexus-light` 2.69 / `daylight` 2.89）与 `switch-off` / `cbx-*` 一族塌缩点（1.10–1.27）收口。本轮已证明「单色带」在这些位置**算术不可能**（可行域为空），所以 C3 只能靠**双停环 / 外描边 / 换填充**解决，而不是继续调色——请据此重新立项，别再用「换个带色」结案。
- **C4** 真机旧引擎（Chrome/Edge 99 · Safari 15.4 · Firefox 97）至少各跑一次焦点可见性；本轮只给产物依赖面证明。
- **C5** 决定 `dist/` 是否入库或改由 CI 产物留存（全内-F5），并为宿主无类名可聚焦节点写清逃生口径（全内-F6）。

### R4.13 取证异常披露（本轮，不作通过依据）

1. **静态宿主曾静默死亡，首轮读数作废重跑**：`$B/serve.mjs` 一度被写成行双份（`SyntaxError: Identifier 'createServer' has already been declared`），子进程以 `stdio:'ignore'` 启动 ⇒ 主脚本无感知；Chrome 落自己的 `neterror` 页，那页也有 3 个可 Tab 的 `blue-button`/`text-button`，外形合法。诊断见 `$B/diag2.mjs`（`links=''`、`bodyBg=rgb(255,255,255)`、`BODY.neterror`）。修复：重写 `serve.mjs` + 新增 `waitServe()`（连不上 5311 即抛 `SERVE-DEAD`）+ `PAGE-NOT-LOADED`/`PAGE-NOT-READY` 页面身份闸。**首轮 `p2b`/`p5` 读数全部作废，本节引用的一律是重跑后的。**
2. **剖面的 `o=0` 空洞（两版同源缺陷）**：`p2b`/`p2c` 的 `PROF` 刻意跳过 `o=0`（怕骑缝），于是带段结束在 `-1` 时「外侧邻」回退成带自身（`rout` 恒 1.00）、带段起始在 `+1` 时「内侧邻」同样回退（`rin` 恒 1.00）⇒ 直接读 `_p2b.txt`/`_p2c.txt` 的「双侧最差=1」是采样缺陷而非测量结果。未重跑浏览器，改由 `$B/p2re.mjs`（对 `_p2b.json`）与 `$B/p2cre.mjs`（对 `_p2c.json`）离线重算：邻域定义为「段起点之下最近的已采样 o」与「段终点之上最近的已采样 o」，跨过 `o=0` 空洞；**本节判据 ② 的像素数值一律取自 `_p2re.txt` / `_p2cre.txt`**。重算后与令牌层算术逐项吻合（差 ≤0.06），互为对照。
3. **`p2b`/`p2c` 的残影与覆盖洞**：`p2b` 的 focus/blur 只沉降 110/130 ms，短于库自身 `0.18s` 过渡 ⇒ 其「盒外 own>0」残值（`now/pg btn-primary` own=38、`cbx-indet` own=25）不作判据，本轮依据换成 700 ms 沉降的 `p1h` 与 `p2c`（`$B/p2c.mjs` = `p2b` 的两 light 模式补口，沉降改 700 ms，只跑 `now` 腿）。`p2c` 的 `ironcore-light/btn-primary` 仍有 own=38 / any=48（其余 27/28 落点 = 0），量级与 `p1h` 的骑缝档签名一致（1 device px），按 R4.2 第 3 条的口径归入「外接矩形角点半像素」，不计为外部环。另 `radio-unselected` 在 `p2c` 两模式都「未到达」（Tab 40 跳内未出现）⇒ 该落点仍未取得像素读数。
4. **并行 Chrome 争用**：`p5` 的 H 腿与并行的 `p3` 抢同一 Chrome 实例（9444），H 腿 `PAGE-NOT-READY` 且 url 指向 p3 页面 ⇒ 该腿作废，**单独重跑**（`$B/p5h.mjs`）后才有 R4.6 表里的 H 行。教训：同一 Chrome 端口的腿不得并发。
5. **`HITJS` 兄弟回退抢命中** ⇒ `dd-classless` 全腿未到达、`aria-invalid` 读在承载 `div`（属性在内层 `<input>`）上为 `null`：这两轴本轮**未验证**，不是通过。
6. **旧引擎真机 / registry tarball 字节 / A′ 原始外推的 0.1.0 基线像素**：本轮未复测，均记未验证（C4 与 R4.3 的对应句已点名）。

### R4.14 证据索引与复现

| 类别 | 路径 |
| --- | --- |
| 判据 ①（像素/阳性） | `$B/p1f.mjs`、`$B/p1h.mjs`（离线重算）、`$B/p1g.mjs`、`$B/p1j.mjs`；读数 `$B/readings/_p1f.txt`、`_p1h.txt`（72 行逐落点）、`_p1j.txt`；样张 `$B/shots/p1f__*` |
| 判据 ②（算术/像素/三腿） | `$B/p2arith3.mjs` → `$B/readings/_p2arith3.txt`；`$B/p2b.mjs` → `_p2b.{json,txt}`；`$B/p2re.mjs` → `_p2re.{json,txt}`；补测 `$B/p2c.mjs` → `_p2c.{json,txt}` + 样张 `$B/shots/p2c__*__{focus,blur}.png`；作废的两版：`$B/p2arith.mjs`（`Unexpected end of input`）、`$B/p2arith2.mjs`（块解析塌陷，读出的 `primary` 错位） |
| 判据 ③⑤ | `$B/p3.mjs` → `_p3.{json,txt}` + `$B/shots/p3__*`（204 张成对）；注入 CSS 副本 `$B/lib-inj/<腿>/{styles.css,tokens.css}`；`$B/p5.mjs` → `_p5.{json,txt}`；`$B/p5h.mjs` → `_p5h.{json,txt}` |
| 判据 ⑥ | `$B/gates2/{vitest,bundle,packclean,peer,typecheck}.txt` |
| 判据 ⑦ | `$B/sandbox/`、`$B/inj.sh`、`$B/readings/_inj_{baseline,baseline2,I1..I6}.txt` |
| 复核 / 自纠（M6 与账本精度） | `$B/recheck-p1h.mjs`（离线复算 `_p1h.txt`：严格档 own>0 = 0/67、`严格any>0` = 1 落点、`骑缝own>0` = 13 值域 25–190、`ctl-flip` 严格 own 5/5 >0）→ `$B/readings/_p1h-recheck.txt`；`$B/recheck-readme.mjs`（README 精确子串探针 + `dist/tokens.css` 的 17 处 `color-mix` 赋值目标普查 + `dist/styles.css` 的 27 条 `outline*` 声明引用面）→ `$B/readings/_readme-recheck.txt`；`$B/checklinks.mjs`（本节引用的 42 条证据路径存在性） |
| 宿主 / 工具链 | `$B/serve.mjs`（重写版）、`$B/lib.mjs`（`THRESH=12` / `PAD_CSS=8` / `DPR=2` / `READER` / `splitDiff` / `waitServe`）、`$B/cdp2.mjs`（自写 CDP，Chrome 9444 + profile `$B/chrome-profile`） |

```bash
# 判据 ①（阳性对照 + 严格档落点）
node /d/tmp/accept-b/p1f.mjs && node /d/tmp/accept-b/p1h.mjs
# 判据 ②（算术可行域 / 像素剖面 / 离线重算 / 补测两个 light 模式）
node /d/tmp/accept-b/p2arith3.mjs && node /d/tmp/accept-b/p2b.mjs && node /d/tmp/accept-b/p2re.mjs && node /d/tmp/accept-b/p2c.mjs
# 判据 ③⑤（同一 Chrome 端口，务必串行）
node /d/tmp/accept-b/p3.mjs && node /d/tmp/accept-b/p5.mjs && node /d/tmp/accept-b/p5h.mjs
# 判据 ⑥（闸门全跑，vitest 输出需剥 ANSI）
bash /d/tmp/accept-b/gates2.sh   # 逐条等价：npm run typecheck / npm test / npm run bundle:check / npm run pack:check -- --skip-registry / npm run verify:peer
# 判据 ⑦（沙箱注入，跑完自动 md5 核回工作树）
bash /d/tmp/accept-b/inj.sh
# 复核 / 自纠（M6）：离线复算 + 引用面普查 + 证据路径存在性（均不碰浏览器、不碰工作树）
node /d/tmp/accept-b/recheck-p1h.mjs > /d/tmp/accept-b/readings/_p1h-recheck.txt
node /d/tmp/accept-b/recheck-readme.mjs > /d/tmp/accept-b/readings/_readme-recheck.txt
node /d/tmp/accept-b/checklinks.mjs
```

**本节行区间自证（本轮最后一次写入后重算，不在正文任何其他地方重复声明计数）**：本节起于第 794 行，报告共 **1,058** 行 ⇒ 本节 = **794–1,058**；`git diff --numstat -- docs/test-report-0.3.0.md` = **265 增 / 0 删**（历史章节零改动，append-only 成立），`git status --porcelain` 仅此一个文件为 ` M`。
