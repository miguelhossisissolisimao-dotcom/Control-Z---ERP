export const TIMEZONE = 'Africa/Luanda';

export const BRAND_LOGO_URL =
  '/assets/aistudio/Flyer_ControlZ__Aprende__Cria_e_Joga_-_C_pia__2__81059f40.png';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'miguelhossisissolisimao@gmail.com';

export function formatKz(value: number | null | undefined, showDecimals = false): string {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  const formatted = new Intl.NumberFormat('pt-PT', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(num);
  return `${formatted} Kz`;
}

export function formatNumber(value: number | null | undefined): string {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  return new Intl.NumberFormat('pt-PT', {
    maximumFractionDigits: 1,
  }).format(num);
}

/**
 * Converte string YYYY-MM-DD ou Date/Timestamp para DD/MM/AAAA
 */
export function formatDatePT(input: unknown): string {
  if (!input) return '—';
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) return trimmed;
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat('pt-PT', {
        timeZone: TIMEZONE,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(parsed);
    }
    return trimmed;
  }
  if (typeof input === 'object' && input !== null && 'toDate' in input) {
    const ts = input as { toDate: () => Date };
    return new Intl.DateTimeFormat('pt-PT', {
      timeZone: TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(ts.toDate());
  }
  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return new Intl.DateTimeFormat('pt-PT', {
      timeZone: TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(input);
  }
  return '—';
}

export function formatDateTimePT(input: unknown): string {
  if (!input) return '—';
  let date: Date | null = null;
  if (typeof input === 'object' && input !== null && 'toDate' in input) {
    date = (input as { toDate: () => Date }).toDate();
  } else if (input instanceof Date) {
    date = input;
  } else if (typeof input === 'string') {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-PT', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getTodayISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  const d = parts.find((p) => p.type === 'day')?.value ?? '20';
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthISO(): string {
  return getTodayISO().slice(0, 7);
}

export function getApprovalLevel(amount: number): string {
  if (amount <= 50000) return '1 Gerente (até 50.000 Kz)';
  if (amount <= 200000) return '2 Gerentes (50.001–200.000 Kz)';
  return 'Assembleia Geral (> 200.000 Kz)';
}

export function statusLabel(value: string): string {
  const map: Record<string, string> = {
    activo: 'Activo',
    activa: 'Activa',
    inactivo: 'Inactivo',
    inactiva: 'Inactiva',
    pendente: 'Pendente',
    prospecto: 'Prospecto',
    padrao: 'Padrão',
    recorrente: 'Recorrente (10% desc.)',
    avenca: 'Avença B2B',
    em_desenvolvimento: 'Em desenvolvimento',
    orcamento: 'Orçamento',
    reservado: 'Reservado (sinal)',
    em_execucao: 'Em execução',
    pago: 'Pago',
    cancelado: 'Cancelado',
    cancelada: 'Cancelada',
    solicitado: 'Solicitado',
    aprovado: 'Aprovado',
    recebido: 'Recebido',
    disponivel: 'Disponível',
    em_uso: 'Em uso',
    planeado: 'Planeado',
    manutencao: 'Manutenção',
    esgotado: 'Esgotado',
    confirmado: 'Confirmado',
    anulado: 'Anulado',
    parcial: 'Parcial',
    atrasado: 'Atrasado',
    em_dia: 'Em dia',
    integralizado: 'Integralizado',
    ausente: 'Ausente',
    presente: 'Presente',
    atraso: 'Atraso',
    justificado: 'Justificado',
    falta: 'Falta',
    revisao: 'Revisão',
    concluida: 'Concluída',
    concluido: 'Concluído',
    arquivado: 'Arquivado',
    agendado: 'Agendado',
    rascunho: 'Rascunho',
    emitido: 'Emitido',
    liquidado: 'Liquidado',
    novo: 'Novo',
    qualificacao: 'Qualificação',
    proposta: 'Proposta',
    negociacao: 'Negociação',
    ganho: 'Ganho',
    perdido: 'Perdido',
    baixa: 'Baixa',
    media: 'Média',
    alta: 'Alta',
    urgente: 'Urgente',
    receita: 'Receita',
    despesa: 'Despesa',
    reinvestimento: 'Reinvestimento',
    caixa: 'Caixa',
    banco: 'Banco',
    reserva: 'Reserva',
    info: 'Informação',
    aviso: 'Aviso',
    critico: 'Crítico',
    orcamento_doc: 'Orçamento',
  };
  return map[value] ?? value.replace(/_/g, ' ');
}

export function statusTone(
  value: string,
): 'success' | 'danger' | 'amber' | 'navy' | 'neutral' {
  if (
    [
      'pago',
      'recebido',
      'concluido',
      'concluida',
      'confirmado',
      'activo',
      'activa',
      'em_dia',
      'integralizado',
      'presente',
      'ganho',
      'disponivel',
      'aprovado',
      'liquidado',
    ].includes(value)
  ) {
    return 'success';
  }
  if (
    ['atrasado', 'falta', 'cancelado', 'cancelada', 'anulado', 'esgotado', 'perdido', 'urgente', 'critico'].includes(
      value,
    )
  ) {
    return 'danger';
  }
  if (
    ['pendente', 'parcial', 'atraso', 'revisao', 'aviso', 'alta', 'em_desenvolvimento', 'manutencao', 'solicitado'].includes(
      value,
    )
  ) {
    return 'amber';
  }
  if (['em_execucao', 'reservado', 'em_uso', 'emitido', 'proposta', 'negociacao', 'reinvestimento'].includes(value)) {
    return 'navy';
  }
  return 'neutral';
}

export function roleLabel(role: string): string {
  const map: Record<string, string> = {
    admin: 'Administrador (Direcção Geral)',
    direccao: 'Coordenação Executiva',
    financas: 'Direcção de Finanças',
    comercial: 'Comercial e Marketing',
    operacoes: 'Coordenação Operacional',
    rh: 'Recursos Humanos',
    colaborador: 'Colaborador',
    visualizador: 'Visualizador (Leitura)',
  };
  return map[role] ?? role;
}

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  orcamento: 'Orçamento',
  proposta_comercial: 'Proposta Comercial',
  recibo_interno: 'Recibo Interno',
  ordem_servico: 'Ordem de Serviço',
  nota_pagamento: 'Nota de Pagamento',
  relatorio_financeiro: 'Relatório Financeiro',
  relatorio_projectos: 'Relatório de Projectos',
  ficha_cliente: 'Ficha de Cliente',
  ficha_fornecedor: 'Ficha de Fornecedor',
};

export const DOCUMENT_PREFIXES: Record<string, string> = {
  orcamento: 'ORC',
  proposta_comercial: 'PRP',
  recibo_interno: 'REC',
  ordem_servico: 'ODS',
  nota_pagamento: 'NPG',
  relatorio_financeiro: 'RLF',
  relatorio_projectos: 'RLP',
  ficha_cliente: 'FCL',
  ficha_fornecedor: 'FFN',
};

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csv = [headers.map(escape).join(';'), ...rows.map((r) => r.map(escape).join(';'))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
