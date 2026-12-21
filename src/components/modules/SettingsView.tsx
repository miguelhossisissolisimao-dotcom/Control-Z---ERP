import React, { useEffect, useState } from 'react';
import { Database, Save } from 'lucide-react';
import { DOCUMENT_TYPE_LABELS, formatKz } from '../../lib/format';
import { saveSettings } from '../../lib/erpService';
import { PLAN_FIXED_COST_CATEGORIES } from '../../data/businessPlanV31';
import { ModuleHeader } from '../ui/ERPPrimitives';
import type { SystemSettings } from '../../types/erp';

interface SettingsViewProps {
  settings: SystemSettings;
  isAdmin: boolean;
  seeding: boolean;
  onSeedPlan: () => void;
  onRefresh: () => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  isAdmin,
  seeding,
  onSeedPlan,
  onRefresh,
  onToast,
}) => {
  const [form, setForm] = useState<SystemSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      await saveSettings({
        companyName: form.companyName.trim(),
        brandName: form.brandName.trim(),
        legalForm: form.legalForm?.trim() ?? '',
        nif: form.nif?.trim() ?? '',
        address: form.address?.trim() ?? '',
        municipality: form.municipality?.trim() ?? '',
        province: form.province?.trim() ?? '',
        country: form.country?.trim() ?? '',
        phone: form.phone?.trim() ?? '',
        email: form.email?.trim() ?? '',
        currency: form.currency || 'AOA',
        timezone: form.timezone || 'Africa/Luanda',
        fiscalProvisionRate: Number(form.fiscalProvisionRate) || 7,
        variableCostRate: Number(form.variableCostRate) || 28,
        monthlyFixedCostTarget: Number(form.monthlyFixedCostTarget) || 165000,
        breakEvenTarget: Number(form.breakEvenTarget) || 253846,
        stableRevenueTarget: Number(form.stableRevenueTarget) || 1951500,
        expenseLimitOneManager: Number(form.expenseLimitOneManager) || 50000,
        expenseLimitTwoManagers: Number(form.expenseLimitTwoManagers) || 200000,
      });
      onToast('success', 'Configurações institucionais guardadas.');
      await onRefresh();
    } catch {
      onToast('error', 'Não foi possível guardar as configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        title="Configurações"
        description="Dados institucionais da Control Z Estúdios, moeda, fuso horário, alçadas de aprovação e metas de referência do Plano de Negócio v3.1."
        extra={
          isAdmin ? (
            <button
              type="button"
              onClick={onSeedPlan}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#001C4D] bg-[#FFFBEB] border border-[#FFB800]/50 rounded-full hover:bg-[#FEF3C7] cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'A sincronizar...' : 'Sincronizar Plano v3.1'}
            </button>
          ) : undefined
        }
      />

      <form onSubmit={handleSave} className="space-y-5">
        <div className="bento-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#001C4D] border-b border-slate-200 pb-2">
            Identificação institucional
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Denominação social *</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nome do sistema *</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">NIF</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.nif ?? ''}
                onChange={(e) => setForm({ ...form, nif: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Forma jurídica</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.legalForm ?? ''}
                onChange={(e) => setForm({ ...form, legalForm: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">E-mail institucional</label>
              <input
                type="email"
                disabled={!isAdmin}
                value={form.email ?? ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Endereço / Sede</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.address ?? ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Província</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.province ?? ''}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Telefone</label>
              <input
                type="text"
                disabled={!isAdmin}
                value={form.phone ?? ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md disabled:bg-slate-100"
              />
            </div>
          </div>
        </div>

        <div className="bento-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#001C4D] border-b border-slate-200 pb-2">
            Parâmetros financeiros e governação (Plano v3.1)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Moeda</label>
              <input
                type="text"
                disabled
                value="AOA / Kz (Kwanza)"
                className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Fuso horário</label>
              <input
                type="text"
                disabled
                value={form.timezone}
                className="w-full px-3 py-2 border border-slate-200 bg-slate-100 rounded-md"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Provisão fiscal (%)</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={form.fiscalProvisionRate ?? 7}
                onChange={(e) => setForm({ ...form, fiscalProvisionRate: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-right disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Custos variáveis (%)</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={form.variableCostRate ?? 28}
                onChange={(e) => setForm({ ...form, variableCostRate: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-right disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Custos fixos/mês (Kz)</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={form.monthlyFixedCostTarget ?? 165000}
                onChange={(e) => setForm({ ...form, monthlyFixedCostTarget: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-right disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Ponto de equilíbrio (Kz)</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={form.breakEvenTarget ?? 253846}
                onChange={(e) => setForm({ ...form, breakEvenTarget: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-right disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Alçada 1 gerente (Kz)</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={form.expenseLimitOneManager ?? 50000}
                onChange={(e) => setForm({ ...form, expenseLimitOneManager: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-right disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Alçada 2 gerentes (Kz)</label>
              <input
                type="number"
                disabled={!isAdmin}
                value={form.expenseLimitTwoManagers ?? 200000}
                onChange={(e) => setForm({ ...form, expenseLimitTwoManagers: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono text-right disabled:bg-slate-100"
              />
            </div>
          </div>

          {isAdmin && (
            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0D2E6B] cursor-pointer shadow-sm"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'A guardar...' : 'Guardar configurações'}
              </button>
            </div>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bento-card p-5">
          <h3 className="text-sm font-semibold text-[#001C4D] mb-3">
            Estrutura de custos fixos previstos (1.º ano)
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {PLAN_FIXED_COST_CATEGORIES.map((c) => (
              <div key={c.name} className="py-2 flex justify-between gap-2">
                <span className="text-slate-700">{c.name}</span>
                <span className="font-mono tabular-nums font-medium">{formatKz(c.monthlyTarget)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bento-card p-5">
          <h3 className="text-sm font-semibold text-[#001C4D] mb-3">
            Contadores sequenciais de documentos internos
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {Object.entries(DOCUMENT_TYPE_LABELS).map(([key, label]) => (
              <div key={key} className="py-2 flex justify-between gap-2">
                <span className="text-slate-700">{label}</span>
                <span className="font-mono tabular-nums text-[#001C4D] font-medium">
                  {Number(settings.docCounters?.[key] ?? 0)} emitidos
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
