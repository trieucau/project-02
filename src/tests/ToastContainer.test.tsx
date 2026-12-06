import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../components/ToastContainer';
import type { ToastMessage } from '../types/question';

describe('ToastContainer — Top-right timed notifications', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tự động đóng toast sau thời gian đã set (durationMs)', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const toasts: ToastMessage[] = [
      {
        id: 't1',
        tone: 'success',
        message: 'Đã lưu câu hỏi thành công.',
        durationMs: 3000,
      },
    ];

    render(
      <ToastContainer
        toasts={toasts}
        defaultDurationMs={5000}
        onAction={vi.fn()}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByText('Đã lưu câu hỏi thành công.')).toBeInTheDocument();
    expect(screen.getByText('3s')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onDismiss).toHaveBeenCalledWith('t1');
  });

  it('tạm dừng bộ đếm khi rê chuột vào toast và đếm tiếp khi rời chuột', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const toasts: ToastMessage[] = [
      {
        id: 't2',
        tone: 'warning',
        message: 'Đã xóa câu hỏi.',
        actionLabel: 'Hoàn tác',
        actionType: 'undo',
      },
    ];

    render(
      <ToastContainer
        toasts={toasts}
        defaultDurationMs={3000}
        onAction={vi.fn()}
        onDismiss={onDismiss}
      />,
    );

    const card = screen.getByRole('alert');
    act(() => {
      vi.advanceTimersByTime(1500);
    });

    fireEvent.mouseEnter(card);
    expect(screen.getByText('Dừng')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.mouseLeave(card);
    act(() => {
      vi.advanceTimersByTime(1600);
    });
    expect(onDismiss).toHaveBeenCalledWith('t2');
  });

  it('giữ cố định toast khi durationMs = 0 tới khi người dùng tự đóng', () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    const toasts: ToastMessage[] = [
      {
        id: 't3',
        tone: 'error',
        message: 'Lỗi kết nối Worker.',
        durationMs: 0,
      },
    ];

    render(
      <ToastContainer
        toasts={toasts}
        defaultDurationMs={0}
        onAction={vi.fn()}
        onDismiss={onDismiss}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo' }));
    expect(onDismiss).toHaveBeenCalledWith('t3');
  });
});
