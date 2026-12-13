import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { DEPRECATIONS, applicableDeprecations, heldDeprecations } from './deprecations.mjs';
import { applyEntry, main, transform } from './codemod.mjs';

/**
 * G1-10 通道的四道锁，全部对着仓库现状复算，不引用任何文档里的数字：
 *  ① 台账自身成立（id/kind/status/版本字段），且每条规则的 `from` 今天确实是那个接口的成员——
 *     这是「本棒没有改任何现有 prop 名」的可执行表述。
 *  ② 档位与现状吻合：`announced` 的替换名必须已在接口上（`--write` 才可能安全），
 *     `announced-prerelease` 的替换名必须还不在（否则 0.4.0 之后这条该升档却升不了）。
 *     `src` 里的 `@deprecated <id>` 标记集合 == `announced` 集合（不多不少）。
 *     `blocked` 条目则必须实测出 `from` 与 `to` 并存，否则它没有理由被挡。
 *  ③ 台账注释里的事实断言（`label` 是列表项接口的主流拼写）也在 src 上复算，不留口头。
 *  ④ 改写规则与 CLI 用内联样例/临时目录覆盖：作用域、字符串/表达式里的 `>`、spread、双名并存、
 *     变量数组、嵌套对象、简写键、幂等，以及 `--write` 对 prerelease 的拒绝与备份文件跳过。
 *     工具的行为面只有在这里才被证明——台账正确不代表改得对。
 */

// 与 src 里其它读盘测试同一口径（`public-types.test.ts`、`icon-registry.test.tsx`）：仓库根取 cwd，
// vitest 就是以项目根启动的；`import.meta.url` 在被 vite 转换后不是 file: 协议。
const root = resolve(process.cwd());
const componentDir = join(root, 'src', 'components');
const IDENT = /^[A-Za-z_$][\w$]*$/;
const SEMVER = /^\d+\.\d+\.\d+$/;

const files = new Map(
  readdirSync(componentDir)
    .filter((name) => name.endsWith('.tsx'))
    .map((name) => [name, readFileSync(join(componentDir, name), 'utf8')])
);

/** 找到声明 `export interface Name` 的组件文件与其成员名（成员固定缩进 2 空格）。 */
function interfaceSource(name) {
  for (const [file, text] of files) {
    const at = text.indexOf(`export interface ${name} `);
    const at2 = text.indexOf(`export interface ${name}{`);
    const start = at === -1 ? at2 : at;
    if (start === -1) continue;
    const open = text.indexOf('{', start);
    const close = text.indexOf('\n}', open);
    if (open === -1 || close === -1) continue;
    return {
      file,
      head: text.slice(start + `export interface ${name}`.length, open),
      body: text.slice(open + 1, close)
    };
  }
  throw new Error(`no "export interface ${name}" in src/components — the ledger points at a type that is not there`);
}

function membersOf(entry) {
  const name = entry.kind === 'jsx-prop' ? `${entry.component}Props` : entry.interface;
  return interfaceMembers(name);
}

/** 接口体里的成员名（成员固定缩进 2 空格）。 */
function interfaceMembers(name) {
  return [...interfaceSource(name).body.matchAll(/^ {2}([A-Za-z_$][\w$]*)\??\s*[:(<]/gm)].map(
    (match) => match[1]
  );
}

/** 把 `extends` 一层的字段也算上：`SoMessageItem extends SoMessageOptions` 的 `title` 是它的字段。 */
function interfaceWithParents(name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const head = interfaceSource(name).head;
  const parents = [...head.matchAll(/[A-Z][\w.]*/g)].map((match) => match[0].replace(/<.*$/, ''));
  return [
    ...interfaceMembers(name),
    ...parents.flatMap((parent) => interfaceWithParents(parent, seen))
  ];
}

/** src 里全部 `export interface So*Item` —— 台账注释说「`label` 是列表项接口的主流拼写」，判据在此。 */
function itemInterfaces() {
  const found = [];
  for (const text of files.values()) {
    for (const match of text.matchAll(/export interface (So\w*Item)\b/g)) found.push(match[1]);
  }
  return found;
}

/** src 里 `@deprecated <id>` 的 id 集合（只认台账形状的标记，其它 `@deprecated` 视为漂移）。 */
function deprecatedMarks() {
  const marks = [];
  for (const [file, text] of files) {
    for (const match of text.matchAll(/@deprecated\s+([A-Za-z0-9][\w-]*)/g)) {
      marks.push({ file, id: match[1] });
    }
  }
  return marks;
}

const entryById = (id) => DEPRECATIONS.find((entry) => entry.id === id);
const tagVisible = entryById('G1-3-tag-visible');
const tagDefaultVisible = entryById('G1-3-tag-default-visible');
const tagOnVisibleChange = entryById('G1-3-tag-on-visible-change');
const tabTitle = entryById('G1-4-tab-item-title');

describe('deprecation ledger', () => {
  it('is uniquely keyed and fully described', () => {
    const ids = DEPRECATIONS.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of DEPRECATIONS) {
      expect(entry.kind, entry.id).toMatch(/^(jsx-prop|item-field)$/);
      expect(entry.status, entry.id).toMatch(/^(announced|announced-prerelease|blocked)$/);
      expect(entry.id.startsWith(`${entry.audit}-`), `${entry.id} anchors ${entry.audit}`).toBe(true);
      expect(entry.from, entry.id).toMatch(IDENT);
      expect(entry.to, entry.id).toMatch(IDENT);
      expect(entry.to === entry.from, entry.id).toBe(false);
      expect(entry.component, entry.id).toBeTruthy();
      expect(entry.interface ?? null, entry.id).toBe(entry.kind === 'item-field' ? entry.interface : null);
      if (entry.kind === 'item-field') expect(entry.prop, entry.id).toMatch(IDENT);
      expect(entry.note.trim().length, entry.id).toBeGreaterThan(0);
      // 已公告的两档都要给「何时公告 / 何时移除」；只有名字未定的 `blocked` 用 '—' 占位。
      if (entry.status !== 'blocked') {
        expect(entry.since, entry.id).toMatch(SEMVER);
        expect(entry.removeIn, entry.id).toMatch(SEMVER);
        const [since, removeIn] = [entry.since, entry.removeIn].map((v) =>
          v.split('.').map(Number)
        );
        expect(removeIn[0] > since[0] || (removeIn[0] === since[0] && removeIn[1] > since[1]), entry.id).toBe(
          true
        );
      } else {
        expect(entry.since, entry.id).toBe('—');
        expect(entry.removeIn, entry.id).toBe('—');
      }
    }
  });

  it('keeps all three statuses represented so the CLI has a live path, a hold path and a refusal path', () => {
    // 原（0.3.0）：只有 announced / blocked 两档，断言「applicable 全是 announced」。
    // 新：加进 announced-prerelease，并要求它恰等于「预演集 − 落盘集」，否则 --write 的扣下逻辑没有对象。
    const counts = (status) => DEPRECATIONS.filter((entry) => entry.status === status).length;
    expect(counts('announced'), 'a rename that can be applied today').toBeGreaterThan(0);
    expect(counts('announced-prerelease'), 'the tier that holds --write back').toBeGreaterThan(0);
    expect(counts('blocked')).toBeGreaterThan(0);
    expect(applicableDeprecations().length).toBe(
      counts('announced') + counts('announced-prerelease')
    );
    expect(heldDeprecations().map((entry) => entry.id).sort()).toEqual(
      DEPRECATIONS.filter((entry) => entry.status === 'announced-prerelease')
        .map((entry) => entry.id)
        .sort()
    );
  });

  it('tiers by whether the replacement name actually ships today', () => {
    // 档位不是自述，是对 src 的读数：announced ⇒ 替换名已是接口成员；announced-prerelease ⇒ 还不是。
    // 反向注入：把 G1-3-tag-visible 写回 'announced' 会在这里变红
    //（红证 D:/tmp/fix1/d3-counterfactual.txt，同一条注入也让 --write 重新敢改 `visible`）。
    for (const entry of DEPRECATIONS) {
      const shipped = membersOf(entry).includes(entry.to);
      if (entry.status === 'announced') {
        expect(shipped, `${entry.id} → ${entry.to} is not a member yet, so --write must not apply it`).toBe(
          true
        );
      }
      if (entry.status === 'announced-prerelease') {
        expect(shipped, `${entry.id} → ${entry.to} already ships; promote it to 'announced'`).toBe(false);
      }
    }
  });

  it('renames members that exist today (no prop was renamed in this batch)', () => {
    for (const entry of DEPRECATIONS) {
      expect(membersOf(entry), `${entry.id} — ${entry.from}`).toContain(entry.from);
    }
  });

  it('blocks exactly the items whose dual fields are already shipped', () => {
    const blocked = DEPRECATIONS.filter((entry) => entry.status === 'blocked');
    expect(blocked.length).toBeGreaterThan(0);
    for (const entry of blocked) {
      const members = membersOf(entry);
      expect(members, `${entry.id} needs ${entry.to} present to be ambiguous`).toContain(entry.to);
      expect(applicableDeprecations(entry.id)).toEqual([]);
    }
  });

  it('marks @deprecated precisely on the renames that are safe to apply today', () => {
    // 原：marks == 「announced ∧ 替换名已存在」（当时只有两档，这个交集是对「可安全划线」的近似）。
    // 新：上一条已保证 announced ⇒ 替换名存在，所以判据收紧成 marks == announced 全集；
    //     announced-prerelease 不划线——划线等于劝用户改掉唯一能写的写法。
    const announced = DEPRECATIONS.filter((entry) => entry.status === 'announced').map((entry) => entry.id);
    const marks = deprecatedMarks();
    for (const mark of marks) {
      expect(entryById(mark.id), `src/${mark.file} points at ${mark.id}`).toBeTruthy();
    }
    expect(marks.map((mark) => mark.id).sort()).toEqual([...announced].sort());
    expect(announced).toContain(tagOnVisibleChange.id);
    expect(announced).not.toContain(tagVisible.id);
  });

  it('backs the ledger note that `label` is the majority list-item spelling', () => {
    const names = itemInterfaces();
    expect(names.length).toBeGreaterThanOrEqual(8);
    const spelling = (name) => interfaceWithParents(name);
    const withLabel = names.filter((name) => spelling(name).includes('label'));
    const titleOnly = names.filter(
      (name) => spelling(name).includes('title') && !spelling(name).includes('label')
    );
    expect(withLabel.length, '台账注释说 label 是主流拼写').toBeGreaterThan(titleOnly.length);
    for (const entry of DEPRECATIONS.filter(
      (item) => item.status === 'announced-prerelease' && item.kind === 'item-field'
    )) {
      const members = spelling(entry.interface);
      expect(members, `${entry.interface} 的 ${entry.from}`).toContain(entry.from);
      expect(members, `${entry.interface} 已有 ${entry.to}，该规则不该是 prerelease`).not.toContain(entry.to);
    }
  });
});

describe('CHANGELOG Deprecated section', () => {
  const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');

  function deprecatedSection() {
    const heading = '### Deprecated';
    const start = changelog.indexOf(heading);
    if (start === -1) return null;
    const rest = changelog.slice(start + heading.length);
    const end = rest.search(/^#{2,4} /m);
    return end === -1 ? rest : rest.slice(0, end);
  }

  it('is present, names the tool, and carries precisely the decided ids with their tier', () => {
    const section = deprecatedSection();
    expect(section, 'CHANGELOG.md has no "### Deprecated" section').not.toBeNull();
    expect(section).toContain('scripts/codemod.mjs');
    const decided = DEPRECATIONS.filter((entry) => entry.status !== 'blocked');
    for (const entry of decided) {
      expect(section, `${entry.id} is decided but not in CHANGELOG`).toContain(entry.id);
      expect(section).toContain(entry.from);
      expect(section).toContain(entry.to);
    }
    // 表体是口径：一行一条改名。正文里当然可以谈 blocked 条目（要解释为什么没划线），
    // 但它们一旦进表，就等于在 0.3.0 宣布了尚未定规则的改名。
    const rows = section
      .split(/\r?\n/)
      .filter((line) => line.startsWith('| `G'))
      .map((line) => line.split('`')[1]);
    expect(rows.sort()).toEqual(decided.map((entry) => entry.id).sort());
    // 每行要说清 `--write` 今天会不会动它：prerelease 的行没写明档位，就等于把
    // 「已公告」当成「可应用」——那正是 0.3.0 验收抓到的那次抢跑。
    for (const entry of DEPRECATIONS.filter((e) => e.status === 'announced-prerelease')) {
      const row = section.split(/\r?\n/).find((line) => line.startsWith(`| \`${entry.id}\``));
      expect(row, `${entry.id} has no CHANGELOG row`).toBeTruthy();
      expect(row, `${entry.id} must state that --write refuses it`).toContain('prerelease');
    }
  });

  it('never advertises --write for a rename whose replacement is not published', () => {
    // README 与 CHANGELOG 都会把命令抄给消费者：文档里的 --write 只允许指向 announced 规则。
    const docs = [changelog, readFileSync(join(root, 'README.md'), 'utf8')].join('\n');
    const writeIds = docs
      .split(/\r?\n/)
      .filter((line) => line.includes('codemod.mjs') && line.includes('--write'))
      .flatMap((line) => [...line.matchAll(/--only=([\w-]+)/g)].map((match) => match[1]));
    expect(writeIds.length, 'the docs still show at least one --write example').toBeGreaterThan(0);
    const announced = new Set(
      DEPRECATIONS.filter((entry) => entry.status === 'announced').map((entry) => entry.id)
    );
    for (const id of writeIds) {
      expect(entryById(id), `docs run --write ${id}, which is not in the ledger`).toBeTruthy();
      expect(announced.has(id), `docs run --write ${id}, whose replacement name is not published`).toBe(
        true
      );
    }
    for (const match of docs.matchAll(/codemod\.mjs[^\n]*?--only=([\w-]+)/g)) {
      expect(entryById(match[1]), `docs name ${match[1]}`).toBeTruthy();
    }
  });
});

describe('codemod transforms', () => {
  it('renames a JSX attribute name and nothing else on the tag', () => {
    const source = 'const a = 1;\n<SoTag visible={a > 0} size="sm" onClose={close} />\n';
    const result = applyEntry(source, tagVisible);
    expect(result.sites).toEqual([{ line: 2, kind: 'jsx-prop', from: 'visible', to: 'open' }]);
    expect(result.source).toBe(
      'const a = 1;\n<SoTag open={a > 0} size="sm" onClose={close} />\n'
    );
  });

  it('leaves non-JSX uses of the old name alone', () => {
    const source =
      'const visible = true;\n' +
      'const box = { visible: false, id };\n' +
      'props.visible = visible;\n' +
      '<div className={visible ? "on" : "off"} />\n';
    const result = applyEntry(source, tagVisible);
    expect(result.sites).toEqual([]);
    expect(result.source).toBe(source);
  });

  it('scopes to the component named by the rule', () => {
    const source = '<SoModal visible={open}><SoTag visible /></SoModal>\n';
    const result = applyEntry(source, tagVisible);
    expect(result.sites).toHaveLength(1);
    expect(result.source).toBe('<SoModal visible={open}><SoTag open /></SoModal>\n');
  });

  it('treats a string or an expression `>` as part of the tag', () => {
    const source = '<SoTag visible title="a>b" onChange={(v) => v > 1 && set(v)} />';
    const result = applyEntry(source, tagVisible);
    expect(result.sites).toHaveLength(1);
    expect(result.source).toContain('<SoTag open title="a>b"');
  });

  it('refuses to pick a winner when the tag carries both names', () => {
    const source = '<SoTag visible={a} open={b} />';
    const result = applyEntry(source, tagVisible);
    expect(result.source).toBe(source);
    expect(result.sites).toEqual([]);
    expect(result.manual).toEqual([
      { line: 1, id: tagVisible.id, reason: 'SoTag tag has visible and open together' }
    ]);
  });

  it('refuses to rewrite under a spread that may carry either name', () => {
    const source = '<SoTag {...rest} visible />';
    const result = applyEntry(source, tagVisible);
    expect(result.source).toBe(source);
    expect(result.manual[0].reason).toBe('SoTag tag spreads {...props}, which may carry either name');
  });

  it('applies several rules to one tag in a single pass', () => {
    const source = '<SoTag defaultVisible={show} onVisibleChange={fn} visible />\n';
    const result = transform(source, [tagVisible, tagDefaultVisible]);
    expect(result.sites.map((site) => site.id).sort()).toEqual(
      ['G1-3-tag-default-visible', 'G1-3-tag-visible'].sort()
    );
    expect(result.source).toBe('<SoTag defaultOpen={show} onVisibleChange={fn} open />\n');
  });

  it('renames keys of inline array elements, not nested ones nor shorthand', () => {
    const source =
      '<SoTabs items={[{ key: 1, title: "A", meta: { title: "deep" } }, { title: "B" }]} />\n';
    const result = applyEntry(source, tabTitle);
    expect(result.sites.map((site) => site.line)).toEqual([1, 1]);
    expect(result.source).toBe(
      '<SoTabs items={[{ key: 1, label: "A", meta: { title: "deep" } }, { label: "B" }]} />\n'
    );
  });

  it('leaves a shorthand key and a computed key untouched', () => {
    const source = '<SoTabs items={[{ title }, { [KEY]: 1, title: "A" }]} />';
    const result = applyEntry(source, tabTitle);
    expect(result.source).toBe('<SoTabs items={[{ title }, { [KEY]: 1, label: "A" }]} />');
    expect(result.sites).toHaveLength(1);
  });

  it('does not reach into a map callback, it reports the variable instead', () => {
    const mapped = '<SoTabs items={tabs.map((t) => ({ title: t.name }))} />';
    const result = applyEntry(mapped, tabTitle);
    expect(result.source).toBe(mapped);
    expect(result.manual).toEqual([
      { line: 1, id: tabTitle.id, reason: 'SoTabs.items={…} is not an inline array literal' }
    ]);
  });

  it('refuses an element that carries title and label together', () => {
    const source = '<SoTabs items={[{ title: "A", label: "B" }]} />';
    const result = applyEntry(source, tabTitle);
    expect(result.source).toBe(source);
    expect(result.manual[0].reason).toBe('list item has title and label together');
  });

  it('ignores a tag that does not pass the array prop at all', () => {
    const source = '<SoTabs activeKey="a" title="hint" />';
    const result = applyEntry(source, tabTitle);
    expect(result.source).toBe(source);
    expect(result.manual).toEqual([]);
  });

  it('is idempotent, and reports each site once per run', () => {
    const entries = [tagVisible, tagDefaultVisible, tabTitle];
    const source =
      '<SoTag visible defaultVisible={x} />\n<SoTabs items={[{ title: "A" }]} />\n<SoTag visible />\n';
    const once = transform(source, entries);
    const twice = transform(once.source, entries);
    expect(twice.sites).toEqual([]);
    expect(twice.source).toBe(once.source);
    expect(once.sites.map((site) => `${site.line}:${site.from}`)).toEqual([
      '1:visible',
      '3:visible',
      '1:defaultVisible',
      '2:title'
    ]);
  });
});

describe('codemod cli', () => {
  function run(argv) {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      return { code: main(argv), out: log.mock.calls.map((c) => c.join(' ')).join('\n'), err: error.mock.calls.map((c) => c.join(' ')).join('\n') };
    } finally {
      log.mockRestore();
      error.mockRestore();
    }
  }

  const sample = '<SoTag visible onVisibleChange={fn} />\n';

  it('lists the ledger without touching the filesystem', () => {
    const result = run(['--list']);
    expect(result.code).toBe(0);
    for (const entry of DEPRECATIONS) {
      expect(result.out).toContain(entry.id);
      expect(result.out).toContain(entry.status);
    }
    expect(result.out.split('\n').filter((line) => DEPRECATIONS.some((e) => line.includes(e.id)))).toHaveLength(
      DEPRECATIONS.length
    );
    // 三档都要有解释，否则 `announced-prerelease` 只是一个新造名词。
    expect(result.out).toContain(
      'announced = --write applies it; announced-prerelease = preview only'
    );
  });

  it('previews by default and writes only with --write', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soforge-codemod-'));
    const file = join(dir, 'consumer.tsx');
    try {
      writeFileSync(file, sample, 'utf8');
      // 原（0.3.0）：这一例用 G1-3-tag-visible 走 --write，断言 rc=0 且文件变成 `<SoTag open …>`——
      // 那正是验收抓到的抢跑行为，所以它现在必须失败。改写样例改用 announced 的 G1-3-tag-on-visible-change，
      // 落盘形态与原来等价（同标签、同一次改写），拒绝形态由下面两条独立证明。
      const preview = run([`--only=${tagOnVisibleChange.id}`, file]);
      expect(preview.code).toBe(0);
      expect(preview.out).toContain('onVisibleChange → onOpenChange');
      expect(preview.out).toContain('Re-run with --write to apply.');
      expect(readFileSync(file, 'utf8')).toBe(sample);

      const applied = run([`--only=${tagOnVisibleChange.id}`, '--write', file]);
      expect(applied.code).toBe(0);
      expect(readFileSync(file, 'utf8')).toBe('<SoTag visible onOpenChange={fn} />\n');

      const again = run([`--only=${tagOnVisibleChange.id}`, '--write', file]);
      expect(again.out).toContain('0 site(s) rewritten');
      expect(readFileSync(file, 'utf8')).toBe('<SoTag visible onOpenChange={fn} />\n');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('previews a prerelease rename but never invites --write for it', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soforge-codemod-'));
    const file = join(dir, 'consumer.tsx');
    try {
      writeFileSync(file, sample, 'utf8');
      const preview = run([`--only=${tagVisible.id}`, file]);
      expect(preview.code).toBe(0);
      expect(preview.out).toContain('visible → open');
      expect(preview.out).toContain(`${tagVisible.id} · prerelease, --write refuses this`);
      expect(preview.out).not.toContain('Re-run with --write to apply.');
      expect(preview.out).toContain(`${tagVisible.id}`);
      expect(readFileSync(file, 'utf8')).toBe(sample);

      const refused = run([`--only=${tagVisible.id}`, '--write', file]);
      expect(refused.code).toBe(1);
      expect(refused.err).toContain("--write refuses G1-3-tag-visible");
      expect(refused.err).toContain("status 'announced-prerelease'");
      expect(refused.err).toContain("'open' is not published yet");
      expect(readFileSync(file, 'utf8')).toBe(sample);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('applies the announced rule and refuses the prerelease ones on a bare --write, with exit 1', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soforge-codemod-'));
    const file = join(dir, 'consumer.tsx');
    try {
      writeFileSync(file, '<SoTag visible onVisibleChange={fn} />\n<SoTabs items={[{ title: "A" }]} />\n', 'utf8');
      const before = readFileSync(file, 'utf8');
      const result = run(['--write', dir]);
      expect(result.code).toBe(1);
      // 安全的那一条落了盘，抢跑的那两条没有：`open` 与 `label` 仍是纸面名字。
      expect(readFileSync(file, 'utf8')).toBe(
        '<SoTag visible onOpenChange={fn} />\n<SoTabs items={[{ title: "A" }]} />\n'
      );
      expect(before).not.toBe(readFileSync(file, 'utf8'));
      expect(result.out).toContain('1 site(s) rewritten');
      expect(result.out).toContain('HELD  visible → open');
      expect(result.out).toContain('HELD  title → label');
      expect(result.out).toContain('2 site(s) left on the old name');
      expect(result.err).toContain('--write stopped short');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('says which blocked rules the preview left out, and skips backup copies of the target files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soforge-codemod-'));
    try {
      writeFileSync(join(dir, 'App.tsx'), sample, 'utf8');
      writeFileSync(join(dir, 'App.before.tsx'), sample, 'utf8');
      writeFileSync(join(dir, 'notes.md'), sample, 'utf8');
      const preview = run([dir]);
      expect(preview.code).toBe(0);
      expect(preview.out).toMatch(/2 blocked rule\(s\) excluded — handle by hand: G1-4-collapse-item-title, G1-4-timeline-item-title/);
      expect(preview.out).toContain('1 backup file(s) skipped');
      expect(preview.out).toMatch(/1 file\(s\) scanned/);

      const applied = run(['--write', dir]);
      // 原（0.3.0）：备份文件也在扫描面里，`--write` 报「2 file(s)」并把 .before.tsx 一起改了。
      expect(readFileSync(join(dir, 'App.before.tsx'), 'utf8')).toBe(sample);
      expect(readFileSync(join(dir, 'App.tsx'), 'utf8')).toBe('<SoTag visible onOpenChange={fn} />\n');
      expect(applied.out).toContain('1 backup file(s) skipped');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('refuses a blocked entry by name instead of silently doing nothing', () => {
    const blocked = DEPRECATIONS.find((entry) => entry.status === 'blocked');
    const result = run([`--only=${blocked.id}`, 'src']);
    expect(result.code).toBe(1);
    expect(result.err).toContain(`${blocked.id} is status 'blocked', not 'announced'`);
  });

  it('refuses an unknown id, a stray flag, and a missing path', () => {
    expect(run(['--only=NOPE-not-here', 'src']).code).toBe(1);
    const typo = run(['--writ', 'src']);
    expect(typo.code).toBe(1);
    expect(typo.err).toContain('unknown flag: --writ');
    const noPath = run([`--only=${tagVisible.id}`]);
    expect(noPath.code).toBe(1);
    expect(noPath.err).toContain('refusing to default to the repo root');
  });

  it('scans the repository and finds the announced names still un-rewritten there', () => {
    const result = run(['src']);
    expect(result.code).toBe(0);
    expect(result.out).toContain('would be rewritten');
    expect(result.out).toContain('G1-3-tag-visible');
    // 原（0.3.0）：not.toContain('G1-4-collapse-item-title')——那时预演完全不提 blocked 条目。
    // 新：预演必须在汇总里点名被排除的 blocked 规则（评审 M-9），所以判据收窄为
    //     「blocked 规则不产生任何站点行」，而不是「它的名字不出现」。
    const siteLines = result.out.split('\n').filter((line) => /^\s{2}\d+\s/.test(line));
    expect(siteLines.filter((line) => line.includes('collapse-item-title'))).toEqual([]);
    expect(siteLines.filter((line) => line.includes('timeline-item-title'))).toEqual([]);
    expect(result.out).toContain('2 blocked rule(s) excluded');
    expect(result.out).toContain('5 rule(s) above are prerelease');
  });
});
