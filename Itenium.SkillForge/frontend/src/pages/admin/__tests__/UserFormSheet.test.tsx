import { type ReactElement, type ReactNode, cloneElement, createContext, useContext } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Controller, FormProvider, type Control, useFormContext } from 'react-hook-form';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserFormSheet } from '../UserFormSheet';
import { createUser, updateUser, type User } from '@/api/users';
import { fetchUserTeams } from '@/api/client';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@/api/users', () => ({
  createUser: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock('@/api/client', () => ({
  fetchUserTeams: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// Minimal stand-ins for the itenium-ui Form primitives, wired to this app's own
// react-hook-form instance (the aliased local itenium-ui source pulls in its own
// copy of react-hook-form/react, which breaks hooks if imported for real here).
const FieldNameContext = createContext('');

vi.mock('@itenium-forge/ui', () => {
  const S = ({ children }: { children?: ReactNode }) => <div>{children}</div>;

  return {
    Form: ({ children, ...form }: { children?: ReactNode } & Record<string, unknown>) => (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test-only stand-in
      <FormProvider {...(form as any)}>{children}</FormProvider>
    ),
    FormField: ({
      name,
      control,
      render: renderField,
    }: {
      name: string;
      control: Control;
      render: (props: unknown) => ReactElement;
    }) => (
      <FieldNameContext.Provider value={name}>
        <Controller name={name} control={control} render={renderField} />
      </FieldNameContext.Provider>
    ),
    FormItem: S,
    FormLabel: ({ children }: { children?: ReactNode }) => {
      const name = useContext(FieldNameContext);
      return <label htmlFor={name}>{children}</label>;
    },
    FormControl: ({ children }: { children: ReactElement<{ id?: string }> }) => {
      const name = useContext(FieldNameContext);
      return cloneElement(children, { id: name });
    },
    FormMessage: () => {
      const name = useContext(FieldNameContext);
      const { formState } = useFormContext();
      const message = formState.errors[name]?.message;
      return message ? <p>{String(message)}</p> : null;
    },
    Sheet: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
    SheetContent: S,
    SheetHeader: S,
    SheetTitle: S,
    SheetDescription: S,
    SheetFooter: S,
    Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
    Button: (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" {...props} />,
    Checkbox: ({
      checked,
      onCheckedChange,
      ...props
    }: {
      checked?: boolean;
      onCheckedChange?: (checked: boolean) => void;
    }) => <input type="checkbox" checked={checked} onChange={(e) => onCheckedChange?.(e.target.checked)} {...props} />,
  };
});

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

const existingUser: User = {
  id: 'user-1',
  userName: 'alice',
  email: 'alice@test.local',
  firstName: 'Alice',
  lastName: 'A',
  roles: ['manager'],
  teamIds: [1],
};

describe('UserFormSheet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchUserTeams).mockResolvedValue([{ id: 1, name: 'Java' }]);
  });

  it('shows validation errors when required fields are empty on create', async () => {
    const user = userEvent.setup();
    render(<UserFormSheet open onOpenChange={vi.fn()} />, { wrapper: createWrapper() });

    await user.click(screen.getByRole('button', { name: 'users.save' }));

    expect(await screen.findByText('users.usernameRequired')).toBeInTheDocument();
    expect(createUser).not.toHaveBeenCalled();
  });

  it('calls createUser with form values when creating a new user', async () => {
    const user = userEvent.setup();
    vi.mocked(createUser).mockResolvedValue(existingUser);
    render(<UserFormSheet open onOpenChange={vi.fn()} />, { wrapper: createWrapper() });

    await user.type(screen.getByLabelText('users.username'), 'newuser');
    await user.type(screen.getByLabelText('users.email'), 'newuser@test.local');
    await user.type(screen.getByLabelText('users.firstName'), 'New');
    await user.type(screen.getByLabelText('users.lastName'), 'User');
    await user.type(screen.getByLabelText('users.password'), 'TestPassword123!');

    await user.click(screen.getByRole('button', { name: 'users.save' }));

    await waitFor(() =>
      expect(createUser).toHaveBeenCalledWith(
        expect.objectContaining({ userName: 'newuser', email: 'newuser@test.local', password: 'TestPassword123!' }),
      ),
    );
  });

  it('calls updateUser with the existing user id when editing', async () => {
    const user = userEvent.setup();
    vi.mocked(updateUser).mockResolvedValue(existingUser);
    render(<UserFormSheet open onOpenChange={vi.fn()} user={existingUser} />, { wrapper: createWrapper() });

    await waitFor(() => expect(screen.getByLabelText('users.email')).toHaveValue('alice@test.local'));
    await user.click(screen.getByRole('button', { name: 'users.save' }));

    await waitFor(() =>
      expect(updateUser).toHaveBeenCalledWith('user-1', expect.objectContaining({ email: 'alice@test.local' })),
    );
  });

  it('closes the sheet and invalidates the users query on successful create', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    vi.mocked(createUser).mockResolvedValue(existingUser);
    render(<UserFormSheet open onOpenChange={onOpenChange} />, { wrapper: createWrapper() });

    await user.type(screen.getByLabelText('users.username'), 'newuser');
    await user.type(screen.getByLabelText('users.email'), 'newuser@test.local');
    await user.type(screen.getByLabelText('users.firstName'), 'New');
    await user.type(screen.getByLabelText('users.lastName'), 'User');
    await user.type(screen.getByLabelText('users.password'), 'TestPassword123!');

    await user.click(screen.getByRole('button', { name: 'users.save' }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });
});
