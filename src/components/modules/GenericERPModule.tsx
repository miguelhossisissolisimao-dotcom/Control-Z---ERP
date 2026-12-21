import React, { useMemo, useState } from 'react';
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  exportToCSV,
  formatDatePT,
  formatKz,
  statusLabel,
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
  toggleArchiveRecord,
  updateRecord,
} from '../../lib/erpService';
import type { BaseEntity, CollectionName } from '../../types/erp';

export type FieldType = 'text' | 'number' | 'date' | 'select' | 'textarea' | 'email';

export interface FieldOption {
  value: string;
  label: string;
}

export interface FormFieldConfig {
  name: string;
  label: string;
  section: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: FieldOption[];
  min?: number;
  max?: number;
  step?: string;
  defaultValue?: string | number;
  fullWidth?: boolean;
  helper?: string;
  readOnly?: boolean;
}

export interface ColumnConfig<T> {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  render?: (item: T) => React.ReactNode;
  csvValue?: (item: T) => string | number;
}

export interface KPIStat<T> {
  label: string;
  value: (items: T[]) => string;
  hint?: (items: T[]) => string;
  tone?: 'default' | 'navy' | 'success' | 'danger' | 'amber';
}

export interface ExtraRowAction<T> {
  label: string;
  icon: React.ReactNode;
  onClick: (item: T) => void;
  show?: (item: T) => boolean;
}

interface GenericERPModuleProps<T extends BaseEntity> {
  collectionName: Exclude<CollectionName, 'auditLogs' | 'users'>;
  title: string;
  description: string;
  primaryLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  items: T[];
  loading: boolean;
  canWrite: boolean;
  columns: ColumnConfig<T>[];
  fields: FormFieldConfig[];
  kpis: KPIStat<T>[];
  searchKeys: (item: T) => string;
  statusField?: string;
  statusOptions?: FieldOption[];
  categoryField?: string;
  categoryOptions?: FieldOption[];
  dateField?: string;
  codePrefix?: string;
  titleField: string;
  computeDerived?: (draft: Record<string, string | number>) => Record<string, string | number>;
  prepareSave?: (draft: Record<string, string | number>) => Record<string, unknown>;
  extraRowActions?: ExtraRowAction<T>[];
  headerExtra?: React.ReactNode;
  onRefresh: () => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function GenericERPModule<T extends BaseEntity>({
  collectionName,
  title,
  description,
  primaryLabel,
  emptyTitle,
  emptyDescription,
  items,
  loading,
  canWrite,
  columns,
  fields,
  kpis,
  searchKeys,
  statusField = 'status',
  statusOptions,
  categoryField,
  categoryOptions,
  dateField,
  codePrefix,
  titleField,
  computeDerived,
  prepareSave,
  extraRowActions,
  headerExtra,
  onRefresh,
  onToast,
}: GenericERPModuleProps<T>) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [categoryFilter, setCategoryFilter] = useState('todas');
  const [periodFilter, setPeriodFilter] = useState('todos');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<T | null>(null);
  const [viewingItem, setViewingItem] = useState<T | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<T | null>(null);
  const [draft, setDraft] = useState<Record<string, string | number>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const buildInitialDraft = (item?: T | null): Record<string, string | number> => {
    const out: Record<string, string | number> = {};
    for (const f of fields) {
      if (item && f.name in (item as Record<string, unknown>)) {
        const val = (item as Record<string, unknown>)[f.name];
        out[f.name] = val === null || val === undefined ? '' : (val as string | number);
      } else if (f.defaultValue !== undefined) {
        out[f.name] = f.defaultValue;
      } else if (f.type === 'number') {
        out[f.name] = 0;
      } else {
        out[f.name] = '';
      }
    }
    if (!item && codePrefix && fields.some((f) => f.name === 'code') && !out.code) {
      const nextNum = items.length + 1;
      out.code = `${codePrefix}-${String(nextNum).padStart(3, '0')}`;
    }
    return computeDerived ? { ...out, ...computeDerived(out) } : out;
  };

  const activeItems = useMemo(() => items.filter((i) => !i.archived), [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (Boolean(item.archived) !== showArchived) return false;
      const rec = item as Record<string, unknown>;
      if (statusFilter !== 'todos' && statusField && String(rec[statusField] ?? '') !== statusFilter) {
        return false;
      }
      if (
        categoryFilter !== 'todas' &&
        categoryField &&
        String(rec[categoryField] ?? '') !== categoryFilter
      ) {
        return false;
      }
      if (periodFilter !== 'todos' && dateField) {
        const rawDate = String(rec[dateField] ?? '');
        if (periodFilter === 'mes') {
          const curMonth = new Date().toISOString().slice(0, 7);
          if (!rawDate.startsWith(curMonth)) return false;
        } else if (periodFilter === 'ano') {
          const curYear = new Date().toISOString().slice(0, 4);
          if (!rawDate.startsWith(curYear)) return false;
        }
      }
      if (q && !searchKeys(item).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, statusFilter, categoryFilter, periodFilter, showArchived, statusField, categoryField, dateField, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = filteredItems.slice((safePage - 1) * pageSize, safePage * pageSize);

  const groupedFields = useMemo(() => {
    const map = new Map<string, FormFieldConfig[]>();
    for (const f of fields) {
      const list = map.get(f.section) ?? [];
      list.push(f);
      map.set(f.section, list);
    }
    return Array.from(map.entries());
  }, [fields]);

  const openCreate = () => {
    setEditingItem(null);
    setFormError('');
    setDraft(buildInitialDraft(null));
    setFormOpen(true);
  };

  const openEdit = (item: T) => {
    setEditingItem(item);
    setFormError('');
    setDraft(buildInitialDraft(item));
    setFormOpen(true);
  };

  const handleFieldChange = (name: string, value: string | number) => {
    setDraft((prev) => {
      const next = { ...prev, [name]: value };
      return computeDerived ? { ...next, ...computeDerived(next) } : next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    for (const f of fields) {
      if (f.required) {
        const val = draft[f.name];
        if (val === '' || val === undefined || val === null) {
          setFormError(`O campo obrigatório «${f.label}» deve ser preenchido.`);
          return;
        }
      }
    }

    const basePayload: Record<string, unknown> = {};
    for (const f of fields) {
      const raw = draft[f.name];
      if (f.type === 'number') {
        basePayload[f.name] = raw === '' ? 0 : Number(raw);
      } else {
        basePayload[f.name] = String(raw ?? '').trim();
      }
    }
    const finalPayload = prepareSave ? prepareSave(draft) : basePayload;
    const itemTitle = String(draft[titleField] ?? finalPayload[titleField] ?? 'Registo');

    setSaving(true);
    try {
      if (editingItem) {
        await updateRecord(
          collectionName,
          editingItem.id,
          finalPayload,
          title,
          `Editou «${itemTitle}» no módulo ${title}.`,
        );
        onToast('success', `Registo «${itemTitle}» actualizado com sucesso.`);
      } else {
        await createRecord(
          collectionName,
          finalPayload,
          title,
          `Criou «${itemTitle}» no módulo ${title}.`,
        );
        onToast('success', `Registo «${itemTitle}» guardado na base de dados.`);
      }
      setFormOpen(false);
      await onRefresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao guardar registo.';
      setFormError(msg.includes('permission') ? 'Sem permissão para executar esta operação.' : msg);
      onToast('error', 'Não foi possível guardar o registo.');
    } finally {
      setSaving(false);
    }
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setSaving(true);
    const label = String((archiveTarget as Record<string, unknown>)[titleField] ?? archiveTarget.id);
    const targetState = !archiveTarget.archived;
    try {
      await toggleArchiveRecord(
        collectionName,
        archiveTarget.id,
        targetState,
        title,
        `${targetState ? 'Arquivou' : 'Restaurou'} «${label}» no módulo ${title}.`,
      );
      onToast(
        'success',
        targetState ? `«${label}» foi arquivado.` : `«${label}» foi restaurado.`,
      );
      setArchiveTarget(null);
      await onRefresh();
    } catch {
      onToast('error', 'Não foi possível alterar o estado de arquivo.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const headers = columns.map((c) => c.label);
    const rows = filteredItems.map((item) =>
      columns.map((c) => {
        if (c.csvValue) return c.csvValue(item);
        const val = (item as Record<string, unknown>)[c.key];
        return val === undefined || val === null ? '' : String(val);
      }),
    );
    exportToCSV(`controlz_${collectionName}`, headers, rows);
    onToast('info', 'Ficheiro CSV exportado.');
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        title={title}
        description={description}
        primaryLabel={canWrite ? primaryLabel : undefined}
        onPrimary={canWrite ? openCreate : undefined}
        secondaryLabel="Exportar CSV"
        onSecondary={handleExport}
        extra={headerExtra}
      />

      {!canWrite && (
        <div className="px-4 py-3 bg-[#EFF4FF] border border-[#001C4D]/12 rounded-[20px] text-xs text-[#001C4D]">
          Modo de consulta: o seu perfil actual tem apenas permissão de leitura neste módulo.
        </div>
      )}

      {/* KPIs */}
      {kpis.length > 0 && (
        <div className={`grid gap-3 grid-cols-1 sm:grid-cols-2 ${kpis.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {kpis.map((kpi) => (
            <KPICard
              key={kpi.label}
              label={kpi.label}
              value={kpi.value(activeItems)}
              hint={kpi.hint ? kpi.hint(activeItems) : undefined}
              tone={kpi.tone}
            />
          ))}
        </div>
      )}

      {/* Toolbar: Search + Filters */}
      <div className="bento-card p-3.5 flex flex-col lg:flex-row gap-2.5 lg:items-center lg:justify-between">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={`Pesquisar em ${title.toLowerCase()}...`}
            className="w-full pl-10 pr-4 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#001C4D]/15 focus:border-[#001C4D]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dateField && (
            <select
              value={periodFilter}
              onChange={(e) => {
                setPeriodFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por período"
              className="px-3.5 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full text-slate-700 focus:bg-white focus:outline-none focus:border-[#001C4D]"
            >
              <option value="todos">Todos os períodos</option>
              <option value="mes">Mês actual</option>
              <option value="ano">Ano actual</option>
            </select>
          )}
          {statusOptions && statusOptions.length > 0 && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por estado"
              className="px-3.5 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full text-slate-700 focus:bg-white focus:outline-none focus:border-[#001C4D]"
            >
              <option value="todos">Todos os estados</option>
              {statusOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          {categoryOptions && categoryOptions.length > 0 && categoryField && (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por categoria"
              className="px-3.5 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full text-slate-700 focus:bg-white focus:outline-none focus:border-[#001C4D]"
            >
              <option value="todas">Todas as categorias</option>
              {categoryOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              setShowArchived((prev) => !prev);
              setPage(1);
            }}
            className={`px-4 py-2 text-xs font-medium rounded-full transition-colors whitespace-nowrap cursor-pointer ${
              showArchived
                ? 'bg-[#001C4D] text-white'
                : 'bg-[#F3F4F6] text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            {showArchived ? 'Ver activos' : 'Ver arquivados'}
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={Math.min(columns.length + 1, 7)} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={showArchived ? 'Sem registos arquivados' : emptyTitle}
          description={
            showArchived
              ? 'Não existem registos arquivados neste módulo.'
              : search || statusFilter !== 'todos' || categoryFilter !== 'todas'
                ? 'Nenhum registo corresponde aos filtros seleccionados. Limpe os filtros para ver todos os dados.'
                : emptyDescription
          }
          actionLabel={!showArchived && canWrite && !search ? primaryLabel : undefined}
          onAction={!showArchived && canWrite && !search ? openCreate : undefined}
        />
      ) : (
        <div className="bento-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-2.5 whitespace-nowrap ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                      }`}
                    >
                      {col.label}
                    </th>
                  ))}
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 align-middle ${
                          col.align === 'right'
                            ? 'text-right font-mono tabular-nums whitespace-nowrap'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                        }`}
                      >
                        {col.render
                          ? col.render(item)
                          : String((item as Record<string, unknown>)[col.key] ?? '—')}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {extraRowActions?.map((act) =>
                          act.show && !act.show(item) ? null : (
                            <button
                              key={act.label}
                              type="button"
                              onClick={() => act.onClick(item)}
                              title={act.label}
                              aria-label={act.label}
                              className="p-1.5 text-slate-500 hover:text-[#001C4D] hover:bg-[#F2F5FB] rounded transition-colors cursor-pointer"
                            >
                              {act.icon}
                            </button>
                          ),
                        )}
                        <button
                          type="button"
                          onClick={() => setViewingItem(item)}
                          title="Visualizar"
                          aria-label="Visualizar"
                          className="p-1.5 text-slate-500 hover:text-[#001C4D] hover:bg-slate-100 rounded transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canWrite && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              title="Editar"
                              aria-label="Editar"
                              className="p-1.5 text-slate-500 hover:text-[#001C4D] hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setArchiveTarget(item)}
                              title={item.archived ? 'Restaurar' : 'Arquivar'}
                              aria-label={item.archived ? 'Restaurar' : 'Arquivar'}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            >
                              {item.archived ? (
                                <RotateCcw className="w-3.5 h-3.5" />
                              ) : (
                                <Archive className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-slate-100 bg-[#F8FAFC]/70 flex items-center justify-between text-xs text-slate-600">
            <span className="tabular-nums">
              A mostrar {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredItems.length)} de{' '}
              {filteredItems.length} registos
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 inline-flex items-center justify-center rounded-full border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                aria-label="Página anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 tabular-nums font-medium text-[#001C4D]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="w-8 h-8 inline-flex items-center justify-center rounded-full border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                aria-label="Página seguinte"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingItem ? `Editar registo — ${title}` : primaryLabel}
        subtitle="Os campos assinalados com * são obrigatórios. Valores em Kwanza (AOA/Kz)."
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {formError}
            </div>
          )}

          {groupedFields.map(([section, sectionFields]) => (
            <div key={section} className="space-y-3">
              <div className="text-xs font-semibold text-[#001C4D] border-b border-slate-200 pb-1.5">
                {section}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {sectionFields.map((f) => (
                  <div
                    key={f.name}
                    className={f.fullWidth || f.type === 'textarea' ? 'sm:col-span-2' : ''}
                  >
                    <label
                      htmlFor={`field-${f.name}`}
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {f.label}
                      {f.required && <span className="text-red-600 ml-0.5">*</span>}
                    </label>
                    {f.type === 'select' ? (
                      <select
                        id={`field-${f.name}`}
                        value={String(draft[f.name] ?? '')}
                        onChange={(e) => handleFieldChange(f.name, e.target.value)}
                        disabled={f.readOnly}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#001C4D]/20 focus:border-[#001C4D] disabled:bg-slate-100"
                      >
                        <option value="">Seleccionar...</option>
                        {f.options?.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea
                        id={`field-${f.name}`}
                        rows={3}
                        value={String(draft[f.name] ?? '')}
                        onChange={(e) => handleFieldChange(f.name, e.target.value)}
                        placeholder={f.placeholder}
                        readOnly={f.readOnly}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#001C4D]/20 focus:border-[#001C4D] read-only:bg-slate-100"
                      />
                    ) : (
                      <input
                        id={`field-${f.name}`}
                        type={f.type}
                        value={draft[f.name] ?? ''}
                        min={f.min}
                        max={f.max}
                        step={f.step ?? (f.type === 'number' ? 'any' : undefined)}
                        placeholder={f.placeholder}
                        readOnly={f.readOnly}
                        onChange={(e) =>
                          handleFieldChange(
                            f.name,
                            f.type === 'number' ? e.target.value : e.target.value,
                          )
                        }
                        className={`w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#001C4D]/20 focus:border-[#001C4D] read-only:bg-slate-100 ${
                          f.type === 'number' ? 'font-mono tabular-nums text-right' : ''
                        }`}
                      />
                    )}
                    {f.helper && <p className="mt-1 text-[11px] text-slate-500">{f.helper}</p>}
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setDraft(buildInitialDraft(null));
              }}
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
                className="px-5 py-2 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0D2E6B] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'A guardar...' : 'Guardar'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        open={Boolean(viewingItem)}
        onClose={() => setViewingItem(null)}
        title={`Detalhe — ${title}`}
        subtitle="Informação completa do registo gravado no Cloud Firestore"
      >
        {viewingItem && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {fields.map((f) => {
                const raw = (viewingItem as Record<string, unknown>)[f.name];
                let formatted: React.ReactNode = '—';
                if (raw !== undefined && raw !== null && raw !== '') {
                  if (f.name === statusField) {
                    formatted = <StatusIndicator value={String(raw)} />;
                  } else if (f.type === 'date') {
                    formatted = formatDatePT(raw);
                  } else if (
                    f.type === 'number' &&
                    /(amount|price|cost|quota|budget|balance|spent|value|installment|remuneration)/i.test(
                      f.name,
                    )
                  ) {
                    formatted = <span className="font-mono tabular-nums">{formatKz(Number(raw))}</span>;
                  } else if (f.type === 'select') {
                    formatted = f.options?.find((o) => o.value === String(raw))?.label ?? statusLabel(String(raw));
                  } else {
                    formatted = String(raw);
                  }
                }
                return (
                  <div
                    key={f.name}
                    className={`p-3 rounded-lg bg-slate-50 border border-slate-100 ${
                      f.type === 'textarea' || f.fullWidth ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <div className="text-[11px] font-medium text-slate-500">{f.label}</div>
                    <div className="mt-1 text-xs font-medium text-slate-900 break-words">
                      {formatted}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200 flex flex-wrap gap-x-4 gap-y-1">
              <span>Criado em: {formatDatePT(viewingItem.createdAt)}</span>
              <span>Actualizado em: {formatDatePT(viewingItem.updatedAt)}</span>
              <span>Estado: {viewingItem.archived ? 'Arquivado' : 'Activo'}</span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingItem;
                    setViewingItem(null);
                    openEdit(target);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0D2E6B] cursor-pointer"
                >
                  Editar
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-full hover:bg-slate-50 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm Archive */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title={archiveTarget?.archived ? 'Restaurar registo' : 'Arquivar registo'}
        message={
          archiveTarget?.archived
            ? 'Pretende restaurar este registo para a lista activa? Esta operação será registada na auditoria.'
            : 'Tem a certeza que pretende arquivar este registo? Os dados permanecem guardados e a operação será registada na auditoria.'
        }
        confirmLabel={archiveTarget?.archived ? 'Restaurar' : 'Arquivar'}
        tone={archiveTarget?.archived ? 'navy' : 'danger'}
        loading={saving}
        onConfirm={confirmArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
