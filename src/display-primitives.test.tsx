import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SoAvatar from './components/SoAvatar.js';
import SoBadge from './components/SoBadge.js';
import SoDivider from './components/SoDivider.js';
import SoResult, { type SoResultStatus } from './components/SoResult.js';
import SoSpace from './components/SoSpace.js';

describe('display primitives', () => {
  it('falls back after an avatar error and reports each failed source once', () => {
    const onError = vi.fn();
    const { rerender } = render(
      <SoAvatar
        src="/avatar-a.png"
        alt="Ada Lovelace"
        fallback="AL"
        onError={onError}
      />
    );

    const image = screen.getByRole('img', { name: 'Ada Lovelace' });
    expect(image).toHaveClass('so-avatar__image');
    fireEvent.error(image);
    fireEvent.error(image);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveClass(
      'so-avatar__fallback'
    );
    expect(screen.getByText('AL')).toBeInTheDocument();

    rerender(
      <SoAvatar
        src="/avatar-b.png"
        alt="Ada Lovelace"
        fallback="AL"
        onError={onError}
      />
    );
    fireEvent.error(screen.getByRole('img', { name: 'Ada Lovelace' }));
    expect(onError).toHaveBeenCalledTimes(2);

    rerender(
      <SoAvatar
        src="/avatar-a.png"
        alt="Ada Lovelace"
        fallback="AL"
        onError={onError}
      />
    );
    fireEvent.error(screen.getByRole('img', { name: 'Ada Lovelace' }));
    expect(onError).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('img', { name: 'Ada Lovelace' })).toHaveClass(
      'so-avatar__fallback'
    );
  });

  it('supports avatar initials, custom sizing and a named status', () => {
    const { container } = render(
      <SoAvatar
        alt="Ada Lovelace"
        size={48}
        shape="rounded"
        status="online"
        statusLabel="当前在线"
      />
    );
    const avatar = container.firstElementChild as HTMLElement;

    expect(avatar).toHaveClass(
      'so-avatar',
      'so-avatar--rounded',
      'so-avatar--custom'
    );
    expect(avatar.style.getPropertyValue('--so-avatar-size')).toBe('48px');
    expect(screen.getByText('AL')).toBeInTheDocument();
    expect(screen.getByRole('status', { name: '当前在线' })).toHaveClass(
      'so-avatar__status--online'
    );
  });

  it('caps badge counts and normalizes invalid or negative values', () => {
    const { rerender } = render(<SoBadge count={120}>消息</SoBadge>);
    expect(screen.getByRole('status')).toHaveTextContent('99+');
    expect(screen.getByRole('status')).toHaveAttribute(
      'aria-label',
      '120 条未读消息'
    );

    rerender(<SoBadge count={Number.POSITIVE_INFINITY}>消息</SoBadge>);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    rerender(<SoBadge count={-4}>消息</SoBadge>);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    rerender(<SoBadge count={Number.NaN}>消息</SoBadge>);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows zero badges on request and renders dots in standalone mode', () => {
    const { container, rerender } = render(<SoBadge count={0} showZero />);
    expect(screen.getByRole('status')).toHaveTextContent('0');

    rerender(<SoBadge count={0} dot offset={[8, -4]} ariaLabel="有新通知" />);
    const badge = screen.getByRole('status', { name: '有新通知' });
    expect(badge).toHaveClass('so-badge--dot', 'so-badge--standalone');
    expect(badge.textContent).toBe('');
    expect(badge.style.getPropertyValue('--so-badge-offset-x')).toBe('8px');
    expect(badge.style.getPropertyValue('--so-badge-offset-y')).toBe('-4px');
    expect(container.querySelector('.so-badge-wrapper__content')).toBeNull();
  });

  it('exposes divider semantics and ignores vertical text', () => {
    const { rerender } = render(
      <SoDivider
        data-testid="divider"
        orientation="right"
        dashed
        plain
      >
        详情
      </SoDivider>
    );
    const divider = screen.getByRole('separator');
    expect(divider).toHaveAttribute('aria-orientation', 'horizontal');
    expect(divider).toHaveClass(
      'so-divider--horizontal',
      'so-divider--dashed',
      'so-divider--plain'
    );
    expect(screen.getByText('详情')).toHaveAttribute('data-orientation', 'right');
    expect(divider).not.toHaveAttribute('tabindex');

    rerender(
      <SoDivider data-testid="divider" type="vertical">
        详情
      </SoDivider>
    );
    expect(screen.getByTestId('divider')).toHaveAttribute(
      'aria-orientation',
      'vertical'
    );
    expect(screen.queryByText('详情')).not.toBeInTheDocument();
  });

  it('inserts space splits and keeps flex items able to wrap long content', () => {
    const { container } = render(
      <SoSpace
        size={12}
        align="end"
        justify="between"
        wrap
        block
        split={<span>/</span>}
      >
        <span>Alpha</span>
        <span>Beta</span>
      </SoSpace>
    );
    const space = container.firstElementChild as HTMLElement;
    const items = container.querySelectorAll<HTMLElement>('.so-space__item');

    expect(space).toHaveClass(
      'so-space',
      'so-space--horizontal',
      'so-space--custom',
      'so-space--wrap',
      'so-space--block'
    );
    expect(space.style.getPropertyValue('--so-space-gap')).toBe('12px');
    expect(space).toHaveStyle({
      alignItems: 'flex-end',
      justifyContent: 'space-between'
    });
    expect(Array.from(space.children, (child) => child.className)).toEqual([
      'so-space__item',
      'so-space__split',
      'so-space__item'
    ]);
    expect(items).toHaveLength(2);
    expect(items[0].style.minWidth).toBe('0');
    expect(items[0].style.maxWidth).toBe('100%');
    expect(items[0].style.overflowWrap).toBe('anywhere');
  });

  it.each(STATUS_CASES)(
    'renders the %s result with both an icon and default title',
    (status, expectedTitle) => {
      const { container } = render(<SoResult status={status} />);
      expect(container.firstElementChild).toHaveClass(
        'so-result',
        `so-result--${status}`
      );
      expect(screen.getByText(expectedTitle)).toHaveClass('so-result__title');
      expect(container.querySelector('.so-result__icon svg')).not.toBeNull();
    }
  );

  it('omits the result title when explicitly cleared', () => {
    const { container } = render(<SoResult status="info" title={null} description="补充说明" />);
    expect(container.querySelector('.so-result__title')).toBeNull();
    expect(screen.getByText('补充说明')).toBeInTheDocument();
  });

  it('renders custom result content and a reachable action area', () => {
    render(
      <SoResult
        status="success"
        title="保存成功"
        description="更改已生效"
        icon={<span data-testid="custom-icon">✓</span>}
        extra={<button type="button">继续</button>}
      >
        <p>请求编号：42</p>
      </SoResult>
    );

    expect(screen.getByTestId('custom-icon').parentElement).toHaveClass(
      'so-result__icon'
    );
    expect(screen.getByText('请求编号：42').parentElement).toHaveClass(
      'so-result__body'
    );
    expect(screen.getByRole('button', { name: '继续' }).parentElement).toHaveClass(
      'so-result__extra'
    );
  });
});

const STATUS_CASES: Array<[SoResultStatus, string]> = [
  ['success', '操作成功'],
  ['error', '操作失败'],
  ['info', '提示'],
  ['warning', '警告'],
  ['403', '无权限访问'],
  ['404', '页面不存在'],
  ['500', '服务器错误']
];
