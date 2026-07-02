import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Button,
  Checkbox,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@itenium-forge/ui';
import { fetchUserTeams } from '@/api/client';
import { createUser, updateUser, type User } from '@/api/users';

const ROLE_OPTIONS = ['backoffice', 'manager', 'learner'];

const createFormSchema = (t: (key: string) => string, isEdit: boolean) =>
  z.object({
    userName: isEdit ? z.string().optional() : z.string().min(1, t('users.usernameRequired')),
    email: z.string().min(1, t('users.emailRequired')).email(t('users.emailInvalid')),
    firstName: z.string().min(1, t('users.firstNameRequired')),
    lastName: z.string().min(1, t('users.lastNameRequired')),
    password: isEdit ? z.string().optional() : z.string().min(16, t('users.passwordMinLength')),
    roles: z.array(z.string()),
    teamIds: z.array(z.number()),
  });

type FormData = z.infer<ReturnType<typeof createFormSchema>>;

interface UserFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User;
}

export function UserFormSheet({ open, onOpenChange, user }: UserFormSheetProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isEdit = !!user;
  const formSchema = createFormSchema(t, isEdit);

  const { data: teams } = useQuery({ queryKey: ['teams'], queryFn: fetchUserTeams });

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      userName: '',
      email: '',
      firstName: '',
      lastName: '',
      password: '',
      roles: [],
      teamIds: [],
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        userName: user?.userName ?? '',
        email: user?.email ?? '',
        firstName: user?.firstName ?? '',
        lastName: user?.lastName ?? '',
        password: '',
        roles: user?.roles ?? [],
        teamIds: user?.teamIds ?? [],
      });
    }
  }, [open, user, form]);

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createUser>[0]) => createUser(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('users.userCreated'));
      onOpenChange(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Parameters<typeof updateUser>[1] }) => updateUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('users.userUpdated'));
      onOpenChange(false);
    },
  });

  const onSubmit = (data: FormData) => {
    if (user) {
      updateMutation.mutate({
        id: user.id,
        payload: {
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          roles: data.roles,
          teamIds: data.teamIds,
        },
      });
    } else if (data.userName && data.password) {
      createMutation.mutate({
        userName: data.userName,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        password: data.password,
        roles: data.roles,
        teamIds: data.teamIds,
      });
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{isEdit ? t('users.editUser') : t('users.addUser')}</SheetTitle>
          <SheetDescription>{isEdit ? t('users.editUserDescription') : t('users.addUserDescription')}</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 px-4">
            {!isEdit && (
              <FormField
                control={form.control}
                name="userName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('users.username')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('users.email')}</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('users.firstName')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('users.lastName')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {!isEdit && (
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('users.password')}</FormLabel>
                    <FormControl>
                      <Input type="password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="roles"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('users.roles')}</FormLabel>
                  <div className="space-y-2">
                    {ROLE_OPTIONS.map((role) => (
                      <label key={role} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={field.value.includes(role)}
                          onCheckedChange={(checked: boolean) => {
                            field.onChange(
                              checked ? [...field.value, role] : field.value.filter((r: string) => r !== role),
                            );
                          }}
                        />
                        {role}
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="teamIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('users.teams')}</FormLabel>
                  <div className="space-y-2">
                    {(teams ?? []).map((team) => (
                      <label key={team.id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={field.value.includes(team.id)}
                          onCheckedChange={(checked: boolean) => {
                            field.onChange(
                              checked ? [...field.value, team.id] : field.value.filter((id: number) => id !== team.id),
                            );
                          }}
                        />
                        {team.name}
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <SheetFooter className="px-0">
              <Button type="submit" disabled={isSubmitting}>
                {t('users.save')}
              </Button>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t('users.cancel')}
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
