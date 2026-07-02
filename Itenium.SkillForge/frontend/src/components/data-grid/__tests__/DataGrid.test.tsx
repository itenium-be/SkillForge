import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ColumnDef } from '@tanstack/react-table';
import { DataGrid } from '../DataGrid';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, fallback?: string) => fallback ?? key }),
}));

vi.mock('@itenium-forge/ui', () => {
  const S = ({ children, ...props }: { children?: React.ReactNode }) => <div {...props}>{children}</div>;
  return {
    Table: (props: React.ComponentProps<'table'>) => <table {...props} />,
    TableHeader: (props: React.ComponentProps<'thead'>) => <thead {...props} />,
    TableBody: (props: React.ComponentProps<'tbody'>) => <tbody {...props} />,
    TableRow: (props: React.ComponentProps<'tr'>) => <tr {...props} />,
    TableHead: (props: React.ComponentProps<'th'>) => <th {...props} />,
    TableCell: (props: React.ComponentProps<'td'>) => <td {...props} />,
    Button: (props: React.ComponentProps<'button'>) => <button type="button" {...props} />,
    Select: S,
    SelectTrigger: S,
    SelectValue: S,
    SelectContent: S,
    SelectItem: S,
    DropdownMenu: S,
    DropdownMenuTrigger: ({ children }: { children?: React.ReactNode; asChild?: boolean }) => <>{children}</>,
    DropdownMenuContent: S,
    DropdownMenuLabel: S,
    DropdownMenuSeparator: () => <hr />,
    DropdownMenuCheckboxItem: ({
      children,
      checked,
      onCheckedChange,
    }: {
      children?: React.ReactNode;
      checked?: boolean;
      onCheckedChange?: (checked: boolean) => void;
    }) => (
      <label>
        <input type="checkbox" checked={checked} onChange={(e) => onCheckedChange?.(e.target.checked)} />
        {children}
      </label>
    ),
  };
});

interface TestRow {
  id: string;
  name: string;
  email: string;
}

const columns: ColumnDef<TestRow>[] = [
  { id: 'name', accessorKey: 'name', header: 'Name' },
  { id: 'email', accessorKey: 'email', header: 'Email' },
];

const rows: TestRow[] = [
  { id: '1', name: 'Alice', email: 'alice@test.local' },
  { id: '2', name: 'Bob', email: 'bob@test.local' },
];

function renderGrid(overrides: Partial<React.ComponentProps<typeof DataGrid<TestRow>>> = {}) {
  const onSortingChange = vi.fn();
  const onPaginationChange = vi.fn();
  const onColumnVisibilityChange = vi.fn();
  const onColumnOrderChange = vi.fn();

  const props: React.ComponentProps<typeof DataGrid<TestRow>> = {
    columns,
    data: rows,
    rowCount: rows.length,
    sorting: [],
    onSortingChange,
    pagination: { pageIndex: 0, pageSize: 10 },
    onPaginationChange,
    columnVisibility: {},
    onColumnVisibilityChange,
    columnOrder: ['name', 'email'],
    onColumnOrderChange,
    ...overrides,
  };

  render(<DataGrid {...props} />);

  return { onSortingChange, onPaginationChange, onColumnVisibilityChange, onColumnOrderChange };
}

describe('DataGrid', () => {
  it('renders rows for the given data', () => {
    renderGrid();

    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('bob@test.local')).toBeInTheDocument();
  });

  it('shows an empty message when there are no rows', () => {
    renderGrid({ data: [], rowCount: 0, emptyMessage: 'Nothing here' });

    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('calls onSortingChange when a sortable column header is clicked', async () => {
    const user = userEvent.setup();
    const { onSortingChange } = renderGrid();

    await user.click(screen.getByRole('button', { name: /name/i }));

    expect(onSortingChange).toHaveBeenCalled();
  });

  it('calls onColumnVisibilityChange when a column is toggled off', async () => {
    const user = userEvent.setup();
    const { onColumnVisibilityChange } = renderGrid();

    await user.click(screen.getByRole('checkbox', { name: /email/i }));

    expect(onColumnVisibilityChange).toHaveBeenCalled();
  });

  it('does not render a hidden column', () => {
    renderGrid({ columnVisibility: { email: false } });

    expect(screen.queryByText('bob@test.local')).not.toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
  });
});
