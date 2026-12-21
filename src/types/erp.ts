export type ModuleId =
  | 'dashboard'
  | 'comercial'
  | 'clientes'
  | 'fornecedores'
  | 'servicos'
  | 'vendas'
  | 'compras'
  | 'stock'
  | 'financas'
  | 'caixa'
  | 'contas_pagar'
  | 'contas_receber'
  | 'investidores'
  | 'rh'
  | 'assiduidade'
  | 'ordens_servico'
  | 'projectos'
  | 'agenda'
  | 'documentos'
  | 'relatorios'
  | 'utilizadores'
  | 'configuracoes';

export type UserRole =
  | 'admin'
  | 'direccao'
  | 'financas'
  | 'comercial'
  | 'operacoes'
  | 'rh'
  | 'colaborador'
  | 'visualizador';

export type UserStatus = 'activo' | 'pendente' | 'inactivo';

export interface BaseEntity {
  id: string;
  archived: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  cargo?: string;
  department?: string;
  role: UserRole;
  status: UserStatus;
  allowedModules?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SystemSettings {
  companyName: string;
  brandName: string;
  legalForm?: string;
  nif?: string;
  address?: string;
  municipality?: string;
  province?: string;
  country?: string;
  phone?: string;
  email?: string;
  currency: string;
  timezone: string;
  fiscalProvisionRate?: number;
  variableCostRate?: number;
  monthlyFixedCostTarget?: number;
  breakEvenTarget?: number;
  stableRevenueTarget?: number;
  expenseLimitOneManager?: number;
  expenseLimitTwoManagers?: number;
  seededPlanV31?: boolean;
  docCounters?: Record<string, number>;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  action: string;
  module: string;
  entityId?: string;
  summary: string;
  severity: 'info' | 'aviso' | 'critico';
  authorId: string;
  authorName: string;
  createdAt?: unknown;
}

export interface Opportunity extends BaseEntity {
  code?: string;
  title: string;
  clientName: string;
  contact?: string;
  channel?: string;
  serviceArea?: string;
  estimatedValue: number;
  probability?: number;
  stage: 'novo' | 'qualificacao' | 'proposta' | 'negociacao' | 'ganho' | 'perdido';
  responsible?: string;
  expectedDate?: string;
  notes?: string;
}

export interface Client extends BaseEntity {
  code?: string;
  name: string;
  segment?: string;
  type: 'B2C' | 'B2B';
  nif?: string;
  phone?: string;
  email?: string;
  address?: string;
  loyaltyTier?: 'padrao' | 'recorrente' | 'avenca';
  totalSpent?: number;
  status: 'activo' | 'inactivo' | 'prospecto';
  notes?: string;
}

export interface Supplier extends BaseEntity {
  code?: string;
  name: string;
  category: string;
  nif?: string;
  phone?: string;
  email?: string;
  location?: string;
  quoteBase?: 'A' | 'R' | 'E';
  status: 'activo' | 'inactivo';
  notes?: string;
}

export interface ServiceItem extends BaseEntity {
  code?: string;
  name: string;
  category: string;
  description?: string;
  targetClients?: string;
  unitPrice: number;
  billingUnit?: string;
  monthlyTargetVolume?: number;
  slaText?: string;
  status: 'activo' | 'em_desenvolvimento' | 'inactivo';
}

export interface Sale extends BaseEntity {
  code?: string;
  date: string;
  clientName: string;
  serviceName: string;
  serviceArea?: string;
  quantity?: number;
  unitPrice?: number;
  discountPercent?: number;
  totalAmount: number;
  depositAmount?: number;
  remainingAmount?: number;
  paymentMethod?: string;
  status: 'orcamento' | 'reservado' | 'em_execucao' | 'pago' | 'cancelado';
  notes?: string;
}

export interface Purchase extends BaseEntity {
  code?: string;
  date: string;
  supplierName: string;
  description: string;
  category?: string;
  phase?: 'Operacional' | 'Fase 1' | 'Fase 2' | 'Fase 3';
  quantity?: number;
  unitPrice?: number;
  totalAmount: number;
  approvalLevel?: string;
  status: 'solicitado' | 'aprovado' | 'recebido' | 'pago' | 'cancelado';
  notes?: string;
}

export interface InventoryItem extends BaseEntity {
  code?: string;
  name: string;
  category: string;
  phase?: 'Fase 1' | 'Fase 2' | 'Comodato' | 'Consumivel' | 'Indumentaria';
  priceBase?: 'A' | 'R' | 'E';
  quantity: number;
  minQuantity?: number;
  unitCost: number;
  totalValue?: number;
  responsible?: string;
  status: 'disponivel' | 'em_uso' | 'planeado' | 'manutencao' | 'esgotado';
  notes?: string;
}

export interface FinancialAccount extends BaseEntity {
  code?: string;
  name: string;
  type: 'caixa' | 'banco' | 'reserva';
  institution?: string;
  ibanOrNumber?: string;
  initialBalance: number;
  currentBalance: number;
  status: 'activa' | 'inactiva';
  notes?: string;
}

export interface Transaction extends BaseEntity {
  code?: string;
  date: string;
  type: 'receita' | 'despesa' | 'reinvestimento';
  category: string;
  serviceArea?: string;
  accountName?: string;
  accountType?: 'caixa' | 'banco' | 'reserva';
  description: string;
  amount: number;
  paymentMethod?: string;
  status: 'confirmado' | 'pendente' | 'anulado';
  reference?: string;
  notes?: string;
}

export interface Payable extends BaseEntity {
  code?: string;
  dueDate: string;
  supplierName: string;
  category?: string;
  description?: string;
  amount: number;
  paidAmount?: number;
  status: 'pendente' | 'parcial' | 'pago' | 'atrasado' | 'cancelado';
  approvalLevel?: string;
  notes?: string;
}

export interface Receivable extends BaseEntity {
  code?: string;
  dueDate: string;
  clientName: string;
  category?: string;
  description?: string;
  amount: number;
  receivedAmount?: number;
  status: 'pendente' | 'parcial' | 'recebido' | 'atrasado' | 'cancelado';
  notes?: string;
}

export interface Shareholder extends BaseEntity {
  code?: string;
  name: string;
  condition?: string;
  quotaType: 'Fundador' | 'Normal' | 'Reduzida';
  totalQuota: number;
  monthlyInstallment: number;
  paidInstallments?: number;
  paidAmount: number;
  rolesSummary?: string;
  status: 'em_dia' | 'parcial' | 'pendente' | 'integralizado';
  notes?: string;
}

export interface Employee extends BaseEntity {
  code?: string;
  name: string;
  roleTitle: string;
  department: string;
  contractType?: 'Socio' | 'Contrato' | 'Prestacao';
  phone?: string;
  email?: string;
  admissionDate?: string;
  baseRemuneration?: number;
  status: 'activo' | 'ausente' | 'inactivo';
  notes?: string;
}

export interface Attendance extends BaseEntity {
  date: string;
  employeeName: string;
  department?: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked?: number;
  status: 'presente' | 'atraso' | 'justificado' | 'falta';
  notes?: string;
}

export interface WorkOrder extends BaseEntity {
  code?: string;
  clientName: string;
  serviceType: string;
  description?: string;
  assignedTo?: string;
  dueDate: string;
  priority: 'baixa' | 'media' | 'alta' | 'urgente';
  estimatedValue?: number;
  status: 'pendente' | 'em_execucao' | 'revisao' | 'concluida' | 'cancelada';
  notes?: string;
}

export interface ProjectTask extends BaseEntity {
  code?: string;
  recordType: 'projecto' | 'tarefa';
  title: string;
  clientOrArea?: string;
  responsible?: string;
  dueDate: string;
  progress?: number;
  budget?: number;
  priority?: 'baixa' | 'media' | 'alta';
  status: 'planeado' | 'em_execucao' | 'atrasado' | 'concluido' | 'arquivado';
  notes?: string;
}

export interface AgendaEvent extends BaseEntity {
  code?: string;
  title: string;
  category: 'sessao' | 'evento' | 'reuniao' | 'assembleia' | 'entrega' | 'formacao';
  date: string;
  startTime?: string;
  endTime?: string;
  location?: string;
  responsible?: string;
  status: 'agendado' | 'confirmado' | 'concluido' | 'cancelado';
  notes?: string;
}

export type DocumentType =
  | 'orcamento'
  | 'proposta_comercial'
  | 'recibo_interno'
  | 'ordem_servico'
  | 'nota_pagamento'
  | 'relatorio_financeiro'
  | 'relatorio_projectos'
  | 'ficha_cliente'
  | 'ficha_fornecedor';

export interface DocumentLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface InternalDocument extends BaseEntity {
  code: string;
  docType: DocumentType;
  title: string;
  issueDate: string;
  counterpartyName?: string;
  counterpartyContact?: string;
  description?: string;
  items?: DocumentLineItem[];
  subtotal?: number;
  discountAmount?: number;
  totalAmount: number;
  paymentTerms?: string;
  status: 'rascunho' | 'emitido' | 'aprovado' | 'liquidado' | 'arquivado';
  notes?: string;
}

export type CollectionName =
  | 'opportunities'
  | 'clients'
  | 'suppliers'
  | 'services'
  | 'sales'
  | 'purchases'
  | 'inventory'
  | 'accounts'
  | 'transactions'
  | 'payables'
  | 'receivables'
  | 'shareholders'
  | 'employees'
  | 'attendance'
  | 'workOrders'
  | 'projects'
  | 'events'
  | 'documents'
  | 'auditLogs'
  | 'users';

export interface ERPDataSnapshot {
  opportunities: Opportunity[];
  clients: Client[];
  suppliers: Supplier[];
  services: ServiceItem[];
  sales: Sale[];
  purchases: Purchase[];
  inventory: InventoryItem[];
  accounts: FinancialAccount[];
  transactions: Transaction[];
  payables: Payable[];
  receivables: Receivable[];
  shareholders: Shareholder[];
  employees: Employee[];
  attendance: Attendance[];
  workOrders: WorkOrder[];
  projects: ProjectTask[];
  events: AgendaEvent[];
  documents: InternalDocument[];
  auditLogs: AuditLog[];
  users: UserProfile[];
}

export const MODULE_ROLE_PERMISSIONS: Record<
  'commercial' | 'operations' | 'finance' | 'hr' | 'docs' | 'admin',
  UserRole[]
> = {
  commercial: ['admin', 'direccao', 'comercial', 'financas'],
  operations: ['admin', 'direccao', 'operacoes', 'comercial', 'colaborador'],
  finance: ['admin', 'direccao', 'financas'],
  hr: ['admin', 'direccao', 'rh'],
  docs: ['admin', 'direccao', 'comercial', 'financas', 'operacoes'],
  admin: ['admin'],
};

export function canWriteGroup(
  role: UserRole | undefined,
  status: UserStatus | undefined,
  group: keyof typeof MODULE_ROLE_PERMISSIONS,
): boolean {
  if (!role || status !== 'activo') return false;
  if (role === 'admin') return true;
  return MODULE_ROLE_PERMISSIONS[group].includes(role);
}
