import React, { useMemo, useState } from 'react';
import {
  Archive,
  Eye,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BRAND_LOGO_URL,
  DOCUMENT_TYPE_LABELS,
  formatDatePT,
  formatKz,
  getTodayISO,
} from '../../lib/format';
import {
  ConfirmDialog,
  EmptyState,
  KPICard,
  Modal,
  ModuleHeader,
  StatusIndicator,
  TableSkeleton,
} from '../ui/ERPPrimitives';
import {
  createRecord,
  nextDocumentCode,
  toggleArchiveRecord,
} from '../../lib/erpService';
import type {
  DocumentLineItem,
  DocumentType,
  InternalDocument,
  SystemSettings,
} from '../../types/erp';

interface DocumentsViewProps {
  documents: InternalDocument[];
  settings: SystemSettings;
  loading: boolean;
  canWrite: boolean;
  onRefresh: () => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const DOC_TYPES: DocumentType[] = [
  'orcamento',
  'proposta_comercial',
  'recibo_interno',
  'ordem_servico',
  'nota_pagamento',
  'relatorio_financeiro',
  'relatorio_projectos',
  'ficha_cliente',
  'ficha_fornecedor',
];

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  settings,
  loading,
  canWrite,
  onRefresh,
  onToast,
}) => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [formOpen, setFormOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<InternalDocument | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<InternalDocument | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [docType, setDocType] = useState<DocumentType>('orcamento');
  const [title, setTitle] = useState('');
  const [issueDate, setIssueDate] = useState(getTodayISO());
  const [counterpartyName, setCounterpartyName] = useState('');
  const [counterpartyContact, setCounterpartyContact] = useState('');
  const [description, setDescription] = useState('');
  const [paymentTerms, setPaymentTerms] = useState(
    '50% no acto da confirmação (sinal de reserva) e 50% na entrega.',
  );
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DocumentLineItem[]>([
    { description: '', quantity: 1, unitPrice: 0, total: 0 },
  ]);
  const [formError, setFormError] = useState('');

  const activeDocs = useMemo(() => documents.filter((d) => !d.archived), [documents]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeDocs.filter((d) => {
      if (typeFilter !== 'todos' && d.docType !== typeFilter) return false;
      if (
        q &&
        !`${d.code} ${d.title} ${d.counterpartyName ?? ''} ${DOCUMENT_TYPE_LABELS[d.docType] ?? ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeDocs, search, typeFilter]);

  const subtotal = useMemo(
    () => items.reduce((acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0),
    [items],
  );
  const totalAmount = Math.max(0, subtotal - (Number(discountAmount) || 0));

  const updateLine = (idx: number, patch: Partial<DocumentLineItem>) => {
    setItems((prev) =>
      prev.map((line, i) => {
        if (i !== idx) return line;
        const next = { ...line, ...patch };
        next.total = (Number(next.quantity) || 0) * (Number(next.unitPrice) || 0);
        return next;
      }),
    );
  };

  const resetForm = () => {
    setDocType('orcamento');
    setTitle('');
    setIssueDate(getTodayISO());
    setCounterpartyName('');
    setCounterpartyContact('');
    setDescription('');
    setPaymentTerms('50% no acto da confirmação (sinal de reserva) e 50% na entrega.');
    setDiscountAmount(0);
    setNotes('');
    setItems([{ description: '', quantity: 1, unitPrice: 0, total: 0 }]);
    setFormError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Indique o título do documento.');
      return;
    }
    const validItems = items
      .filter((i) => i.description.trim().length > 0)
      .slice(0, 20)
      .map((i) => ({
        description: i.description.trim().slice(0, 180),
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unitPrice) || 0,
        total: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
      }));

    setSaving(true);
    try {
      const code = await nextDocumentCode(docType);
      await createRecord(
        'documents',
        {
          code,
          docType,
          title: title.trim(),
          issueDate,
          counterpartyName: counterpartyName.trim(),
          counterpartyContact: counterpartyContact.trim(),
          description: description.trim(),
          items: validItems,
          subtotal,
          discountAmount: Number(discountAmount) || 0,
          totalAmount,
          paymentTerms: paymentTerms.trim(),
          status: 'emitido',
          notes: notes.trim(),
        },
        'Documentos',
        `Emitiu documento interno ${code} (${DOCUMENT_TYPE_LABELS[docType]}).`,
      );
      onToast('success', `Documento ${code} emitido com sucesso.`);
      setFormOpen(false);
      resetForm();
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao emitir documento.');
      onToast('error', 'Não foi possível emitir o documento.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setSaving(true);
    try {
      await toggleArchiveRecord(
        'documents',
        archiveTarget.id,
        true,
        'Documentos',
        `Arquivou documento ${archiveTarget.code}.`,
      );
      onToast('success', `Documento ${archiveTarget.code} arquivado.`);
      setArchiveTarget(null);
      await onRefresh();
    } catch {
      onToast('error', 'Erro ao arquivar documento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="no-print space-y-5">
        <ModuleHeader
          title="Documentos Internos"
          description="Orçamentos, propostas comerciais, recibos internos, ordens de serviço, notas de pagamento, relatórios e fichas — prontos para impressão e exportação PDF (A4)."
          primaryLabel={canWrite ? 'Novo documento' : undefined}
          onPrimary={
            canWrite
              ? () => {
                  resetForm();
                  setFormOpen(true);
                }
              : undefined
          }
        />

        <div className="px-4 py-3 bg-[#FFFBEB] border border-[#FFB800]/40 rounded-[20px] text-xs text-[#92400E]">
          Nota legal: os modelos aqui emitidos são instrumentos <strong>internos e comerciais</strong> da Control Z Estúdios. Não constituem facturas fiscais oficiais certificadas pela AGT.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KPICard
            label="Documentos emitidos"
            value={String(activeDocs.length)}
            hint="Total de registos activos"
            tone="navy"
          />
          <KPICard
            label="Orçamentos e propostas"
            value={String(
              activeDocs.filter(
                (d) => d.docType === 'orcamento' || d.docType === 'proposta_comercial',
              ).length,
            )}
            hint="Documentos comerciais"
          />
          <KPICard
            label="Recibos e pagamentos"
            value={String(
              activeDocs.filter(
                (d) => d.docType === 'recibo_interno' || d.docType === 'nota_pagamento',
              ).length,
            )}
            hint="Instrumentos de tesouraria"
            tone="success"
          />
          <KPICard
            label="Valor total documentado"
            value={formatKz(activeDocs.reduce((acc, d) => acc + (Number(d.totalAmount) || 0), 0))}
            hint="Soma dos documentos activos"
            tone="navy"
          />
        </div>

        {/* Filter bar */}
        <div className="bento-card-sm p-3 flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por número, título ou cliente..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:outline-none focus:border-[#001C4D]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filtrar por modelo"
            className="px-4 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full text-slate-700 focus:bg-white focus:outline-none focus:border-[#001C4D]"
          >
            <option value="todos">Todos os 9 modelos</option>
            {DOC_TYPES.map((dt) => (
              <option key={dt} value={dt}>
                {DOCUMENT_TYPE_LABELS[dt]}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Sem documentos emitidos"
            description="Crie o seu primeiro orçamento, proposta comercial, recibo interno ou ficha com numeração sequencial automática e layout A4 pronto a imprimir."
            actionLabel={canWrite ? 'Novo documento' : undefined}
            onAction={
              canWrite
                ? () => {
                    resetForm();
                    setFormOpen(true);
                  }
                : undefined
            }
          />
        ) : (
          <div className="bento-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                    <th className="px-4 py-2.5">Número</th>
                    <th className="px-4 py-2.5">Tipo</th>
                    <th className="px-4 py-2.5">Título</th>
                    <th className="px-4 py-2.5">Entidade</th>
                    <th className="px-4 py-2.5">Data</th>
                    <th className="px-4 py-2.5 text-right">Total (Kz)</th>
                    <th className="px-4 py-2.5">Estado</th>
                    <th className="px-4 py-2.5 text-right">Acções</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-[#001C4D] tabular-nums whitespace-nowrap">
                        {doc.code}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {DOCUMENT_TYPE_LABELS[doc.docType] ?? doc.docType}
                      </td>
                      <td className="px-4 py-2.5 text-slate-900 font-medium">{doc.title}</td>
                      <td className="px-4 py-2.5 text-slate-600">{doc.counterpartyName || '—'}</td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatDatePT(doc.issueDate)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatKz(doc.totalAmount)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusIndicator value={doc.status} />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(doc)}
                            title="Pré-visualizar / Imprimir PDF"
                            className="p-1.5 text-slate-500 hover:text-[#001C4D] hover:bg-[#F3F4F6] rounded-full transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewDoc(doc);
                              setTimeout(() => window.print(), 250);
                            }}
                            title="Imprimir / PDF"
                            className="p-1.5 text-slate-500 hover:text-[#001C4D] hover:bg-[#F3F4F6] rounded-full transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {canWrite && (
                            <button
                              type="button"
                              onClick={() => setArchiveTarget(doc)}
                              title="Arquivar"
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                            >
                              <Archive className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create Document Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Emitir Documento Interno"
        subtitle="Numeração sequencial automática. Valores em Kwanza (AOA/Kz)."
        widthClass="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tipo de documento <span className="text-red-600">*</span>
              </label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as DocumentType)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              >
                {DOC_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {DOCUMENT_TYPE_LABELS[dt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Data de emissão <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Título / Assunto <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Proposta de cobertura fotográfica e animação"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cliente / Fornecedor / Entidade
              </label>
              <input
                type="text"
                value={counterpartyName}
                onChange={(e) => setCounterpartyName(e.target.value)}
                placeholder="Nome da entidade"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Contacto / E-mail / Telefone
              </label>
              <input
                type="text"
                value={counterpartyContact}
                onChange={(e) => setCounterpartyContact(e.target.value)}
                placeholder="Telefone ou e-mail"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Descrição / Enquadramento
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Resumo do serviço, objectivo ou nota explicativa..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md"
              />
            </div>
          </div>

          {/* Line items */}
          <div className="space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#001C4D]">Itens e valores</span>
              {items.length < 20 && (
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => [...prev, { description: '', quantity: 1, unitPrice: 0, total: 0 }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#001C4D] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar linha
                </button>
              )}
            </div>
            <div className="space-y-2">
              {items.map((line, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={line.description}
                    onChange={(e) => updateLine(idx, { description: e.target.value })}
                    placeholder="Descrição do serviço ou artigo"
                    className="col-span-6 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#001C4D]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                    className="col-span-2 px-2.5 py-1.5 text-xs text-right tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#001C4D]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={line.unitPrice}
                    onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
                    className="col-span-3 px-2.5 py-1.5 text-xs text-right tabular-nums bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#001C4D]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))
                    }
                    className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="Remover linha"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F3F4F6]/80 border border-slate-200/70 rounded-2xl p-3.5 mt-2">
              <div>
                <div className="text-[11px] text-slate-500">Subtotal</div>
                <div className="text-sm tabular-nums font-medium text-slate-900">
                  {formatKz(subtotal)}
                </div>
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block">Desconto (Kz)</label>
                <input
                  type="number"
                  min={0}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value))}
                  className="w-full mt-0.5 px-2.5 py-1 text-xs tabular-nums text-right bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div className="sm:text-right">
                <div className="text-[11px] text-slate-500">Total final</div>
                <div className="text-base tabular-nums font-semibold text-[#001C4D]">
                  {formatKz(totalAmount)}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Condições de pagamento
              </label>
              <input
                type="text"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#001C4D]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Observações
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas adicionais"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#001C4D]"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 text-xs font-medium text-slate-600 bg-[#F3F4F6] rounded-full hover:bg-slate-200 cursor-pointer"
            >
              Limpar
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-full hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0D2E6B] cursor-pointer"
              >
                {saving ? 'A emitir...' : 'Guardar e emitir'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* A4 Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex flex-col items-center overflow-y-auto p-4 sm:p-6">
          <div className="w-full max-w-[210mm] flex items-center justify-between gap-2 mb-3 no-print">
            <div className="inline-flex items-center gap-2 text-white text-xs font-medium">
              <FileText className="w-4 h-4" />
              Pré-visualização A4 — {previewDoc.code}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0D2E6B] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir / Guardar PDF
              </button>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 text-xs font-medium text-slate-800 bg-white rounded-full hover:bg-slate-100 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>

          <div className="print-sheet w-full max-w-[210mm] bg-white rounded-lg shadow-xl border border-slate-200 p-8 sm:p-12 text-slate-900 space-y-6">
            {/* Document Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-[#001C4D] pb-5">
              <div>
                <img
                  src={BRAND_LOGO_URL}
                  alt="Control Z Estúdios"
                  className="h-11 w-auto object-contain mb-2"
                  referrerPolicy="no-referrer"
                />
                <div className="text-xs font-semibold text-[#001C4D]">{settings.companyName}</div>
                <div className="text-[11px] text-slate-600">
                  {settings.address}, {settings.province}, {settings.country}
                </div>
                <div className="text-[11px] text-slate-600">NIF: {settings.nif || 'Por atribuir'}</div>
                {settings.email && <div className="text-[11px] text-slate-600">{settings.email}</div>}
              </div>
              <div className="sm:text-right">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#9A6700]">
                  {DOCUMENT_TYPE_LABELS[previewDoc.docType] ?? previewDoc.docType}
                </div>
                <div className="text-xl font-bold font-mono text-[#001C4D] mt-1">
                  {previewDoc.code}
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Data de emissão: <strong className="font-mono">{formatDatePT(previewDoc.issueDate)}</strong>
                </div>
                <div className="text-xs text-slate-600">Moeda: Kwanza (AOA/Kz)</div>
              </div>
            </div>

            {/* Subject & Counterparty */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Assunto
                </div>
                <div className="mt-1 font-semibold text-slate-900">{previewDoc.title}</div>
                {previewDoc.description && (
                  <p className="mt-1 text-slate-600 leading-relaxed">{previewDoc.description}</p>
                )}
              </div>
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Entidade Destinatária
                </div>
                <div className="mt-1 font-semibold text-slate-900">
                  {previewDoc.counterpartyName || 'Control Z Estúdios (Uso interno)'}
                </div>
                {previewDoc.counterpartyContact && (
                  <div className="mt-1 text-slate-600">{previewDoc.counterpartyContact}</div>
                )}
              </div>
            </div>

            {/* Items table */}
            {previewDoc.items && previewDoc.items.length > 0 && (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#001C4D] text-white">
                    <th className="px-3 py-2 font-semibold">#</th>
                    <th className="px-3 py-2 font-semibold">Descrição</th>
                    <th className="px-3 py-2 font-semibold text-right">Qtd.</th>
                    <th className="px-3 py-2 font-semibold text-right">Preço Unit.</th>
                    <th className="px-3 py-2 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 border border-slate-200">
                  {previewDoc.items.map((it, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-mono text-slate-500">{i + 1}</td>
                      <td className="px-3 py-2 text-slate-900">{it.description}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{it.quantity}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {formatKz(it.unitPrice)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-medium">
                        {formatKz(it.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-full max-w-xs space-y-1.5 text-xs border border-slate-200 rounded-md p-4 bg-slate-50">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-mono tabular-nums">{formatKz(previewDoc.subtotal ?? previewDoc.totalAmount)}</span>
                </div>
                {(previewDoc.discountAmount ?? 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Desconto</span>
                    <span className="font-mono tabular-nums">-{formatKz(previewDoc.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-bold text-[#001C4D]">
                  <span>Total Geral</span>
                  <span className="font-mono tabular-nums">{formatKz(previewDoc.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Terms & Notes */}
            {(previewDoc.paymentTerms || previewDoc.notes) && (
              <div className="text-xs text-slate-600 space-y-1 border-t border-slate-200 pt-4">
                {previewDoc.paymentTerms && (
                  <p>
                    <strong className="text-slate-900">Condições:</strong> {previewDoc.paymentTerms}
                  </p>
                )}
                {previewDoc.notes && (
                  <p>
                    <strong className="text-slate-900">Observações:</strong> {previewDoc.notes}
                  </p>
                )}
              </div>
            )}

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-10 pt-10 text-center text-xs text-slate-600">
              <div className="border-t border-slate-400 pt-2">
                Pela Control Z Estúdios
              </div>
              <div className="border-t border-slate-400 pt-2">
                Entidade / Cliente
              </div>
            </div>

            {/* Legal disclaimer */}
            <div className="pt-4 border-t border-slate-200 text-[10px] text-slate-500 text-center leading-relaxed">
              Control Z Estúdios · Caála, Huambo, Angola · Este documento constitui um instrumento interno e comercial. Não deve ser utilizado como factura fiscal oficial sem integração e validação fiscal certificada.
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Arquivar documento interno"
        message={`Pretende arquivar o documento ${archiveTarget?.code ?? ''}? Esta acção ficará registada na auditoria.`}
        confirmLabel="Arquivar"
        loading={saving}
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
};
