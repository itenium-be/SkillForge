import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import type { OnChangeFn, PaginationState, SortingState, VisibilityState } from '@tanstack/react-table';
import { Plus, Search } from 'lucide-react';
import { Button, Input } from '@itenium-forge/ui';
import { createUsersColumns } from './UsersColumns';
import { UserFormSheet } from './UserFormSheet';
import { DataGrid } from '@/components/data-grid/DataGrid';
import { useGridConfigSync } from '@/hooks/useGridConfigSync';
import { fetchUsers, type User } from '@/api/users';

const GRID_KEY = 'users-grid';
const DEFAULT_COLUMN_ORDER = ['userName', 'firstName', 'lastName', 'email', 'roles', 'actions'];

const DEFAULT_GRID_CONFIG = {
  columnOrder: DEFAULT_COLUMN_ORDER,
  columnVisibility: {},
  pageSize: 20,
  sort: [] as { id: string; desc: boolean }[],
  filters: [] as { id: string; value: unknown }[],
};

export function Users() {
  const { t } = useTranslation();
  const [pageIndex, setPageIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [editingUser, setEditingUser] = useState<User | undefined>(undefined);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const { config, setConfig, isHydrated } = useGridConfigSync(GRID_KEY, DEFAULT_GRID_CONFIG);

  const pagination: PaginationState = { pageIndex, pageSize: config.pageSize };
  const sortField = config.sort[0];

  const { data, isLoading } = useQuery({
    queryKey: ['users', pageIndex, config.pageSize, sortField, search],
    queryFn: () =>
      fetchUsers({
        page: pageIndex + 1,
        pageSize: config.pageSize,
        sortBy: sortField?.id,
        sortDir: sortField?.desc ? 'desc' : 'asc',
        search: search || undefined,
      }),
    enabled: isHydrated,
  });

  const columns = useMemo(
    () =>
      createUsersColumns(t, (user) => {
        setEditingUser(user);
        setIsSheetOpen(true);
      }),
    [t],
  );

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    setConfig((prev) => ({
      ...prev,
      sort: typeof updater === 'function' ? updater(prev.sort) : updater,
    }));
  };

  const handleColumnVisibilityChange: OnChangeFn<VisibilityState> = (updater) => {
    setConfig((prev) => ({
      ...prev,
      columnVisibility: typeof updater === 'function' ? updater(prev.columnVisibility) : updater,
    }));
  };

  const handleColumnOrderChange = (order: string[]) => {
    setConfig((prev) => ({ ...prev, columnOrder: order }));
  };

  const handlePaginationChange = (next: PaginationState) => {
    if (next.pageSize !== config.pageSize) {
      setConfig((prev) => ({ ...prev, pageSize: next.pageSize }));
    }
    setPageIndex(next.pageIndex);
  };

  const handleAddUser = () => {
    setEditingUser(undefined);
    setIsSheetOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('users.title')}</h1>
        </div>
        <Button onClick={handleAddUser}>
          <Plus className="size-4 mr-2" />
          {t('users.addUser')}
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder={t('users.search')}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPageIndex(0);
          }}
          className="pl-8"
        />
      </div>

      {isHydrated && (
        <DataGrid<User>
          columns={columns}
          data={data?.items ?? []}
          rowCount={data?.totalCount ?? 0}
          sorting={config.sort}
          onSortingChange={handleSortingChange}
          pagination={pagination}
          onPaginationChange={handlePaginationChange}
          columnVisibility={config.columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
          columnOrder={config.columnOrder}
          onColumnOrderChange={handleColumnOrderChange}
          emptyMessage={isLoading ? t('common.loading') : t('users.noUsers')}
        />
      )}

      <UserFormSheet open={isSheetOpen} onOpenChange={setIsSheetOpen} user={editingUser} />
    </div>
  );
}
