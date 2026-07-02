import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useGridConfigSync } from '../useGridConfigSync';
import { fetchGridConfig, saveGridConfig, type GridConfig } from '@/api/gridConfig';

vi.mock('@/api/gridConfig', () => ({
  fetchGridConfig: vi.fn(),
  saveGridConfig: vi.fn(),
}));

const defaults: GridConfig = {
  columnOrder: ['a', 'b'],
  columnVisibility: {},
  pageSize: 20,
  sort: [],
  filters: [],
};

const DEBOUNCE_MS = 20;

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('useGridConfigSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('hydrates config from the server on mount', async () => {
    const saved: GridConfig = { ...defaults, pageSize: 50 };
    vi.mocked(fetchGridConfig).mockResolvedValue(saved);

    const { result } = renderHook(() => useGridConfigSync('users-grid', defaults, DEBOUNCE_MS), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isHydrated).toBe(true));
    expect(result.current.config.pageSize).toBe(50);
  });

  it('falls back to defaults when no config is saved', async () => {
    vi.mocked(fetchGridConfig).mockResolvedValue(null);

    const { result } = renderHook(() => useGridConfigSync('users-grid', defaults, DEBOUNCE_MS), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isHydrated).toBe(true));
    expect(result.current.config).toEqual(defaults);
  });

  it('does not save before hydration completes', async () => {
    // eslint-disable-next-line @typescript-eslint/no-empty-function -- intentionally never-resolving promise
    vi.mocked(fetchGridConfig).mockImplementation(() => new Promise(() => {}));

    renderHook(() => useGridConfigSync('users-grid', defaults, DEBOUNCE_MS), { wrapper: createWrapper() });

    await wait(DEBOUNCE_MS * 3);

    expect(saveGridConfig).not.toHaveBeenCalled();
  });

  it('debounces save calls after hydration when config changes', async () => {
    vi.mocked(fetchGridConfig).mockResolvedValue(null);

    const { result } = renderHook(() => useGridConfigSync('users-grid', defaults, DEBOUNCE_MS), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    act(() => {
      result.current.setConfig({ ...defaults, pageSize: 50 });
    });
    act(() => {
      result.current.setConfig({ ...defaults, pageSize: 100 });
    });

    expect(saveGridConfig).not.toHaveBeenCalled();

    await wait(DEBOUNCE_MS * 3);

    expect(saveGridConfig).toHaveBeenCalledTimes(1);
    expect(saveGridConfig).toHaveBeenCalledWith('users-grid', { ...defaults, pageSize: 100 });
  });
});
