import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useChangeAlias, useControllableState } from './utils.js';

/**
 * Round-2 residual at `src/utils.ts:87`.
 *
 * The setter early-returns on `Object.is(previousValue, resolvedValue)`, but the two branches
 * feed that guard different things. Uncontrolled writes the new value into `valueRef`
 * synchronously, so the guard sees the *last request*. Controlled lets the render-phase
 * `valueRef.current = currentValue` keep the ref pinned to the prop, so the guard sees the
 * *last prop the parent honoured*. When a controlled parent defers or ignores the update, a
 * repeat of the very same request therefore slips through and notifies again.
 *
 * Measured on the pre-fix code, three clicks of "next" with a stalling parent produced THREE
 * onChange calls; the same three clicks uncontrolled, or with a parent that applies the value,
 * produced ONE. The contract below makes every path identical: a request is deduplicated
 * against the displayed value AND against a pending request that has not been settled yet, and
 * the pending marker is cleared as soon as the displayed value moves, so a genuinely new
 * transition always publishes.
 */

type Update = (value: string | ((previous: string) => string)) => void;

function Harness({
  value,
  onChange,
  expose
}: {
  value?: string;
  onChange: (value: string) => void;
  expose: (update: Update) => void;
}) {
  const [current, update] = useControllableState<string>({
    value,
    defaultValue: 'fallback',
    onChange
  });
  expose(update);
  return <span data-testid="current">{current}</span>;
}

function StallingParent({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('initial');
  const [current, update] = useControllableState<string>({ value, defaultValue: 'fallback', onChange });
  return (
    <div>
      <span data-testid="current">{current}</span>
      <button onClick={() => update('next')}>next</button>
      <button onClick={() => update('initial')}>initial</button>
      <button onClick={() => setValue('external')}>parent-writes</button>
    </div>
  );
}

function ApplyingParent({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('initial');
  const [current, update] = useControllableState<string>({
    value,
    defaultValue: 'fallback',
    onChange: (next) => {
      onChange(next);
      setValue(next);
    }
  });
  return (
    <div>
      <span data-testid="current">{current}</span>
      <button onClick={() => update('next')}>next</button>
    </div>
  );
}

describe('useControllableState same-value contract', () => {
  it('ignores a controlled request that repeats the displayed value', () => {
    const onChange = vi.fn();
    let update: Update = () => {};
    render(<Harness value="initial" onChange={onChange} expose={(fn) => (update = fn)} />);

    update('initial');
    expect(onChange).toHaveBeenCalledTimes(0);
    update(() => 'initial');
    expect(onChange).toHaveBeenCalledTimes(0);

    update('next');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith('next');
  });

  it('publishes a controlled request once while the parent has not applied it yet', () => {
    const onChange = vi.fn();
    render(<StallingParent onChange={onChange} />);
    const next = screen.getByText('next');

    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);

    // Pre-fix this was 3: the prop never moved, so every click looked like a fresh change.
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenNthCalledWith(1, 'next');
  });

  it('re-publishes once the parent moves the displayed value to something else', () => {
    const onChange = vi.fn();
    render(<StallingParent onChange={onChange} />);
    const next = screen.getByText('next');

    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledTimes(1);

    // The parent answers with a different value: the pending request is settled, so asking
    // for 'next' again is a real transition and must publish.
    fireEvent.click(screen.getByText('parent-writes'));
    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenNthCalledWith(2, 'next');
  });

  it('clears the pending marker as soon as a different transition is published', () => {
    const onChange = vi.fn();
    function Parent() {
      const [value, setValue] = useState('a');
      const [current, update] = useControllableState<string>({
        value,
        defaultValue: 'fallback',
        onChange: (next) => {
          onChange(next);
          setValue(next);
        }
      });
      return (
        <div>
          <span data-testid="current">{current}</span>
          <button onClick={() => update('b')}>to-b</button>
          <button onClick={() => update('a')}>to-a</button>
        </div>
      );
    }
    render(<Parent />);

    fireEvent.click(screen.getByText('to-b'));
    fireEvent.click(screen.getByText('to-b'));
    expect(onChange).toHaveBeenCalledTimes(1);

    // A real transition, then the same repeat must be deduplicated again, not replayed.
    fireEvent.click(screen.getByText('to-a'));
    fireEvent.click(screen.getByText('to-a'));
    fireEvent.click(screen.getByText('to-a'));
    expect(onChange.mock.calls.map(([v]) => v)).toEqual(['b', 'a']);
    expect(screen.getByTestId('current')).toHaveTextContent('a');
  });

  it('publishes once per transition when the parent applies the value', () => {
    const onChange = vi.fn();
    render(<ApplyingParent onChange={onChange} />);
    const next = screen.getByText('next');

    fireEvent.click(next);
    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('current')).toHaveTextContent('next');

    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('behaves identically in the uncontrolled branch', () => {
    const onChange = vi.fn();
    function Uncontrolled() {
      const [value, update] = useControllableState<string>({ defaultValue: 'fallback', onChange });
      return (
        <div>
          <span data-testid="current">{value}</span>
          <button onClick={() => update('next')}>next</button>
        </div>
      );
    }
    render(<Uncontrolled />);
    const next = screen.getByText('next');

    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('current')).toHaveTextContent('next');
  });

  it('keeps the render count flat for a redundant controlled request', () => {
    const renders: string[] = [];
    function Probe() {
      const [value, update] = useControllableState<string>({ value: 'locked', defaultValue: 'fallback' });
      renders.push(value);
      return <button onClick={() => update('locked')}>{value}</button>;
    }
    render(<Probe />);
    const before = renders.length;
    fireEvent.click(screen.getByRole('button'));
    expect(renders.length).toBe(before);
  });

  it('fires each change alias exactly once per published change under the dedup', () => {
    const onValueChange = vi.fn();
    const onChange = vi.fn();
    function Aliased() {
      const [value, setValue] = useState('a');
      // This is the shape every `onValueChange` / `onChange` component builds: the alias fan
      // out is the `onChange` handed to useControllableState.
      const aliased = useChangeAlias(onValueChange, onChange);
      const [current, update] = useControllableState<string>({
        value,
        defaultValue: 'fallback',
        onChange: (next) => {
          aliased(next);
          setValue(next);
        }
      });
      return (
        <div>
          <span data-testid="current">{current}</span>
          <button onClick={() => update('b')}>to-b</button>
          <button onClick={() => update('a')}>to-a</button>
        </div>
      );
    }
    render(<Aliased />);

    fireEvent.click(screen.getByText('to-b'));
    expect(screen.getByTestId('current')).toHaveTextContent('b');
    fireEvent.click(screen.getByText('to-a'));
    expect(screen.getByTestId('current')).toHaveTextContent('a');
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onValueChange.mock.calls.flat()).toEqual(['b', 'a']);
    expect(onChange.mock.calls.flat()).toEqual(['b', 'a']);

    // Requests that land on the displayed value stay silent for BOTH aliases.
    fireEvent.click(screen.getByText('to-a'));
    fireEvent.click(screen.getByText('to-a'));
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
