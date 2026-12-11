import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SoDrawer, SoModal } from './index.js';

/**
 * Round 2 rejected `onClose` as an alias, and the rejection rests on the readings below: on
 * `SoModal` the close paths and the cancel action are two different sets (Esc / backdrop only report
 * through `onOpenChange(false)`), while on `SoDrawer` `onCancel` runs on every close path. One alias
 * name cannot stand for both without changing what `onCancel` already publishes, so these assertions
 * lock the asymmetry README records as the reason. The compile-level half of that decision (no
 * `onClose` on either prop bag) lives in `src/naming-vocabulary.test.tsx`.
 */
describe('overlay close vocabulary (onClose rejected)', () => {
  it('fires onCancel and onOpenChange exactly once from the modal footer cancel', () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <SoModal title="确认" defaultOpen onCancel={onCancel} onOpenChange={onOpenChange}>
        弹窗内容
      </SoModal>
    );

    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('reports a modal Escape through onOpenChange only, never through onCancel', () => {
    const onCancel = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <SoModal title="确认" defaultOpen onCancel={onCancel} onOpenChange={onOpenChange}>
        弹窗内容
      </SoModal>
    );

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('runs the drawer onCancel on the escape and backdrop close paths', () => {
    const onCancel = vi.fn();
    const { container } = render(
      <SoDrawer open title="高级" onCancel={onCancel}>
        抽屉内容
      </SoDrawer>
    );

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);

    const overlay = container.ownerDocument.querySelector('.so-drawer-overlay');
    expect(overlay).not.toBeNull();
    fireEvent.click(overlay as HTMLElement);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
