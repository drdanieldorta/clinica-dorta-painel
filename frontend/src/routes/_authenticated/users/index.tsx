import { createFileRoute } from '@tanstack/react-router';
import { useState, useCallback } from 'react';
import { Plus, Users as UsersIcon } from 'lucide-react';
import { useUsers, useDeleteUser, useCreateUser } from '@/hooks/api/use-users';
import type { UserCreate, UserQueryParams } from '@/lib/api/types';
import { UsersTable } from '@/components/users/users-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/ui/page-header';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const initialFormState: UserCreate = {
  external_user_id: '',
  first_name: '',
  last_name: '',
  email: '',
};

const DEFAULT_PAGE_SIZE = 9;

export const Route = createFileRoute('/_authenticated/users/')({
  component: UsersPage,
});

function UsersPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [formData, setFormData] = useState<UserCreate>(initialFormState);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [queryParams, setQueryParams] = useState<UserQueryParams>({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    sort_by: 'created_at',
    sort_order: 'desc',
  });

  const { data, isLoading, isFetching, error, refetch } = useUsers(queryParams);
  const deleteUser = useDeleteUser();
  const createUser = useCreateUser();

  const handleQueryChange = useCallback((params: UserQueryParams) => {
    setQueryParams(params);
  }, []);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (formData.external_user_id && formData.external_user_id.length > 255) {
      errors.external_user_id =
        'O ID externo do paciente deve ter no máximo 255 caracteres';
    }

    if (formData.first_name && formData.first_name.length > 100) {
      errors.first_name = 'O nome deve ter no máximo 100 caracteres';
    }

    if (formData.last_name && formData.last_name.length > 100) {
      errors.last_name = 'O sobrenome deve ter no máximo 100 caracteres';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Insira um endereço de e-mail válido';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateUser = () => {
    if (!validateForm()) return;

    const payload: UserCreate = {
      external_user_id: formData.external_user_id?.trim() || null,
      first_name: formData.first_name?.trim() || null,
      last_name: formData.last_name?.trim() || null,
      email: formData.email?.trim() || null,
    };

    createUser.mutate(payload, {
      onSuccess: () => {
        setIsCreateDialogOpen(false);
        setFormData(initialFormState);
        setFormErrors({});
      },
    });
  };

  const handleCloseCreateDialog = () => {
    setIsCreateDialogOpen(false);
    setFormData(initialFormState);
    setFormErrors({});
  };

  const handleDeleteUser = () => {
    if (deleteUserId) {
      deleteUser.mutate(deleteUserId, {
        onSuccess: () => {
          setDeleteUserId(null);
        },
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-6">
        <PageHeader title="Pacientes" description="Gerencie os pacientes da plataforma" />
        <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 p-6 backdrop-blur-xl">
          <div className="animate-pulse space-y-4">
            <div className="h-10 bg-muted/60 rounded-md w-full" />
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 bg-muted/40 rounded-md" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 md:p-8">
        <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 p-8 text-center backdrop-blur-xl">
          <p className="text-muted-foreground mb-4">
            Falha ao carregar os pacientes. Tente novamente.
          </p>
          <Button onClick={() => refetch()}>Tentar novamente</Button>
        </div>
      </div>
    );
  }

  const users = data?.items ?? [];
  const total = data?.total ?? 0;
  const pageCount = data?.pages ?? 0;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <PageHeader
        title="Pacientes"
        description="Gerencie os pacientes e suas conexões com wearables"
        action={
          <Button onClick={() => setIsCreateDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            Adicionar paciente
          </Button>
        }
      />

      {total > 0 || queryParams.search ? (
        <UsersTable
          data={users}
          total={total}
          page={queryParams.page ?? 1}
          pageSize={queryParams.limit ?? DEFAULT_PAGE_SIZE}
          pageCount={pageCount}
          isLoading={isFetching}
          onDelete={setDeleteUserId}
          isDeleting={deleteUser.isPending}
          onQueryChange={handleQueryChange}
        />
      ) : (
        <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 p-12 text-center backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border/60 bg-muted/40">
            <UsersIcon className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground mb-2">Nenhum paciente encontrado</p>
          <Button
            variant="outline"
            onClick={() => setIsCreateDialogOpen(true)}
            className="mt-4"
          >
            <Plus className="h-4 w-4" />
            Adicionar primeiro paciente
          </Button>
        </div>
      )}

      <Dialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            handleCloseCreateDialog();
          } else {
            setIsCreateDialogOpen(true);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar paciente</DialogTitle>
            <DialogDescription>
              Cadastre um novo paciente para conectar dispositivos wearables e
              coletar dados de saúde.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="external_user_id" className="text-foreground/90">
                ID externo do paciente
              </Label>
              <Input
                id="external_user_id"
                type="text"
                placeholder="ex.: user_12345 ou ID de sistema externo"
                value={formData.external_user_id || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    external_user_id: e.target.value,
                  })
                }
                maxLength={255}
                className="bg-muted border-border"
              />
              {formErrors.external_user_id && (
                <p className="text-xs text-[hsl(var(--destructive-muted))]">
                  {formErrors.external_user_id}
                </p>
              )}
              <p className="text-[10px] text-muted-foreground/70">
                Seu identificador único para este paciente (máx. 255 caracteres)
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="first_name" className="text-foreground/90">
                  Nome
                </Label>
                <Input
                  id="first_name"
                  type="text"
                  placeholder="John"
                  value={formData.first_name || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, first_name: e.target.value })
                  }
                  maxLength={100}
                  className="bg-muted border-border"
                />
                {formErrors.first_name && (
                  <p className="text-xs text-[hsl(var(--destructive-muted))]">
                    {formErrors.first_name}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="last_name" className="text-foreground/90">
                  Sobrenome
                </Label>
                <Input
                  id="last_name"
                  type="text"
                  placeholder="Doe"
                  value={formData.last_name || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, last_name: e.target.value })
                  }
                  maxLength={100}
                  className="bg-muted border-border"
                />
                {formErrors.last_name && (
                  <p className="text-xs text-[hsl(var(--destructive-muted))]">
                    {formErrors.last_name}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-foreground/90">
                E-mail
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="john.doe@example.com"
                value={formData.email || ''}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="bg-muted border-border"
              />
              {formErrors.email && (
                <p className="text-xs text-[hsl(var(--destructive-muted))]">
                  {formErrors.email}
                </p>
              )}
            </div>
          </div>
          <DialogFooter className="gap-3">
            <Button variant="outline" onClick={handleCloseCreateDialog}>
              Cancelar
            </Button>
            <Button onClick={handleCreateUser} disabled={createUser.isPending}>
              {createUser.isPending ? 'Adicionando...' : 'Adicionar paciente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deleteUserId}
        onOpenChange={(open) => !open && setDeleteUserId(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir paciente?</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o
              paciente e todos os dados associados, incluindo:
            </DialogDescription>
          </DialogHeader>
          <div>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              <li>Todas as conexões com dispositivos wearables</li>
              <li>Todos os dados de saúde (sono, atividade)</li>
              <li>Todos os gatilhos de automação deste paciente</li>
            </ul>
            <div className="mt-4 p-3 bg-muted rounded-md">
              <p className="text-xs text-muted-foreground">ID do paciente:</p>
              <code className="font-mono text-sm text-foreground/90">
                {deleteUserId}
              </code>
            </div>
          </div>
          <DialogFooter className="gap-3">
            <Button variant="outline" onClick={() => setDeleteUserId(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteUser}
              disabled={deleteUser.isPending}
            >
              {deleteUser.isPending ? 'Excluindo...' : 'Excluir paciente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
