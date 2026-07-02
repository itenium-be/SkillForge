import type { CSSProperties } from 'react';
import type { Header } from '@tanstack/react-table';
import { flexRender } from '@tanstack/react-table';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, ArrowUpDown, GripVertical } from 'lucide-react';
import { TableHead } from '@itenium-forge/ui';

interface DataGridColumnHeaderProps<TData, TValue> {
  header: Header<TData, TValue>;
}

export function DataGridColumnHeader<TData, TValue>({ header }: DataGridColumnHeaderProps<TData, TValue>) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: header.column.id });
  const canSort = header.column.getCanSort();
  const sortDirection = header.column.getIsSorted();

  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  if (header.isPlaceholder) {
    return <TableHead ref={setNodeRef} style={style} colSpan={header.colSpan} />;
  }

  return (
    <TableHead ref={setNodeRef} style={style} colSpan={header.colSpan}>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="cursor-grab touch-none"
          aria-label="Reorder column"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3 text-muted-foreground" />
        </button>
        {canSort ? (
          <button type="button" className="flex items-center gap-1" onClick={header.column.getToggleSortingHandler()}>
            {flexRender(header.column.columnDef.header, header.getContext())}
            {sortDirection === 'asc' && <ArrowUp className="size-3" />}
            {sortDirection === 'desc' && <ArrowDown className="size-3" />}
            {!sortDirection && <ArrowUpDown className="size-3 text-muted-foreground" />}
          </button>
        ) : (
          flexRender(header.column.columnDef.header, header.getContext())
        )}
      </div>
    </TableHead>
  );
}
