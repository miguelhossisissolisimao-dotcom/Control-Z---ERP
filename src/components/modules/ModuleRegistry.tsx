import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  formatDatePT,
  formatKz,
  getApprovalLevel,
  getTodayISO,
} from '../../lib/format';
import {
  PLAN_FIXED_COST_CATEGORIES,
  PLAN_SERVICE_AREAS,
} from '../../data/businessPlanV31';
import { updateRecord } from '../../lib/erpService';
import { StatusIndicator } from '../ui/ERPPrimitives';
import { GenericERPModule } from './GenericERPModule';
import { DashboardView } from './DashboardView';
import { ShareholdersView } from './ShareholdersView';
import { DocumentsView } from './DocumentsView';
import { ReportsView } from './ReportsView';
import { UsersPermissionsView } from './UsersPermissionsView';
import { SettingsView } from './SettingsView';
import {
  canWriteGroup,
  type AgendaEvent,
  type Attendance,
  type Client,
  type Employee,
  type ERPDataSnapshot,
  type FinancialAccount,
  type InventoryItem,
  type ModuleId,
  type Opportunity,
  type Payable,
  type ProjectTask,
  type Purchase,
  type Receivable,
  type Sale,
  type ServiceItem,
  type Supplier,
  type SystemSettings,
  type Transaction,
  type UserProfile,
  type WorkOrder,
} from '../../types/erp';

const SERVICE_AREA_OPTIONS = PLAN_SERVICE_AREAS.map((a) => ({ value: a, label: a }));
const COST_CAT_OPTIONS = [
  ...PLAN_FIXED_COST_CATEGORIES.map((c) => ({ value: c.name, label: c.name })),
  { value: 'Custos variáveis (consumíveis/deslocações)', label: 'Custos variáveis (consumíveis/deslocações)' },
  { value: 'Serviços / Receita operacional', label: 'Serviços / Receita operacional' },
  { value: 'Quotas / Capital social', label: 'Quotas / Capital social' },
  { value: 'Equipamento (Fase 1/Fase 2)', label: 'Equipamento (Fase 1/Fase 2)' },
  { value: 'Provisão fiscal (7%)', label: 'Provisão fiscal (7%)' },
  { value: 'Outra categoria', label: 'Outra categoria' },
];

interface ModuleRegistryProps {
  activeModule: ModuleId;
  data: ERPDataSnapshot;
  settings: SystemSettings;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  seeding: boolean;
  onSeedPlan: () => void;
  onNavigate: (mod: ModuleId) => void;
  onRefresh: () => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const ModuleRegistry: React.FC<ModuleRegistryProps> = ({
  activeModule,
  data,
  settings,
  profile,
  isAdmin,
  loading,
  seeding,
  onSeedPlan,
  onNavigate,
  onRefresh,
  onToast,
}) => {
  const wComm = isAdmin || canWriteGroup(profile?.role, profile?.status, 'commercial');
  const wOps = isAdmin || canWriteGroup(profile?.role, profile?.status, 'operations');
  const wFin = isAdmin || canWriteGroup(profile?.role, profile?.status, 'finance');
  const wHR = isAdmin || canWriteGroup(profile?.role, profile?.status, 'hr');
  const wDocs = isAdmin || canWriteGroup(profile?.role, profile?.status, 'docs');
  const todayISO = getTodayISO();

  const employeeOptions = data.employees
    .filter((e) => !e.archived)
    .map((e) => ({ value: e.name, label: e.name }));

  const clientOptions = data.clients
    .filter((c) => !c.archived)
    .map((c) => ({ value: c.name, label: c.name }));

  const serviceOptions = data.services
    .filter((s) => !s.archived)
    .map((s) => ({ value: s.name, label: `${s.name} (${formatKz(s.unitPrice)})` }));

  switch (activeModule) {
    case 'dashboard':
      return (
        <DashboardView
          data={data}
          settings={settings}
          isAdmin={isAdmin}
          loading={loading}
          seeding={seeding}
          onSeedPlan={onSeedPlan}
          onNavigate={onNavigate}
          onRefresh={onRefresh}
        />
      );

    case 'comercial':
      return (
        <GenericERPModule<Opportunity>
          collectionName="opportunities"
          title="Comercial"
          description="Pipeline de oportunidades, contactos qualificados (WhatsApp, redes sociais, indicações) e acompanhamento de propostas comerciais."
          primaryLabel="Nova oportunidade"
          emptyTitle="Sem oportunidades comerciais registadas"
          emptyDescription="Registe potenciais clientes e pedidos recebidos para acompanhar a taxa de conversão do funil comercial."
          items={data.opportunities}
          loading={loading}
          canWrite={wComm}
          titleField="title"
          codePrefix="OPP"
          dateField="expectedDate"
          statusField="stage"
          categoryField="serviceArea"
          categoryOptions={SERVICE_AREA_OPTIONS}
          statusOptions={[
            { value: 'novo', label: 'Novo' },
            { value: 'qualificacao', label: 'Qualificação' },
            { value: 'proposta', label: 'Proposta' },
            { value: 'negociacao', label: 'Negociação' },
            { value: 'ganho', label: 'Ganho' },
            { value: 'perdido', label: 'Perdido' },
          ]}
          searchKeys={(o) => `${o.code ?? ''} ${o.title} ${o.clientName} ${o.serviceArea ?? ''} ${o.channel ?? ''}`}
          kpis={[
            { label: 'Oportunidades activas', value: (arr) => String(arr.filter((o) => o.stage !== 'ganho' && o.stage !== 'perdido').length), tone: 'navy' },
            { label: 'Valor em pipeline', value: (arr) => formatKz(arr.filter((o) => o.stage !== 'perdido').reduce((a, b) => a + (Number(b.estimatedValue) || 0), 0)), tone: 'navy' },
            { label: 'Negócios ganhos', value: (arr) => formatKz(arr.filter((o) => o.stage === 'ganho').reduce((a, b) => a + (Number(b.estimatedValue) || 0), 0)), tone: 'success' },
            {
              label: 'Taxa de conversão',
              value: (arr) => {
                const closed = arr.filter((o) => o.stage === 'ganho' || o.stage === 'perdido').length;
                if (closed === 0) return '0%';
                const won = arr.filter((o) => o.stage === 'ganho').length;
                return `${Math.round((won / closed) * 100)}%`;
              },
              hint: () => 'Meta mês 12: 35%',
              tone: 'amber',
            },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (o) => <span className="font-mono text-slate-600">{o.code || '—'}</span> },
            { key: 'title', label: 'Oportunidade', render: (o) => <span className="font-medium text-slate-900">{o.title}</span> },
            { key: 'clientName', label: 'Cliente' },
            { key: 'serviceArea', label: 'Área' },
            { key: 'estimatedValue', label: 'Valor estimado', align: 'right', render: (o) => formatKz(o.estimatedValue) },
            { key: 'expectedDate', label: 'Previsão', render: (o) => <span className="font-mono">{formatDatePT(o.expectedDate)}</span> },
            { key: 'stage', label: 'Etapa', render: (o) => <StatusIndicator value={o.stage} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'title', label: 'Título da oportunidade', section: 'Identificação', type: 'text', required: true },
            { name: 'clientName', label: 'Cliente / Prospecto', section: 'Identificação', type: 'text', required: true },
            { name: 'contact', label: 'Contacto (WhatsApp/E-mail)', section: 'Identificação', type: 'text' },
            {
              name: 'channel',
              label: 'Canal de origem',
              section: 'Detalhes Comerciais',
              type: 'select',
              defaultValue: 'WhatsApp Business',
              options: [
                { value: 'WhatsApp Business', label: 'WhatsApp Business' },
                { value: 'Instagram', label: 'Instagram' },
                { value: 'Facebook', label: 'Facebook' },
                { value: 'TikTok', label: 'TikTok' },
                { value: 'Indicação', label: 'Indicação (5% desc.)' },
                { value: 'Presencial', label: 'Presencial' },
              ],
            },
            { name: 'serviceArea', label: 'Área de negócio', section: 'Detalhes Comerciais', type: 'select', options: SERVICE_AREA_OPTIONS },
            { name: 'estimatedValue', label: 'Valor estimado (Kz)', section: 'Detalhes Comerciais', type: 'number', required: true, min: 0 },
            { name: 'probability', label: 'Probabilidade (%)', section: 'Detalhes Comerciais', type: 'number', min: 0, max: 100, defaultValue: 50 },
            {
              name: 'stage',
              label: 'Etapa do funil',
              section: 'Acompanhamento',
              type: 'select',
              required: true,
              defaultValue: 'novo',
              options: [
                { value: 'novo', label: 'Novo' },
                { value: 'qualificacao', label: 'Qualificação' },
                { value: 'proposta', label: 'Proposta' },
                { value: 'negociacao', label: 'Negociação' },
                { value: 'ganho', label: 'Ganho' },
                { value: 'perdido', label: 'Perdido' },
              ],
            },
            { name: 'responsible', label: 'Responsável', section: 'Acompanhamento', type: 'select', options: employeeOptions },
            { name: 'expectedDate', label: 'Data prevista', section: 'Acompanhamento', type: 'date', defaultValue: todayISO },
            { name: 'notes', label: 'Notas comerciais', section: 'Acompanhamento', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'clientes':
      return (
        <GenericERPModule<Client>
          collectionName="clients"
          title="Clientes"
          description="Carteira de clientes particulares (B2C) e empresariais/institucionais (B2B), com controlo de fidelização (10% recorrente e avenças)."
          primaryLabel="Novo cliente"
          emptyTitle="Sem clientes registados"
          emptyDescription="Adicione famílias, criadores, estudantes, lojas ou instituições da Caála e do Huambo."
          items={data.clients}
          loading={loading}
          canWrite={wComm}
          titleField="name"
          codePrefix="CLI"
          categoryField="type"
          categoryOptions={[
            { value: 'B2C', label: 'B2C — Particular' },
            { value: 'B2B', label: 'B2B — Empresa / Instituição' },
          ]}
          statusOptions={[
            { value: 'activo', label: 'Activo' },
            { value: 'prospecto', label: 'Prospecto' },
            { value: 'inactivo', label: 'Inactivo' },
          ]}
          searchKeys={(c) => `${c.code ?? ''} ${c.name} ${c.segment ?? ''} ${c.phone ?? ''} ${c.email ?? ''} ${c.nif ?? ''}`}
          kpis={[
            { label: 'Total de clientes', value: (arr) => String(arr.length), tone: 'navy' },
            { label: 'Clientes B2B', value: (arr) => String(arr.filter((c) => c.type === 'B2B').length), hint: () => 'Meta avenças mês 12: 8' },
            { label: 'Clientes com avença', value: (arr) => String(arr.filter((c) => c.loyaltyTier === 'avenca').length), tone: 'success' },
            { label: 'Recorrentes (10% desc.)', value: (arr) => String(arr.filter((c) => c.loyaltyTier === 'recorrente').length), tone: 'amber' },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (c) => <span className="font-mono text-slate-600">{c.code || '—'}</span> },
            { key: 'name', label: 'Nome / Entidade', render: (c) => <span className="font-medium text-slate-900">{c.name}</span> },
            { key: 'type', label: 'Tipo' },
            { key: 'segment', label: 'Segmento' },
            { key: 'phone', label: 'Telefone', render: (c) => <span className="font-mono">{c.phone || '—'}</span> },
            { key: 'loyaltyTier', label: 'Fidelização', render: (c) => c.loyaltyTier ? <StatusIndicator value={c.loyaltyTier} /> : '—' },
            { key: 'status', label: 'Estado', render: (c) => <StatusIndicator value={c.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'name', label: 'Nome / Denominação', section: 'Identificação', type: 'text', required: true },
            {
              name: 'type',
              label: 'Tipo de cliente',
              section: 'Identificação',
              type: 'select',
              required: true,
              defaultValue: 'B2C',
              options: [
                { value: 'B2C', label: 'B2C — Particular / Família / Estudante' },
                { value: 'B2B', label: 'B2B — Empresa / Igreja / Escola' },
              ],
            },
            {
              name: 'segment',
              label: 'Segmento',
              section: 'Identificação',
              type: 'select',
              options: [
                { value: 'Famílias e particulares', label: 'Famílias e particulares' },
                { value: 'Jovens criadores e artistas', label: 'Jovens criadores e artistas' },
                { value: 'Estudantes', label: 'Estudantes' },
                { value: 'Comércio e restauração', label: 'Comércio e restauração' },
                { value: 'Instituições / Igrejas / Escolas', label: 'Instituições / Igrejas / Escolas' },
              ],
            },
            { name: 'nif', label: 'NIF', section: 'Contactos e Fiscal', type: 'text' },
            { name: 'phone', label: 'Telefone / WhatsApp', section: 'Contactos e Fiscal', type: 'text' },
            { name: 'email', label: 'E-mail', section: 'Contactos e Fiscal', type: 'email' },
            { name: 'address', label: 'Endereço / Bairro', section: 'Contactos e Fiscal', type: 'text', placeholder: 'Caála, Huambo' },
            {
              name: 'loyaltyTier',
              label: 'Programa de fidelização',
              section: 'Classificação',
              type: 'select',
              defaultValue: 'padrao',
              options: [
                { value: 'padrao', label: 'Padrão' },
                { value: 'recorrente', label: 'Recorrente (10% desconto)' },
                { value: 'avenca', label: 'Contrato de avença B2B' },
              ],
            },
            { name: 'totalSpent', label: 'Total acumulado (Kz)', section: 'Classificação', type: 'number', min: 0, defaultValue: 0 },
            {
              name: 'status',
              label: 'Estado',
              section: 'Classificação',
              type: 'select',
              required: true,
              defaultValue: 'activo',
              options: [
                { value: 'activo', label: 'Activo' },
                { value: 'prospecto', label: 'Prospecto' },
                { value: 'inactivo', label: 'Inactivo' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Classificação', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'fornecedores':
      return (
        <GenericERPModule<Supplier>
          collectionName="suppliers"
          title="Fornecedores"
          description="Registo de fornecedores de equipamentos, consumíveis, energia, internet e serviços externos, com indicação de base de cotação (A, R ou E)."
          primaryLabel="Novo fornecedor"
          emptyTitle="Sem fornecedores registados"
          emptyDescription="Registe fornecedores locais da Caála/Huambo e parceiros de referência para cotações das Fases 1 e 2."
          items={data.suppliers}
          loading={loading}
          canWrite={wComm}
          titleField="name"
          codePrefix="FOR"
          categoryField="category"
          categoryOptions={[
            { value: 'Equipamento fotográfico', label: 'Equipamento fotográfico' },
            { value: 'Informática e redes', label: 'Informática e redes' },
            { value: 'Indumentária e marca', label: 'Indumentária e marca' },
            { value: 'Telecomunicações e energia', label: 'Telecomunicações e energia' },
            { value: 'Serviços jurídicos/contabilidade', label: 'Serviços jurídicos/contabilidade' },
            { value: 'Outros', label: 'Outros' },
          ]}
          statusOptions={[
            { value: 'activo', label: 'Activo' },
            { value: 'inactivo', label: 'Inactivo' },
          ]}
          searchKeys={(s) => `${s.code ?? ''} ${s.name} ${s.category} ${s.location ?? ''} ${s.phone ?? ''}`}
          kpis={[
            { label: 'Fornecedores activos', value: (arr) => String(arr.filter((s) => s.status === 'activo').length), tone: 'navy' },
            { label: 'Base A (Angola)', value: (arr) => String(arr.filter((s) => s.quoteBase === 'A').length), tone: 'success' },
            { label: 'Base R (Ref. int.)', value: (arr) => String(arr.filter((s) => s.quoteBase === 'R').length) },
            { label: 'Base E (Estimativa)', value: (arr) => String(arr.filter((s) => s.quoteBase === 'E').length), tone: 'amber' },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (s) => <span className="font-mono text-slate-600">{s.code || '—'}</span> },
            { key: 'name', label: 'Fornecedor', render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
            { key: 'category', label: 'Categoria' },
            { key: 'location', label: 'Localização' },
            { key: 'quoteBase', label: 'Base', align: 'center', render: (s) => <span className="font-mono font-semibold text-[#001C4D]">{s.quoteBase || '—'}</span> },
            { key: 'phone', label: 'Telefone', render: (s) => <span className="font-mono">{s.phone || '—'}</span> },
            { key: 'status', label: 'Estado', render: (s) => <StatusIndicator value={s.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'name', label: 'Nome do fornecedor', section: 'Identificação', type: 'text', required: true },
            {
              name: 'category',
              label: 'Categoria',
              section: 'Identificação',
              type: 'select',
              required: true,
              options: [
                { value: 'Equipamento fotográfico', label: 'Equipamento fotográfico' },
                { value: 'Informática e redes', label: 'Informática e redes' },
                { value: 'Indumentária e marca', label: 'Indumentária e marca' },
                { value: 'Telecomunicações e energia', label: 'Telecomunicações e energia' },
                { value: 'Serviços jurídicos/contabilidade', label: 'Serviços jurídicos/contabilidade' },
                { value: 'Outros', label: 'Outros' },
              ],
            },
            {
              name: 'quoteBase',
              label: 'Base de cotação',
              section: 'Identificação',
              type: 'select',
              defaultValue: 'A',
              options: [
                { value: 'A', label: 'A — Observado em loja angolana' },
                { value: 'R', label: 'R — Referência internacional ajustada' },
                { value: 'E', label: 'E — Estimativa da Direcção' },
              ],
            },
            { name: 'nif', label: 'NIF', section: 'Contactos', type: 'text' },
            { name: 'phone', label: 'Telefone', section: 'Contactos', type: 'text' },
            { name: 'email', label: 'E-mail', section: 'Contactos', type: 'email' },
            { name: 'location', label: 'Localização', section: 'Contactos', type: 'text', placeholder: 'Caála / Huambo / Luanda' },
            {
              name: 'status',
              label: 'Estado',
              section: 'Estado',
              type: 'select',
              required: true,
              defaultValue: 'activo',
              options: [
                { value: 'activo', label: 'Activo' },
                { value: 'inactivo', label: 'Inactivo' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Estado', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'servicos':
      return (
        <GenericERPModule<ServiceItem>
          collectionName="services"
          title="Serviços"
          description="Portfólio integrado da Control Z Estúdios (Secção 5 do Plano v3.1) — 8 linhas de serviço, preços de referência, metas mensais e SLAs de entrega."
          primaryLabel="Novo serviço"
          emptyTitle="Catálogo de serviços vazio"
          emptyDescription="Carregue os 8 serviços oficiais do Plano de Negócio v3.1 ou registe uma nova linha de serviço."
          items={data.services}
          loading={loading}
          canWrite={wComm}
          titleField="name"
          codePrefix="SRV"
          categoryField="category"
          categoryOptions={SERVICE_AREA_OPTIONS}
          statusOptions={[
            { value: 'activo', label: 'Activo' },
            { value: 'em_desenvolvimento', label: 'Em desenvolvimento' },
            { value: 'inactivo', label: 'Inactivo' },
          ]}
          searchKeys={(s) => `${s.code ?? ''} ${s.name} ${s.category} ${s.description ?? ''}`}
          kpis={[
            { label: 'Linhas de serviço', value: (arr) => String(arr.length), tone: 'navy' },
            {
              label: 'Meta mensal (volume)',
              value: (arr) => String(arr.reduce((a, b) => a + (Number(b.monthlyTargetVolume) || 0), 0)),
              hint: () => 'Plano v3.1: 71 serviços/mês',
            },
            {
              label: 'Potencial estável/mês',
              value: (arr) =>
                formatKz(
                  arr.reduce((a, b) => a + (Number(b.unitPrice) || 0) * (Number(b.monthlyTargetVolume) || 0), 0),
                ),
              hint: () => 'Referência: 1.951.500 Kz',
              tone: 'amber',
            },
            {
              label: 'Serviços activos',
              value: (arr) => String(arr.filter((s) => s.status === 'activo').length),
              tone: 'success',
            },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (s) => <span className="font-mono text-slate-600">{s.code || '—'}</span> },
            { key: 'name', label: 'Serviço', render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
            { key: 'category', label: 'Área' },
            { key: 'unitPrice', label: 'Preço de ref.', align: 'right', render: (s) => formatKz(s.unitPrice) },
            { key: 'billingUnit', label: 'Unidade' },
            { key: 'monthlyTargetVolume', label: 'Meta/mês', align: 'center', render: (s) => <span className="font-mono">{s.monthlyTargetVolume ?? 0}</span> },
            { key: 'status', label: 'Estado', render: (s) => <StatusIndicator value={s.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'name', label: 'Nome do serviço', section: 'Identificação', type: 'text', required: true },
            { name: 'category', label: 'Área de negócio', section: 'Identificação', type: 'select', required: true, options: SERVICE_AREA_OPTIONS },
            { name: 'targetClients', label: 'Público-alvo', section: 'Identificação', type: 'text' },
            { name: 'unitPrice', label: 'Preço de referência (Kz)', section: 'Preços e Metas', type: 'number', required: true, min: 0 },
            { name: 'billingUnit', label: 'Unidade de cobrança', section: 'Preços e Metas', type: 'text', placeholder: 'sessão, evento, mês, projecto' },
            { name: 'monthlyTargetVolume', label: 'Meta mensal (qtd.)', section: 'Preços e Metas', type: 'number', min: 0, defaultValue: 0 },
            { name: 'slaText', label: 'Prazo padrão (SLA)', section: 'Preços e Metas', type: 'text' },
            {
              name: 'status',
              label: 'Estado',
              section: 'Descrição e Estado',
              type: 'select',
              required: true,
              defaultValue: 'activo',
              options: [
                { value: 'activo', label: 'Activo' },
                { value: 'em_desenvolvimento', label: 'Em desenvolvimento (Fase 3)' },
                { value: 'inactivo', label: 'Inactivo' },
              ],
            },
            { name: 'description', label: 'Descrição do serviço', section: 'Descrição e Estado', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'vendas':
      return (
        <GenericERPModule<Sale>
          collectionName="sales"
          title="Vendas"
          description="Registo de vendas e reservas de serviço com cálculo automático de desconto (fidelização/pacote 10%), sinal de reserva de 50% e saldo remanescente."
          primaryLabel="Nova venda"
          emptyTitle="Sem vendas registadas"
          emptyDescription="Registe a primeira venda real da Control Z Estúdios para alimentar os gráficos comerciais do Dashboard."
          items={data.sales}
          loading={loading}
          canWrite={wComm}
          titleField="serviceName"
          codePrefix="VND"
          dateField="date"
          categoryField="serviceArea"
          categoryOptions={SERVICE_AREA_OPTIONS}
          statusOptions={[
            { value: 'orcamento', label: 'Orçamento' },
            { value: 'reservado', label: 'Reservado (sinal 50%)' },
            { value: 'em_execucao', label: 'Em execução' },
            { value: 'pago', label: 'Pago' },
            { value: 'cancelado', label: 'Cancelado' },
          ]}
          searchKeys={(s) => `${s.code ?? ''} ${s.clientName} ${s.serviceName} ${s.serviceArea ?? ''}`}
          computeDerived={(d) => {
            const qty = Math.max(0, Number(d.quantity) || 0);
            const unit = Math.max(0, Number(d.unitPrice) || 0);
            const disc = Math.min(100, Math.max(0, Number(d.discountPercent) || 0));
            const total = Math.round(qty * unit * (1 - disc / 100));
            const dep = Number(d.depositAmount);
            const safeDep = Number.isFinite(dep) ? dep : 0;
            return {
              totalAmount: total,
              remainingAmount: Math.max(0, total - safeDep),
            };
          }}
          kpis={[
            { label: 'Total de vendas', value: (arr) => formatKz(arr.filter((s) => s.status !== 'cancelado').reduce((a, b) => a + (Number(b.totalAmount) || 0), 0)), tone: 'navy' },
            { label: 'Sinais / recebidos', value: (arr) => formatKz(arr.filter((s) => s.status !== 'cancelado').reduce((a, b) => a + (Number(b.depositAmount) || 0), 0)), tone: 'success' },
            { label: 'Saldos em aberto', value: (arr) => formatKz(arr.filter((s) => s.status !== 'cancelado' && s.status !== 'pago').reduce((a, b) => a + (Number(b.remainingAmount) || 0), 0)), tone: 'amber' },
            { label: 'N.º de vendas', value: (arr) => String(arr.length) },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (s) => <span className="font-mono text-slate-600">{s.code || '—'}</span> },
            { key: 'date', label: 'Data', render: (s) => <span className="font-mono">{formatDatePT(s.date)}</span> },
            { key: 'clientName', label: 'Cliente', render: (s) => <span className="font-medium text-slate-900">{s.clientName}</span> },
            { key: 'serviceName', label: 'Serviço' },
            { key: 'totalAmount', label: 'Total', align: 'right', render: (s) => <span className="font-medium">{formatKz(s.totalAmount)}</span> },
            { key: 'depositAmount', label: 'Sinal/Pago', align: 'right', render: (s) => formatKz(s.depositAmount) },
            { key: 'remainingAmount', label: 'Por receber', align: 'right', render: (s) => formatKz(s.remainingAmount) },
            { key: 'status', label: 'Estado', render: (s) => <StatusIndicator value={s.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'date', label: 'Data da venda', section: 'Identificação', type: 'date', required: true, defaultValue: todayISO },
            { name: 'clientName', label: 'Cliente', section: 'Identificação', type: 'text', required: true, placeholder: clientOptions[0]?.label ?? 'Nome do cliente' },
            { name: 'serviceName', label: 'Serviço / Pacote', section: 'Identificação', type: 'text', required: true, placeholder: serviceOptions[0]?.value ?? 'Sessão fotográfica' },
            { name: 'serviceArea', label: 'Área de negócio', section: 'Valores e Descontos', type: 'select', options: SERVICE_AREA_OPTIONS },
            { name: 'quantity', label: 'Quantidade', section: 'Valores e Descontos', type: 'number', min: 1, defaultValue: 1 },
            { name: 'unitPrice', label: 'Preço unitário (Kz)', section: 'Valores e Descontos', type: 'number', min: 0, defaultValue: 0 },
            { name: 'discountPercent', label: 'Desconto (%)', section: 'Valores e Descontos', type: 'number', min: 0, max: 100, defaultValue: 0, helper: '10% recorrente / pacote · 5% indicação' },
            { name: 'totalAmount', label: 'Total calculado (Kz)', section: 'Valores e Descontos', type: 'number', readOnly: true },
            { name: 'depositAmount', label: 'Sinal / Valor pago (Kz)', section: 'Pagamento', type: 'number', min: 0, defaultValue: 0, helper: 'Política comercial: 50% na reserva' },
            { name: 'remainingAmount', label: 'Saldo remanescente (Kz)', section: 'Pagamento', type: 'number', readOnly: true },
            {
              name: 'paymentMethod',
              label: 'Método de pagamento',
              section: 'Pagamento',
              type: 'select',
              defaultValue: 'Transferência bancária',
              options: [
                { value: 'Transferência bancária', label: 'Transferência bancária' },
                { value: 'Numerário (Caixa)', label: 'Numerário (Caixa)' },
                { value: 'Multicaixa Express', label: 'Multicaixa Express' },
                { value: 'Depósito em conta', label: 'Depósito em conta' },
              ],
            },
            {
              name: 'status',
              label: 'Estado',
              section: 'Pagamento',
              type: 'select',
              required: true,
              defaultValue: 'reservado',
              options: [
                { value: 'orcamento', label: 'Orçamento' },
                { value: 'reservado', label: 'Reservado (sinal)' },
                { value: 'em_execucao', label: 'Em execução' },
                { value: 'pago', label: 'Pago' },
                { value: 'cancelado', label: 'Cancelado' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Pagamento', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'compras':
      return (
        <GenericERPModule<Purchase>
          collectionName="purchases"
          title="Compras"
          description="Ordens de compra e aquisições de equipamento com cálculo automático da alçada de governação (≤50.000 Kz, ≤200.000 Kz, >200.000 Kz Assembleia)."
          primaryLabel="Nova compra"
          emptyTitle="Sem ordens de compra registadas"
          emptyDescription="Registe compras operacionais ou aquisições planeadas das Fases 1 e 2 com validação de alçada."
          items={data.purchases}
          loading={loading}
          canWrite={wFin || wOps}
          titleField="description"
          codePrefix="CMP"
          dateField="date"
          categoryField="phase"
          categoryOptions={[
            { value: 'Operacional', label: 'Operacional' },
            { value: 'Fase 1', label: 'Fase 1' },
            { value: 'Fase 2', label: 'Fase 2' },
            { value: 'Fase 3', label: 'Fase 3' },
          ]}
          statusOptions={[
            { value: 'solicitado', label: 'Solicitado' },
            { value: 'aprovado', label: 'Aprovado' },
            { value: 'recebido', label: 'Recebido' },
            { value: 'pago', label: 'Pago' },
            { value: 'cancelado', label: 'Cancelado' },
          ]}
          searchKeys={(p) => `${p.code ?? ''} ${p.supplierName} ${p.description} ${p.phase ?? ''}`}
          computeDerived={(d) => {
            const total = Math.max(0, (Number(d.quantity) || 0) * (Number(d.unitPrice) || 0));
            return {
              totalAmount: total,
              approvalLevel: getApprovalLevel(total),
            };
          }}
          kpis={[
            { label: 'Total em compras', value: (arr) => formatKz(arr.filter((p) => p.status !== 'cancelado').reduce((a, b) => a + (Number(b.totalAmount) || 0), 0)), tone: 'navy' },
            { label: 'Pagas', value: (arr) => formatKz(arr.filter((p) => p.status === 'pago').reduce((a, b) => a + (Number(b.totalAmount) || 0), 0)), tone: 'success' },
            { label: 'Por aprovar', value: (arr) => String(arr.filter((p) => p.status === 'solicitado').length), tone: 'amber' },
            { label: 'Fase 1 / Fase 2', value: (arr) => String(arr.filter((p) => p.phase === 'Fase 1' || p.phase === 'Fase 2').length) },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (p) => <span className="font-mono text-slate-600">{p.code || '—'}</span> },
            { key: 'date', label: 'Data', render: (p) => <span className="font-mono">{formatDatePT(p.date)}</span> },
            { key: 'supplierName', label: 'Fornecedor', render: (p) => <span className="font-medium text-slate-900">{p.supplierName}</span> },
            { key: 'description', label: 'Descrição' },
            { key: 'phase', label: 'Fase' },
            { key: 'totalAmount', label: 'Total', align: 'right', render: (p) => formatKz(p.totalAmount) },
            { key: 'approvalLevel', label: 'Alçada', render: (p) => <span className="text-[11px] text-slate-600">{p.approvalLevel || '—'}</span> },
            { key: 'status', label: 'Estado', render: (p) => <StatusIndicator value={p.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'date', label: 'Data', section: 'Identificação', type: 'date', required: true, defaultValue: todayISO },
            { name: 'supplierName', label: 'Fornecedor', section: 'Identificação', type: 'text', required: true },
            {
              name: 'phase',
              label: 'Fase / Enquadramento',
              section: 'Identificação',
              type: 'select',
              defaultValue: 'Operacional',
              options: [
                { value: 'Operacional', label: 'Operacional' },
                { value: 'Fase 1', label: 'Fase 1 — Kit essencial' },
                { value: 'Fase 2', label: 'Fase 2 — Equipamento profissional' },
                { value: 'Fase 3', label: 'Fase 3 — Espaço e expansão' },
              ],
            },
            { name: 'description', label: 'Descrição do bem/serviço', section: 'Valores e Governação', type: 'text', required: true, fullWidth: true },
            { name: 'quantity', label: 'Quantidade', section: 'Valores e Governação', type: 'number', min: 1, defaultValue: 1 },
            { name: 'unitPrice', label: 'Preço unitário (Kz)', section: 'Valores e Governação', type: 'number', min: 0, defaultValue: 0 },
            { name: 'totalAmount', label: 'Total calculado (Kz)', section: 'Valores e Governação', type: 'number', readOnly: true },
            { name: 'approvalLevel', label: 'Alçada necessária (regra 9.2)', section: 'Valores e Governação', type: 'text', readOnly: true },
            {
              name: 'status',
              label: 'Estado',
              section: 'Aprovação',
              type: 'select',
              required: true,
              defaultValue: 'solicitado',
              options: [
                { value: 'solicitado', label: 'Solicitado' },
                { value: 'aprovado', label: 'Aprovado' },
                { value: 'recebido', label: 'Recebido' },
                { value: 'pago', label: 'Pago' },
                { value: 'cancelado', label: 'Cancelado' },
              ],
            },
            { name: 'notes', label: 'Justificação / Cotações', section: 'Aprovação', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'stock':
      return (
        <GenericERPModule<InventoryItem>
          collectionName="inventory"
          title="Stock e Inventário"
          description="Controlo de equipamentos das Fases 1 e 2 (4.247.000 Kz previstos), indumentária institucional, consumíveis e bens cedidos em comodato pelos sócios."
          primaryLabel="Novo item"
          emptyTitle="Inventário vazio"
          emptyDescription="Carregue os 17 itens reais do Plano de Negócio v3.1 no Dashboard ou registe novos equipamentos e bens em comodato."
          items={data.inventory}
          loading={loading}
          canWrite={wOps || wFin}
          titleField="name"
          codePrefix="EQP"
          categoryField="phase"
          categoryOptions={[
            { value: 'Fase 1', label: 'Fase 1 — Kit essencial' },
            { value: 'Fase 2', label: 'Fase 2 — Reinvestimento' },
            { value: 'Indumentaria', label: 'Indumentária' },
            { value: 'Comodato', label: 'Comodato (membros)' },
            { value: 'Consumivel', label: 'Consumível' },
          ]}
          statusOptions={[
            { value: 'disponivel', label: 'Disponível' },
            { value: 'em_uso', label: 'Em uso' },
            { value: 'planeado', label: 'Planeado' },
            { value: 'manutencao', label: 'Manutenção' },
            { value: 'esgotado', label: 'Esgotado' },
          ]}
          searchKeys={(i) => `${i.code ?? ''} ${i.name} ${i.category} ${i.phase ?? ''} ${i.responsible ?? ''}`}
          computeDerived={(d) => ({
            totalValue: Math.max(0, (Number(d.quantity) || 0) * (Number(d.unitCost) || 0)),
          })}
          kpis={[
            { label: 'Total de itens', value: (arr) => String(arr.length), tone: 'navy' },
            { label: 'Valor inventariado', value: (arr) => formatKz(arr.reduce((a, b) => a + (Number(b.quantity) || 0) * (Number(b.unitCost) || 0), 0)), tone: 'navy' },
            { label: 'Disponíveis / Em uso', value: (arr) => String(arr.filter((i) => i.status === 'disponivel' || i.status === 'em_uso').length), tone: 'success' },
            { label: 'Planeados (Fases 1/2)', value: (arr) => String(arr.filter((i) => i.status === 'planeado').length), tone: 'amber' },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (i) => <span className="font-mono text-slate-600">{i.code || '—'}</span> },
            { key: 'name', label: 'Equipamento / Item', render: (i) => <span className="font-medium text-slate-900">{i.name}</span> },
            { key: 'phase', label: 'Fase' },
            { key: 'priceBase', label: 'Base', align: 'center', render: (i) => <span className="font-mono font-semibold text-[#001C4D]">{i.priceBase || '—'}</span> },
            { key: 'quantity', label: 'Qtd.', align: 'right', render: (i) => <span className="font-mono">{i.quantity}</span> },
            { key: 'unitCost', label: 'Custo unit.', align: 'right', render: (i) => formatKz(i.unitCost) },
            { key: 'totalValue', label: 'Valor total', align: 'right', render: (i) => formatKz((Number(i.quantity) || 0) * (Number(i.unitCost) || 0)) },
            { key: 'status', label: 'Estado', render: (i) => <StatusIndicator value={i.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'name', label: 'Descrição do equipamento / item', section: 'Identificação', type: 'text', required: true },
            { name: 'category', label: 'Categoria', section: 'Identificação', type: 'text', required: true, placeholder: 'Fotografia, Informática, Mobiliário...' },
            {
              name: 'phase',
              label: 'Classificação / Fase',
              section: 'Identificação',
              type: 'select',
              defaultValue: 'Fase 1',
              options: [
                { value: 'Fase 1', label: 'Fase 1 — Kit essencial' },
                { value: 'Fase 2', label: 'Fase 2 — Reinvestimento' },
                { value: 'Indumentaria', label: 'Indumentária institucional' },
                { value: 'Comodato', label: 'Comodato de membro' },
                { value: 'Consumivel', label: 'Consumível' },
              ],
            },
            {
              name: 'priceBase',
              label: 'Base de preço',
              section: 'Stock e Valor',
              type: 'select',
              defaultValue: 'E',
              options: [
                { value: 'A', label: 'A — Loja angolana' },
                { value: 'R', label: 'R — Ref. internacional' },
                { value: 'E', label: 'E — Estimativa' },
              ],
            },
            { name: 'quantity', label: 'Quantidade', section: 'Stock e Valor', type: 'number', required: true, min: 0, defaultValue: 1 },
            { name: 'minQuantity', label: 'Stock mínimo', section: 'Stock e Valor', type: 'number', min: 0, defaultValue: 1 },
            { name: 'unitCost', label: 'Custo unitário (Kz)', section: 'Stock e Valor', type: 'number', required: true, min: 0, defaultValue: 0 },
            { name: 'totalValue', label: 'Valor total (Kz)', section: 'Stock e Valor', type: 'number', readOnly: true },
            { name: 'responsible', label: 'Área / Responsável', section: 'Custódia', type: 'text' },
            {
              name: 'status',
              label: 'Estado',
              section: 'Custódia',
              type: 'select',
              required: true,
              defaultValue: 'planeado',
              options: [
                { value: 'disponivel', label: 'Disponível' },
                { value: 'em_uso', label: 'Em uso' },
                { value: 'planeado', label: 'Planeado' },
                { value: 'manutencao', label: 'Manutenção' },
                { value: 'esgotado', label: 'Esgotado' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Custódia', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'financas':
      return (
        <GenericERPModule<Transaction>
          collectionName="transactions"
          title="Finanças"
          description="Livro diário de movimentos financeiros reais (receitas, despesas operacionais e reinvestimentos da Fase 2). Alimenta directamente os gráficos do Dashboard."
          primaryLabel="Novo movimento"
          emptyTitle="Sem movimentos financeiros registados"
          emptyDescription="Lance a primeira receita, despesa fixa ou reinvestimento real para acompanhar o resultado financeiro da Control Z Estúdios."
          items={data.transactions}
          loading={loading}
          canWrite={wFin}
          titleField="description"
          codePrefix="MOV"
          dateField="date"
          statusField="status"
          categoryField="type"
          categoryOptions={[
            { value: 'receita', label: 'Receita' },
            { value: 'despesa', label: 'Despesa' },
            { value: 'reinvestimento', label: 'Reinvestimento' },
          ]}
          statusOptions={[
            { value: 'confirmado', label: 'Confirmado' },
            { value: 'pendente', label: 'Pendente' },
            { value: 'anulado', label: 'Anulado' },
          ]}
          searchKeys={(t) => `${t.code ?? ''} ${t.description} ${t.category} ${t.serviceArea ?? ''} ${t.accountName ?? ''}`}
          kpis={[
            { label: 'Receitas confirmadas', value: (arr) => formatKz(arr.filter((t) => t.type === 'receita' && t.status !== 'anulado').reduce((a, b) => a + (Number(b.amount) || 0), 0)), tone: 'success' },
            { label: 'Despesas', value: (arr) => formatKz(arr.filter((t) => t.type === 'despesa' && t.status !== 'anulado').reduce((a, b) => a + (Number(b.amount) || 0), 0)), tone: 'danger' },
            { label: 'Reinvestimentos', value: (arr) => formatKz(arr.filter((t) => t.type === 'reinvestimento' && t.status !== 'anulado').reduce((a, b) => a + (Number(b.amount) || 0), 0)), tone: 'navy' },
            {
              label: 'Resultado líquido',
              value: (arr) => {
                const valid = arr.filter((t) => t.status !== 'anulado');
                const rec = valid.filter((t) => t.type === 'receita').reduce((a, b) => a + (Number(b.amount) || 0), 0);
                const sai = valid.filter((t) => t.type !== 'receita').reduce((a, b) => a + (Number(b.amount) || 0), 0);
                return formatKz(rec - sai);
              },
              tone: 'amber',
            },
          ]}
          columns={[
            { key: 'date', label: 'Data', render: (t) => <span className="font-mono">{formatDatePT(t.date)}</span> },
            { key: 'type', label: 'Natureza', render: (t) => <StatusIndicator value={t.type} /> },
            { key: 'category', label: 'Categoria' },
            { key: 'description', label: 'Descrição', render: (t) => <span className="font-medium text-slate-900">{t.description}</span> },
            { key: 'accountName', label: 'Conta' },
            {
              key: 'amount',
              label: 'Montante',
              align: 'right',
              render: (t) => (
                <span className={t.type === 'receita' ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
                  {t.type === 'receita' ? '+' : '-'}{formatKz(t.amount)}
                </span>
              ),
            },
            { key: 'status', label: 'Estado', render: (t) => <StatusIndicator value={t.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'date', label: 'Data', section: 'Identificação', type: 'date', required: true, defaultValue: todayISO },
            {
              name: 'type',
              label: 'Tipo de movimento',
              section: 'Identificação',
              type: 'select',
              required: true,
              defaultValue: 'receita',
              options: [
                { value: 'receita', label: 'Receita (Entrada)' },
                { value: 'despesa', label: 'Despesa (Saída)' },
                { value: 'reinvestimento', label: 'Reinvestimento (Fase 2)' },
              ],
            },
            { name: 'category', label: 'Categoria', section: 'Identificação', type: 'select', required: true, options: COST_CAT_OPTIONS },
            { name: 'description', label: 'Descrição do movimento', section: 'Detalhes Financeiros', type: 'text', required: true, fullWidth: true },
            { name: 'serviceArea', label: 'Área de negócio', section: 'Detalhes Financeiros', type: 'select', options: SERVICE_AREA_OPTIONS },
            { name: 'amount', label: 'Montante (Kz)', section: 'Detalhes Financeiros', type: 'number', required: true, min: 0 },
            { name: 'accountName', label: 'Conta associada', section: 'Tesouraria', type: 'text', placeholder: 'Caixa Geral — Caála' },
            {
              name: 'accountType',
              label: 'Tipo de conta',
              section: 'Tesouraria',
              type: 'select',
              defaultValue: 'caixa',
              options: [
                { value: 'caixa', label: 'Caixa' },
                { value: 'banco', label: 'Banco' },
                { value: 'reserva', label: 'Reserva' },
              ],
            },
            {
              name: 'paymentMethod',
              label: 'Método',
              section: 'Tesouraria',
              type: 'select',
              defaultValue: 'Transferência bancária',
              options: [
                { value: 'Transferência bancária', label: 'Transferência bancária' },
                { value: 'Numerário', label: 'Numerário' },
                { value: 'Multicaixa Express', label: 'Multicaixa Express' },
              ],
            },
            { name: 'reference', label: 'Referência / N.º Recibo', section: 'Tesouraria', type: 'text' },
            {
              name: 'status',
              label: 'Estado',
              section: 'Tesouraria',
              type: 'select',
              required: true,
              defaultValue: 'confirmado',
              options: [
                { value: 'confirmado', label: 'Confirmado' },
                { value: 'pendente', label: 'Pendente' },
                { value: 'anulado', label: 'Anulado' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Tesouraria', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'caixa':
      return (
        <GenericERPModule<FinancialAccount>
          collectionName="accounts"
          title="Caixa e Bancos"
          description="Gestão das contas de caixa, contas bancárias empresariais e fundo de reserva e contingência (10%)."
          primaryLabel="Nova conta"
          emptyTitle="Sem contas financeiras configuradas"
          emptyDescription="Carregue as contas institucionais do Plano v3.1 no Dashboard ou crie uma nova conta."
          items={data.accounts}
          loading={loading}
          canWrite={wFin}
          titleField="name"
          codePrefix="CTA"
          categoryField="type"
          categoryOptions={[
            { value: 'caixa', label: 'Caixa' },
            { value: 'banco', label: 'Banco' },
            { value: 'reserva', label: 'Reserva' },
          ]}
          statusOptions={[
            { value: 'activa', label: 'Activa' },
            { value: 'inactiva', label: 'Inactiva' },
          ]}
          searchKeys={(a) => `${a.code ?? ''} ${a.name} ${a.institution ?? ''} ${a.ibanOrNumber ?? ''}`}
          kpis={[
            { label: 'Saldo total em caixa', value: (arr) => formatKz(arr.filter((a) => a.type === 'caixa').reduce((x, y) => x + (Number(y.currentBalance) || 0), 0)), tone: 'navy' },
            { label: 'Saldo bancário', value: (arr) => formatKz(arr.filter((a) => a.type === 'banco').reduce((x, y) => x + (Number(y.currentBalance) || 0), 0)), tone: 'navy' },
            { label: 'Fundo de reserva', value: (arr) => formatKz(arr.filter((a) => a.type === 'reserva').reduce((x, y) => x + (Number(y.currentBalance) || 0), 0)), tone: 'amber' },
            { label: 'Liquidez total', value: (arr) => formatKz(arr.reduce((x, y) => x + (Number(y.currentBalance) || 0), 0)), tone: 'success' },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (a) => <span className="font-mono text-slate-600">{a.code || '—'}</span> },
            { key: 'name', label: 'Conta', render: (a) => <span className="font-medium text-slate-900">{a.name}</span> },
            { key: 'type', label: 'Tipo', render: (a) => <StatusIndicator value={a.type} /> },
            { key: 'institution', label: 'Instituição' },
            { key: 'ibanOrNumber', label: 'IBAN / Ref.', render: (a) => <span className="font-mono text-[11px]">{a.ibanOrNumber || '—'}</span> },
            { key: 'currentBalance', label: 'Saldo actual', align: 'right', render: (a) => <span className="font-semibold text-[#001C4D]">{formatKz(a.currentBalance)}</span> },
            { key: 'status', label: 'Estado', render: (a) => <StatusIndicator value={a.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'name', label: 'Nome da conta', section: 'Identificação', type: 'text', required: true },
            {
              name: 'type',
              label: 'Tipo',
              section: 'Identificação',
              type: 'select',
              required: true,
              defaultValue: 'caixa',
              options: [
                { value: 'caixa', label: 'Caixa' },
                { value: 'banco', label: 'Conta bancária' },
                { value: 'reserva', label: 'Fundo de reserva' },
              ],
            },
            { name: 'institution', label: 'Banco / Entidade', section: 'Identificação', type: 'text' },
            { name: 'ibanOrNumber', label: 'IBAN / Número de conta', section: 'Saldos', type: 'text' },
            { name: 'initialBalance', label: 'Saldo inicial (Kz)', section: 'Saldos', type: 'number', required: true, defaultValue: 0 },
            { name: 'currentBalance', label: 'Saldo actual (Kz)', section: 'Saldos', type: 'number', required: true, defaultValue: 0 },
            {
              name: 'status',
              label: 'Estado',
              section: 'Saldos',
              type: 'select',
              required: true,
              defaultValue: 'activa',
              options: [
                { value: 'activa', label: 'Activa' },
                { value: 'inactiva', label: 'Inactiva' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Saldos', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'contas_pagar':
      return (
        <GenericERPModule<Payable>
          collectionName="payables"
          title="Contas a Pagar"
          description="Controlo de obrigações a fornecedores, custos fixos mensais (165.000 Kz previstos) e prazos de vencimento."
          primaryLabel="Nova conta a pagar"
          emptyTitle="Sem contas a pagar registadas"
          emptyDescription="Registe facturas de fornecedores ou compromissos mensais para acompanhar vencimentos e pagamentos."
          items={data.payables}
          loading={loading}
          canWrite={wFin}
          titleField="supplierName"
          codePrefix="CPG"
          dateField="dueDate"
          statusOptions={[
            { value: 'pendente', label: 'Pendente' },
            { value: 'parcial', label: 'Parcial' },
            { value: 'pago', label: 'Pago' },
            { value: 'atrasado', label: 'Atrasado' },
            { value: 'cancelado', label: 'Cancelado' },
          ]}
          searchKeys={(p) => `${p.code ?? ''} ${p.supplierName} ${p.description ?? ''} ${p.category ?? ''}`}
          computeDerived={(d) => ({
            approvalLevel: getApprovalLevel(Number(d.amount) || 0),
          })}
          extraRowActions={
            wFin
              ? [
                  {
                    label: 'Marcar como paga',
                    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />,
                    show: (p) => p.status !== 'pago' && p.status !== 'cancelado',
                    onClick: async (p) => {
                      await updateRecord(
                        'payables',
                        p.id,
                        { status: 'pago', paidAmount: p.amount },
                        'Contas a Pagar',
                        `Liquidou conta a pagar a ${p.supplierName} (${formatKz(p.amount)}).`,
                        'aviso',
                      );
                      onToast('success', `Conta a pagar a ${p.supplierName} marcada como paga.`);
                      await onRefresh();
                    },
                  },
                ]
              : undefined
          }
          kpis={[
            { label: 'Em aberto', value: (arr) => formatKz(arr.filter((p) => p.status !== 'pago' && p.status !== 'cancelado').reduce((a, b) => a + Math.max(0, (Number(b.amount) || 0) - (Number(b.paidAmount) || 0)), 0)), tone: 'danger' },
            { label: 'Vencidas / atrasadas', value: (arr) => String(arr.filter((p) => p.status === 'atrasado' || (p.status !== 'pago' && p.status !== 'cancelado' && p.dueDate < todayISO)).length), tone: 'danger' },
            { label: 'Total liquidado', value: (arr) => formatKz(arr.filter((p) => p.status === 'pago').reduce((a, b) => a + (Number(b.amount) || 0), 0)), tone: 'success' },
            { label: 'Referência fixos/mês', value: () => formatKz(settings.monthlyFixedCostTarget ?? 165000), tone: 'navy' },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (p) => <span className="font-mono text-slate-600">{p.code || '—'}</span> },
            { key: 'dueDate', label: 'Vencimento', render: (p) => <span className="font-mono">{formatDatePT(p.dueDate)}</span> },
            { key: 'supplierName', label: 'Fornecedor', render: (p) => <span className="font-medium text-slate-900">{p.supplierName}</span> },
            { key: 'category', label: 'Categoria' },
            { key: 'amount', label: 'Valor', align: 'right', render: (p) => formatKz(p.amount) },
            { key: 'paidAmount', label: 'Pago', align: 'right', render: (p) => formatKz(p.paidAmount) },
            { key: 'status', label: 'Estado', render: (p) => <StatusIndicator value={p.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'dueDate', label: 'Data de vencimento', section: 'Identificação', type: 'date', required: true, defaultValue: todayISO },
            { name: 'supplierName', label: 'Fornecedor / Credor', section: 'Identificação', type: 'text', required: true },
            { name: 'category', label: 'Categoria', section: 'Identificação', type: 'select', options: COST_CAT_OPTIONS },
            { name: 'description', label: 'Descrição', section: 'Valores', type: 'text', fullWidth: true },
            { name: 'amount', label: 'Valor total (Kz)', section: 'Valores', type: 'number', required: true, min: 0 },
            { name: 'paidAmount', label: 'Valor pago (Kz)', section: 'Valores', type: 'number', min: 0, defaultValue: 0 },
            { name: 'approvalLevel', label: 'Alçada de aprovação', section: 'Valores', type: 'text', readOnly: true },
            {
              name: 'status',
              label: 'Estado',
              section: 'Valores',
              type: 'select',
              required: true,
              defaultValue: 'pendente',
              options: [
                { value: 'pendente', label: 'Pendente' },
                { value: 'parcial', label: 'Parcial' },
                { value: 'pago', label: 'Pago' },
                { value: 'atrasado', label: 'Atrasado' },
                { value: 'cancelado', label: 'Cancelado' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Valores', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'contas_receber':
      return (
        <GenericERPModule<Receivable>
          collectionName="receivables"
          title="Contas a Receber"
          description="Controlo de sinais de reserva (50%), saldos finais na entrega e mensalidades de contratos de avença B2B."
          primaryLabel="Nova conta a receber"
          emptyTitle="Sem contas a receber registadas"
          emptyDescription="Registe valores em aberto de clientes para prevenir atrasos de pagamento e gerir a liquidez."
          items={data.receivables}
          loading={loading}
          canWrite={wFin}
          titleField="clientName"
          codePrefix="CRC"
          dateField="dueDate"
          statusOptions={[
            { value: 'pendente', label: 'Pendente' },
            { value: 'parcial', label: 'Parcial' },
            { value: 'recebido', label: 'Recebido' },
            { value: 'atrasado', label: 'Atrasado' },
            { value: 'cancelado', label: 'Cancelado' },
          ]}
          searchKeys={(r) => `${r.code ?? ''} ${r.clientName} ${r.description ?? ''} ${r.category ?? ''}`}
          extraRowActions={
            wFin
              ? [
                  {
                    label: 'Marcar como recebida',
                    icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />,
                    show: (r) => r.status !== 'recebido' && r.status !== 'cancelado',
                    onClick: async (r) => {
                      await updateRecord(
                        'receivables',
                        r.id,
                        { status: 'recebido', receivedAmount: r.amount },
                        'Contas a Receber',
                        `Confirmou recebimento de ${r.clientName} (${formatKz(r.amount)}).`,
                        'aviso',
                      );
                      onToast('success', `Recebimento de ${r.clientName} confirmado.`);
                      await onRefresh();
                    },
                  },
                ]
              : undefined
          }
          kpis={[
            { label: 'Por receber', value: (arr) => formatKz(arr.filter((r) => r.status !== 'recebido' && r.status !== 'cancelado').reduce((a, b) => a + Math.max(0, (Number(b.amount) || 0) - (Number(b.receivedAmount) || 0)), 0)), tone: 'amber' },
            { label: 'Total recebido', value: (arr) => formatKz(arr.filter((r) => r.status === 'recebido').reduce((a, b) => a + (Number(b.amount) || 0), 0)), tone: 'success' },
            { label: 'Em atraso', value: (arr) => String(arr.filter((r) => r.status === 'atrasado' || (r.status !== 'recebido' && r.status !== 'cancelado' && r.dueDate < todayISO)).length), tone: 'danger' },
            { label: 'Total de registos', value: (arr) => String(arr.length) },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (r) => <span className="font-mono text-slate-600">{r.code || '—'}</span> },
            { key: 'dueDate', label: 'Vencimento', render: (r) => <span className="font-mono">{formatDatePT(r.dueDate)}</span> },
            { key: 'clientName', label: 'Cliente', render: (r) => <span className="font-medium text-slate-900">{r.clientName}</span> },
            { key: 'description', label: 'Descrição' },
            { key: 'amount', label: 'Valor', align: 'right', render: (r) => formatKz(r.amount) },
            { key: 'receivedAmount', label: 'Recebido', align: 'right', render: (r) => formatKz(r.receivedAmount) },
            { key: 'status', label: 'Estado', render: (r) => <StatusIndicator value={r.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'dueDate', label: 'Data de vencimento', section: 'Identificação', type: 'date', required: true, defaultValue: todayISO },
            { name: 'clientName', label: 'Cliente', section: 'Identificação', type: 'text', required: true },
            { name: 'category', label: 'Área / Tipo', section: 'Identificação', type: 'select', options: SERVICE_AREA_OPTIONS },
            { name: 'description', label: 'Descrição', section: 'Valores', type: 'text', fullWidth: true },
            { name: 'amount', label: 'Valor total (Kz)', section: 'Valores', type: 'number', required: true, min: 0 },
            { name: 'receivedAmount', label: 'Valor recebido (Kz)', section: 'Valores', type: 'number', min: 0, defaultValue: 0 },
            {
              name: 'status',
              label: 'Estado',
              section: 'Valores',
              type: 'select',
              required: true,
              defaultValue: 'pendente',
              options: [
                { value: 'pendente', label: 'Pendente' },
                { value: 'parcial', label: 'Parcial' },
                { value: 'recebido', label: 'Recebido' },
                { value: 'atrasado', label: 'Atrasado' },
                { value: 'cancelado', label: 'Cancelado' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Valores', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'investidores':
      return (
        <ShareholdersView
          items={data.shareholders}
          loading={loading}
          canWrite={wFin}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'rh':
      return (
        <GenericERPModule<Employee>
          collectionName="employees"
          title="Recursos Humanos"
          description="Estrutura organizacional da Control Z Estúdios — Coordenação Executiva, Finanças, Marketing e Conteúdo, Fotografia, Redes Sociais e colaboradores."
          primaryLabel="Novo colaborador"
          emptyTitle="Sem colaboradores registados"
          emptyDescription="Carregue os 9 membros da equipa do Plano de Negócio v3.1 no Dashboard ou adicione um novo colaborador."
          items={data.employees}
          loading={loading}
          canWrite={wHR}
          titleField="name"
          codePrefix="EQP"
          categoryField="department"
          categoryOptions={[
            { value: 'Coordenação Executiva', label: 'Coordenação Executiva' },
            { value: 'Finanças', label: 'Finanças' },
            { value: 'Marketing e Conteúdo', label: 'Marketing e Conteúdo' },
            { value: 'Fotografia', label: 'Fotografia' },
            { value: 'Redes Sociais', label: 'Redes Sociais' },
            { value: 'Tecnologia', label: 'Tecnologia' },
          ]}
          statusOptions={[
            { value: 'activo', label: 'Activo' },
            { value: 'ausente', label: 'Ausente' },
            { value: 'inactivo', label: 'Inactivo' },
          ]}
          searchKeys={(e) => `${e.code ?? ''} ${e.name} ${e.roleTitle} ${e.department} ${e.email ?? ''}`}
          kpis={[
            { label: 'Equipa activa', value: (arr) => String(arr.filter((e) => e.status === 'activo').length), tone: 'navy' },
            { label: 'Sócios operacionais', value: (arr) => String(arr.filter((e) => e.contractType === 'Socio').length), tone: 'success' },
            { label: 'Contratos / Prestação', value: (arr) => String(arr.filter((e) => e.contractType !== 'Socio').length) },
            { label: 'Departamentos', value: (arr) => String(new Set(arr.map((e) => e.department)).size) },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (e) => <span className="font-mono text-slate-600">{e.code || '—'}</span> },
            { key: 'name', label: 'Nome', render: (e) => <span className="font-medium text-slate-900">{e.name}</span> },
            { key: 'roleTitle', label: 'Função' },
            { key: 'department', label: 'Departamento' },
            { key: 'contractType', label: 'Vínculo' },
            { key: 'status', label: 'Estado', render: (e) => <StatusIndicator value={e.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'name', label: 'Nome completo', section: 'Identificação', type: 'text', required: true },
            { name: 'roleTitle', label: 'Cargo / Função', section: 'Identificação', type: 'text', required: true },
            {
              name: 'department',
              label: 'Departamento',
              section: 'Identificação',
              type: 'select',
              required: true,
              options: [
                { value: 'Coordenação Executiva', label: 'Coordenação Executiva' },
                { value: 'Finanças', label: 'Finanças' },
                { value: 'Marketing e Conteúdo', label: 'Marketing e Conteúdo' },
                { value: 'Fotografia', label: 'Fotografia' },
                { value: 'Redes Sociais', label: 'Redes Sociais' },
                { value: 'Tecnologia', label: 'Tecnologia' },
              ],
            },
            {
              name: 'contractType',
              label: 'Tipo de vínculo',
              section: 'Vínculo e Contactos',
              type: 'select',
              defaultValue: 'Socio',
              options: [
                { value: 'Socio', label: 'Sócio (Quotas + Fundo desempenho)' },
                { value: 'Contrato', label: 'Contrato de trabalho (LGT)' },
                { value: 'Prestacao', label: 'Prestação de serviço' },
              ],
            },
            { name: 'admissionDate', label: 'Data de ingresso', section: 'Vínculo e Contactos', type: 'date' },
            { name: 'phone', label: 'Telefone', section: 'Vínculo e Contactos', type: 'text' },
            { name: 'email', label: 'E-mail', section: 'Vínculo e Contactos', type: 'email' },
            { name: 'baseRemuneration', label: 'Remuneração base (Kz)', section: 'Vínculo e Contactos', type: 'number', min: 0, defaultValue: 0 },
            {
              name: 'status',
              label: 'Estado',
              section: 'Vínculo e Contactos',
              type: 'select',
              required: true,
              defaultValue: 'activo',
              options: [
                { value: 'activo', label: 'Activo' },
                { value: 'ausente', label: 'Ausente' },
                { value: 'inactivo', label: 'Inactivo' },
              ],
            },
            { name: 'notes', label: 'Observações', section: 'Vínculo e Contactos', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'assiduidade':
      return (
        <GenericERPModule<Attendance>
          collectionName="attendance"
          title="Assiduidade"
          description="Registo diário de presenças, entradas/saídas, atrasos e faltas — base para apuramento do fundo de desempenho da equipa (20%)."
          primaryLabel="Registar presença"
          emptyTitle="Sem registos de assiduidade"
          emptyDescription="Registe diariamente as presenças e horários dos membros da equipa."
          items={data.attendance}
          loading={loading}
          canWrite={wHR || wOps}
          titleField="employeeName"
          dateField="date"
          statusOptions={[
            { value: 'presente', label: 'Presente' },
            { value: 'atraso', label: 'Atraso' },
            { value: 'justificado', label: 'Justificado' },
            { value: 'falta', label: 'Falta' },
          ]}
          searchKeys={(a) => `${a.employeeName} ${a.department ?? ''} ${a.date} ${a.notes ?? ''}`}
          kpis={[
            { label: 'Presenças', value: (arr) => String(arr.filter((a) => a.status === 'presente').length), tone: 'success' },
            { label: 'Atrasos', value: (arr) => String(arr.filter((a) => a.status === 'atraso').length), tone: 'amber' },
            { label: 'Faltas', value: (arr) => String(arr.filter((a) => a.status === 'falta').length), tone: 'danger' },
            { label: 'Horas registadas', value: (arr) => `${arr.reduce((x, y) => x + (Number(y.hoursWorked) || 0), 0)}h`, tone: 'navy' },
          ]}
          columns={[
            { key: 'date', label: 'Data', render: (a) => <span className="font-mono">{formatDatePT(a.date)}</span> },
            { key: 'employeeName', label: 'Colaborador', render: (a) => <span className="font-medium text-slate-900">{a.employeeName}</span> },
            { key: 'department', label: 'Departamento' },
            { key: 'checkIn', label: 'Entrada', align: 'center', render: (a) => <span className="font-mono">{a.checkIn || '—'}</span> },
            { key: 'checkOut', label: 'Saída', align: 'center', render: (a) => <span className="font-mono">{a.checkOut || '—'}</span> },
            { key: 'hoursWorked', label: 'Horas', align: 'right', render: (a) => <span className="font-mono">{a.hoursWorked ?? 0}h</span> },
            { key: 'status', label: 'Estado', render: (a) => <StatusIndicator value={a.status} /> },
          ]}
          fields={[
            { name: 'date', label: 'Data', section: 'Registo', type: 'date', required: true, defaultValue: todayISO },
            { name: 'employeeName', label: 'Colaborador', section: 'Registo', type: 'select', required: true, options: employeeOptions },
            { name: 'department', label: 'Departamento', section: 'Registo', type: 'text' },
            {
              name: 'status',
              label: 'Estado',
              section: 'Registo',
              type: 'select',
              required: true,
              defaultValue: 'presente',
              options: [
                { value: 'presente', label: 'Presente' },
                { value: 'atraso', label: 'Atraso' },
                { value: 'justificado', label: 'Justificado' },
                { value: 'falta', label: 'Falta' },
              ],
            },
            { name: 'checkIn', label: 'Hora de entrada', section: 'Horário', type: 'text', placeholder: '08:30', defaultValue: '08:30' },
            { name: 'checkOut', label: 'Hora de saída', section: 'Horário', type: 'text', placeholder: '17:00', defaultValue: '17:00' },
            { name: 'hoursWorked', label: 'Total de horas', section: 'Horário', type: 'number', min: 0, max: 24, defaultValue: 8 },
            { name: 'notes', label: 'Justificação / Notas', section: 'Horário', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'ordens_servico':
      return (
        <GenericERPModule<WorkOrder>
          collectionName="workOrders"
          title="Ordens de Serviço"
          description="Fluxo operacional de execução de serviços (contacto, planeamento, execução, revisão de qualidade e entrega) com prazos SLA."
          primaryLabel="Nova ordem de serviço"
          emptyTitle="Sem ordens de serviço"
          emptyDescription="Crie uma ordem de serviço para atribuir equipas, prazos de entrega e acompanhar a execução até à entrega."
          items={data.workOrders}
          loading={loading}
          canWrite={wOps}
          titleField="serviceType"
          codePrefix="ODS"
          dateField="dueDate"
          statusOptions={[
            { value: 'pendente', label: 'Pendente' },
            { value: 'em_execucao', label: 'Em execução' },
            { value: 'revisao', label: 'Revisão' },
            { value: 'concluida', label: 'Concluída' },
            { value: 'cancelada', label: 'Cancelada' },
          ]}
          searchKeys={(w) => `${w.code ?? ''} ${w.clientName} ${w.serviceType} ${w.assignedTo ?? ''}`}
          kpis={[
            { label: 'Pendentes / Em curso', value: (arr) => String(arr.filter((w) => w.status === 'pendente' || w.status === 'em_execucao' || w.status === 'revisao').length), tone: 'amber' },
            { label: 'Concluídas', value: (arr) => String(arr.filter((w) => w.status === 'concluida').length), tone: 'success' },
            { label: 'Urgentes', value: (arr) => String(arr.filter((w) => w.priority === 'urgente' && w.status !== 'concluida').length), tone: 'danger' },
            { label: 'Valor estimado', value: (arr) => formatKz(arr.filter((w) => w.status !== 'cancelada').reduce((a, b) => a + (Number(b.estimatedValue) || 0), 0)), tone: 'navy' },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (w) => <span className="font-mono text-slate-600">{w.code || '—'}</span> },
            { key: 'clientName', label: 'Cliente', render: (w) => <span className="font-medium text-slate-900">{w.clientName}</span> },
            { key: 'serviceType', label: 'Serviço' },
            { key: 'assignedTo', label: 'Equipa / Responsável' },
            { key: 'dueDate', label: 'Prazo', render: (w) => <span className="font-mono">{formatDatePT(w.dueDate)}</span> },
            { key: 'priority', label: 'Prioridade', render: (w) => <StatusIndicator value={w.priority} /> },
            { key: 'status', label: 'Estado', render: (w) => <StatusIndicator value={w.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'clientName', label: 'Cliente', section: 'Identificação', type: 'text', required: true },
            { name: 'serviceType', label: 'Tipo de serviço', section: 'Identificação', type: 'text', required: true },
            { name: 'assignedTo', label: 'Responsável', section: 'Execução', type: 'select', options: employeeOptions },
            { name: 'dueDate', label: 'Data de entrega (SLA)', section: 'Execução', type: 'date', required: true, defaultValue: todayISO },
            {
              name: 'priority',
              label: 'Prioridade',
              section: 'Execução',
              type: 'select',
              required: true,
              defaultValue: 'media',
              options: [
                { value: 'baixa', label: 'Baixa' },
                { value: 'media', label: 'Média' },
                { value: 'alta', label: 'Alta' },
                { value: 'urgente', label: 'Urgente' },
              ],
            },
            { name: 'estimatedValue', label: 'Valor estimado (Kz)', section: 'Execução', type: 'number', min: 0, defaultValue: 0 },
            {
              name: 'status',
              label: 'Estado',
              section: 'Execução',
              type: 'select',
              required: true,
              defaultValue: 'pendente',
              options: [
                { value: 'pendente', label: 'Pendente' },
                { value: 'em_execucao', label: 'Em execução' },
                { value: 'revisao', label: 'Em revisão de qualidade' },
                { value: 'concluida', label: 'Concluída' },
                { value: 'cancelada', label: 'Cancelada' },
              ],
            },
            { name: 'description', label: 'Briefing / Descrição', section: 'Notas', type: 'textarea' },
            { name: 'notes', label: 'Observações', section: 'Notas', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'projectos':
      return (
        <GenericERPModule<ProjectTask>
          collectionName="projects"
          title="Projectos e Tarefas"
          description="Gestão de projectos internos, lançamentos, websites e tarefas atribuídas com controlo de progresso e alertas de atraso."
          primaryLabel="Novo projecto / tarefa"
          emptyTitle="Sem projectos ou tarefas"
          emptyDescription="Registe projectos de pré-implementação, campanhas ou entregas para clientes e acompanhe os prazos."
          items={data.projects}
          loading={loading}
          canWrite={wOps}
          titleField="title"
          codePrefix="PRJ"
          dateField="dueDate"
          categoryField="recordType"
          categoryOptions={[
            { value: 'projecto', label: 'Projecto' },
            { value: 'tarefa', label: 'Tarefa' },
          ]}
          statusOptions={[
            { value: 'planeado', label: 'Planeado' },
            { value: 'em_execucao', label: 'Em execução' },
            { value: 'atrasado', label: 'Atrasado' },
            { value: 'concluido', label: 'Concluído' },
          ]}
          searchKeys={(p) => `${p.code ?? ''} ${p.title} ${p.clientOrArea ?? ''} ${p.responsible ?? ''}`}
          kpis={[
            { label: 'Projectos em execução', value: (arr) => String(arr.filter((p) => p.recordType === 'projecto' && p.status === 'em_execucao').length), tone: 'navy' },
            { label: 'Tarefas atrasadas', value: (arr) => String(arr.filter((p) => p.status === 'atrasado' || (p.status !== 'concluido' && p.dueDate < todayISO)).length), tone: 'danger' },
            { label: 'Concluídos', value: (arr) => String(arr.filter((p) => p.status === 'concluido').length), tone: 'success' },
            { label: 'Orçamento alocado', value: (arr) => formatKz(arr.reduce((a, b) => a + (Number(b.budget) || 0), 0)) },
          ]}
          columns={[
            { key: 'code', label: 'Código', render: (p) => <span className="font-mono text-slate-600">{p.code || '—'}</span> },
            { key: 'recordType', label: 'Tipo', render: (p) => (p.recordType === 'projecto' ? 'Projecto' : 'Tarefa') },
            { key: 'title', label: 'Título', render: (p) => <span className="font-medium text-slate-900">{p.title}</span> },
            { key: 'responsible', label: 'Responsável' },
            { key: 'dueDate', label: 'Prazo', render: (p) => <span className="font-mono">{formatDatePT(p.dueDate)}</span> },
            { key: 'progress', label: 'Progresso', align: 'right', render: (p) => <span className="font-mono">{p.progress ?? 0}%</span> },
            { key: 'status', label: 'Estado', render: (p) => <StatusIndicator value={p.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            {
              name: 'recordType',
              label: 'Tipo',
              section: 'Identificação',
              type: 'select',
              required: true,
              defaultValue: 'projecto',
              options: [
                { value: 'projecto', label: 'Projecto' },
                { value: 'tarefa', label: 'Tarefa' },
              ],
            },
            { name: 'title', label: 'Título', section: 'Identificação', type: 'text', required: true, fullWidth: true },
            { name: 'clientOrArea', label: 'Cliente ou área', section: 'Planeamento', type: 'text' },
            { name: 'responsible', label: 'Responsável', section: 'Planeamento', type: 'select', options: employeeOptions },
            { name: 'dueDate', label: 'Data limite', section: 'Planeamento', type: 'date', required: true, defaultValue: todayISO },
            { name: 'progress', label: 'Progresso (%)', section: 'Planeamento', type: 'number', min: 0, max: 100, defaultValue: 0 },
            { name: 'budget', label: 'Orçamento (Kz)', section: 'Planeamento', type: 'number', min: 0, defaultValue: 0 },
            {
              name: 'priority',
              label: 'Prioridade',
              section: 'Planeamento',
              type: 'select',
              defaultValue: 'media',
              options: [
                { value: 'baixa', label: 'Baixa' },
                { value: 'media', label: 'Média' },
                { value: 'alta', label: 'Alta' },
              ],
            },
            {
              name: 'status',
              label: 'Estado',
              section: 'Planeamento',
              type: 'select',
              required: true,
              defaultValue: 'planeado',
              options: [
                { value: 'planeado', label: 'Planeado' },
                { value: 'em_execucao', label: 'Em execução' },
                { value: 'atrasado', label: 'Atrasado' },
                { value: 'concluido', label: 'Concluído' },
              ],
            },
            { name: 'notes', label: 'Descrição / Observações', section: 'Planeamento', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'agenda':
      return (
        <GenericERPModule<AgendaEvent>
          collectionName="events"
          title="Agenda"
          description="Calendário de sessões fotográficas, eventos, entregas, formações, reuniões e Assembleias Gerais trimestrais de sócios."
          primaryLabel="Novo agendamento"
          emptyTitle="Agenda sem compromissos"
          emptyDescription="Carregue os marcos do Plano v3.1 no Dashboard ou agende sessões, eventos e reuniões."
          items={data.events}
          loading={loading}
          canWrite={wOps}
          titleField="title"
          codePrefix="AGD"
          dateField="date"
          categoryField="category"
          categoryOptions={[
            { value: 'sessao', label: 'Sessão fotográfica' },
            { value: 'evento', label: 'Evento' },
            { value: 'assembleia', label: 'Assembleia Geral' },
            { value: 'reuniao', label: 'Reunião' },
            { value: 'entrega', label: 'Entrega' },
            { value: 'formacao', label: 'Formação' },
          ]}
          statusOptions={[
            { value: 'agendado', label: 'Agendado' },
            { value: 'confirmado', label: 'Confirmado' },
            { value: 'concluido', label: 'Concluído' },
            { value: 'cancelado', label: 'Cancelado' },
          ]}
          searchKeys={(ev) => `${ev.code ?? ''} ${ev.title} ${ev.location ?? ''} ${ev.responsible ?? ''}`}
          kpis={[
            { label: 'Total de eventos', value: (arr) => String(arr.length), tone: 'navy' },
            { label: 'Próximos / Confirmados', value: (arr) => String(arr.filter((e) => e.status === 'agendado' || e.status === 'confirmado').length), tone: 'amber' },
            { label: 'Assembleias Gerais', value: (arr) => String(arr.filter((e) => e.category === 'assembleia').length) },
            { label: 'Concluídos', value: (arr) => String(arr.filter((e) => e.status === 'concluido').length), tone: 'success' },
          ]}
          columns={[
            { key: 'date', label: 'Data', render: (e) => <span className="font-mono">{formatDatePT(e.date)}</span> },
            { key: 'startTime', label: 'Hora', align: 'center', render: (e) => <span className="font-mono">{e.startTime || '—'}</span> },
            { key: 'title', label: 'Compromisso', render: (e) => <span className="font-medium text-slate-900">{e.title}</span> },
            { key: 'category', label: 'Tipo' },
            { key: 'location', label: 'Local' },
            { key: 'responsible', label: 'Responsável' },
            { key: 'status', label: 'Estado', render: (e) => <StatusIndicator value={e.status} /> },
          ]}
          fields={[
            { name: 'code', label: 'Código', section: 'Identificação', type: 'text' },
            { name: 'title', label: 'Título do evento', section: 'Identificação', type: 'text', required: true },
            {
              name: 'category',
              label: 'Categoria',
              section: 'Identificação',
              type: 'select',
              required: true,
              defaultValue: 'reuniao',
              options: [
                { value: 'sessao', label: 'Sessão fotográfica' },
                { value: 'evento', label: 'Evento / Animação' },
                { value: 'assembleia', label: 'Assembleia Geral de Sócios' },
                { value: 'reuniao', label: 'Reunião interna / cliente' },
                { value: 'entrega', label: 'Entrega de projecto' },
                { value: 'formacao', label: 'Formação / Aula' },
              ],
            },
            { name: 'date', label: 'Data', section: 'Data e Local', type: 'date', required: true, defaultValue: todayISO },
            { name: 'startTime', label: 'Hora de início', section: 'Data e Local', type: 'text', placeholder: '09:00' },
            { name: 'endTime', label: 'Hora de fim', section: 'Data e Local', type: 'text', placeholder: '12:00' },
            { name: 'location', label: 'Local', section: 'Data e Local', type: 'text', placeholder: 'Caála, Huambo' },
            { name: 'responsible', label: 'Responsável', section: 'Data e Local', type: 'text' },
            {
              name: 'status',
              label: 'Estado',
              section: 'Data e Local',
              type: 'select',
              required: true,
              defaultValue: 'agendado',
              options: [
                { value: 'agendado', label: 'Agendado' },
                { value: 'confirmado', label: 'Confirmado' },
                { value: 'concluido', label: 'Concluído' },
                { value: 'cancelado', label: 'Cancelado' },
              ],
            },
            { name: 'notes', label: 'Pauta / Observações', section: 'Data e Local', type: 'textarea' },
          ]}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'documentos':
      return (
        <DocumentsView
          documents={data.documents}
          settings={settings}
          loading={loading}
          canWrite={wDocs}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'relatorios':
      return (
        <ReportsView
          data={data}
          settings={settings}
          onToast={onToast}
        />
      );

    case 'utilizadores':
      return (
        <UsersPermissionsView
          users={data.users}
          currentUserId={profile?.uid ?? ''}
          isAdmin={isAdmin}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );

    case 'configuracoes':
      return (
        <SettingsView
          settings={settings}
          isAdmin={isAdmin}
          seeding={seeding}
          onSeedPlan={onSeedPlan}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      );
  }
};
