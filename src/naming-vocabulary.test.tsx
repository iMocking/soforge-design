import { describe, expect, it } from 'vitest';
import type {
  SoButtonProps,
  SoDrawerProps,
  SoModalProps,
  SoTableColumn,
  SoTableProps
} from './index.js';

/**
 * Round 2 的三条「只留主名」判定（README「Naming the library chooses」）在编译期锁住：`sm`/`md`/`lg`、
 * `sorter`、`onClose` 都不是别名。这里用 `@ts-expect-error` 而不是运行时断言——名字一旦被谁加回类型，
 * 指令就变成「未使用的抑制」，`npm run typecheck` 立刻变红，逼着同步文档（与 `display.test.tsx:115`
 * 守 `SoCard` 的 `onClick` 门是同一条机制）。每条字面量都只放被拒的那一个键，保证「唯一的错误」就是这个
 * 名字本身，否则旁证错误会让指令长红而失去敏感度。
 */
describe('rejected prop spellings stay compile errors', () => {
  it('has no sm / md / lg spelling on the size axis', () => {
    // @ts-expect-error sizes read small | default | large; md is not an alias of default
    const button: SoButtonProps = { size: 'md' };
    expect(Object.keys(button)).toEqual(['size']);
  });

  it('has no sorter flag on a table column', () => {
    // @ts-expect-error SoTable never compares rows, so the antd sorter contract is not aliased
    const column: SoTableColumn = { key: 'name', title: '名称', sorter: true };
    expect(Object.keys(column)).toEqual(['key', 'title', 'sorter']);
  });

  it('has no onClose on either overlay', () => {
    const onClose = () => undefined;
    // @ts-expect-error SoModalProps publishes onOpenChange / onCancel, never onClose
    const modal: SoModalProps = { onClose };
    // @ts-expect-error SoDrawerProps publishes onOpenChange / onCancel, never onClose
    const drawer: SoDrawerProps = { onClose };
    expect(Object.keys(modal)).toEqual(['onClose']);
    expect(Object.keys(drawer)).toEqual(['onClose']);
  });
});

/**
 * 反向的一对：`data` / `dataSource` 与 `key` / `dataIndex` 都是「同一份输入的两种拼法」，所以
 * 至少给一个是编译期保证（`SoTableProps` / `SoTableColumn` 的 `RowsSource` / `ColumnField` 联合），
 * 不是运行时兜底。字面量只缺这一对名字、不带旁证错误，因此指令的唯一错误就是「一个都没给」；
 * 任一成员若被放回全可选，TS2578 直接让 `npm run typecheck` 变红。运行时对未类型化消费者的兜底
 * 由 `table-alias.test.tsx` 的两条「故意传错」用例守着。
 */
describe('at-least-one spellings stay required', () => {
  it('requires a row source under either name', () => {
    // @ts-expect-error rows arrive through `data` or its alias `dataSource`, never neither
    const props: SoTableProps = { columns: [{ key: 'name', title: '名称' }], rowKey: 'id' };
    expect(Object.keys(props)).toEqual(['columns', 'rowKey']);
  });

  it('requires a field name on every column', () => {
    // @ts-expect-error a column names its field with `key` or its alias `dataIndex`, never neither
    const column: SoTableColumn = { title: '名称' };
    expect(Object.keys(column)).toEqual(['title']);
  });
});
