# soforge-design 用户文档站规划（DOCSITE-PLAN）

- 规划日期：2026-12-13
- 站点定位：**给 soforge-design 的使用者看的文档站**（对标 Element Plus：每个组件一页，页里是「可复制的用法示例 + 参数／API 说明」）。仓库内的 `docs/RELEASE-GAPS.md`、`test-report*.md`、`API-ERGONOMICS-GAPS.md` 是施工台账，**不是**本站内容，本站也不链它们。
- 交付形态（用户已定）：本轮=只写规划；构建栈=自研 Vite 文档应用；正文语言=英文（中文后置）；站点外壳=用 soforge-design 自身组件搭。
- 基线：HEAD `a699876`（其 CI run `49070469363` 两条腿全绿），`package.json` version `0.2.1`，registry `latest = 0.2.0`。工作树存在并行会话的未提交改动，本文全部读数见附录 B。

## 目录

- §1 一个组件页长什么样（SoButton 成品样例 + SoTable 难点片段）
- §2 示例代码的编写规范
- §3 参数／API 说明表的规范
- §4 站点页面清单与导航
- §5 保证「抄了能跑、改了会红」的机制
- §6 工作量与分期
- §7 待你拍的决策点
- 附录 A 与发布链和 CI 的关系／附录 B 口径与复算／附录 C 风险与未核实／附录 D 与既有台账的映射

---

## 1. 一个组件页长什么样

用户打开组件页只做三件事：**看懂怎么起手 → 抄一段合用的示例 → 查某个 prop 的取值与默认**。页面结构就按这三步排，八段固定顺序（§4.2 给出各段的数据来源）。下面是一个可直接评审的成品样例。

### 1.1 SoButton 页（站点正文，英文）

> **SoButton**
> Triggers an action. Renders a real `<button>` (or set `type="submit"` inside a form), forwards refs, and is a11y-complete out of the box: `aria-busy` while loading, focus ring on `:focus-visible`, motion disabled under `prefers-reduced-motion`.
>
> `import { SoButton } from 'soforge-design';`
> On-demand: `import { SoButton } from 'soforge-design/components/button';`

**Examples**

*Variants* — four tones, one component. `secondary` is the default-looking surface button, `ghost` has no fill, `danger` is for destructive actions.

```tsx
import { SoButton, SoSpace } from 'soforge-design';

export function Variants() {
  return (
    <SoSpace>
      <SoButton variant="primary">Primary</SoButton>
      <SoButton variant="secondary">Secondary</SoButton>
      <SoButton variant="ghost">Ghost</SoButton>
      <SoButton variant="danger">Delete</SoButton>
    </SoSpace>
  );
}
```

*Sizes* — three values, library-wide. `sm` / `md` / `lg` are deliberately not accepted (see *Naming the library refuses*).

```tsx
import { SoButton, SoSpace } from 'soforge-design';

export function Sizes() {
  return (
    <SoSpace>
      <SoButton size="small">Small</SoButton>
      <SoButton>Default</SoButton>
      <SoButton size="large">Large</SoButton>
    </SoSpace>
  );
}
```

*Loading* — the button disables itself, swaps the leading icon for a spinner, and keeps its width so the layout does not jump. `onConfirm`-style async handlers belong to `SoModal` / `SoPopconfirm`; here you own the flag.

```tsx
import { useState } from 'react';
import { SoButton } from 'soforge-design';

export function Loading() {
  const [loading, setLoading] = useState(false);

  return (
    <SoButton
      loading={loading}
      onClick={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 1200);
      }}
    >
      {loading ? 'Saving…' : 'Save'}
    </SoButton>
  );
}
```

*Icons* — pass a node, not a name. Any icon library works; `icon` is shorthand for `leftIcon`.

```tsx
import { Plus } from 'lucide-react';
import { SoButton, SoSpace } from 'soforge-design';

export function Icons() {
  return (
    <SoSpace>
      <SoButton icon={<Plus size={16} />}>Add</SoButton>
      <SoButton variant="secondary" rightIcon={<Plus size={16} />}>
        Add
      </SoButton>
      <SoButton variant="ghost" icon={<Plus size={16} />} aria-label="Add item" />
    </SoSpace>
  );
}
```

*Block* — fills the container; the usual mobile primary action.

```tsx
import { SoButton } from 'soforge-design';

export function Block() {
  return <SoButton block>Continue</SoButton>;
}
```

*Style a part* — `classNames` / `styles` reach the three nodes without `!important` or a fork.

```tsx
import { SoButton } from 'soforge-design';

export function Parts() {
  return (
    <SoButton
      classNames={{ root: 'rounded-full', content: 'gap-2' }}
      styles={{ spinner: { color: 'currentColor' } }}
    >
      Rounded
    </SoButton>
  );
}
```

**API**

Props（完整表由 `gen-api` 生成，见 §3；下面是它的目标形态）

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'primary'` \| `'secondary'` \| `'ghost'` \| `'danger'` | `'primary'` | Visual tone. `danger` is not a color prop — it also drives the focus/pressed tint. |
| `size` | `'small'` \| `'default'` \| `'large'` | `'default'` | One size vocabulary for the whole library. |
| `loading` | `boolean` | `false` | Sets `aria-busy`, replaces the leading icon with a spinner, and disables the button. |
| `disabled` | `boolean` | `false` | Real `disabled` on the DOM node. `loading` implies it. |
| `block` | `boolean` | `false` | Width fills the parent. |
| `icon` | `ReactNode` | — | Leading icon. Used only when `leftIcon` is absent. |
| `leftIcon` | `ReactNode` | — | Leading icon (wins over `icon`). |
| `rightIcon` | `ReactNode` | — | Trailing icon. |
| `children` | `ReactNode` | — | Label. |
| `type` | `'button'` \| `'submit'` \| `'reset'` | `'button'` | Native attribute, kept transparent: pass `'submit'` inside a form. |
| `ref` / `rootRef` | `Ref<HTMLButtonElement>` | — | Both point at the `<button>`. `rootRef` exists so adapters can spread it across all controls. |
| `classNames` / `styles` | `Partial<Record<SoButtonPart, …>>` | — | Per-part overrides, see *Parts*. |
| `…HTMLButtonElement` | — | — | `onClick`, `id`, `data-*`, `aria-*` land on the `<button>`. Not expanded here on purpose. |

Parts（`SoButtonPart`，5 个有部件表的组件之一）

| Part | Node | Class on the node |
| --- | --- | --- |
| `root` | `<button>` | `.so-button` + `.so-button--{variant}` `--{size}` `--loading` `--block` |
| `content` | inner `<span>` | `.so-button__content` |
| `spinner` | loading `<span>` | `.so-spinner .so-button__spinner` |

**Naming the library refuses**（本库差异化段落，每个组件页都有，内容来自 `src/naming-vocabulary.test.tsx` 与 `scripts/deprecations.mjs`，不靠手写）

| You may expect | Instead | Why |
| --- | --- | --- |
| `size="md"` | `size="default"` | A second parallel vocabulary is worse than one; this is compile-enforced. |
| `type="text"` | `variant="ghost"` | `variant` is the only tone axis on this component. |
| `icon="plus"` (string) | `icon={<Plus />}` | Icons are nodes, so any icon library works; `SoIconProvider` covers the built-in decorations. |

**FAQ**

- *The button flickers when `loading` turns true.* The label changes width; keep the label stable or reserve width in `styles.content`.
- *Why is my button `disabled` when only `loading` is set?* Intentional: `disabled = disabled || loading`, so a double-submit is impossible without an extra flag.

> 上述 6 段示例已做取证（2026-12-13）：逐字抽出到仓库外 `D:/tmp/docsite-probe/samples/`，以 `paths` 把 `soforge-design` 指向 `dist/index.d.ts`，用仓库自带的 `tsc` 编译 → **rc=0**；反向注入把 `size="small"` 改成被拒绝的 `size="md"` → 恰好 1 条归属于该文件的报错，证明这道门是敏感的而不是空转。也就是说 §5 的「示例即 TS 源、`typecheck` 即闸门」在这批内容上已经真跑通一次。

### 1.2 难点片段：SoTable 的表该怎么呈现

`SoTable` 有 45 个 prop 成员，三类生成器处理不了的东西必须在页面正文里说清，这决定了 §3 的规范：

1. **二选一必填**（`RowsSource` 联合）不能画成两个可选行：

   | Prop | Type | Required | Description |
   | --- | --- | --- | --- |
   | `data` \| `dataSource` | `readonly T[]` | one of them | Rows. If you pass both, `data` wins and `dataSource` is never read — rows never concatenate. |

2. **嵌套配置对象**（`rowSelection` / `expandable`）单独开子表，因为用户查的是 `rowSelection.onChange` 的签名：

   | Path | Signature | Fires when |
   | --- | --- | --- |
   | `rowSelection.onChange` | `(keys: Key[], rows: T[]) => void` | selection changes — both keys and resolved rows arrive |
   | `expandable.expandedRowRender` | `(row: T) => ReactNode` | required when `expandable` is present |
   | `columns[].render` | `(value: unknown, row: T, index: number) => ReactNode` | — nested values belong here, `key`/`dataIndex` is a flat field name |

3. **两个易混 prop 要有一句话判据**：`emptyText`（一行文案，跟随 locale 的 `emptyData`）vs `emptyContent`（整块自定义空态）。同理 `sortKey` + `sortOrder` 是受控对，`onSortChange(key, order)` 的 `key` 就是列的 `key`／`dataIndex`。

4. `stickyHeader` + `maxHeight` 组合是「表头随滚动保持可见」的唯一写法，值得一段独立示例（不是 prop 表能传达的）。

### 1.3 这个样例怎么推广到 39 页

页面骨架恒定，各段数据来源都已有机器可取处，手写量集中在「何时不用」与 FAQ：

| 段 | SoButton | 其他组件的差异 | 数据来源 |
| --- | --- | --- | --- |
| 定位 + 何时不用 | 一句话 | 展示类组件重点写「与谁二选一」（`SoDescriptions` vs `SoTable`、`SoSpin` vs `SoSkeleton`、`SoAlert` vs `message`） | 手写 |
| 引入行 | barrel + 子路径 | 同 | `package.json` 的 39 条 `./components/*` |
| Examples | 6 段 | 浮层类必给「可关闭」示例；数据类必给受控/非受控对；`SoTable` 给排序 + 选择 + 展开 | 手写 `.tsx` |
| Props 表 | 13 行 | 最大 45 行（`SoTable`） | `gen-api` 生成 |
| Parts 表 | 3 个部件 | 只有 5 个组件有 `*Part`（`SoButton` `SoInput` `SoSelect` `SoTable` `SoModal`），其余给 class 名清单 | 类型 + `src/part-dom-census.test.tsx` |
| 回调/受控对照 | 无 | 值控件写 `onValueChange` 与 `onChange` 别名等价 | 类型 + README 词表 |
| 拒绝清单 | 3 行 | 同 | `naming-vocabulary.test.tsx` / `deprecations.mjs` |
| Known limitations + FAQ | 2 条 | 浮层写关闭语义（`SoModal` 的 Esc 只走 `onOpenChange`，`SoDrawer` 的 Esc 与遮罩都会跑 `onCancel` —— 现状如此，如实写） | 测试标题 + 台账 |

---

## 2. 示例代码的编写规范

「示例能不能抄」是文档站唯一真正重要的品质，判据全部可机检：

1. **一个示例一个文件**，是能被 `tsc` 编译的真组件：`docs-site/src/demos/SoButton/03-loading.tsx`。页面用 `?raw` 取它的文本、用 `import` 渲染它——**同一文件，不存在「文档写的」和「实际跑的」两份**。
2. **只 import `react` 与 `soforge-design`**（图标可用 `lucide-react`，因为 README 已把它列为内置依赖）。禁止 import 站点工具函数／共享 fixture：复制出去的代码必须自洽。示例数据写在文件里（`const rows = [...]`），不引 `demos/_data.ts`。
3. **不用 `…` 伪代码、不省略 provider**。需要 `ThemeProvider`/`MessageProvider` 的示例，由预览沙箱注入，并在页面底部「你复制的代码还需要」处给出那 3 行 wrapper（Q-5）。
4. **文件名前缀 `01-`、`02-` 决定页内段序**（不用字典序裸名：`10-` 会排在 `2-` 前面）。
5. **示例标题是用户任务名**（*Loading*、*Controlled selection*、*Custom empty state*），不是 prop 名。每段配 1–2 句「什么时候用它」，不复述代码。
6. 每段示例 **15–40 行**：短于 15 行说明不了形态，长于 40 行说明它该拆成两段。
7. 配额（39 页，页数口径见附录 B 第 1 条与 Q-1）：Tier 1 高频 8 页 × 6–8 段，Tier 2 中频 15 页 × 4–5 段，Tier 3 展示/反馈 16 页 × 2–3 段 ≈ **163 段**。

---

## 3. 参数／API 说明表的规范

列定义固定为 **Prop ｜ Type ｜ Required ｜ Default ｜ Description**（Element Plus 的列序，用户预期如此）。三条生成规则决定这张表可信不可信：

1. **数据源 = 已发布的 `dist/components/*.d.ts`**，不是 `src`。实测声明文件保留了 interface 体与成员级 `/** … */`，所以「说明」列直接从注释来。理由：文档必须描述发出去的那个东西，而不是仓库里正在变的源码。
2. **默认值只认函数体解构**（`size = 'default'`）。类型面上的 `?` 一律写 `—`，**绝不从注释文本里正则出「默认 xx」当事实**。取不到但确有默认（如 `type` 走 `'button'`、`emptyText` 走 `strings.emptyData`）时，由 `gen-api` 的旁表（`overrides/*.json`，人工维护、逐条可查）补，且必须能被源码解构位置反查。
3. **继承来的原生属性不展开**。`SoButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>` 折叠成一行「`onClick` / `data-*` / `aria-*` 透传到 `<button>`」。40 张 200 行的表不是详尽，是噪声。

补充规范：

- **回调单开一列语义**：`Fires when` 一句话，特别是「同一个名字在不同组件语义不同」的地方（`onOpenChange` 在浮层收 `boolean`，在 `SoMenu` 收 `string[]`）。
- **union 必填**（`data`/`dataSource`、`key`/`dataIndex`）合并成一行写「one of them」并给胜出规则（§1.2 第 1 条），别渲染成两行 `required: no`。
- **「拒绝清单」段自动来自** `src/naming-vocabulary.test.tsx` 的 `@ts-expect-error` 夹具与 `scripts/deprecations.mjs`，让「我们为什么不收 `sm/md/lg`」出现在 IDE 与文档两处，而不是只在 README。
- **注释缺失要在页面上可见**：`Description` 留空的行渲染成 `TODO`，并被 `docs:api:check` 计数——把文档债暴露成 UI，覆盖率才有意义（现状：514 个成员里 46 个带注释 ≈ 8.9%，其中 `SoTable` 45 个成员 0 注释）。
- **禁止手写 props 表**：任何手填的表早晚会与类型漂移且漂移不可机检。

---

## 4. 站点页面清单与导航

### 4.1 三块

- **指南（12 页，用户任务导向）**：Introduction／Installation & entry points／Quick start／Theming（三预设 + `createTheme` + 设置面板接线）／Theme configurator（**新**：三主题 × 明暗 × 单色驱动的实时配置器，是本站最可能被截图传播的一页）／Styling & cascade layers（`classNames`/`styles` 全表 + 与 Tailwind 共存 + 层序写反的坑）／Forms（`useSoField` + react-hook-form + zod 配方）／SSR & Next.js（含「首帧不写主题属性」这条现状限制）／Internationalization（`defineLocale` 回落中文是实测行为）／Accessibility／Migration & codemods（由 `scripts/deprecations.mjs` 生成）／FAQ & troubleshooting。
- **组件（39 页）**：分组沿用 README 的 5 类（Form／Navigation／Overlay／Data display／Layout & feedback），不再发明第六种分类。
- **资源（3 页）**：Design tokens 表（数据源 = `src/preset-tokens.ts`）／Icons 表（`SO_ICON_NAMES` 实测 23 个，可搜）／Playground。

### 4.2 每页八段固定顺序

见 §1 样例：定位与何时不用 → 引入行 → Examples → Props → Parts／DOM → 回调与受控 → 拒绝清单 → Limitations／FAQ／相关页。

---

## 5. 保证「抄了能跑、改了会红」的机制

| 机制 | 做法 | 它挡住什么 |
| --- | --- | --- |
| 示例单源 | `import code from './03-loading.tsx?raw'` + `import Demo from './03-loading.js'`，索引走 `import.meta.glob` | 文档文本与实际代码分家（MDX 围栏方案的根本缺陷，也是选型否掉 Docusaurus/Nextra/dumi 的实质理由） |
| 示例编译 | `docs-site/tsconfig.json`（照 `playground/tsconfig.json` 形态，`types: ["vite/client"]`）+ `npm run typecheck:docs` | 「示例里有个 prop 早就不存在了」——`tsc` 直接红 |
| API 表生成 | `scripts/gen-api.mjs` 解析 `dist/components/*.d.ts` → `docs-site/api/*.json`；CI 里 `gen-api && git diff --exit-code` 即漂移门（与 `gen:tokens` 同构） | 手写表与类型漂移 |
| 页面完整性 | `scripts/check-docs.mjs`：每个子路径有页／每页示例数达配额／页面顶部子路径确实在 `exports`／页集合 == `*.d.ts` 文件名集合 | 新增组件忘了写文档 |
| 配方对发布产物成立 | 站点 `recipes/*.tsx` 复制进 `verify-peer` 的临时消费者，对着 **packed `.d.ts`** 编译 | 见附录 C 的 C-5：今天 `verify-peer.mjs:306-360` 是**手抄** README 配方，改 README 不会让它变红 |
| 搜索与深链 | 构建期产 `search-index.json`（标题 + prop 名 + 示例标题），自写 ~60 行匹配；每个示例段有 `#sobutton-loading` 锚点 | 用户搜 `rowSelection` 应直达 `SoTable` 的那一行 |

站点外壳用库自己的组件搭（导航 `SoMenu`／移动抽屉 `SoDrawer`／主题切换 `SoSegmented`／搜索框 `SoInput`），并把全站依赖面限制在 10 个符号内、留一份 `shell.css` 最小排版作降级——库出 bug 时文档仍可读，同时站点成了持续运行的消费侧盲测。

---

## 6. 工作量与分期

内容是大头，站点是小头——排期按这个事实来。单价集中在 §2/§3，此处只汇总（口径同 `docs/API-ERGONOMICS-GAPS.md` 的估法，未逐页实测，见附录 C）。

| 阶段 | 产出 | 判据 | 估工 |
| --- | --- | --- | --- |
| **S0** 收口决策 | Q-1…Q-5 定稿 | 本文 §7 清空或写明推迟 | 0.5 人日 |
| **S1** 站点骨架 + 机制 | `docs-site/` 目录、两份配置、`?raw` 渲染器、`gen-api` 首版、`typecheck:docs`/`docs:build`/`docs:api:check` 接 CI | 空壳能 `npm run docs:dev`；每条新闸门有注入红证 | 2–3 人日 |
| **S2** 模板与两端 | 按 §1 做 `SoButton`（最简）与 `SoTable`（最难）+ Tier 1 其余 6 页；prop 注释到 ≥ 60% | 8 页齐八段、54 段示例进 tsc | 6–8 人日 |
| **S3** 铺满 39 页 + 壳 dogfood | Tier 2/3 剩余 31 页（109 段示例）+ 外壳换成库组件 + Theme configurator | 163 段全绿；站点首屏无非库皮肤 | 12–14 人日 |
| **S4** 上线完善 | 搜索索引、Pages 部署、迁移页自动生成、注释 ≥ 80% | 附录 A 的 DoD | 4–6 人日 |

合计 **约 25–32 人日**（不含库侧 API 改动）。可行收口点：**S0–S2 = 约 9–12 人日**即可拿到「机制 + 两端样板」，剩余 31 页是纯铺量，可切多轮并行（每轮 ≤ 8 组件，避免多轮抢同一文件）。

为什么建议排在 0.4.0 之前而不是像 `API-ERGONOMICS-GAPS` G1-11 那样留到 1.0.0：0.4.0 有 5 处受控名改名（`currentPage`→`value`、`activeKey`→`value`、`selectedKey`→`value`、`visible`→`open`、`title`→`label`、`direction`→`orientation`）。**改名前**建好 163 段全部进 `tsc` 的示例，等于给每次改名准备了一个可 grep、可 codemod、可编译验证的真实消费者——文档站因此是前置资产而非收尾装饰。

---

## 7. 待你拍的决策点

| 编号 | 决策 | 推荐 | 理由 |
| --- | --- | --- | --- |
| Q-1 | 组件页数量口径 | **39 页 = 每个 `./components/*` 子路径一页**（`SoRadio` 页含 `SoRadioGroup`，`SoIconProvider` 归 Icons 指南页） | 39 文件 == 39 子路径 == 39 个 `.d.ts` == `bundle:check` 断言的 39/39，可让 `check-docs.mjs` 直接断言「页集合 == 声明文件集合」。README 加一行把 39/40/41 三个数说清（`package.json:4` 用的是 40 个组件符号口径） |
| Q-2 | 示例里的文案语言 | **跟随 locale** | 实测 `defineLocale` 是 `{ ...zhCN, ...stripUndefined(strings) }`（`src/locale.tsx:264`），所以「partial locale 回落中文」是**现有行为**，i18n 页要写成事实而非待办 |
| Q-3 | 复制出去的代码要不要自带 provider | **沙箱注入 + 页尾给 3 行 wrapper** | 否则 163 段每段都要重复 `ThemeProvider`，示例被样板淹没 |
| Q-4 | 托管 | **GitHub Pages 先行**（已有 Actions 文化），域名等 0.3.0 发布定稿 | `vite.playground.config.ts` 现用 `base: './'`，Pages 项目站的 base 前缀需实测一次（附录 C） |
| Q-5 | 是否给「在线编辑」（StackBlitz/CodeSandbox） | **本轮不做** | 需要 registry 有稳定 `latest`（今天 0.2.1 从未发布、0.3.0 未发）；先靠「复制 + 本地 playground + 对 packed 产物编译」代偿 |

---

## 附录 A 与发布链和 CI 的关系

- **文档站不进发布产物**：`files: ["dist","CHANGELOG.md"]`，新增 `docs-site/**` 与 `docs/**` 都不入包；开工时显式跑一次 `npm pack --dry-run --json` 证明文件数与解包字节未变（这两个数只在发布提交上有意义，中间值不写进文档当长期事实）。
- **`.gitignore` 加 `dist-docs/`**（与现有 `dist-playground/` 同列）。
- **闸门接 CI 的独立 `docs` job（`node: 22` 单腿），不进 `prepublishOnly`**：`prepublishOnly` 的价值是快与必过，把站点构建挂到 publish 链上等于让文档失败阻塞发版。CI 接线的细节（每条闸门的红证要求、为什么不给 `docs` 开 Node 18 腿）与本轮施工项 DS-0…DS-4 见本文末「变更记录」旁注，S1 落地时一并写入 `.github/workflows/`。
- **开工前置（R-5）**：文档轮的起点必须是一个**已推送且有自己的全绿 run** 的提交。当前 `a699876` 已满足（两条腿 15 步全绿），但工作树仍有并行会话未提交改动（含 `src/styles/styles.css` 与 `README.md`），需先收口，否则任何「绿」都无法归因。
- **热点文件写者分工（R-4）**：`package.json`／`README.md`／`CHANGELOG.md` 是发布链热点，文档轮只在发布提交落地后动它们，且同轮单写者；`docs-site/**` 新目录由文档轮独占。
- **用户可见的 DoD**：①任意一段示例粘进临时消费者工程（对着 packed `.d.ts`）编译通过，抽验 ≥ 5 段跨 Tier；②39 页齐全且每页八段齐；③Props 表 100% 由 `gen-api` 产出，`TODO` 行数 ≤ 20%；④站点首屏三主题可切、明暗可切；⑤已知限制如实呈现（`SoModal` 与 `SoDrawer` 的 Esc 语义不一致、SSR 首帧无主题属性、存储键仍是 `spaceforge-react-ui-theme`、axe 与真机矩阵未取证），不美化。

## 附录 B 口径与复算表（2026-12-13 实测，脚本在 `D:/tmp/docsite-probe/`）

| 口径 | 实测值 | 复算方式 |
| --- | --- | --- |
| 组件源文件／子路径／声明文件 | **39 / 39 / 39** | `ls src/components/*.tsx \| wc -l`；`grep -c '"\./components/' package.json`；`ls dist/components/*.d.ts \| wc -l` |
| `^So[A-Z]` 值导出 | **41** | 附录脚本（正则汇总 `src/index.ts`，取 `as` 右侧）——比 40 多的两个是 `SoIconProvider`，少的一个是 `Radio`/`RadioGroup` 同文件 |
| 全部值导出／类型导出 | **68 / 146** | 同上（值导出与 `check-package.mjs` 的运行时契约口径一致） |
| prop 成员／带注释（声明文件面） | **514 / 46 = 8.9%** | 对 `dist/components/*.d.ts` 数缩进成员行与缩进 `/**` 块 |
| prop 成员／带注释（`src` 的 `*Props` 接口面） | **412 / 51 = 12.4%** | 只取名字以 `Props` 结尾的 interface 体，逐成员回看紧邻 `*/` |
| `*Part` 类型 | **5**（Button Input Select Table Modal） | 过滤 `Part$` |
| `SO_ICON_NAMES` | **23** | 动态 import `dist/icon-registry.js` |
| playground 覆盖 | **40 个去重 `<So*>`**，未用：`SoIconProvider` `SoRadio` | `main.tsx` 正则去重 |
| README | **572 行 / 26 标题 / 21 段围栏（11 `tsx` + 2 `ts`）** | `wc -l`（工作区与 `HEAD` 同值） |

**计数陷阱**：①行数一律 `wc -l`——JS 的 `split('\n').length` 会多 1，混用会造出凭空 +4 行的假漂移（本文第一版就中了这条，已改正）；②prop 分母有 514／412 两个合法口径，引用时必须同时给分子分母与来源侧，`781` 那个数是同一正则跑在 `.tsx` 上混入 JSX 对象字面量的噪声，**禁止引用**；③`docs/API-ERGONOMICS-GAPS.md` §2.8 与 G1-11 的「507／35 = 6.9%」已过期，同族口径今天读 514／46 = 8.9%，登记为待更正项（不静默改别人的台账）。

## 附录 C 风险与未核实

| 编号 | 项 | 处理 |
| --- | --- | --- |
| C-1 | 163 段示例 + 39 张表 = 文档腐烂面很大，一次改名全线红 | 正是 §6 的卖点：全线红 = 全线可验证。闸门见 §5 |
| C-2 | 站点 dogfood 会把库 bug 放大成全站不可读 | 全站只用 ≤10 个符号 + `shell.css` 降级；浮层类不进壳 |
| C-3 | 「163 段／39 页」是按档位估的配额，非逐页实测 | S2 结束用 `find docs-site/src/demos -name '*.tsx' \| wc -l` 重算并回填本文 |
| C-4 | Element Plus 各页的交互细节（搜索行为、沙箱策略、表列定义）按既有认知陈述，**未逐页抓取核实** | 若要据此定 UI，逐页核实并附 URL |
| C-5 | 现存缺陷（与站点无关但顺手查出）：`scripts/verify-peer.mjs:306-360` 把 README 的 RHF 配方**手抄**成 `src/rhf.tsx` 再编译，改 README 不会让探针变红 | §5 的 recipes 合流会顺手收敛成单源；不改也独立成立，登记给下一轮 |
| C-6 | GitHub Pages 的 `base` 前缀与绝对路径引用行为未实测 | 先出单页站验证再铺量 |
| C-7 | React 19 下站点外壳的实际渲染差异未测（peer 是 `>=18.2 <20`，devDeps 用 19） | 记为限制，或补一条 18 的 smoke 页 |

## 附录 D 与既有台账的映射

`docs/API-ERGONOMICS-GAPS.md` §2.8 的三条建议（从 `.d.ts` 生成 API 表／补表单与多语言示例页／README 加三段共存配方）分别在本文 §3／§4.1 的 Forms-i18n 页／§1.1 与 §4.1 落地；G1-11 本文整体是它的升级版，验收线「注释覆盖率 ≥ 80%」保留并拆成 60%→80% 两次锁；`docs/RELEASE-GAPS.md` §4 的「本轮不做项（文档站／API docgen）」由本文转为 S1–S4 分阶段施工项。
