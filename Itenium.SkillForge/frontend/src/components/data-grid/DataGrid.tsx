import { useMemo } from 'react';
import {
  type ColumnDef,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { DndContext, type DragEndEvent, closestCenter } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@itenium-forge/ui';
import { DataGridColumnHeader } from './DataGridColumnHeader';
import { DataGridColumnVisibilityMenu } from './DataGridColumnVisibilityMenu';
import { DataGridPagination } from './DataGridPagination';
import { reorderColumns } from './reorderColumns';

interface DataGridProps<TData> {
  columns: ColumnDef<TData, never>[];
  data: TData[];
  rowCount: number;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  pagination: PaginationState;
  onPaginationChange: (pagination: PaginationState) => void;
  columnVisibility: VisibilityState;
  onColumnVisibilityChange: OnChangeFn<VisibilityState>;
  columnOrder: string[];
  onColumnOrderChange: (order: string[]) => void;
  emptyMessage?: string;
}

export function DataGrid<TData>({
  columns,
  data,
  rowCount,
  sorting,
  onSortingChange,
  pagination,
  onPaginationChange,
  columnVisibility,
  onColumnVisibilityChange,
  columnOrder,
  onColumnOrderChange,
  emptyMessage = 'No results',
}: DataGridProps<TData>) {
  const table = useReactTable({
    data,
    columns,
    state: { sorting, pagination, columnVisibility, columnOrder },
    onSortingChange,
    onColumnVisibilityChange,
    rowCount,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    getCoreRowModel: getCoreRowModel(),
  });

  const columnIds = useMemo(
    () => (columnOrder.length > 0 ? columnOrder : columns.map((c) => c.id).filter((id): id is string => !!id)),
    [columnOrder, columns],
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    onColumnOrderChange(reorderColumns(columnIds, String(active.id), String(over.id)));
  };

  const visibleColumnCount = table.getVisibleLeafColumns().length;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <DataGridColumnVisibilityMenu table={table} />
      </div>

      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
                  {headerGroup.headers.map((header) => (
                    <DataGridColumnHeader key={header.id} header={header} />
                  ))}
                </SortableContext>
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={visibleColumnCount} className="text-center text-muted-foreground">
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DndContext>

      <DataGridPagination pagination={pagination} onPaginationChange={onPaginationChange} rowCount={rowCount} />
    </div>
  );
}
