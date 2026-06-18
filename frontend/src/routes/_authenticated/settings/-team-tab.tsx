import { useState } from 'react';
import {
  Trash2,
  UserPlus,
  Users,
  Mail,
  RotateCw,
  Clock,
  Copy,
  Check,
} from 'lucide-react';
import { useDevelopers, useDeleteDeveloper } from '@/hooks/api/use-developers';
import {
  useInvitations,
  useCreateInvitation,
  useRevokeInvitation,
  useResendInvitation,
} from '@/hooks/api/use-invitations';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { isValidEmail } from '@/lib/utils';
import { copyToClipboard } from '@/lib/utils/clipboard';
import { truncateId } from '@/lib/utils/format';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export function TeamTab() {
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    email: string;
  } | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<{
    id: string;
    email: string;
  } | null>(null);

  const { me } = useAuth();
  const {
    data: developers,
    isLoading: isLoadingDevelopers,
    error: developersError,
    refetch: refetchDevelopers,
  } = useDevelopers();
  const {
    data: invitations,
    isLoading: isLoadingInvitations,
    error: invitationsError,
    refetch: refetchInvitations,
  } = useInvitations();

  const deleteMutation = useDeleteDeveloper();
  const createInvitationMutation = useCreateInvitation();
  const revokeInvitationMutation = useRevokeInvitation();
  const resendInvitationMutation = useResendInvitation();

  const isLoading = isLoadingDevelopers || isLoadingInvitations;

  const handleCopyId = async (id: string) => {
    const success = await copyToClipboard(id, 'ID copiado para a área de transferência');
    if (success) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget.id, {
        onSuccess: () => setDeleteTarget(null),
      });
    }
  };

  const handleInvite = () => {
    const email = inviteEmail.trim();
    if (!email || !isValidEmail(email)) {
      toast.error('Endereço de e-mail inválido');
      return;
    }

    createInvitationMutation.mutate(
      { email },
      {
        onSuccess: () => {
          setInviteEmail('');
          setIsInviteModalOpen(false);
        },
      }
    );
  };

  const handleRevokeInvitation = () => {
    if (revokeTarget) {
      revokeInvitationMutation.mutate(revokeTarget.id, {
        onSuccess: () => setRevokeTarget(null),
      });
    }
  };

  const handleResendInvitation = (id: string) => {
    resendInvitationMutation.mutate(id);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isExpired = (expiresAt: string) => {
    return new Date(expiresAt) < new Date();
  };

  const activeInvitations = invitations?.filter((inv) => {
    if (inv.status === 'failed') return true;
    if (inv.status === 'pending' || inv.status === 'sent') {
      return !isExpired(inv.expires_at);
    }
    return false;
  });

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-muted rounded-md w-full" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-muted/50 rounded-md" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (developersError || invitationsError) {
    return (
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl p-12 text-center">
        <p className="text-muted-foreground mb-4">Falha ao carregar os dados da equipe</p>
        <Button
          onClick={() => {
            refetchDevelopers();
            refetchInvitations();
          }}
        >
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-medium text-foreground">Membros da equipe</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Gerencie sua equipe e os respectivos acessos
          </p>
        </div>
        <Button onClick={() => setIsInviteModalOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Convidar membro
        </Button>
      </div>

      {/* Pending Invitations */}
      {activeInvitations && activeInvitations.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border/60">
            <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-[hsl(var(--warning-muted))]" />
              Convites pendentes
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              Convites que aguardam aceitação
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/60 text-left">
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    E-mail
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Enviado
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Expira
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {activeInvitations.map((invitation) => (
                  <tr
                    key={invitation.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-foreground/90">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        {invitation.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground">
                      {formatDate(invitation.created_at)}
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground">
                      {formatDate(invitation.expires_at)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium uppercase ${
                          invitation.status === 'sent' ||
                          invitation.status === 'pending'
                            ? 'bg-[hsl(var(--success-muted)/0.15)] text-[hsl(var(--success-muted))]'
                            : invitation.status === 'failed'
                              ? 'bg-[hsl(var(--destructive-muted)/0.15)] text-[hsl(var(--destructive-muted))]'
                              : 'bg-[hsl(var(--warning-muted)/0.15)] text-[hsl(var(--warning-muted))]'
                        }`}
                      >
                        {invitation.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleResendInvitation(invitation.id)}
                          disabled={resendInvitationMutation.isPending}
                          title="Reenviar convite"
                        >
                          <RotateCw className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive-outline"
                          size="icon"
                          onClick={() =>
                            setRevokeTarget({
                              id: invitation.id,
                              email: invitation.email,
                            })
                          }
                          disabled={revokeInvitationMutation.isPending}
                          title="Revogar convite"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Team Members Table */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border/60">
          <h3 className="text-sm font-medium text-foreground">Desenvolvedores</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Todos os membros da equipe com acesso a esta organização
          </p>
        </div>

        {developers && developers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/60 text-left">
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    E-mail
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Criado em
                  </th>
                  <th className="px-6 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {developers.map((developer) => (
                  <tr
                    key={developer.id}
                    className="hover:bg-muted/40 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-foreground/90">
                      {developer.first_name || developer.last_name ? (
                        <span>
                          {[developer.first_name, developer.last_name]
                            .filter(Boolean)
                            .join(' ')}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/70">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-foreground/90">
                      {developer.email}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-xs bg-muted text-foreground/90 px-2 py-1 rounded">
                          {truncateId(developer.id)}
                        </code>
                        <Button
                          variant="ghost-faded"
                          size="icon-sm"
                          onClick={() => handleCopyId(developer.id)}
                          title="Copiar ID"
                        >
                          {copiedId === developer.id ? (
                            <Check className="h-3 w-3 text-[hsl(var(--success-muted))]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </Button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground">
                      {formatDate(developer.created_at)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                        {me?.id !== developer.id && (
                          <Button
                            variant="destructive-outline"
                            size="icon"
                            onClick={() =>
                              setDeleteTarget({
                                id: developer.id,
                                email: developer.email,
                              })
                            }
                            disabled={deleteMutation.isPending}
                            title="Remover membro da equipe"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground/60 mx-auto mb-4" />
            <p className="text-muted-foreground mb-2">Nenhum membro na equipe ainda</p>
            <p className="text-sm text-muted-foreground mb-4">
              Convide seu primeiro membro de equipe para começar
            </p>
            <Button
              variant="outline"
              onClick={() => setIsInviteModalOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              Convidar membro
            </Button>
          </div>
        )}
      </div>

      {/* Invite Dialog */}
      <Dialog
        open={isInviteModalOpen}
        onOpenChange={(open) => {
          setIsInviteModalOpen(open);
          if (!open) setInviteEmail('');
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Convidar membro da equipe</DialogTitle>
            <DialogDescription>
              Envie um convite para entrar na sua equipe
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-4">
            <Label
              htmlFor="invite_email"
              className="text-xs text-foreground/90"
            >
              Endereço de e-mail
            </Label>
            <Input
              id="invite_email"
              type="email"
              placeholder="colega@exemplo.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  inviteEmail.trim() &&
                  isValidEmail(inviteEmail.trim())
                ) {
                  handleInvite();
                }
              }}
              className="bg-muted border-border"
            />
            <p className="text-[10px] text-muted-foreground/70">
              A pessoa receberá um e-mail com instruções para entrar
            </p>
          </div>
          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setIsInviteModalOpen(false);
                setInviteEmail('');
              }}
              disabled={createInvitationMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleInvite}
              disabled={
                createInvitationMutation.isPending ||
                !inviteEmail.trim() ||
                !isValidEmail(inviteEmail.trim())
              }
            >
              {createInvitationMutation.isPending
                ? 'Enviando...'
                : 'Enviar convite'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Team Member Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remover membro da equipe</DialogTitle>
            <DialogDescription>
              Tem certeza de que deseja remover{' '}
              <span className="font-medium text-foreground/90">
                {deleteTarget?.email}
              </span>{' '}
              da equipe? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Removendo...' : 'Remover'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Invitation Dialog */}
      <Dialog open={!!revokeTarget} onOpenChange={() => setRevokeTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Revogar convite</DialogTitle>
            <DialogDescription>
              Tem certeza de que deseja revogar o convite de{' '}
              <span className="font-medium text-foreground/90">
                {revokeTarget?.email}
              </span>
              ? A pessoa não poderá mais entrar.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-3">
            <Button
              variant="outline"
              onClick={() => setRevokeTarget(null)}
              disabled={revokeInvitationMutation.isPending}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleRevokeInvitation}
              disabled={revokeInvitationMutation.isPending}
            >
              {revokeInvitationMutation.isPending ? 'Revogando...' : 'Revogar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
