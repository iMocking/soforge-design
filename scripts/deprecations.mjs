/**
 * G1-10 的改名台账（0.3.0 建立通道）。这是「唯一口径」：`@deprecated` 注释怎么写、codemod 改哪些名字、
 * CHANGELOG 的 `### Deprecated` 段列什么，都以这张表为准——三处任一不同步就算漂移，
 * `scripts/codemod.test.mjs` 会把不一致跑红。
 *
 * 漂移的判据是可复算的，不是口头承诺：测试对 `src/components/*.tsx` 逐条读接口成员，要求
 *   · `from` 今天确实是该接口的成员（改名规则针对真实 API，不是设想）；
 *   · `@deprecated <id>` 注释出现的位置，恰是「已公告且替换名已在本接口可用」的那几条——
 *     也就是 `SoTag.onVisibleChange`（`onOpenChange` 早在 0.2.x 就是可用别名）。其余公告项的
 *     替换名要到 0.4.0 才落地，提前划线等于让用户弃用唯一能写的写法。
 *
 * 本轮（批次三）**不做任何改名**：表里是 `announced`（替换名今天就能用）、`announced-prerelease`
 * （改名已定，替换名要等 0.4.0 才存在）或 `blocked`（规则还没定）三档。理由见 docs/API-ERGONOMICS-GAPS.md
 * §3 的 G1-3/G1-4：破坏性改名要先有一个能跑的迁移工具，工具要先有能测的输入。
 *
 * 为什么要有 `announced-prerelease` 这一档（修 0.3.0 验收的「codemod 抢跑于改名」）：`announced` 的字面
 * 意思只是「已公告」，但它同时是 `--write` 的开关。`visible → open` 在 0.3.0 是已公告的改名，可
 * `SoTagProps` 里还没有 `open`，于是照 README 跑 `--write` 的消费者得到的不是迁移，是把 `open={false}`
 * 排进 `<span>` 的原生属性、标签再也关不上——一条公告规则在自己的替换名存在之前就是不可应用的。
 * 这一档把「公告」与「可应用」拆开：预演照报（让人提前看到站点），`--write` 逐条拒绝并给出理由。
 * 档位本身由 `scripts/codemod.test.mjs` 复算，不靠注释承诺：`announced` 的 `to` 必须已是接口成员，
 * `announced-prerelease` 的 `to` 必须还不是。
 *
 * 字段含义：
 *   · `id`       稳定标识，`--only=<id>` 用；同时是 CHANGELOG 里指向审计条目的锚、和
 *                `@deprecated` 注释里那个可被复算的标记。
 *   · `audit`    审计文档里的编号（G1-3 / G1-4）。
 *   · `kind`     `'jsx-prop'`（组件 props 名）| `'item-field'`（`items` 数组元素的字段名）。
 *   · `component`/`interface` 作用域：前者是 JSX 标签名，后者是列表项接口名（props 接口按
 *                `${component}Props` 命名，测试据此定位声明文件）。
 *   · `prop`     仅 `item-field`：承载这个数组的 prop 名（本表全是 `items`）。没有它规则就不机械。
 *   · `status`   `'announced'` 可被 `--write` 落盘；`'announced-prerelease'` 只在预演里出现，`--write`
 *                对它报错退出；`'blocked'` 只登记不动手（预演也不显示它的站点）。
 *   · `removeIn` 旧名计划移除的版本（0.x 期间只加注释、不移除）。
 */
export const DEPRECATIONS = [
  {
    id: 'G1-3-tag-visible',
    audit: 'G1-3',
    kind: 'jsx-prop',
    component: 'SoTag',
    from: 'visible',
    to: 'open',
    since: '0.3.0',
    removeIn: '1.0.0',
    status: 'announced-prerelease',
    note: '标签的语义是「在与否」，与 Modal / Drawer 的 open 系同轴。`open` 要到 0.4.0 才存在，本条因此不可 `--write`。'
  },
  {
    id: 'G1-3-tag-default-visible',
    audit: 'G1-3',
    kind: 'jsx-prop',
    component: 'SoTag',
    from: 'defaultVisible',
    to: 'defaultOpen',
    since: '0.3.0',
    removeIn: '1.0.0',
    status: 'announced-prerelease',
    note: '非受控初值随主名一起收敛，否则 `open` + `defaultVisible` 会成一对新的不成组合。同样等 `defaultOpen` 落地。'
  },
  {
    id: 'G1-3-tag-on-visible-change',
    audit: 'G1-3',
    kind: 'jsx-prop',
    component: 'SoTag',
    from: 'onVisibleChange',
    to: 'onOpenChange',
    since: '0.3.0',
    removeIn: '1.0.0',
    status: 'announced',
    note: '`SoTag` 同时有 `onVisibleChange` 与 `onOpenChange` 两个别名（审计 §G1-3 证据），本条把它们并成一个。'
  },
  {
    id: 'G1-4-tab-item-title',
    audit: 'G1-4',
    kind: 'item-field',
    interface: 'SoTabItem',
    component: 'SoTabs',
    prop: 'items',
    from: 'title',
    to: 'label',
    since: '0.3.0',
    removeIn: '1.0.0',
    status: 'announced-prerelease',
    note: '`label` 是库内列表项接口的主流拼写（`scripts/codemod.test.mjs` 逐接口复算：10 个 `So*Item` 里 6 个已有 `label`，只有 `title` 的是 4 个，本条与下面两条把其中 3 个并进来），而 `title` 与原生 `title` 的浏览器提示语义冲突。`SoTabItem` 今天没有 `label`，本条只能预演。'
  },
  {
    id: 'G1-4-step-item-title',
    audit: 'G1-4',
    kind: 'item-field',
    interface: 'SoStepItem',
    component: 'SoSteps',
    prop: 'items',
    from: 'title',
    to: 'label',
    since: '0.3.0',
    removeIn: '1.0.0',
    status: 'announced-prerelease',
    note: '同 G1-4：`SoStepItem` 的 `title` 是列表项字段，不是 DOM 提示；`label` 同样要到 0.4.0 才存在。'
  },
  {
    id: 'G1-4-breadcrumb-item-title',
    audit: 'G1-4',
    kind: 'item-field',
    interface: 'SoBreadcrumbItem',
    component: 'SoBreadcrumb',
    prop: 'items',
    from: 'title',
    to: 'label',
    since: '0.3.0',
    removeIn: '1.0.0',
    status: 'announced-prerelease',
    note: '同 G1-4。'
  },
  {
    id: 'G1-4-collapse-item-title',
    audit: 'G1-4',
    kind: 'item-field',
    interface: 'SoCollapseItem',
    component: 'SoCollapse',
    prop: 'items',
    from: 'title',
    to: 'label',
    since: '—',
    removeIn: '—',
    status: 'blocked',
    note: '`SoCollapseItem` 现在就同时有 `title` 与 `label?`，改名前必须先定「同时给两个时谁胜出」，' +
      '否则 codemod 会把一个静默行为差异搬进消费者的 diff 里。'
  },
  {
    id: 'G1-4-timeline-item-title',
    audit: 'G1-4',
    kind: 'item-field',
    interface: 'SoTimelineItem',
    component: 'SoTimeline',
    prop: 'items',
    from: 'title',
    to: 'label',
    since: '—',
    removeIn: '—',
    status: 'blocked',
    note: '同 `SoCollapseItem`：双字段并存，胜出规则未定。'
  }
];

/** 预演集：已公告的两档都打印站点，`blocked` 不进（它的名字还没定，打印出来等于暗示可改）。 */
export function applicableDeprecations(filter) {
  return DEPRECATIONS.filter(
    (entry) => (entry.status === 'announced' || entry.status === 'announced-prerelease') &&
      (!filter || entry.id === filter)
  );
}

/** 落盘集：只有替换名今天就能用的条目。`--write` 只能拿它改写。 */
export function writableDeprecations(filter) {
  return DEPRECATIONS.filter((entry) => entry.status === 'announced' && (!filter || entry.id === filter));
}

/** 预演集里被 `--write` 扣下的那部分（= `announced-prerelease`），连同拒绝理由。 */
export function heldDeprecations(filter) {
  return applicableDeprecations(filter).filter((entry) => entry.status !== 'announced');
}
