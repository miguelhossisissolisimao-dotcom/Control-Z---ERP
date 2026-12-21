import React, { useMemo, useState } from 'react';
import { Banknote } from 'lucide-react';
import { formatKz } from '../../lib/format';
import { PLAN_PROFIT_DISTRIBUTION } from '../../data/businessPlanV31';
import { updateRecord } from '../../lib/erpService';
import { ConfirmDialog } from '../ui/ERPPrimitives';
import { GenericERPModule } from './GenericERPModule';
import { StatusIndicator } from '../ui/ERPPrimitives';
import type { Shareholder } from '../../types/erp';

interface ShareholdersViewProps {
  items: Shareholder[];
  loading: boolean;
  canWrite: boolean;
  onRefresh: () => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const ShareholdersView: React.FC<ShareholdersViewProps> = ({
  items,
  loading,
  canWrite,
  onRefresh,
  onToast,
}) => {
  const [payTarget, setPayTarget] = useState<Shareholder | null>(null);
  const [paying, setPaying] = useState(false);

  const totals = useMemo(() => {
    const active = items.filter((s) => !s.archived);
    const total = active.reduce((a, b) => a + (Number(b.totalQuota) || 0), 0);
    const paid = active.reduce((a, b) => a + (Number(b.paidAmount) || 0), 0);
    return { total, paid, count: active.length };
  }, [items]);

  const confirmInstallment = async () => {
    if (!payTarget) return;
    setPaying(true);
    try {
      const nextInstallments = Math.min(6, (Number(payTarget.paidInstallments) || 0) + 1);
      const nextPaid = Math.min(
        Number(payTarget.totalQuota) || 0,
        (Number(payTarget.paidAmount) || 0) + (Number(payTarget.monthlyInstallment) || 0),
      );
      const nextStatus =
        nextPaid >= (Number(payTarget.totalQuota) || 0) ? 'integralizado' : 'parcial';

      await updateRecord(
        'shareholders',
        payTarget.id,
        {
          paidInstallments: nextInstallments,
          paidAmount: nextPaid,
          status: nextStatus,
        },
        'Investidores e Quotas',
        `Registou prestação #${nextInstallments}/6 de ${payTarget.name} (${formatKz(payTarget.monthlyInstallment)}).`,
        'aviso',
      );
      onToast(
        'success',
        `Prestação #${nextInstallments}/6 registada para ${payTarget.name}.`,
      );
      setPayTarget(null);
      await onRefresh();
    } catch {
      onToast('error', 'Não foi possível registar a prestação.');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-5">
      <GenericERPModule<Shareholder>
        collectionName="shareholders"
        title="Investidores e Quotas"
        description="Quadro dos 9 sócios da Control Z Estúdios (Anexo A do Plano v3.1): capital social de 552.000 Kz, 6 prestações mensais (Jan–Jun 2027, limite 14/06/2027)."
        primaryLabel="Registar sócio"
        emptyTitle="Quadro de sócios vazio"
        emptyDescription="Carregue os dados do Plano de Negócio v3.1 no Dashboard ou registe manualmente os sócios e respectivas quotas."
        items={items}
        loading={loading}
        canWrite={canWrite}
        titleField="name"
        codePrefix="SOC"
        statusOptions={[
          { value: 'pendente', label: 'Pendente' },
          { value: 'parcial', label: 'Parcial' },
          { value: 'em_dia', label: 'Em dia' },
          { value: 'integralizado', label: 'Integralizado' },
        ]}
        searchKeys={(s) => `${s.code ?? ''} ${s.name} ${s.condition ?? ''} ${s.quotaType} ${s.rolesSummary ?? ''}`}
        kpis={[
          { label: 'Sócios activos', value: (arr) => String(arr.length), tone: 'navy' },
          {
            label: 'Capital social subscrito',
            value: (arr) => formatKz(arr.reduce((a, b) => a + (Number(b.totalQuota) || 0), 0)),
            hint: () => 'Meta Plano v3.1: 552.000 Kz',
            tone: 'navy',
          },
          {
            label: 'Capital recolhido',
            value: (arr) => formatKz(arr.reduce((a, b) => a + (Number(b.paidAmount) || 0), 0)),
            tone: 'success',
          },
          {
            label: 'Saldo por integralizar',
            value: (arr) =>
              formatKz(
                arr.reduce(
                  (a, b) => a + Math.max(0, (Number(b.totalQuota) || 0) - (Number(b.paidAmount) || 0)),
                  0,
                ),
              ),
            tone: 'amber',
          },
        ]}
        columns={[
          { key: 'code', label: 'Código', render: (s) => <span className="font-mono text-slate-600">{s.code || '—'}</span> },
          {
            key: 'name',
            label: 'Sócio / Investidor',
            render: (s) => (
              <div>
                <div className="font-medium text-slate-900">{s.name}</div>
                <div className="text-[11px] text-slate-500">{s.condition || 'Sócio'}</div>
              </div>
            ),
          },
          { key: 'quotaType', label: 'Tipo' },
          { key: 'monthlyInstallment', label: 'Prestação/mês', align: 'right', render: (s) => formatKz(s.monthlyInstallment) },
          {
            key: 'paidInstallments',
            label: 'Prestações',
            align: 'center',
            render: (s) => <span className="font-mono tabular-nums">{s.paidInstallments ?? 0}/6</span>,
          },
          { key: 'paidAmount', label: 'Pago', align: 'right', render: (s) => <span className="text-emerald-700 font-medium">{formatKz(s.paidAmount)}</span> },
          { key: 'totalQuota', label: 'Quota total', align: 'right', render: (s) => <span className="font-medium">{formatKz(s.totalQuota)}</span> },
          { key: 'status', label: 'Estado', render: (s) => <StatusIndicator value={s.status} /> },
        ]}
        fields={[
          { name: 'code', label: 'Código', section: 'Identificação', type: 'text', placeholder: 'SOC-010' },
          { name: 'name', label: 'Nome completo', section: 'Identificação', type: 'text', required: true },
          { name: 'condition', label: 'Condição', section: 'Identificação', type: 'text', placeholder: 'Investidor / Co-Fundador' },
          {
            name: 'quotaType',
            label: 'Tipo de quota',
            section: 'Quota e Prestações',
            type: 'select',
            required: true,
            defaultValue: 'Normal',
            options: [
              { value: 'Fundador', label: 'Fundador (66.000 Kz)' },
              { value: 'Normal', label: 'Normal (66.000 Kz)' },
              { value: 'Reduzida', label: 'Reduzida (45.000 Kz)' },
            ],
          },
          { name: 'totalQuota', label: 'Quota total (Kz)', section: 'Quota e Prestações', type: 'number', required: true, min: 0, defaultValue: 66000 },
          { name: 'monthlyInstallment', label: 'Prestação mensal (Kz)', section: 'Quota e Prestações', type: 'number', required: true, min: 0, defaultValue: 11000 },
          { name: 'paidInstallments', label: 'Prestações pagas (0 a 6)', section: 'Quota e Prestações', type: 'number', min: 0, max: 6, defaultValue: 0 },
          { name: 'paidAmount', label: 'Valor pago acumulado (Kz)', section: 'Quota e Prestações', type: 'number', required: true, min: 0, defaultValue: 0 },
          {
            name: 'status',
            label: 'Estado',
            section: 'Quota e Prestações',
            type: 'select',
            required: true,
            defaultValue: 'pendente',
            options: [
              { value: 'pendente', label: 'Pendente' },
              { value: 'parcial', label: 'Parcial' },
              { value: 'em_dia', label: 'Em dia' },
              { value: 'integralizado', label: 'Integralizado' },
            ],
          },
          { name: 'rolesSummary', label: 'Funções na Control Z Estúdios', section: 'Funções e Notas', type: 'textarea' },
          { name: 'notes', label: 'Observações', section: 'Funções e Notas', type: 'textarea' },
        ]}
        extraRowActions={
          canWrite
            ? [
                {
                  label: 'Registar prestação mensal',
                  icon: <Banknote className="w-3.5 h-3.5" />,
                  show: (s) => (Number(s.paidAmount) || 0) < (Number(s.totalQuota) || 0),
                  onClick: (s) => setPayTarget(s),
                },
              ]
            : undefined
        }
        onRefresh={onRefresh}
        onToast={onToast}
      />

      {/* Profit distribution policy card */}
      <div className="bento-card p-6">
        <h3 className="text-[15px] font-semibold text-[#001C4D]">
          Política de distribuição de resultados (Secção 12.11 do Plano v3.1)
        </h3>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Enquanto a Fase 2 não estiver concluída, 100% do resultado operacional é reinvestido. Após conclusão, aplica-se a repartição abaixo (sujeita a aprovação em Assembleia):
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {PLAN_PROFIT_DISTRIBUTION.map((p, idx) => {
            const accents = [
              'from-[#001C4D] to-[#0D2E6B]',
              'from-[#1D4ED8] to-[#3B82F6]',
              'from-[#F5A623] to-[#FFB800]',
              'from-[#0F172A] to-[#334155]',
            ];
            const accent = accents[idx % accents.length];
            return (
              <div
                key={p.label}
                className="p-4 rounded-[20px] bg-[#F8FAFC] border border-slate-100 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <div className="text-2xl font-bold tabular-nums text-[#001C4D]">{p.percent}%</div>
                  <span className={`w-8 h-2.5 rounded-full bg-gradient-to-r ${accent}`} />
                </div>
                <div className="mt-2.5 text-xs font-semibold text-slate-900">{p.label}</div>
                <div className="mt-1 text-[11px] text-slate-500 leading-snug">{p.note}</div>
              </div>
            );
          })}
        </div>
        {totals.total > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
            <span>Progresso de recolha: <strong className="tabular-nums text-[#001C4D]">{Math.round((totals.paid / totals.total) * 100)}%</strong></span>
            <span>Prazo contratual: <strong className="tabular-nums">14/06/2027</strong></span>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(payTarget)}
        title="Registar pagamento de prestação"
        message={
          payTarget
            ? `Confirmar o recebimento de 1 prestação mensal de ${formatKz(payTarget.monthlyInstallment)} para «${payTarget.name}»? A operação será registada na auditoria.`
            : ''
        }
        confirmLabel="Confirmar recebimento"
        tone="navy"
        loading={paying}
        onConfirm={confirmInstallment}
        onCancel={() => setPayTarget(null)}
      />
    </div>
  );
};
