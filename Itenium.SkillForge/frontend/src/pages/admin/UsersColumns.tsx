import type { ColumnDef } from '@tanstack/react-table';
import { Button } from '@itenium-forge/ui';
import type { User } from '@/api/users';

export function createUsersColumns(t: (key: string) => string, onEdit: (user: User) => void): ColumnDef<User, never>[] {
  return [
    { id: 'userName', accessorKey: 'userName', header: t('users.username') },
    { id: 'firstName', accessorKey: 'firstName', header: t('users.firstName') },
    { id: 'lastName', accessorKey: 'lastName', header: t('users.lastName') },
    { id: 'email', accessorKey: 'email', header: t('users.email') },
    {
      id: 'roles',
      accessorKey: 'roles',
      header: t('users.roles'),
      enableSorting: false,
      cell: ({ row }) => row.original.roles.join(', '),
    },
    {
      id: 'actions',
      header: t('users.actions'),
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => onEdit(row.original)}>
          {t('common.edit')}
        </Button>
      ),
    },
  ];
}
