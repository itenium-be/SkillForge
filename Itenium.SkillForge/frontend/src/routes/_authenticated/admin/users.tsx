import { createFileRoute } from '@tanstack/react-router';
import { Users } from '@/pages/admin/Users';

export const Route = createFileRoute('/_authenticated/admin/users')({
  component: Users,
});
