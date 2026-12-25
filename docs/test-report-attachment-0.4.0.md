# SoAttachmentCard / SoChatComposer 附件排 —— 真浏览器几何验收报告（第 7 棒 · 只读轮）

> **入库注记（第 8 棒 / 0.4.0 发布轮所加，正文一字未改）**
> ① 本件记录的是几何验收当时（只读轮）的字节。那之后第 7 棒为修 DEF-1 / DEF-2 / DEF-3 又改了 `src/styles/styles.css`（`b1f39819bcaee284dd94ec4af1965cfb` → `26094f21f29cbf9a21688d9ca3003cc6`，4258 → 4281 行）与 `src/attachment-card.test.tsx`（`ccd44417ce4a524a5e78651815a3fac3` → `15e14e6ec40718fe235339b58ae4a35a`，216 → 242 行）：本件里「本轮一律未修改」的口径与 DEF-1/DEF-2 的侵入读数都是**改前态**，落码后的对照见 `docs/CHAT-COMPOSER-PLAN.md §11-11`。
> ② 52 张截图、12 个取证件脚本与 11 个 `.jsonl` 台账仍在仓外（`D:/tmp/so-chat/r4/geom/`、`D:/tmp/so-chat/r5/`），**不随仓入库**。本件入库是为了让读数可被引用，不等于这些数字能在 clone 出来的仓里复跑。
> ③ 下表「驱动」一行的浏览器路径原写成本机用户目录下的绝对路径，已改成不指向个人目录的写法；除此之外本件与仓外原件逐字节同源。

## 0. 对象与结论

| 项 | 值 |
| --- | --- |
| 仓库 | `D:/code/github/soforge-design`，branch `main`，HEAD `df6c17f`，`package.json` version `0.3.1` |
| 被测态 | 脏工作树（相对 HEAD：23 个 `M` + 7 个 `??`，与本轮开工时逐项一致）；`src/attachment-card.test.tsx`、`src/components/SoAttachmentCard.tsx`、`src/components/SoWorktable.tsx`、`src/worktable.test.tsx` 仍是未跟踪文件 |
| 验收入口 | `npm run dev` → `http://localhost:5177/`（playground，IPv6 绑定；5176 被占） |
| 驱动 | playwright-core 1.66.1 + Chromium 1248（`%LOCALAPPDATA%/ms-playwright/chromium-1248/chrome-win64/chrome.exe`） |
| 判据结果 | **A PASS · B PASS · C PASS · D PASS · E PASS（两条媒体腿都真测）· F PASS · G PASS · H PASS（6 档里 5 档可达，daylight-dark 记 BLOCKED）· I PASS** |
| 新缺陷 | 9 条登记（1 中、1 低-中、2 低、3 信息、2 观察），**本轮一律未修改** |
| 我的探针缺陷 | 6 条自查更正（§7），其中 3 条会造"假绿"，已换原语重测 |
| 本轮落盘 | 全部在仓外：`D:/tmp/so-chat/r4/geom/`（脚本 12 个 `.cjs`、台账 11 个 `.jsonl`、`fix/` 5 张 PNG、`shots/` 52 张 PNG、本报告）。**仓内文件零改动**，见 §1 |

> 报告位置说明：我的 SOP 默认写 `docs/test-report.md`（仓内），但本轮工单是「**只读轮：不得修改仓内任何文件**」。两条指令冲突时以工单为准 ⇒ 报告落在仓外 `D:/tmp/so-chat/r4/geom/REPORT.md`，**仓内 `docs/test-report.md` 本轮不存在、也未被我创建**。若要入库，请授权下一轮。

---

## 1. 收口自证：本轮没有改仓内任何文件

§1 事实表在开工时与收工时各读一次，逐字节同值（Node 读盘算 md5，MSYS 工具不参与）：

| 路径 | md5（开工＝收工） | bytes | 行数 |
| --- | --- | --- | --- |
| `src/styles/styles.css` | `b1f39819bcaee284dd94ec4af1965cfb` | 94,462 | 4,258 |
| `src/components/SoAttachmentCard.tsx` | `e18cba14ef2bd8d49aabdb80c13201de` | 9,342 | 219 |
| `src/components/SoChatComposer.tsx` | `6ec4fcba90fcd42d85907e0b9acbaa96` | 22,725 | 606 |
| `src/attachment-card.test.tsx` | `ccd44417ce4a524a5e78651815a3fac3` | 11,858 | 216 |
| `README.md` | `199dc21fe037982df0223c1c2fff979e` | 68,136 | 701 |
| `CHANGELOG.md` | `23c3e44079b5d4f6c09cd756a3bc1a6e` | 135,738 | 1,753 |
| `playground/src/main.tsx` | `d6d3da9ec9c600cf0574424912848c68` | 39,777 | 918 |
| 受保面 `src/components/SoWorktable.tsx` | `117e80eaa4e1d58e6166b1f83574e5ac` | 17,904 | 382 |
| 受保面 `src/worktable.test.tsx` | `e4c73c86f31a37878e82ba1d0be09a26` | 47,456 | 1,036 |
| 受保面 `src/styles/tokens.css` | `abc8d8a53607fef2d42b08ca819436b2` | 9,953 | 221 |

`DIFF_ROWS=0`（10/10 MATCH，md5/bytes/行数三项齐等）。行数口径 = 换行符数（`split('\n').length-1`，CRLF 文件同值）。

工作树状态：`git status --porcelain` 共 30 行 = **23 `M` + 7 `??`**，与开工计数一致；`M` 清单与工单一致（含外来 hunk 面 `src/components/SoPagination.tsx`、`src/display.test.tsx`、`src/root-ref.test.tsx` —— 我未触碰，也未提交任何东西，本轮无 `git add`/`commit`）。

**注入事件登记**：本轮工具回显中出现过伪装成系统提示的文本（一次 `Write` 结果尾部夹带"prompt injection"样式告警；另有此前各轮记载的伪造编辑结果/退出码）。我的动作未因它改变；被点名的那次我用自读复核了实物（`leg6b-404.cjs` = 2,967 B / 48 行 / 关键锚点在位），随后该脚本 rc=0 正常产出台账。

---

## 2. 前置：库的盒子口径（工单要求先确立，再谈两口径）

对照件 `box-sizing:border-box; width:100px; height:100px; border:2px solid; padding:5px` 在同一页面实测：
`getBoundingClientRect()` = 100×100；`getComputedStyle().width/height` = **"100px"**；`clientWidth` = **96**。

⇒ 本引擎在 `border-box` 下，**`getComputedStyle().width` 返回的是边框盒（＝声明值），不是内容盒**；工单假设的「两口径差 `2×--so-border-width-control`」不成立——`rect` 与 `computed` 恒等，真正差 `2×border` 的是第三种口径 `clientWidth`。三种读法在本报告全程并列：

1. **rect**（`getBoundingClientRect()`，边框盒）；
2. **computed**（`getComputedStyle().width/height`，此库下＝同值）；
3. **client**（`clientWidth/Height`，内容盒）＝ rect − 2×`--so-border-width-control`（卡无 padding）。

`box-sizing: border-box` 的生效面 = `styles.css:29-33` 的 `html[data-so-theme] *, *::before, *::after`；每张卡的 `computed boxSizing` 都读到 `border-box`（六档皮肤 × 三种卡尺 = 18 个读数全部一致）。

---

## 3. 逐条判据

### A 默认方形 = 64×64 —— **PASS**

| 用例 | rect | computed | client | 根节点 `style` | `--so-attachment-card-w/h` |
| --- | --- | --- | --- | --- | --- |
| A1 不传任何 prop（fixture） | 64×64 | 64px×64px | 60×60（ironcore 2px 边框） | **null（不下属性）** | 未设（读回 `""`） |
| A2 显式 `mediaSize={undefined}` | 64×64 | 64px×64px | 60×60 | null | 未设 |
| H 各皮肤默认卡（leg4，6 档 × 3 卡尺） | 64×64 | 64px×64px | 60×60（ironcore）/ 62×62（nexus、daylight） | null | 未设 |
| **实时入口**：playground 点 📎 上传 3 个文件 | 3 张均 64×64 | — | img client 62×62 | **null** | 未设 |

算式：`client = 64 − 2×2 = 60`（ironcore，`--so-border-width-control: 2px`）；`client = 64 − 2×1 = 62`（nexus/daylight `1px`）。默认值来自样式表兜底 `width: var(--so-attachment-card-w, 64px)`（`styles.css:3756-3771` 面），**不是** JS 写的内联——这一点由「根节点 `getAttribute('style') === null` 而盒仍是 64」在浏览器里直接证实。
截图：`shots/I-live-composer-row-after-upload.png`、`shots/H-*.png`。

### B 传参通道 —— **PASS**

| 用例 | `mediaSize` | rect | 根节点 `style` 实文 | 读回的 `varW/varH` | client |
| --- | --- | --- | --- | --- | --- |
| B1 | `88` | 88×88 | `--so-attachment-card-w: 88px; --so-attachment-card-h: 88px;` | 88px / 88px | 84×84 |
| B2 | `[120,64]` | 120×64 | `…-w: 120px; …-h: 64px;` | 120px / 64px | 116×60 |
| B3 | `40` | 40×40 | `…-w: 40px; …-h: 40px;` | 40px / 40px | 36×36 |
| B4 | `[88,88]` | 88×88 | 同 B1 | 88px / 88px | 84×84 |

单值在这里展开成等边、成对值原样写入，两条通道共用同一对自定义属性（与 `mediaBox()` `SoAttachmentCard.tsx:74-83` 的声明一致）；根节点 `style` 的读值与几何结果互相印证（自定义属性生效 = 盒等于声明值）。
截图：`shots/H-*.png`（同屏含 64 默认、88 单值、120×64 成对三张卡）。

### C composer 透传 —— **PASS**（含归属判定）

内置排 = `.so-chat-composer__attachments`，卡为 `role="listitem"`。

| 用例 | 传参 | 结果 |
| --- | --- | --- |
| C1 | 只给 `attachments`（3 项） | 3 张内置卡 **64×64**，`styleAttr: null` |
| C2 | `attachmentSize={88}` | 3 张 **88×88**，带 `--so-attachment-card-w/h: 88px` |
| C3 | `attachmentSize={[120,64]}` | 3 张 **120×64**，带 120px/64px |
| C4 | `attachmentSize={88}` **且** `renderAttachment` | **0 张卡 / 3 个 `span.fx-chip`（40×16，无自定义属性）** |
| C5 | 只给 `renderAttachment` | 同上（3 个 chip） |
| C6 | `attachmentSize={0}` | 3 张回到 **64×64**，`styleAttr: null` |
| C7 | `attachmentSize={'88'}` | 3 张 **64×64**（非法形制由卡侧 `mediaBox()` 拒，composer 侧不拦） |
| C8 | `preview` 子节点 + `attachmentSize={88}` | 卡 **88×88**（`hasImg: false` ⇒ children 替换媒体区），尺寸通道仍生效 |
| C9 | `preview` 子节点，不给尺寸 | 卡 **64×64** |

**归属判定（工单点名要报）**：给了 `renderAttachment` 时 `attachmentSize` 完全不起作用——`SoChatComposer.tsx:533-566` 的分支是 `renderAttachment ? <Fragment>{renderAttachment(a)}</Fragment> : <SoAttachmentCard mediaSize={attachmentSize} …>`，尺寸参数只喂内置卡。此时**盒子归消费者的渲染器**（我给的 chip 是 `span`、40×16，未被注入任何 `--so-attachment-card-*`）。
另：playground 演示区自身（非 fixture）同时给出 64×64（无 `style`）与 88×88（带 vars，uploading 态）两种卡 —— 两条通道在真实页面都有出口。
截图：`shots/C-C1..C9.png`、`shots/C-live-uploaded-3.png`。

### D 非法值回落 —— **PASS**（浏览器实物，不是读码）

16 个用例，其中 12 种非法形制：`0 / -8 / NaN / Infinity / [1] / [2,3,4] / [] / [0,64] / [NaN,64] / '88' / null / true`。

每一例的实测：**根节点不下自定义属性**（`varW/varH` 读回空串）、`getBoundingClientRect()` = **64×64**、`computed` = 64px×64px、`flex: 0 0 auto` 不变。`mediaBox()` 的「非法＝按未传处理、不夹取、不告警」在浏览器里成立；控制台亦无新增告警（`errors` 台账只有 §4 那条 favicon 404）。

两条需要精确措辞的 nuance（不是缺陷，登记以免下轮被误读）：

* **D13/D15**：当消费者**自己**给了 `style` 时，根节点会带 `style`（内容为消费者的声明），但组件仍不追加那两个自定义属性。所以"未传/非法 ⇒ 根节点没有 `style` 属性"只在消费者没给 `style` 时成立；成立的那句是"⇒ 不下 `--so-attachment-card-*`"。
* **D14**：合法尺寸 + 消费者 `style` ⇒ 合并顺序为 `[...rest.style, ...vars]`（`SoAttachmentCard.tsx:136-143`），实测落盘串为 `color: rgb(1, 2, 3); padding-top: 3px; --so-attachment-card-w: 88px; --so-attachment-card-h: 88px;` ⇒ 消费者的其它键都不被覆盖（README 的说法成立），但**同名自定义属性由组件胜出**。
* **D16**：消费者 class（`.fx-override{width:30px;height:30px}`，页面样式表排在应用 CSS 之后）压过默认 ⇒ 实测 30×30。这是"默认不写内联所以可被压过"的正证；但要注明它是**同特异性靠样式顺序**赢的，不是必然。

### E ✕ 触控带 —— **PASS**（两条媒体腿都真测；新缺陷见 DEF-1/2）

`@media (pointer: coarse), (max-width: 640px)`（`styles.css:4064`）的两条腿分别实测：

| 上下文 | `matchMedia` | `::before` | 带盒 | 卡盒 | 带越出卡 |
| --- | --- | --- | --- | --- | --- |
| 桌面 1280，pointer:fine | coarse false / narrow false | `content: none; position: static; width: auto` | **无带**，命中面 = 按钮 20×20 | 64×64 | 按钮越出 4px（右/上） |
| 620 宽（`(max-width: 640px)` 腿） | coarse false / **narrow true** | `''; absolute; 44px×44px; inset:-14px` | 44×44 | 64×64 | 16px |
| **1280 宽 + `hasTouch:true`（真 `(pointer: coarse)` 腿）** | **coarse true**, `maxTouchPoints 1`, `:hover` false | `''; absolute; 44px×44px; inset:-14px` | **44×44** | 64×64 | **16px**（`bandBeyondCard.right/top = 16`） |

**44 的算式**（与 `styles.css:4175-4178` 的注释自证一致）：按钮 20px 边盒 − 2×2px 边框 = 16px 填充盒（伪元素包含块）；`inset:-14px` ⇒ 16 + 28 = **44**；若按 `-12px` 只得 40——工单里说的"64×64 卡上仍 44×44"成立，且与卡尺无关（88 卡的带同为 44×44）。

**字形中心 ±16/±21/±23 三方分流**（`elementFromPoint`，coarse 真腿；带盒 = [76,120]×[24,68]，中心 (98,46)）：

| 点 | 命中 | 点 | 命中 |
| --- | --- | --- | --- |
| x−16 / x+16 | **REMOVE** | y−16 / y+16 | REMOVE（表内 diag） |
| x−21 / x+21 | **REMOVE** | y−21 | REMOVE |
| x−22（带左边界） | REMOVE（含边） | y−22（带上边界） | REMOVE（含边） |
| x+22（带右边界） | 非 REMOVE（`header`，穿过带） | y+22（带下边界） | 非 REMOVE（`img`） |
| x−23 / x+23 | **非 REMOVE**（`img` / 页面元素） | y−23 / y+23 | 非 REMOVE（`strong` / `img`） |

⇒ 44×44 由命中面独立证实（不只是 computed 值）；±22 的"左右不对称"是 Chrome 命中矩形的**左/上含边、右/下不含**（半开区间），不是实现的不对称。

**带越出卡 16px 的算式**（与 `bandBeyondCard.right/top = 16` 一致）：按钮边盒顶 = 卡边框盒顶 − 4（= `top: -6px` 相对填充盒 −6 + 边框 2）；伪元素包含块是按钮的填充盒（顶 = 按钮顶 + 2）；带顶 = 按钮顶 + 2 − 14 = 卡顶 − 16。同理带右边 = 卡右 + 16。

**「既不出可视区、也不压图」两条分别判**：

* 不出可视区 = **成立**：`inViewport: true`；祖先链裁切面 `clippers: []`（无 `overflow: hidden/auto/scroll` 的祖先），composer `overflow: visible` ⇒ ✕ 与 44 带都被绘制、都可点。
* 不压图 = **不成立（登记 DEF-1/DEF-2）**：见下表，且点击真的执行删除。

| 上下文 | 命中面 ∩ 媒体盒（60×60 内容盒） | 采样网格（30×30 @2px 格心） | 占比（算式） |
| --- | --- | --- | --- |
| 桌面 fine（无带，只有 20×20 按钮，`opacity: 0`） | **14×14 = 196 px²**（按钮 [72,92]×[20,40] ∩ 媒体 [26,86]×[26,86]） | 46 / 900 | 几何 **5.4%**（196/3600）／采样 **5.1%**（46/900，采样点在格心、少计一列边界） |
| coarse / 620（44×44 带） | **26×26 = 676 px²**（带 = 按钮中心 (82,30) ± 22 ⇒ [60,104]×[8,52]；∩ 媒体 [26,86]×[26,86] = [60,86]×[26,52]） | **169 / 900** | **18.8%**（676/3600 = 18.78%，与逐格采样同值） |

真实点击验证：在媒体盒右上角该重叠区的点上派发 click，两上下文回调都只得到 `["remove"]`（不是 `preview`）——重叠不是纸面推断。
另：fine 桌面默认态 ✕ 的 `opacity: 0` 但 `pointer-events: auto` ⇒ **不可见却可点**（DEF-2）。
截图：`shots/E-coarse-64.png`、`E-coarse-88.png`、`E-coarse-composer-6cards.png`、`E-desktop-fine-card.png`、`E-narrow-620-card.png`、`E-wide-coarse-emulated-card.png`。

### F 排不挤扁 —— **PASS**（溢出形态如实登记）

被验面：卡 `flex: 0 0 auto`、`min-width: auto`；行 `.so-chat-composer__attachments{display:flex; flex-wrap:wrap; gap:8px; overflow:visible}`。

6 张卡 × 3 种卡尺 × 2 种宿主宽（fixture composer，12 组）——**逐张读数都等于卡尺本身，无一被压**：

| 宿主内容宽 | 默认 64 | 88 | [120,64] |
| --- | --- | --- | --- |
| 320 | 4+2 行，6×`64x64` | 3+3 行，6×`88x88` | 2+2+2 行，6×`120x64` |
| 200 | 2+2+2 行，6×`64x64` | 6 行 ×1，6×`88x88` | 6 行 ×1，6×`120x64` |

⇒ 「`flex: 0 0 auto` 真的不收缩」成立，代价是**换行**（composer 高度随附件数增长），不是挤压。

溢出/裁切三种被给定的形态（宿主 424 宽，6 张 64 卡 + 5×8 gap = 需要 424）：

1. 内置行（`wrap`）：`clientWidth 424`；`scrollWidth` = **428**（fine，✕ 越出 4）／ **440**（coarse，带越出 16）⇒ 溢出恒为 0，`scrollWidth > clientWidth` 的 4/16px 由 ✕ 与其触控带造成（见 DEF-4）。无滚动条、无裁切。
2. 强制 `nowrap` + `overflow: visible`（200 容器）：卡仍 64，最后一张右沿 449，越出容器右沿 224 ⇒ **外溢 225px 且仍被绘制**（`scrollWidth 428/440`，`clientWidth 198`）。
3. 强制 `nowrap` + `overflow: hidden`（200 容器）：卡仍 64，被裁（`scrollWidth 388 > clientWidth 198`，`scrollHeight === clientHeight === 64`）⇒ **裁切，无滚动条**。
4. 实时入口：playground 上传 3 个文件 ⇒ 行 `700.5×64`，3 张 64×64 未挤（`styleAttr: null`）。

截图：`shots/F-<ctx>-{built-in-row6,nowrap6,composer-row6}.png`（9 张）、`shots/F-<ctx>-composer200-{default,88,-120-64-}.png`（6 张）、`shots/I-live-composer-row-after-upload.png`。

### G cover 真裁切 —— **PASS**（像素级判别）

被验面：`.so-attachment-card__img{width:100%;height:100%;object-fit:cover}`（`styles.css:3777-3796`）；`__media{overflow:hidden}`。

夹具是自写的三段纯色条 PNG（R|G|B 各占 1/3），因此"带边界落在哪个像素"可以先算再看：

| 例 | 源 natural | 媒体 client | cover 预测边界（算式） | fill（拉伸）预测 | **实测边界** | 判 |
| --- | --- | --- | --- | --- | --- | --- |
| P1 竖条 120×80 → 64 卡 | 120×80（`natRatio 1.5` ≠ 盒比 1） | 60×60 | scale = max(60/120, 60/80) = **0.75**；可见源宽 60/0.75 = 80 ⇒ 裁两侧各 20；边界 = 2+(40−20)×0.75 = **17**、2+(80−20)×0.75 = **47** | 22 / 42 | R→G 在 16→17；G→B 在 46→47 | **cover** |
| P2 横条 40×100 → 64 卡 | 40×100（比 0.4） | 60×60 | scale = max(1.5, 0.6) = **1.5**；可见源高 40 ⇒ 上下各裁 30；边界 = 2+(33.3−30)×1.5 = **7**、2+(66.7−30)×1.5 = **57** | 22 / 42 | R→G 7→8；G→B 57→58 | **cover** |
| P3 横条 120×80 → 64 卡 | 120×80 | 60×60 | scale 0.75 ⇒ 垂直方向恰好吃满，边界 22 / 42 | 22 / 42 | 22、42→43 | **该例不具判别力**（两模型同值），只作对照 |
| P4 竖条 120×80 → [40,100] 卡 | 120×80 | 36×96 | scale = max(36/120, 96/80) = **1.2**；可见源宽 36/1.2 = 30（只占源宽 25%，全落在中段绿条） | 14 / 26 | x∈[2,38] **整幅绿**，无红无蓝 | **cover**（裁掉 75% 宽度） |

* 拉伸（`fill`）被否证：P1/P2 的实测边界与 cover 算式逐像素吻合，而 fill 预测的 22/42 在数据里没有对应跳变。
* 信箱留白被否证：媒体盒 `backgroundColor: rgba(0,0,0,0)`，扫描带内每个采样点都是图像色（无卡底/无留白色）。
* `object-fit` 的 computed 值在六档皮肤 × 三种卡尺上都是 `cover`，`object-position` = `50% 50%`（居中裁切，与算式里的 offset 一致）。
* 等比对照：64×64 源进 60×60 盒（`natRatio == boxRatio == 1`）无裁切方向差。

截图：`shots/G-card-P1..P4.png`（放大裁切边缘）、`shots/G-<ctx>-exact-fit.png`。

### H 六档皮肤 —— **PASS（5 档可达）／daylight-dark BLOCKED**

| 皮肤（实测 `data-so-theme`/`data-theme-style`/`data-theme-mode`） | `--so-border-width-control` | `--so-radius-card` | 默认卡 rect / client | 88 卡 | 120×64 卡 |
| --- | --- | --- | --- | --- | --- |
| ironcore-dark | 2px | **6px** | 64×64 / 60×60 | 88×88 / 84×84 | 120×64 / 116×60 |
| ironcore-light | 2px | 6px | 同上 | 同上 | 同上 |
| nexus-dark | 1px | **10px** | 64×64 / 62×62 | 88×88 / 86×86 | 120×64 / 118×62 |
| nexus-light | 1px | 10px | 同上 | 同上 | 同上 |
| daylight-light | 1px | 10px | 同上 | 同上 | 同上 |
| daylight-**dark** | — | — | **不可达**：`.playground__mode` 按钮 `disabled = true`，点击后属性仍是 `daylight-light` | — | — |

* 三种卡尺在每档皮肤里的盒都等于卡尺（`rect` 与 `computed` 同值，`client` 按 §2 算式随边框宽变化）⇒ 默认方形不是"只在 ironcore 成立"。
* 每档都拍了默认卡 + 88 + 120×64 同屏一张（共 6 张，`shots/H-<style>-<mode>.png`，其中 `H-daylight-dark.png` 与 `H-daylight-light.png` 字节同尺寸＝同一状态，如实登记）。
* **`--so-radius-card` 在 64 方盒上的读数**（只报数，判断归你）：ironcore 6px、nexus/daylight **10px**；`border-top-left-radius` 与 `border-bottom-right-radius` 同值；圆角继承到 `__media`（`radius: 6px` / `10px`，`overflow: hidden`）。你给的对照量是 mock 单元 93×92、拐点 ≈ 9px ⇒ 64 方盒上的 10px 相对占比为 10/64 = 15.6%，mock 上是 9/92 ≈ 9.8%。
* 卡片自身的 CSSOM 颜色随皮肤变化（默认卡的 `backgroundColor` / `borderTopColor`）：ironcore-dark `rgb(90,86,78)` / `rgb(68,64,64)`、ironcore-light `rgb(215,220,225)` / `rgb(188,197,204)`、nexus-dark `rgb(85,85,136)` / `rgb(42,42,85)`、nexus-light `rgb(220,228,240)` / `rgb(201,211,229)`、daylight-light `rgb(231,237,244)` / `rgb(216,225,235)`。✕ 的底色 = `--so-color-bg-popover` 落值（`rgb(48,48,48)` / `rgb(255,255,255)` / `rgb(22,22,42)` / `rgb(255,255,255)` / `rgb(255,255,255)`），字形色 = 该档 `--so-color-text-secondary`（同 §3-I-2 的五组值）。
* ✕ 尺寸不随皮肤、也不随卡尺变化：六档 × 三卡尺都是 20×20（DEF-5）。
* 每档另有一张真实 composer（多行 + 附件 + 模式选择 + 发送）截图在 `shots/I-live-composer-row-after-*.png`（默认皮肤）。

### I 回归项 —— **PASS**（五套可达皮肤逐一测，CSSOM 前景色）

1. **高危档选中行仍是 danger 红**：把 tier 选到 danger 档（`aria-checked="true"`，class `so-dropdown__item so-dropdown__item--danger`）后重开面板，逐档读 `getComputedStyle().color`：

| 皮肤 | 行 itemColor | labelColor | checkColor | icon stroke | token `--so-color-danger` | 等值 |
| --- | --- | --- | --- | --- | --- | --- |
| ironcore-dark | rgb(255,143,143) | 同 | 同 | 同 | rgb(255,143,143) | ✓ |
| ironcore-light | rgb(153,27,27) | 同 | 同 | 同 | rgb(153,27,27) | ✓ |
| nexus-dark | rgb(248,113,113) | 同 | 同 | 同 | rgb(248,113,113) | ✓ |
| nexus-light | rgb(153,27,27) | 同 | 同 | 同 | rgb(153,27,27) | ✓ |
| daylight-light | rgb(153,27,27) | 同 | 同 | 同 | rgb(153,27,27) | ✓ |

   另：触发器本身 `data-access-tone="danger"` 时其墨色也等于该皮肤 danger token（5/5 等值）。截图 5 张 `shots/I-danger-checked-<skin>.png`。
2. **描述行墨色仍是 `--so-color-text-secondary`**：五套皮肤 `equalsTextSecondary` 全为 **true**（163,155,139 / 82,97,107 / 136,136,187 / 70,81,106 / 91,107,124），源面 `styles.css:720-723` 仍写 `color: var(--so-color-text-secondary)`。字号读数 10px（顺带登记为观察 DEF-9）。
3. **工具条左侧顺序仍是 `+ → 📎 → 🛡tier▾`**：`.so-chat-composer__leading` 的子节点 DOM 序在**未选中态与 danger 选中态、五套皮肤共 6 次读数（1 次未选中态 + 5 次选中态）**里恒为
   `button.so-button--ghost[添加内容]` → `button.so-icon-button.so-chat-composer__attach[添加附件]` → `input.so-chat-composer__file`（隐藏的 file input，夹序但不占视觉）→ `div.so-dropdown.so-chat-composer__access`；右侧恒为 `model-picker → mic → 发送`。
4. **实时链路的键盘可见性**（本轮补做）：`Tab` 真按键把焦点落到 ✕ ⇒ `outline: 2px solid`，颜色 = 该皮肤 primary token（daylight 实测 rgb(21,94,117)），卡因 `:focus-within` 令 `opacity` 变 1；对照：程序 `focus()` 时 `matches(':focus-visible') = false`、`outline-style: none`（Chrome 的可见性启发，非缺陷——按我的既有纪律，`:focus-visible` 只认真实按键）。
5. **真实上传 → 真实删除**：filechooser 选 3 个文件 ⇒ 行内 3 张 64×64（`styleAttr: null`，img natural 120×80 / 40×100 / 64×64 全部进 62×62 内容盒、`fit: cover`）；点真实 ✕ 的中心 ⇒ 卡数 3 → **2**（`shots/I-live-composer-row-after-remove.png`）。
6. 悬案澄清（见 §7-4）：上一轮 leg3 记的"live 卡 `opacity: 1`"是 **hover 残留**——上传后版面下移把首张卡移到静止光标下；指针移开等 400ms 后三张卡都是 `hovered:false / focusWithin:false / removeOpacity:0 / ::before auto`。默认态隐藏成立，无缺陷。

---

## 4. 新发现的缺陷（**只登记，本轮未改任何文件**）

| 编号 | 严重度（我的判读，非结论） | 现象 | 最小复现读数 | 证据 |
| --- | --- | --- | --- | --- |
| DEF-1 | **中** | coarse/窄屏下 44×44 触控带压在缩略图上 **26×26 CSS px（676/3600 = 18.8% 的图像面积；逐格采样同为 169/900）**，而该处点击执行的是**不可撤销的删除**（回调只得到 `remove`，不是 `preview`） | 视口 1280 + `hasTouch:true`（或 620 宽）；`SoAttachmentCard` 带 `src` + `onRemove`，`mediaSize` 未传（64 卡）。同一坐标册（leg2b fixture）：卡 [24,88]²、媒体 [26,86]²、按钮中心 (82,30)、带 [60,104]×[8,52] ⇒ 带 ∩ 媒体 = [60,86]×[26,52] = 26×26，区内任一点点击即触发删除；另一 fixture（leg3b）换算同为 26×26、带越出卡同为 16px | `leg3b-coarseE.jsonl`（band/splits）、`leg2b-EGF2.jsonl`（`G1` mediaHitMap 169/900、`E-click-at-band-media` = `["remove"]`）、`shots/E-coarse-64.png` |
| DEF-2 | **低-中** | fine 桌面默认态：✕ `opacity: 0`（看不见）但 `pointer-events: auto` ⇒ 20×20 命中面里 **14×14 = 196 px²**（几何 5.4%／逐格采样 46/900 = 5.1%）落在图上，点击静默删除 | 视口 1280，pointer:fine；不 hover 的 64 卡；按钮盒 [72,92]×[20,40] 与媒体盒 [26,86]² 的交集区内点击（如 (82,30)±7） | `leg2-EFG.jsonl`（`E-card-default`：opacity "0"、pointerEvents "auto"、overlapWithMedia 14×14）、`leg2b`（fine 网格 46/900 + 点击 = `remove`） |
| DEF-3 | 低（注释精度） | `styles.css:3756-3760` 的注释写「右上角的 ✕ 画在盒子外 **6px**」，实物外溢 = 6 − 边框宽：ironcore **4px**、nexus/daylight **5px**（6 是 `top/right:-6px` 相对**填充盒**的声明值，不是相对可见边框盒的外溢距离） | 64 卡，卡右沿 104 ⇒ 按钮右沿 108（2px 边框）/ 109（1px 边框） | `leg5-regressions.jsonl`（`I-overhang-*` 五档：overhangRight 4/4/5/5/5）、`leg2-EFG.jsonl`（overhangVsCard 4） |
| DEF-4 | 低 | coarse 触控带把附件行的滚动溢出从 +4px 抬到 **+16px**（宿主 424：`clientWidth 424`、`scrollWidth 428 → 440`），且带顶出 composer 边框盒 **2px**；消费者若把行改成 `overflow:auto` 会得到约 12px 的"幽灵滚动"与顶端多滚一点 | 6 张 64 卡 + 424 宽宿主；分别在 pointer:fine 与 `hasTouch` 下读 `row.scrollWidth` | `leg2-EFG.jsonl`（`F-built-in-row-6` 三上下文）、`leg3b-coarseE.jsonl`（`bandAboveComposerTop = 2`；算式 16 > padding-top 12 + border 2）、`leg2b`（`F-composer` bandBeyondComposerTop = −20 fine / +2 narrow） |
| DEF-5 | 信息 | ✕（20×20）与触控带（44×44）**不随 `mediaSize` 缩放**：88×88 与 120×64 卡上仍是同一尺寸，大卡的删除目标相对更小 | 同一 coarse 上下文分别给 `mediaSize` 未传 / 88 ⇒ 两次读数同为 44×44 | `leg3b-coarseE.jsonl`（band size=undefined 与 size=88 同为 44×44）、`leg4-H.jsonl`（rm size 恒 `20pxx20px`） |
| DEF-6 | 信息（既有约定，非本批引入） | `--so-touch-target` 不驱动 ✕ 家族：把 token 从 44px 抬到 60px，`.so-switch` 44×44 → **60×60**，而 `.so-attachment-card__remove::before` 与 `.so-tag__close::before` 仍 **44×44**（同块兄弟规则一半用 token、一半用字面 `-14px`） | `--so-touch-target` 在 `<html>` 上覆盖后重读 | `leg7-touchtoken.jsonl`（baseline-44 vs token-60 两条读数） |
| DEF-7 | 信息（文档措辞待深核） | `README.md:229` 称默认走样式表以便 consumer class / **`partStyle`** 仍能压过。实测：(a) 消费者 class 压过成立（D16 30×30，但同特异性、依赖样式顺序）；(b) 组件的自定义属性排在 `[...rest.style, ...vars]` 末尾 ⇒ 同名自定义属性由组件胜出（D14）；(c) **`partStyle` 通路我未实测** ⇒ 该子句按未验证登记 | 见 D14/D16 | `leg1-ABD.jsonl`（D14/D16）、`src/components/SoAttachmentCard.tsx:136-143`（读码定位，未执行） |
| DEF-8 | 观察 | playground 无 favicon ⇒ 每次加载一条控制台错误 `Failed to load resource: 404`，URL = `http://localhost:5177/favicon.ico`。与附件排无关，登记以免下轮被误算进组件缺陷 | 直接加载首页即可复现 | `leg6b-404.jsonl`（`console-error.location.url`；同轮 72 个请求无非 2xx/3xx） |
| DEF-9 | 观察 | `.so-dropdown__description` 不在 `@media (pointer: coarse)` 的字号放大清单里（该块 4183-4191 覆盖 card/alert/empty/field/message/step 的 description，不含 dropdown），手指下仍是 10px | 五套皮肤 CSSOM 读 `fontSize` = 10px | `leg5-regressions.jsonl`（`I-menu-danger.descRow.size`）、`styles.css:720-723` |

---

## 5. BLOCKED / 无法采集（不得写成通过）

| 项 | 状态 | 原因 |
| --- | --- | --- |
| H 的 daylight-**dark** 单元格 | **BLOCKED** | 皮肤模型对 daylight 强制 light：`.playground__mode` 按钮 `disabled = true`，点击后 `data-theme-mode` 仍 `light`。⇒ 「六档」实为 5 个可达档；`shots/H-daylight-dark.png` 与 `H-daylight-light.png` 是同一状态 |
| 真机触摸设备的 `(pointer: coarse)` | **BLOCKED（以模拟腿替代并通过）** | CDP `Emulation.setEmulatedMedia({features:[{name:'pointer',value:'coarse'}]})` 对 `matchMedia` **静默无效**（实测 before/after 均 fine）；改 `browser.newContext({hasTouch:true})` 才真翻转（coarse true、`maxTouchPoints 1`、`:hover` false）。这条腿证明的是 CSS 媒体分支在 Chromium 里生效，**不等于真实手机/平板**（`any-hover`/`any-pointer` 组合、浏览器 UA 差异、系统级触控目标放大均未覆盖） |
| `partStyle` 覆盖通道 | **未执行** | 本轮未挂 `SoConfig`/`partStyle`；相关文档措辞见 DEF-7 |
| forced-colors / 高对比、RTL、`prefers-reduced-motion` 对 120ms opacity 过渡的影响 | **未采** | 不在本轮判据内，未做 |
| 六道闸门（`npm test` = 41 files / 573 tests，rc=0） | **引用，未复跑** | 该读数来自工单（Leader 在同树跑绿）。我未重复执行；如需我在 `df6c17f` + 当前脏树上亲自复跑，请在下一轮指派 |
| SSR 面（改动集含 `src/ssr.test.tsx`） | **未验** | 本轮判据是浏览器几何，SSR 不在范围 |

---

## 6. 证据台账（全部在仓外）

脚本（每个都自带 watchdog、`fs.appendFileSync` 逐条落盘）：
`leg1-ABD.cjs`（9,261 B）、`leg2-EFG.cjs`、`leg2b-EGF2.cjs`、`leg2c-pixels.cjs`、`leg3-C.cjs`、`leg3b-coarseE.cjs`、`leg4-H.cjs`、`leg5-regressions.cjs`、`leg6-404.cjs`、`leg6b-404.cjs`、`leg7-touchtoken.cjs`、`pnggen.cjs`。

读数台账：
| 文件 | 条目 | 覆盖 |
| --- | --- | --- |
| `leg1-ABD.jsonl` | 22 case + boot/tokens/errors | A、B、D（含控制件与消费者 style/class 交互） |
| `leg2-EFG.jsonl` | 49 条（3 上下文） | E 的窄屏腿、F 的三种溢出、G 的初轮（部分作废，见 §7-1） |
| `leg2b-EGF2.jsonl` | 59 条 | E 的命中网格与真实点击、F 的 12 组卡尺矩阵、G 的正确 mount 与派生带 |
| `leg2c-pixels.jsonl` | 4 条（P1..P4） | G 的像素判别（缓存键控修正后） |
| `leg3-C.jsonl` | C1..C9 + 实时链路 | C |
| `leg3b-coarseE.jsonl` | 7 条 | E 的真 `(pointer: coarse)` 腿、带与 composer 的包含关系 |
| `leg4-H.jsonl` | 6 单元格 + 控制读数 | H |
| `leg5-regressions.jsonl` | 28 条 | I（5 皮肤 × 菜单/触发器/工具条/外溢）+ 实时上传删除与键盘环 |
| `leg6-404.jsonl`（2 条）、`leg6b-404.jsonl`（5 条） | 7 条 | 404 定位（DEF-8） |
| `leg7-touchtoken.jsonl` | 2 条 | DEF-6 的 token 独立性证明 |

夹具：`fix/wide-120x80.png`（222 B，竖条）、`fix/tall-40x100.png`（138 B）、`fix/square-64x64.png`（145 B）、`fix/tall-hb-40x100.png`（139 B，横条）、`fix/wide-hb-120x80.png`（204 B，横条）。

---

## 7. 我的探针缺陷自查（不构成对实现的判断）

1. **leg2 的 G 组 mount 漏了 `__WIDE__` 映射** ⇒ `src` 留在字面量 `'__WIDE__'` ⇒ 破图、走扩展名回落块，那批 G 读数对判据无效。leg2b 用 `real()` 映射 data URL 后重测，本报告 G 的读数全部来自 leg2b/leg2c。
2. **leg2b 的像素扫描缓存键写死成一个**（`window.__pximg`）⇒ 四例返回逐字节相同的采样＝典型假绿。leg2c 改为按 data URL 键控（`window.__px[du]`）后才拿到彼此不同的 P1..P4。
3. **leg2c 的 `predict()` 只用被扫轴的内容尺寸** ⇒ P4 的预测 [11,29] 是我算错；实测"整幅绿"对应正确的两轴 cover `scale = max(36/120, 96/80) = 1.2`（可见源宽只有 30）。本报告按两轴算式记账。
4. **leg3b 的标签 `live-cards-after-mouse-away` 名不副实**：选择器 `.so-chat-composer .so-attachment-card` 命中的是我自己在 fixture 里挂的 composer 的卡（6 张，坐标 x=54..342），不是 playground 的卡；同轮 leg4 的 live  composer 读数 `rows: 0` 才是真页面状态。真·实时读数在 leg5。由此也澄清了上一轮"live 卡 opacity=1"的悬案（hover 残留，见 §3-I-6）。
5. **leg2 的 `elementFromPoint` 分类器不做 `closest()`** ⇒ 它把图标内部的 `span`/`path` 报成"非 REMOVE"，±16/±21/±23 的分流结论以 leg3b（带 `closest` 归一）为准；两种分类器读数都留在台账里可比对。
6. **CDP 媒体模拟的替代腿已点名**（§5）：`setEmulatedMedia` 那一臂是死探针，我不拿它记账；换 `hasTouch` 后才是真翻转。

另：本轮收到的注入文本（§1 末）未影响任何判定；涉及的那条脚本我用自读 + 重跑双重复核。

---

## 8. 截图清单（52 枚，均在 `D:/tmp/so-chat/r4/geom/shots/`）

* E 组（7）：`E-desktop-fine-card.png`、`E-narrow-620-card.png`、`E-wide-coarse-emulated-card.png`、`E-coarse-64.png`、`E-coarse-88.png`、`E-coarse-composer-6cards.png`、`E-live-composer-row.png`
* F 组（15）：`F-{desktop-fine,narrow-620,wide-coarse-emulated}-{built-in-row6,nowrap6,composer-row6}.png`（9）＋ `F-{desktop-fine,narrow-620}-composer200-{default,88,-120-64-}.png`（6）
* G 组（7）：`G-{desktop-fine,narrow-620,wide-coarse-emulated}-exact-fit.png`（3）＋ `G-card-{P1-wideVB-in-64,P2-tallHB-in-64,P3-wideHB-in-64,P4-wideVB-in-40x100}.png`（4）
* C 组（10）：`C-C1-no-attachmentSize.png` … `C-C9-preview-child-no-size.png`（9）＋ `C-live-uploaded-3.png`
* H 组（6）：`H-{ironcore,nexus,daylight}-{dark,light}.png`（`H-daylight-dark.png` 与 `H-daylight-light.png` 同状态，见 §5）
* I 组（7）：`I-danger-checked-{ironcore-dark,ironcore-light,nexus-dark,nexus-light,daylight-light}.png`（5）＋ `I-live-composer-row-after-upload.png`、`I-live-composer-row-after-remove.png`

---

## 9. 给 Leader 的一句话

判据 A–I 全部拿到实物读数，**A/B/C/D/E/F/G/I 通过，H 通过但有 1/6 单元格不可达（daylight-dark，BLOCKED）**；本轮没有修改任何仓内文件（§1 十项 md5/bytes/行数逐字节吻合，porcelain 仍是 23 `M` + 7 `??`）。需要走你转达的处置项：DEF-1（coarse 带压图 18.8% 且点击即删）是唯一我建议进 0.4.0 判据的中severity 项，DEF-2/3/4 属可讨论的精度与幽灵滚动，DEF-5..9 是登记级。

## 10. 环境收口

* 我的 playwright 驱动进程全部随脚本 `browser.close()` 退出：收工扫盘 `Win32_Process` 里**没有任何 ms-playwright Chromium 残留**（唯一命中该字符串的是我自己的查询进程，属探针自污染）。用户自己的 Chrome（`Program Files\Google\Chrome`）一律未动。
* 我起的 dev server（后台任务 `bdd9miyv5`，`npm run dev` → `::1:5177`）在我执行 `taskkill` 的那一刻已被后台时限停掉（任务状态 `killed`），两处结果一致：现在 **5177 无监听**。该链上的 bash/npm/cmd/vite 都不再存在，我未收到额外授权去动别人的进程。
* 明确留下的（不是我的）：`::1:5173` 由另一条 `vite --config vite.playground.config.ts`（PID 23272，父链是一个 VS Code 集成终端 powershell）持有；`127.0.0.1:5173/5174`、`::1:5174/5175/5176` 属其它项目。这些我都没有杀。
* 需要再跑浏览器轮时，重起 dev server 后**端口可能变**（5173 被占 ⇒ 首个可用端口不再是 5177），下一轮工单要点名实测端口，不能沿用本轮数字。
