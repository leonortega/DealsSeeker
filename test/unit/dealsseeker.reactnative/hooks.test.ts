import { act, renderHook } from '@testing-library/react-native';
import { useAbortableRequest } from '../../../src/DealsSeeker.ReactNative/src/hooks/useAbortableRequest';

describe('useAbortableRequest', () => {
  it('aborts the previous request when a new one begins', async () => {
    const { result } = await renderHook(() => useAbortableRequest());
    let first: AbortSignal = undefined!;
    let second: AbortSignal = undefined!;

    await act(() => {
      first = result.current.begin();
    });
    expect(first.aborted).toBe(false);

    await act(() => {
      second = result.current.begin();
    });
    expect(first.aborted).toBe(true);
    expect(second.aborted).toBe(false);
    expect(result.current.begin).toBeInstanceOf(Function);
  });

  it('aborts the current request explicitly', async () => {
    const { result } = await renderHook(() => useAbortableRequest());
    let signal: AbortSignal = undefined!;

    await act(() => {
      signal = result.current.begin();
    });
    await act(() => result.current.abort());

    expect(signal.aborted).toBe(true);
  });

  it('aborts on unmount', async () => {
    const { result, unmount } = await renderHook(() => useAbortableRequest());
    let signal: AbortSignal = undefined!;

    await act(() => {
      signal = result.current.begin();
    });
    await unmount();

    expect(signal.aborted).toBe(true);
  });
});
