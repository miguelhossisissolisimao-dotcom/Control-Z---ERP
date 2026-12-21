import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  BadgeDollarSign,
  ClipboardCheck,
  Database,
  FolderKanban,
  HandCoins,
  Plus,
  ReceiptText,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  WalletCards,
} from 'lucide-react';
import {
  formatDateTimePT,
  formatKz,
  formatNumber,
  getCurrentMonthISO,
  getTodayISO,
  statusLabel,
} from '../../lib/format';
import { KPICard, StatusIndicator } from '../ui/ERPPrimitives';
import type { ERPDataSnapshot, ModuleId, SystemSettings } from '../../types/erp';

// Cores harmonizadas directamente a partir do logótipo oficial Control Z Estúdios
const LOGO_PALETTE = ['#001C4D', '#1D4ED8', '#F5A623', '#0B2D6B', '#3B82F6', '#FFB800', '#64748B'];

const ChartEmpty: React.FC<{ text: string; ctaLabel: string; onCta: () => void }> = ({
  text,
  ctaLabel,
  onCta,
}) => (
  <div className="h-[210px] flex flex-col items-center justify-center text-center px-6 border border-dashed border-slate-200 rounded-[18px] bg-[#F8FAFC]">
    <p className="text-xs text-slate-500 max-w-xs leading-relaxed">{text}</p>
    <button
      type="button"
      onClick={onCta}
      className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-[#001C4D] rounded-full hover:bg-[#0B2D6B] cursor-pointer"
    >
      <Plus className="w-3.5 h-3.5" />
      {ctaLabel}
    </button>
  </div>
);

interface DashboardViewProps {
  data: ERPDataSnapshot;
  settings: SystemSettings;
  isAdmin: boolean;
  loading: boolean;
  seeding: boolean;
  onSeedPlan: () => void;
  onNavigate: (mod: ModuleId) => void;
  onRefresh: () => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  settings,
  isAdmin,
  loading,
  seeding,
  onSeedPlan,
  onNavigate,
  onRefresh,
}) => {
  const [period, setPeriod] = useState<'todos' | 'mes' | 'ano'>('todos');
  const todayISO = getTodayISO();
  const currentMonth = getCurrentMonthISO();
  const currentYear = todayISO.slice(0, 4);

  const filterByDate = (dateStr?: string) => {
    if (period === 'todos') return true;
    const d = dateStr ?? '';
    if (period === 'mes') return d.startsWith(currentMonth);
    return d.startsWith(currentYear);
  };

  const periodTag = period === 'todos' ? 'Global' : period === 'mes' ? 'Mensal' : 'Anual';

  const activeAccounts = useMemo(() => data.accounts.filter((a) => !a.archived), [data.accounts]);
  const activeTransactions = useMemo(
    () => data.transactions.filter((t) => !t.archived && t.status !== 'anulado' && filterByDate(t.date)),
    [data.transactions, period],
  );
  const activeSales = useMemo(
    () => data.sales.filter((s) => !s.archived && s.status !== 'cancelado' && filterByDate(s.date)),
    [data.sales, period],
  );
  const activePayables = useMemo(
    () => data.payables.filter((p) => !p.archived && p.status !== 'cancelado'),
    [data.payables],
  );
  const activeReceivables = useMemo(
    () => data.receivables.filter((r) => !r.archived && r.status !== 'cancelado'),
    [data.receivables],
  );
  const activeProjects = useMemo(() => data.projects.filter((p) => !p.archived), [data.projects]);
  const activeWorkOrders = useMemo(() => data.workOrders.filter((w) => !w.archived), [data.workOrders]);
  const activeShareholders = useMemo(() => data.shareholders.filter((s) => !s.archived), [data.shareholders]);
  const activeOpportunities = useMemo(() => data.opportunities.filter((o) => !o.archived), [data.opportunities]);
  const activeInventory = useMemo(() => data.inventory.filter((i) => !i.archived), [data.inventory]);

  const metrics = useMemo(() => {
    const caixaBalance = activeAccounts
      .filter((a) => a.type === 'caixa')
      .reduce((acc, a) => acc + (Number(a.currentBalance) || 0), 0);
    const bancoBalance = activeAccounts
      .filter((a) => a.type === 'banco')
      .reduce((acc, a) => acc + (Number(a.currentBalance) || 0), 0);

    const receitas = activeTransactions
      .filter((t) => t.type === 'receita')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const despesas = activeTransactions
      .filter((t) => t.type === 'despesa' || t.type === 'reinvestimento')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
    const resultado = receitas - despesas;

    const aReceber = activeReceivables
      .filter((r) => r.status !== 'recebido')
      .reduce((acc, r) => acc + Math.max(0, (Number(r.amount) || 0) - (Number(r.receivedAmount) || 0)), 0);
    const aPagar = activePayables
      .filter((p) => p.status !== 'pago')
      .reduce((acc, p) => acc + Math.max(0, (Number(p.amount) || 0) - (Number(p.paidAmount) || 0)), 0);

    const vendasTotal = activeSales.reduce((acc, s) => acc + (Number(s.totalAmount) || 0), 0);
    const vendasCount = activeSales.length;

    const projectosExecucao = activeProjects.filter(
      (p) => p.recordType === 'projecto' && p.status === 'em_execucao',
    ).length;
    const osPendentes = activeWorkOrders.filter(
      (w) => w.status === 'pendente' || w.status === 'em_execucao' || w.status === 'revisao',
    ).length;
    const osConcluidas = activeWorkOrders.filter((w) => w.status === 'concluida').length;
    const tarefasAtrasadas = activeProjects.filter(
      (p) =>
        p.status === 'atrasado' ||
        (p.status !== 'concluido' && p.status !== 'arquivado' && p.dueDate && p.dueDate < todayISO),
    ).length;

    const quotasTotal = activeShareholders.reduce((acc, s) => acc + (Number(s.totalQuota) || 0), 0);
    const quotasPagas = activeShareholders.reduce((acc, s) => acc + (Number(s.paidAmount) || 0), 0);

    const invDisp = activeInventory.filter((i) => i.status === 'disponivel' || i.status === 'em_uso').length;
    const invTotal = activeInventory.length;

    return {
      caixaBalance,
      bancoBalance,
      liquidez: caixaBalance + bancoBalance,
      receitas,
      despesas,
      resultado,
      aReceber,
      aPagar,
      vendasTotal,
      vendasCount,
      projectosExecucao,
      osPendentes,
      osConcluidas,
      tarefasAtrasadas,
      quotasTotal,
      quotasPagas,
      invDisp,
      invTotal,
    };
  }, [
    activeAccounts,
    activeTransactions,
    activeReceivables,
    activePayables,
    activeSales,
    activeProjects,
    activeWorkOrders,
    activeShareholders,
    activeInventory,
    todayISO,
  ]);

  const breakEven = settings.breakEvenTarget ?? 253846;
  const breakEvenPct = breakEven > 0 ? Math.min(100, Math.round((metrics.receitas / breakEven) * 100)) : 0;
  const quotaPct =
    metrics.quotasTotal > 0 ? Math.min(100, Math.round((metrics.quotasPagas / metrics.quotasTotal) * 100)) : 0;
  const invPct = metrics.invTotal > 0 ? Math.min(100, Math.round((metrics.invDisp / metrics.invTotal) * 100)) : 0;
  const avgGoalPct = Math.round((breakEvenPct + quotaPct + invPct) / 3);

  // Monthly series for Trend chart
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; receitas: number; despesas: number; resultado: number }>();
    for (const t of activeTransactions) {
      const m = (t.date || '').slice(0, 7) || 'N/D';
      const entry = map.get(m) ?? { month: m, receitas: 0, despesas: 0, resultado: 0 };
      if (t.type === 'receita') entry.receitas += Number(t.amount) || 0;
      else entry.despesas += Number(t.amount) || 0;
      entry.resultado = entry.receitas - entry.despesas;
      map.set(m, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((item) => {
        const parts = item.month.split('-');
        return {
          ...item,
          label: parts.length === 2 ? `${parts[1]}/${parts[0]}` : item.month,
        };
      });
  }, [activeTransactions]);

  // Performance by business area
  const areaSeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of activeTransactions) {
      if (t.type !== 'receita') continue;
      const area = t.serviceArea || t.category || 'Geral';
      map.set(area, (map.get(area) ?? 0) + (Number(t.amount) || 0));
    }
    if (map.size === 0) {
      for (const s of activeSales) {
        const area = s.serviceArea || s.serviceName || 'Geral';
        map.set(area, (map.get(area) ?? 0) + (Number(s.totalAmount) || 0));
      }
    }
    return Array.from(map.entries())
      .map(([name, valor]) => ({ name: name.length > 20 ? `${name.slice(0, 18)}…` : name, valor }))
      .sort((a, b) => b.valor - a.valor)
      .slice(0, 7);
  }, [activeTransactions, activeSales]);

  // Donut: Expense Distribution OR Operational Status if no expenses yet
  const expenseDist = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of activeTransactions) {
      if (t.type !== 'despesa' && t.type !== 'reinvestimento') continue;
      const cat = t.category || 'Outras despesas';
      map.set(cat, (map.get(cat) ?? 0) + (Number(t.amount) || 0));
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [activeTransactions]);

  // Operational Status Donut (Projectos + OS + Inventário)
  const opsTotal = activeProjects.length + activeWorkOrders.length + activeInventory.length;
  const opsDonutData = useMemo(() => {
    const done =
      activeProjects.filter((p) => p.status === 'concluido').length +
      activeWorkOrders.filter((w) => w.status === 'concluida').length +
      activeInventory.filter((i) => i.status === 'disponivel' || i.status === 'em_uso').length;
    const inProg =
      activeProjects.filter((p) => p.status === 'em_execucao').length +
      activeWorkOrders.filter((w) => w.status === 'em_execucao' || w.status === 'revisao').length;
    const planned = Math.max(0, opsTotal - done - inProg);
    return [
      { name: 'Concluído / Disponível', value: done },
      { name: 'Em execução', value: inProg },
      { name: 'Planeado / Pendente', value: planned },
    ];
  }, [activeProjects, activeWorkOrders, activeInventory, opsTotal]);

  const commercialSeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of activeOpportunities) {
      const lbl = statusLabel(o.stage);
      map.set(lbl, (map.get(lbl) ?? 0) + (Number(o.estimatedValue) || 0));
    }
    for (const s of activeSales) {
      const lbl = `Venda: ${statusLabel(s.status)}`;
      map.set(lbl, (map.get(lbl) ?? 0) + (Number(s.totalAmount) || 0));
    }
    return Array.from(map.entries()).map(([estado, valor]) => ({ estado, valor }));
  }, [activeOpportunities, activeSales]);

  return (
    <div className="space-y-4">
      {/* Header matching the reference: Clean title left, period pills + primary dark pill right */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-1 pb-1">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold text-[#001C4D] tracking-tight">
            Visão Geral da Gestão
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Indicadores financeiros e operacionais reais da Control Z Estúdios · Caála, Huambo
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="inline-flex items-center p-1 bg-white border border-slate-200/80 rounded-full shadow-xs">
            {(
              [
                ['todos', 'Global'],
                ['mes', 'Mês'],
                ['ano', 'Ano'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setPeriod(k)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer ${
                  period === k
                    ? 'bg-[#001C4D] text-white'
                    : 'text-slate-600 hover:text-[#001C4D]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={loading}
            className="w-9 h-9 rounded-full bg-white border border-slate-200/80 shadow-xs inline-flex items-center justify-center text-slate-600 hover:text-[#001C4D] cursor-pointer"
            aria-label="Actualizar dados"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('financas')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0B2D6B] shadow-xs transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo lançamento
          </button>
        </div>
      </div>

      {/* Onboarding Banner for Plano v3.1 */}
      {!settings.seededPlanV31 && isAdmin && (
        <div className="bento-card p-5 border-[#F5A623]/45 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#E09100] to-[#FFB800] text-white ring-4 ring-[#FFF3CC] inline-flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" strokeWidth={1.9} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#001C4D]">
                Inicializar dados reais do Plano de Negócio v3.1
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 max-w-2xl leading-relaxed">
                Carrega os 9 sócios e quotas previstas (552.000 Kz), as 8 linhas de serviço, a equipa, os 17 equipamentos das Fases 1 e 2, as 3 contas institucionais (0 Kz) e os marcos da agenda. Nenhuma venda fictícia é criada.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSeedPlan}
            disabled={seeding}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0B2D6B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? 'A carregar...' : 'Carregar Plano v3.1'}
          </button>
        </div>
      )}

      {/* TOP 3 SIGNATURE BENTO KPI CARDS (exact airy rhythm of reference screenshot) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard
          label="Liquidez Total"
          value={formatKz(metrics.liquidez)}
          hint={`Caixa: ${formatKz(metrics.caixaBalance)} · Banco: ${formatKz(metrics.bancoBalance)}`}
          tag={periodTag}
          icon={<WalletCards className="w-5 h-5" strokeWidth={1.9} />}
          tone="navy"
          onClick={() => onNavigate('caixa')}
        />
        <KPICard
          label="Vendas Realizadas"
          value={formatKz(metrics.vendasTotal)}
          hint={`${metrics.vendasCount} venda(s) registada(s)`}
          tag={periodTag}
          icon={<BadgeDollarSign className="w-5 h-5" strokeWidth={1.9} />}
          tone="royal"
          onClick={() => onNavigate('vendas')}
        />
        <KPICard
          label="Execução Operacional"
          value={String(metrics.projectosExecucao + metrics.osPendentes)}
          hint={`${metrics.projectosExecucao} projecto(s) · ${metrics.osPendentes} OS pendentes`}
          tag={metrics.tarefasAtrasadas > 0 ? `${metrics.tarefasAtrasadas} em atraso` : 'Em dia'}
          icon={<FolderKanban className="w-5 h-5" strokeWidth={1.9} />}
          tone="amber"
          onClick={() => onNavigate('projectos')}
        />
      </div>

      {/* HERO 3-CARD VISUAL ROW (Hatched Progress | Segmented Donut | Smooth Trend Lines) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card 1: Progresso do Plano com blocos riscados diagonais nas cores do logo */}
        <div className="bento-card p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">
              Progresso do Plano
            </h2>
            <div className="mt-3 flex items-start justify-between gap-4">
              <div>
                <div className="text-4xl font-semibold tabular-nums tracking-tight text-[#001C4D]">
                  {avgGoalPct}%
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Média real de execução (metas v3.1)
                </p>
              </div>
              <div className="space-y-2 text-xs shrink-0">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#001C4D]" />
                  <span className="text-slate-600">Equilíbrio</span>
                  <span className="font-semibold tabular-nums ml-auto">{breakEvenPct}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8]" />
                  <span className="text-slate-600">Quotas</span>
                  <span className="font-semibold tabular-nums ml-auto">{quotaPct}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F5A623]" />
                  <span className="text-slate-600">Equipamento</span>
                  <span className="font-semibold tabular-nums ml-auto">{invPct}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Signature Hatched Rounded Blocks */}
          <div className="grid grid-cols-3 gap-2.5 items-end h-36 pt-2">
            <div
              className="hatch-navy rounded-2xl p-2.5 flex flex-col justify-between text-white transition-all"
              style={{ height: `${Math.max(42, Math.min(100, breakEvenPct + 25))}%` }}
            >
              <span className="self-start text-[10px] font-semibold bg-white/20 rounded-full px-2 py-0.5 tabular-nums">
                {breakEvenPct}%
              </span>
              <span className="text-[10px] font-medium opacity-95 truncate">Equilíbrio</span>
            </div>
            <div
              className="hatch-royal rounded-2xl p-2.5 flex flex-col justify-between text-white transition-all"
              style={{ height: `${Math.max(42, Math.min(100, quotaPct + 25))}%` }}
            >
              <span className="self-start text-[10px] font-semibold bg-white/20 rounded-full px-2 py-0.5 tabular-nums">
                {quotaPct}%
              </span>
              <span className="text-[10px] font-medium opacity-95 truncate">Quotas</span>
            </div>
            <div
              className="hatch-amber rounded-2xl p-2.5 flex flex-col justify-between text-white transition-all"
              style={{ height: `${Math.max(42, Math.min(100, invPct + 25))}%` }}
            >
              <span className="self-start text-[10px] font-semibold bg-white/25 rounded-full px-2 py-0.5 tabular-nums">
                {invPct}%
              </span>
              <span className="text-[10px] font-medium truncate">Stock</span>
            </div>
          </div>
        </div>

        {/* Card 2: Estado Operacional (Thick Donut + Centered Big Number + Striped Progress Bars) */}
        <div className="bento-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-slate-900">
              Estado Operacional
            </h2>
            <span className="text-[11px] font-medium bg-[#F3F4F6] text-slate-600 rounded-full px-3 py-1">
              {opsTotal} itens
            </span>
          </div>

          <div className="relative h-44 flex items-center justify-center">
            {opsTotal === 0 ? (
              <div className="text-center text-xs text-slate-500">
                Carregue o Plano v3.1 ou registe projectos e OS.
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={opsDonutData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={72}
                      paddingAngle={4}
                      cornerRadius={8}
                    >
                      {opsDonutData
                        .filter((d) => d.value > 0)
                        .map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={['#001C4D', '#1D4ED8', '#F5A623'][idx % 3]}
                          />
                        ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-semibold tabular-nums text-[#001C4D]">
                    {opsTotal}
                  </span>
                  <span className="text-[11px] text-slate-500">registos</span>
                </div>
              </>
            )}
          </div>

          <div className="space-y-3 text-xs">
            {[
              { label: 'Concluído / Disponível', val: opsDonutData[0]?.value ?? 0, cls: 'progress-hatch-navy' },
              { label: 'Em execução', val: opsDonutData[1]?.value ?? 0, cls: 'progress-hatch-royal' },
              { label: 'Planeado / Pendente', val: opsDonutData[2]?.value ?? 0, cls: 'progress-hatch-amber' },
            ].map((bar) => {
              const pct = opsTotal > 0 ? Math.round((bar.val / opsTotal) * 100) : 0;
              return (
                <div key={bar.label} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600">{bar.label}</span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {bar.val}/{opsTotal}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#F3F4F6] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${bar.cls}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Card 3: Evolução de Receitas e Despesas (Curved Trend Lines + Dual Summary Bottom) */}
        <div className="bento-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-slate-900">
              Receitas e Despesas
            </h2>
            <span className="text-[11px] font-medium bg-[#F3F4F6] text-slate-600 rounded-full px-3 py-1">
              {periodTag}
            </span>
          </div>

          {monthlySeries.length === 0 ? (
            <ChartEmpty
              text="Registe movimentos financeiros reais para ver a curva de evolução mensal."
              ctaLabel="Lançar movimento"
              onCta={() => onNavigate('financas')}
            />
          ) : (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySeries}>
                  <defs>
                    <linearGradient id="czNavyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#001C4D" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#001C4D" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="czAmberFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F5A623" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#F5A623" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} width={46} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val) => formatKz(Number(val))} />
                  <Area type="monotone" dataKey="receitas" name="Receitas" stroke="#001C4D" fill="url(#czNavyFill)" strokeWidth={2.5} dot={{ r: 3.5, fill: '#001C4D' }} />
                  <Area type="monotone" dataKey="despesas" name="Despesas" stroke="#F5A623" fill="url(#czAmberFill)" strokeWidth={2.5} dot={{ r: 3.5, fill: '#F5A623' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#001C4D]" />
                Receitas
              </div>
              <div className="mt-1 text-base font-semibold tabular-nums text-[#001C4D] truncate">
                {formatKz(metrics.receitas)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#F5A623]" />
                Despesas
              </div>
              <div className="mt-1 text-base font-semibold tabular-nums text-[#9A5D00] truncate">
                {formatKz(metrics.despesas)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Complete Financial & Operational KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KPICard
          label="Resultado Financeiro"
          value={formatKz(metrics.resultado)}
          hint="Receitas menos despesas"
          icon={metrics.resultado >= 0 ? <TrendingUp className="w-5 h-5" strokeWidth={1.9} /> : <TrendingDown className="w-5 h-5" strokeWidth={1.9} />}
          tone={metrics.resultado >= 0 ? 'navy' : 'danger'}
          onClick={() => onNavigate('relatorios')}
        />
        <KPICard
          label="Contas a Receber"
          value={formatKz(metrics.aReceber)}
          hint="Saldos em aberto de clientes"
          icon={<HandCoins className="w-5 h-5" strokeWidth={1.9} />}
          tone="amber"
          onClick={() => onNavigate('contas_receber')}
        />
        <KPICard
          label="Contas a Pagar"
          value={formatKz(metrics.aPagar)}
          hint="Fornecedores e obrigações"
          icon={<ReceiptText className="w-5 h-5" strokeWidth={1.9} />}
          tone="danger"
          onClick={() => onNavigate('contas_pagar')}
        />
        <KPICard
          label="OS Pendentes / Atrasos"
          value={`${formatNumber(metrics.osPendentes)} / ${formatNumber(metrics.tarefasAtrasadas)}`}
          hint="Ordens activas / Tarefas atrasadas"
          icon={metrics.tarefasAtrasadas > 0 ? <AlertCircle className="w-5 h-5" strokeWidth={1.9} /> : <ClipboardCheck className="w-5 h-5" strokeWidth={1.9} />}
          tone={metrics.tarefasAtrasadas > 0 ? 'danger' : 'royal'}
          onClick={() => onNavigate('ordens_servico')}
        />
      </div>

      {/* Secondary Analytics Row: Desempenho por Área, Distribuição de Despesas, Desempenho Comercial */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bento-card p-6">
          <h3 className="text-[15px] font-semibold text-slate-900">Desempenho por Área</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Receitas ou vendas por linha de serviço</p>
          {areaSeries.length === 0 ? (
            <ChartEmpty
              text="Registe vendas associadas às áreas da Control Z para visualizar o gráfico."
              ctaLabel="Nova venda"
              onCta={() => onNavigate('vendas')}
            />
          ) : (
            <div className="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={areaSeries} layout="vertical" margin={{ left: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <YAxis type="category" dataKey="name" width={108} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => formatKz(Number(val))} />
                  <Bar dataKey="valor" name="Volume (Kz)" fill="#001C4D" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bento-card p-6">
          <h3 className="text-[15px] font-semibold text-slate-900">Distribuição de Despesas</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Por categoria de custo e reinvestimento</p>
          {expenseDist.length === 0 ? (
            <ChartEmpty
              text="Sem despesas ou reinvestimentos registados neste período."
              ctaLabel="Lançar despesa"
              onCta={() => onNavigate('financas')}
            />
          ) : (
            <div className="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={74}
                    paddingAngle={3}
                    cornerRadius={6}
                  >
                    {expenseDist.map((_, idx) => (
                      <Cell key={idx} fill={LOGO_PALETTE[idx % LOGO_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatKz(Number(val))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bento-card p-6">
          <h3 className="text-[15px] font-semibold text-slate-900">Desempenho Comercial</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Pipeline e vendas por estado</p>
          {commercialSeries.length === 0 ? (
            <ChartEmpty
              text="Sem oportunidades comerciais ou vendas registadas."
              ctaLabel="Abrir comercial"
              onCta={() => onNavigate('comercial')}
            />
          ) : (
            <div className="h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={commercialSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="estado" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} width={46} axisLine={false} tickLine={false} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val) => formatKz(Number(val))} />
                  <Bar dataKey="valor" name="Valor (Kz)" fill="#F5A623" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Audit Activity Table Card */}
      <div className="bento-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-semibold text-slate-900">Actividades Recentes</h3>
            <p className="text-xs text-slate-500">
              Registo real de operações auditadas no Control Z ERP
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('relatorios')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#001C4D] hover:underline cursor-pointer"
          >
            Ver relatórios
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {data.auditLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Nenhuma operação registada na auditoria até ao momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  <th className="px-6 py-3">Data / Hora</th>
                  <th className="px-4 py-3">Módulo</th>
                  <th className="px-4 py-3">Utilizador</th>
                  <th className="px-4 py-3">Descrição</th>
                  <th className="px-6 py-3">Nível</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.auditLogs.slice(0, 6).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-6 py-3 tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateTimePT(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#001C4D] whitespace-nowrap">
                      {log.module}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {log.authorName}
                    </td>
                    <td className="px-4 py-3 text-slate-700 max-w-md truncate">{log.summary}</td>
                    <td className="px-6 py-3">
                      <StatusIndicator value={log.severity} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
