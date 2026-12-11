import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UiModal } from './components/UiModal.js';

function modal(props: Partial<Parameters<typeof UiModal>[0]> = {}) {
  const onOpenChange = vi.fn();
  return {
    onOpenChange,
    element: (
      <UiModal open title="确认" onOpenChange={onOpenChange} {...props}>
        弹窗内容
      </UiModal>
    )
  };
}

describe('UiModal 开合生命周期', () => {
  it('关闭状态下不渲染任何节点', () => {
    const { element } = modal({ open: false });
    render(element);
    expect(screen.queryByText('弹窗内容')).not.toBeInTheDocument();
  });

  it('打开后进入展开态，遮罩带 data-state=open', async () => {
    const { element } = modal();
    const { container } = render(element);
    expect(screen.getByText('弹窗内容')).toBeInTheDocument();
    await waitFor(() => {
      expect(container.ownerDocument.querySelector('.ui-modal-overlay')).toHaveAttribute(
        'data-state',
        'open'
      );
    });
  });

  it('关闭时先播退场再卸载，期间保留层级、标记 aria-hidden 且退出无障碍树', async () => {
    const { onOpenChange, element } = modal();
    const { rerender, container } = render(element);
    const doc = container.ownerDocument;
    await waitFor(() => {
      expect(doc.querySelector('.ui-modal-overlay')).toHaveAttribute('data-state', 'open');
    });
    const openedZIndex = (doc.querySelector('.ui-modal-overlay') as HTMLElement).style.zIndex;
    expect(openedZIndex).not.toBe('');

    rerender(
      <UiModal open={false} title="确认" onOpenChange={onOpenChange}>
        弹窗内容
      </UiModal>
    );

    const overlay = doc.querySelector('.ui-modal-overlay') as HTMLElement;
    expect(screen.getByText('弹窗内容')).toBeInTheDocument();
    expect(overlay).toHaveAttribute('data-state', 'closed');
    expect(overlay).toHaveAttribute('aria-hidden', 'true');
    // 退场期间沿用上一次层级，避免动画途中掉到别的浮层下面
    expect(overlay.style.zIndex).toBe(openedZIndex);
    // 遮罩仍在 DOM 里，但 role="dialog" 已随 aria-hidden 退出无障碍树
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.queryByText('弹窗内容')).not.toBeInTheDocument();
      },
      { timeout: 1000 }
    );
  });

  it('重新打开会取消未完成的退场', async () => {
    const { onOpenChange, element } = modal();
    const { rerender, container } = render(element);
    const doc = container.ownerDocument;

    rerender(
      <UiModal open={false} title="确认" onOpenChange={onOpenChange}>
        弹窗内容
      </UiModal>
    );
    rerender(element);

    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.getByText('弹窗内容')).toBeInTheDocument();
    expect(doc.querySelector('.ui-modal-overlay')).toHaveAttribute('data-state', 'open');
  });

  it('不传 open/onOpenChange 时自持开合，取消按钮关闭并上报', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <UiModal title="确认" defaultOpen onOpenChange={onOpenChange}>
        弹窗内容
      </UiModal>
    );
    expect(screen.getByText('弹窗内容')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await waitFor(() => {
      expect(screen.queryByText('弹窗内容')).not.toBeInTheDocument();
    });
  });

  it('确认失败的错误出口与兜底都不产生未处理拒绝', async () => {
    const user = userEvent.setup();
    const onConfirmError = vi.fn();
    const rejecting = () => Promise.reject(new Error('boom'));

    const { rerender } = render(
      <UiModal open title="确认" onConfirm={rejecting} onConfirmError={onConfirmError}>
        弹窗内容
      </UiModal>
    );
    await user.click(screen.getByRole('button', { name: '确定' }));
    expect(onConfirmError).toHaveBeenCalledTimes(1);
    expect(onConfirmError.mock.calls[0][0]).toBeInstanceOf(Error);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '确定' })).toBeEnabled();
    });

    // 没有 onConfirmError 时也必须吞掉 rejection（否则整轮测试会被 Unhandled Rejection 判红）
    rerender(
      <UiModal open title="确认" onConfirm={rejecting}>
        弹窗内容
      </UiModal>
    );
    await user.click(screen.getByRole('button', { name: '确定' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '确定' })).toBeEnabled();
    });
  });

  it('容器属性透传到面板节点', () => {
    render(
      <UiModal
        open
        title="确认"
        data-testid="modal-panel"
        aria-describedby="extra-desc"
        id="modal-node"
      >
        弹窗内容
      </UiModal>
    );
    expect(screen.getByTestId('modal-panel')).toHaveAttribute('role', 'dialog');
    expect(screen.getByTestId('modal-panel')).toHaveAttribute('id', 'modal-node');
    expect(screen.getByTestId('modal-panel')).toHaveAttribute(
      'aria-describedby',
      'extra-desc'
    );
  });
});
