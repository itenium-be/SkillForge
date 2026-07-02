import { api } from './client';

export interface GridConfig {
  columnOrder: string[];
  columnVisibility: Record<string, boolean>;
  pageSize: number;
  sort: { id: string; desc: boolean }[];
  filters: { id: string; value: unknown }[];
}

export async function fetchGridConfig(gridKey: string): Promise<GridConfig | null> {
  const response = await api.get<GridConfig>(`/api/grid-config/${gridKey}`, {
    validateStatus: (status) => status === 200 || status === 204,
  });

  return response.status === 204 ? null : response.data;
}

export async function saveGridConfig(gridKey: string, config: GridConfig): Promise<void> {
  await api.put(`/api/grid-config/${gridKey}`, config);
}
