import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  exportToCSV,
  formatDatePT,
  formatDateTimePT,
  formatKz,
  statusLabel,
} from '../../lib/format';
import { PLAN_PROFIT_DISTRIBUTION } from '../../data/businessPlanV31';
import { KPICard, ModuleHeader, StatusIndicator } from '../ui/ERPPrimitives';
import type { ERPDataSnapshot, SystemSettings } from '../../types/erp';

type ReportTab = 'financeiro' | 'comercial' | 'quotas' | 'operacoes' | 'stock' | 'auditoria';

interface ReportsViewProps {
  data: ERPDataSnapshot;
  settings: SystemSettings;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ data, settings, onToast }) => {
  const [tab, setTab] = useState<ReportTab>('financeiro');

  const summary = useMemo(() => {
    const txs = data.transactions.filter((t) => !t.archived && t.status !== 'anulado');
    const receitas = txs.filter((t) => t.type === 'receita').reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const despesas = txs.filter((t) => t.type === 'despesa').reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const reinvest = txs.filter((t) => t.type === 'reinvestimento').reduce((a, b) => a + (Number(b.amount) || 0), 0);
    const resultado = receitas - despesas - reinvest;
    const provisaoFiscal = receitas * ((settings.fiscalProvisionRate ?? 7) / 100);
    const custoVariavelRef = receitas * ((settings.variableCostRate ?? 28) / 100);

    const vendas = data.sales.filter((s) => !s.archived && s.status !== 'cancelado');
    const vendasTotal = vendas.reduce((a, b) => a + (Number(b.totalAmount) || 0), 0);
    const sinalTotal = vendas.reduce((a, b) => a + (Number(b.depositAmount) || 0), 0);

    const quotas = data.shareholders.filter((s) => !s.archived);
    const capitalSubscrito = quotas.reduce((a, b) => a + (Number(b.totalQuota) || 0), 0);
    const capitalPago = quotas.reduce((a, b) => a + (Number(b.paidAmount) || 0), 0);

    const stock = data.inventory.filter((i) => !i.archived);
    const stockValor = stock.reduce((a, b) => a + (Number(b.quantity) || 0) * (Number(b.unitCost) || 0), 0);

    return {
      txs,
      receitas,
      despesas,
      reinvest,
      resultado,
      provisaoFiscal,
      custoVariavelRef,
      vendas,
      vendasTotal,
      sinalTotal,
      quotas,
      capitalSubscrito,
      capitalPago,
      stock,
      stockValor,
    };
  }, [data, settings]);

  const handleExport = () => {
    if (tab === 'financeiro') {
      exportToCSV(
        'relatorio_financeiro_controlz',
        ['Data', 'Tipo', 'Categoria', 'Área', 'Descrição', 'Valor (Kz)', 'Estado'],
        summary.txs.map((t) => [t.date, t.type, t.category, t.serviceArea ?? '', t.description, t.amount, t.status]),
      );
    } else if (tab === 'comercial') {
      exportToCSV(
        'relatorio_comercial_controlz',
        ['Código', 'Data', 'Cliente', 'Serviço', 'Total (Kz)', 'Sinal (Kz)', 'Estado'],
        summary.vendas.map((s) => [s.code ?? '', s.date, s.clientName, s.serviceName, s.totalAmount, s.depositAmount ?? 0, s.status]),
      );
    } else if (tab === 'quotas') {
      exportToCSV(
        'relatorio_quotas_controlz',
        ['Sócio', 'Condição', 'Tipo', 'Quota Total (Kz)', 'Pago (Kz)', 'Por Pagar (Kz)', 'Estado'],
        summary.quotas.map((q) => [
          q.name,
          q.condition ?? '',
          q.quotaType,
          q.totalQuota,
          q.paidAmount,
          Math.max(0, q.totalQuota - q.paidAmount),
          q.status,
        ]),
      );
    } else if (tab === 'stock') {
      exportToCSV(
        'relatorio_inventario_controlz',
        ['Código', 'Item', 'Fase', 'Qtd.', 'Custo Unit. (Kz)', 'Total (Kz)', 'Base', 'Estado'],
        summary.stock.map((i) => [
          i.code ?? '',
          i.name,
          i.phase ?? '',
          i.quantity,
          i.unitCost,
          i.quantity * i.unitCost,
          i.priceBase ?? '',
          i.status,
        ]),
      );
    } else if (tab === 'auditoria') {
      exportToCSV(
        'auditoria_controlz',
        ['Data/Hora', 'Módulo', 'Acção', 'Utilizador', 'Severidade', 'Resumo'],
        data.auditLogs.map((l) => [formatDateTimePT(l.createdAt), l.module, l.action, l.authorName, l.severity, l.summary]),
      );
    } else {
      exportToCSV(
        'relatorio_operacoes_controlz',
        ['Código', 'Tipo', 'Título', 'Responsável', 'Prazo', 'Estado'],
        data.projects
          .filter((p) => !p.archived)
          .map((p) => [p.code ?? '', p.recordType, p.title, p.responsible ?? '', p.dueDate, p.status]),
      );
    }
    onToast('info', 'Relatório exportado em formato CSV.');
  };

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'financeiro', label: 'Financeiro' },
    { id: 'comercial', label: 'Comercial e Vendas' },
    { id: 'quotas', label: 'Sócios e Quotas' },
    { id: 'operacoes', label: 'Projectos e OS' },
    { id: 'stock', label: 'Stock e Fases' },
    { id: 'auditoria', label: 'Auditoria' },
  ];

  return (
    <div className="space-y-5">
      <div className="no-print">
        <ModuleHeader
          title="Relatórios e Auditoria"
          description="Análise consolidada da Control Z Estúdios baseada em dados reais da base de dados, com exportação CSV e impressão A4."
          extra={
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0D2E6B] cursor-pointer shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
          }
          secondaryLabel="Exportar CSV"
          onSecondary={handleExport}
        />

        <div className="inline-flex flex-wrap gap-1.5 bg-white border border-slate-200/70 rounded-full p-1.5 shadow-[0_2px_10px_rgba(0,28,77,0.03)]">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#001C4D] text-white'
                  : 'text-slate-600 hover:bg-[#F3F4F6] hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="print-sheet space-y-5">
        {tab === 'financeiro' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <KPICard label="Receitas confirmadas" value={formatKz(summary.receitas)} tone="success" />
              <KPICard label="Despesas operacionais" value={formatKz(summary.despesas)} tone="danger" />
              <KPICard label="Reinvestimento registado" value={formatKz(summary.reinvest)} tone="navy" />
              <KPICard
                label="Resultado líquido"
                value={formatKz(summary.resultado)}
                tone={summary.resultado >= 0 ? 'success' : 'danger'}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bento-card p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#001C4D]">
                  Indicadores de provisão (Plano v3.1)
                </h3>
                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-600">Provisão fiscal de referência ({settings.fiscalProvisionRate ?? 7}%)</span>
                    <span className="font-mono tabular-nums font-medium">{formatKz(summary.provisaoFiscal)}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-600">Custo variável de referência ({settings.variableCostRate ?? 28}%)</span>
                    <span className="font-mono tabular-nums font-medium">{formatKz(summary.custoVariavelRef)}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-600">Custos fixos mensais previstos</span>
                    <span className="font-mono tabular-nums font-medium">{formatKz(settings.monthlyFixedCostTarget ?? 165000)}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-600">Ponto de equilíbrio mensal</span>
                    <span className="font-mono tabular-nums font-semibold text-[#001C4D]">{formatKz(settings.breakEvenTarget ?? 253846)}</span>
                  </div>
                </div>
              </div>

              <div className="bento-card p-4 space-y-3">
                <h3 className="text-sm font-semibold text-[#001C4D]">
                  Simulação da política de distribuição (40/30/20/10)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Aplicável após conclusão da Fase 2 de equipamentos, sobre resultado positivo ({formatKz(Math.max(0, summary.resultado))}).
                </p>
                <div className="divide-y divide-slate-100 text-xs">
                  {PLAN_PROFIT_DISTRIBUTION.map((d) => (
                    <div key={d.label} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium text-slate-900">{d.label} ({d.percent}%)</div>
                        <div className="text-[11px] text-slate-500">{d.note}</div>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-[#001C4D] whitespace-nowrap">
                        {formatKz((Math.max(0, summary.resultado) * d.percent) / 100)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'comercial' && (
          <div className="bento-card overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#001C4D]">Relatório de Vendas ({summary.vendas.length})</h3>
              <span className="text-xs font-mono font-semibold text-[#001C4D]">{formatKz(summary.vendasTotal)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="px-4 py-2">Código</th>
                    <th className="px-4 py-2">Data</th>
                    <th className="px-4 py-2">Cliente</th>
                    <th className="px-4 py-2">Serviço</th>
                    <th className="px-4 py-2 text-right">Total</th>
                    <th className="px-4 py-2 text-right">Sinal</th>
                    <th className="px-4 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.vendas.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        Sem vendas registadas.
                      </td>
                    </tr>
                  ) : (
                    summary.vendas.map((s) => (
                      <tr key={s.id}>
                        <td className="px-4 py-2 font-mono">{s.code || '—'}</td>
                        <td className="px-4 py-2 font-mono">{formatDatePT(s.date)}</td>
                        <td className="px-4 py-2 font-medium">{s.clientName}</td>
                        <td className="px-4 py-2">{s.serviceName}</td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums">{formatKz(s.totalAmount)}</td>
                        <td className="px-4 py-2 text-right font-mono tabular-nums">{formatKz(s.depositAmount)}</td>
                        <td className="px-4 py-2"><StatusIndicator value={s.status} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'quotas' && (
          <div className="bento-card overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#001C4D]">Prestação de Contas — Quotas dos Sócios</h3>
              <div className="text-xs font-mono text-slate-700">
                Subscrito: <strong>{formatKz(summary.capitalSubscrito)}</strong> · Pago: <strong className="text-emerald-700">{formatKz(summary.capitalPago)}</strong>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="px-4 py-2">Sócio</th>
                    <th className="px-4 py-2">Tipo</th>
                    <th className="px-4 py-2 text-right">Quota Total</th>
                    <th className="px-4 py-2 text-right">Pago</th>
                    <th className="px-4 py-2 text-right">Em Falta</th>
                    <th className="px-4 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.quotas.map((q) => (
                    <tr key={q.id}>
                      <td className="px-4 py-2 font-medium">{q.name}</td>
                      <td className="px-4 py-2">{q.quotaType}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">{formatKz(q.totalQuota)}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-emerald-700">{formatKz(q.paidAmount)}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums text-amber-800">{formatKz(Math.max(0, q.totalQuota - q.paidAmount))}</td>
                      <td className="px-4 py-2"><StatusIndicator value={q.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'operacoes' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bento-card p-4">
              <h3 className="text-sm font-semibold text-[#001C4D] mb-3">Projectos e Tarefas</h3>
              <div className="divide-y divide-slate-100 text-xs">
                {data.projects.filter((p) => !p.archived).length === 0 ? (
                  <p className="text-slate-500 py-4 text-center">Sem projectos registados.</p>
                ) : (
                  data.projects
                    .filter((p) => !p.archived)
                    .map((p) => (
                      <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-medium text-slate-900">{p.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.recordType === 'projecto' ? 'Projecto' : 'Tarefa'} · Prazo: {formatDatePT(p.dueDate)}
                          </div>
                        </div>
                        <StatusIndicator value={p.status} />
                      </div>
                    ))
                )}
              </div>
            </div>

            <div className="bento-card p-4">
              <h3 className="text-sm font-semibold text-[#001C4D] mb-3">Ordens de Serviço</h3>
              <div className="divide-y divide-slate-100 text-xs">
                {data.workOrders.filter((w) => !w.archived).length === 0 ? (
                  <p className="text-slate-500 py-4 text-center">Sem ordens de serviço registadas.</p>
                ) : (
                  data.workOrders
                    .filter((w) => !w.archived)
                    .map((w) => (
                      <div key={w.id} className="py-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-medium text-slate-900">{w.clientName} — {w.serviceType}</div>
                          <div className="text-[11px] text-slate-500">
                            {w.code} · Entrega: {formatDatePT(w.dueDate)} · {statusLabel(w.priority)}
                          </div>
                        </div>
                        <StatusIndicator value={w.status} />
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'stock' && (
          <div className="bento-card overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#001C4D]">Inventário e Investimento Previsto (Fases 1 e 2)</h3>
              <span className="text-xs font-mono font-semibold text-[#001C4D]">{formatKz(summary.stockValor)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="px-4 py-2">Código</th>
                    <th className="px-4 py-2">Equipamento / Item</th>
                    <th className="px-4 py-2">Fase</th>
                    <th className="px-4 py-2 text-center">Base</th>
                    <th className="px-4 py-2 text-right">Qtd.</th>
                    <th className="px-4 py-2 text-right">Total</th>
                    <th className="px-4 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.stock.map((i) => (
                    <tr key={i.id}>
                      <td className="px-4 py-2 font-mono">{i.code || '—'}</td>
                      <td className="px-4 py-2 font-medium">{i.name}</td>
                      <td className="px-4 py-2">{i.phase || '—'}</td>
                      <td className="px-4 py-2 text-center font-mono">{i.priceBase || '—'}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">{i.quantity}</td>
                      <td className="px-4 py-2 text-right font-mono tabular-nums">{formatKz(i.quantity * i.unitCost)}</td>
                      <td className="px-4 py-2"><StatusIndicator value={i.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'auditoria' && (
          <div className="bento-card overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#001C4D]">Registo Imutável de Auditoria ({data.auditLogs.length})</h3>
              <button
                type="button"
                onClick={handleExport}
                className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-[#001C4D] hover:underline cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="px-4 py-2">Data/Hora</th>
                    <th className="px-4 py-2">Módulo</th>
                    <th className="px-4 py-2">Acção</th>
                    <th className="px-4 py-2">Utilizador</th>
                    <th className="px-4 py-2">Resumo</th>
                    <th className="px-4 py-2">Nível</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        Sem registos de auditoria disponíveis para o seu perfil.
                      </td>
                    </tr>
                  ) : (
                    data.auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="px-4 py-2 font-mono whitespace-nowrap">{formatDateTimePT(l.createdAt)}</td>
                        <td className="px-4 py-2 font-medium whitespace-nowrap">{l.module}</td>
                        <td className="px-4 py-2 font-mono text-[11px]">{l.action}</td>
                        <td className="px-4 py-2 whitespace-nowrap">{l.authorName}</td>
                        <td className="px-4 py-2 text-slate-700">{l.summary}</td>
                        <td className="px-4 py-2"><StatusIndicator value={l.severity} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
