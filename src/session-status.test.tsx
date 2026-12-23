import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocaleProvider, SoSessionStatus, enUS } from './index.js';

describe('SoSessionStatus', () => {
  it('renders environment, workspace and branch with default icons where they apply', () => {
    const { container } = render(
      <SoSessionStatus environment="本地" workspace="soforge-harness" branch="main" />
    );
    const root = screen.getByRole('group', { name: '工作区会话状态' });
    expect(root).toHaveClass('so-session-status');
    expect(container.querySelector('.so-session-status__environment')).toHaveTextContent('本地');
    expect(container.querySelector('.so-session-status__workspace')).toHaveTextContent(
      'soforge-harness'
    );
    expect(container.querySelector('.so-session-status__branch')).toHaveTextContent('main');

    const icons = container.querySelectorAll('.so-session-status__icon');
    expect(icons).toHaveLength(2);
    expect(container.querySelector('.so-session-status__environment svg')).not.toBeNull();
    expect(container.querySelector('.so-session-status__branch svg')).not.toBeNull();
    expect(container.querySelector('.so-session-status__workspace .so-session-status__icon')).toBeNull();
  });

  it('accepts custom icons for every item', () => {
    const { container } = render(
      <SoSessionStatus
        environment="本地"
        environmentIcon={<span data-testid="env-icon" />}
        workspace="soforge-harness"
        workspaceIcon={<span data-testid="workspace-icon" />}
        branch="main"
        branchIcon={<span data-testid="branch-icon" />}
      />
    );
    expect(screen.getByTestId('env-icon')).toBeInTheDocument();
    expect(screen.getByTestId('workspace-icon')).toBeInTheDocument();
    expect(screen.getByTestId('branch-icon')).toBeInTheDocument();
    expect(container.querySelectorAll('svg')).toHaveLength(0);
  });

  it('omits optional items and the usage meter when their props are absent', () => {
    const { container } = render(<SoSessionStatus workspace="only" />);
    expect(container.querySelector('.so-session-status__environment')).toBeNull();
    expect(container.querySelector('.so-session-status__branch')).toBeNull();
    expect(container.querySelector('.so-session-status__usage')).toBeNull();
    expect(container.querySelector('.so-session-status__workspace')).toHaveTextContent('only');
  });

  it('renders the usage progress with a label and formatted value', () => {
    render(<SoSessionStatus workspace="ws" percent={81} />);
    const bar = screen.getByRole('progressbar', { name: '会话用量' });
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
    expect(bar).toHaveAttribute('aria-valuenow', '81');
    expect(bar).toHaveTextContent('81%');
  });

  it('honors a custom progressLabel and clamps out-of-range percentages', () => {
    const { rerender } = render(
      <SoSessionStatus workspace="ws" percent={140} progressLabel="上下文用量" />
    );
    const bar = screen.getByRole('progressbar', { name: '上下文用量' });
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveTextContent('100%');

    rerender(<SoSessionStatus workspace="ws" percent={0} progressLabel="上下文用量" />);
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(bar).toHaveTextContent('0%');
  });

  it('lets callers override the landmark role and label and forwards container attributes', () => {
    render(
      <SoSessionStatus
        role="status"
        aria-label="自定义状态"
        workspace="ws"
        data-testid="session"
        className="mine"
      />
    );
    const root = screen.getByRole('status', { name: '自定义状态' });
    expect(root).toBe(screen.getByTestId('session'));
    expect(root).toHaveClass('so-session-status', 'mine');
  });

  it('uses English copy through LocaleProvider', () => {
    render(
      <LocaleProvider locale={{ locale: 'en-US', strings: enUS }}>
        <SoSessionStatus workspace="ws" percent={40} />
      </LocaleProvider>
    );
    expect(screen.getByRole('group', { name: 'Workspace session status' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Session usage' })).toHaveTextContent('40%');
  });
});
