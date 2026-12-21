import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { formatDatePT, roleLabel } from '../../lib/format';
import { updateUserProfileAdmin } from '../../lib/erpService';
import {
  ConfirmDialog,
  EmptyState,
  KPICard,
  ModuleHeader,
  StatusIndicator,
} from '../ui/ERPPrimitives';
import type { UserProfile, UserRole, UserStatus } from '../../types/erp';

interface UsersPermissionsViewProps {
  users: UserProfile[];
  currentUserId: string;
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const ROLES: UserRole[] = [
  'admin',
  'direccao',
  'financas',
  'comercial',
  'operacoes',
  'rh',
  'colaborador',
  'visualizador',
];

const STATUSES: UserStatus[] = ['activo', 'pendente', 'inactivo'];

const MATRIX_ROWS = [
  { group: 'Comercial, Clientes, Fornecedores, Serviços e Vendas', write: 'Admin, Coordenação Executiva, Comercial, Finanças' },
  { group: 'Compras e Stock / Inventário', write: 'Admin, Coordenação Executiva, Finanças, Operações' },
  { group: 'Finanças, Caixa e Bancos, Contas a Pagar/Receber, Quotas', write: 'Admin, Coordenação Executiva, Finanças' },
  { group: 'Recursos Humanos e Assiduidade', write: 'Admin, Coordenação Executiva, RH' },
  { group: 'Ordens de Serviço, Projectos/Tarefas e Agenda', write: 'Admin, Coordenação Executiva, Operações, Comercial, Colaborador' },
  { group: 'Documentos Internos (A4)', write: 'Admin, Coordenação Executiva, Comercial, Finanças, Operações' },
  { group: 'Utilizadores, Permissões e Configurações', write: 'Apenas Administrador (Direcção Geral)' },
];

export const UsersPermissionsView: React.FC<UsersPermissionsViewProps> = ({
  users,
  currentUserId,
  isAdmin,
  onRefresh,
  onToast,
}) => {
  const [pendingChange, setPendingChange] = useState<{
    user: UserProfile;
    role: UserRole;
    status: UserStatus;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const confirmUpdate = async () => {
    if (!pendingChange) return;
    setSaving(true);
    try {
      await updateUserProfileAdmin(
        pendingChange.user.id,
        { role: pendingChange.role, status: pendingChange.status },
        pendingChange.user.displayName,
      );
      onToast('success', `Permissões de ${pendingChange.user.displayName} actualizadas.`);
      setPendingChange(null);
      await onRefresh();
    } catch {
      onToast('error', 'Não foi possível actualizar as permissões.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        title="Utilizadores e Permissões"
        description="Gestão de acessos, activação de contas Google e controlo de permissões (RBAC) da equipa Control Z Estúdios."
      />

      {!isAdmin ? (
        <div className="bento-card p-6 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-[#001C4D] mx-auto" />
          <h2 className="text-sm font-semibold text-slate-900">Acesso reservado à Direcção Geral</h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Apenas administradores podem consultar todos os perfis e alterar cargos ou estados de activação. Consulte abaixo a matriz de permissões em vigor.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KPICard label="Contas registadas" value={String(users.length)} tone="navy" />
            <KPICard
              label="Utilizadores activos"
              value={String(users.filter((u) => u.status === 'activo').length)}
              tone="success"
            />
            <KPICard
              label="Pendentes de aprovação"
              value={String(users.filter((u) => u.status === 'pendente').length)}
              tone="amber"
            />
          </div>

          {users.length === 0 ? (
            <EmptyState
              title="Sem outros utilizadores registados"
              description="Quando os restantes sócios iniciarem sessão com Google, aparecerão aqui como pendentes para que possa activar o acesso e atribuir o cargo adequado."
            />
          ) : (
            <div className="bento-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100/80 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                      <th className="px-4 py-2.5">Utilizador</th>
                      <th className="px-4 py-2.5">E-mail</th>
                      <th className="px-4 py-2.5">Cargo / Perfil</th>
                      <th className="px-4 py-2.5">Estado</th>
                      <th className="px-4 py-2.5">Criado em</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => {
                      const isSelf = u.uid === currentUserId;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {u.displayName} {isSelf && <span className="text-[11px] text-[#001C4D]">(eu)</span>}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 font-mono text-[11px]">{u.email}</td>
                          <td className="px-4 py-2.5">
                            <select
                              value={u.role}
                              disabled={isSelf}
                              aria-label={`Cargo de ${u.displayName}`}
                              onChange={(e) =>
                                setPendingChange({
                                  user: u,
                                  role: e.target.value as UserRole,
                                  status: u.status,
                                })
                              }
                              className="px-3 py-1.5 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:outline-none focus:border-[#001C4D] disabled:opacity-60"
                            >
                              {ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {roleLabel(r)}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-2.5">
                            {isSelf ? (
                              <StatusIndicator value={u.status} />
                            ) : (
                              <select
                                value={u.status}
                                aria-label={`Estado de ${u.displayName}`}
                                onChange={(e) =>
                                  setPendingChange({
                                    user: u,
                                    role: u.role,
                                    status: e.target.value as UserStatus,
                                  })
                                }
                                className="px-3 py-1.5 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:outline-none focus:border-[#001C4D]"
                              >
                                {STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s === 'activo' ? 'Activo' : s === 'pendente' ? 'Pendente' : 'Inactivo'}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-600">
                            {formatDatePT(u.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Permissions Matrix */}
      <div className="bento-card overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#001C4D]">Matriz de permissões por área funcional</h3>
          <p className="text-xs text-slate-500">
            Regras aplicadas directamente no servidor pelo Cloud Firestore (RBAC).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="px-4 py-2.5">Área / Módulos</th>
                <th className="px-4 py-2.5">Consulta</th>
                <th className="px-4 py-2.5">Criação, Edição e Arquivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MATRIX_ROWS.map((row) => (
                <tr key={row.group}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{row.group}</td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {row.group.startsWith('Utilizadores') ? 'Apenas Admin' : 'Todos os membros activos'}
                  </td>
                  <td className="px-4 py-2.5 text-[#001C4D] font-medium">{row.write}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingChange)}
        title="Confirmar alteração de permissões"
        message={
          pendingChange
            ? `Alterar o perfil de «${pendingChange.user.displayName}» para ${roleLabel(pendingChange.role)} (${pendingChange.status})? Esta operação será registada na auditoria.`
            : ''
        }
        confirmLabel="Aplicar alteração"
        tone="amber"
        loading={saving}
        onConfirm={confirmUpdate}
        onCancel={() => setPendingChange(null)}
      />
    </div>
  );
};
