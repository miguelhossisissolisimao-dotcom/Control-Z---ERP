import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Inbox,
  Info,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { statusLabel, statusTone } from '../../lib/format';

export const StatusIndicator: React.FC<{ value: string; label?: string }> = ({
  value,
  label,
}) => {
  const tone = statusTone(value);
  const text = label ?? statusLabel(value);
  const styles = {
    success: 'text-emerald-700',
    danger: 'text-red-700',
    amber: 'text-[#9A5D00]',
    navy: 'text-[#001C4D]',
    neutral: 'text-slate-600',
  }[tone];
  const dot = {
    success: 'bg-emerald-600',
    danger: 'bg-red-600',
    amber: 'bg-[#F5A623]',
    navy: 'bg-[#001C4D]',
    neutral: 'bg-slate-400',
  }[tone];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${styles}`}>
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
      {text}
    </span>
  );
};

export const KPICard: React.FC<{
  label: string;
  value: string;
  hint?: string;
  tag?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'navy' | 'royal' | 'success' | 'danger' | 'amber';
  onClick?: () => void;
}> = ({ label, value, hint, tag, icon, tone = 'default', onClick }) => {
  const valueColor = {
    default: 'text-slate-900',
    navy: 'text-[#001C4D]',
    royal: 'text-[#1D4ED8]',
    success: 'text-emerald-700',
    danger: 'text-red-700',
    amber: 'text-[#9A5D00]',
  }[tone];

  const iconBubble = {
    default: 'bg-gradient-to-br from-[#001C4D] to-[#164494] text-white ring-[#E7EEF9]',
    navy: 'bg-gradient-to-br from-[#001C4D] to-[#164494] text-white ring-[#E7EEF9]',
    royal: 'bg-gradient-to-br from-[#1D4ED8] to-[#3B82F6] text-white ring-[#DBEAFE]',
    success: 'bg-gradient-to-br from-[#001C4D] to-[#1D4ED8] text-white ring-[#E7EEF9]',
    danger: 'bg-gradient-to-br from-[#DC2626] to-[#EF4444] text-white ring-[#FEE2E2]',
    amber: 'bg-gradient-to-br from-[#E09100] to-[#FFB800] text-white ring-[#FFF3CC]',
  }[tone];

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group w-full text-left bento-card p-5 transition-all duration-200 ${
        onClick
          ? 'hover:border-[#001C4D]/25 hover:shadow-[0_6px_22px_-6px_rgba(0,28,77,0.12)] cursor-pointer'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <span
              className={`w-10 h-10 rounded-[14px] ring-4 shrink-0 inline-flex items-center justify-center shadow-[0_3px_10px_-2px_rgba(0,28,77,0.22)] ${iconBubble}`}
            >
              {icon}
            </span>
          )}
          <div className="text-[13px] font-medium text-slate-700 leading-snug line-clamp-2">
            {label}
          </div>
        </div>
        {onClick && (
          <span className="w-8 h-8 rounded-[11px] bg-[#F3F4F6] text-slate-500 group-hover:bg-[#001C4D] group-hover:text-white transition-colors shrink-0 inline-flex items-center justify-center">
            <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
          </span>
        )}
      </div>

      <div
        className={`mt-4 text-[24px] xl:text-[26px] font-semibold tabular-nums tracking-tight truncate ${valueColor}`}
      >
        {value}
      </div>

      {(hint || tag) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500 truncate">{hint ?? ''}</span>
          {tag && (
            <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap shrink-0">
              {tag}
            </span>
          )}
        </div>
      )}
    </Tag>
  );
};

export const ModuleHeader: React.FC<{
  title: string;
  description: string;
  primaryLabel?: string;
  onPrimary?: () => void;
  primaryDisabled?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  extra?: React.ReactNode;
}> = ({
  title,
  description,
  primaryLabel,
  onPrimary,
  primaryDisabled,
  secondaryLabel,
  onSecondary,
  extra,
}) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-1 mb-5">
    <div className="min-w-0">
      <h1 className="text-2xl sm:text-[26px] font-semibold text-[#001C4D] tracking-tight truncate">
        {title}
      </h1>
      <p className="mt-1 text-[13px] text-slate-500 max-w-3xl">{description}</p>
    </div>
    <div className="flex items-center gap-2 shrink-0 flex-wrap">
      {extra}
      {onSecondary && (
        <button
          type="button"
          onClick={onSecondary}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-full shadow-xs hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {secondaryLabel ?? 'Exportar CSV'}
        </button>
      )}
      {onPrimary && primaryLabel && (
        <button
          type="button"
          onClick={onPrimary}
          disabled={primaryDisabled}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#001C4D] rounded-full shadow-xs hover:bg-[#0B2D6B] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {primaryLabel}
        </button>
      )}
    </div>
  </div>
);

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  widthClass?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, widthClass = 'max-w-2xl', children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#001336]/35 backdrop-blur-[2px] p-3 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${widthClass} bg-white border border-slate-200/80 rounded-[24px] shadow-2xl flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#001C4D] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="w-8 h-8 rounded-full bg-[#F3F4F6] text-slate-500 hover:bg-slate-200 hover:text-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'navy' | 'amber';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  tone = 'danger',
  loading,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  const btnCls =
    tone === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : tone === 'amber'
        ? 'bg-[#E09100] hover:bg-[#C67F00] text-white'
        : 'bg-[#001C4D] hover:bg-[#0B2D6B] text-white';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#001336]/40 backdrop-blur-[2px] p-4 no-print"
      role="alertdialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[24px] shadow-2xl p-6">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-full shrink-0 inline-flex items-center justify-center ${
              tone === 'danger'
                ? 'bg-red-50 text-red-600'
                : tone === 'amber'
                  ? 'bg-[#FFF7E6] text-[#9A5D00]'
                  : 'bg-[#F2F6FC] text-[#001C4D]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-[#F3F4F6] rounded-full hover:bg-slate-200/80 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2 text-xs font-semibold rounded-full transition-colors disabled:opacity-60 cursor-pointer ${btnCls}`}
          >
            {loading ? 'A processar...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="py-12 px-6 text-center bento-card border-dashed border-slate-300">
    <div className="mx-auto w-12 h-12 rounded-full bg-[#F2F6FC] flex items-center justify-center text-[#001C4D]">
      <Inbox className="w-5 h-5" />
    </div>
    <h3 className="mt-3 text-sm font-semibold text-[#001C4D]">{title}</h3>
    <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0B2D6B] transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        {actionLabel}
      </button>
    )}
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 6,
}) => (
  <div className="bento-card overflow-hidden">
    <div className="h-11 bg-[#F3F4F6]/80 border-b border-slate-100" />
    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="grid gap-4 px-5 py-3.5"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} className="h-4 bg-slate-200/70 rounded-full animate-pulse" />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 no-print">
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? XCircle : Info;
        const cls =
          t.tone === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : t.tone === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-white border-slate-200 text-slate-900';
        return (
          <div
            key={t.id}
            className={`flex items-start gap-2.5 px-4 py-3 rounded-2xl border shadow-lg text-xs font-medium ${cls}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1 leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dispensar aviso"
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

interface EBState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  EBState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): EBState {
    return { hasError: true, message: error.message || 'Erro inesperado na aplicação.' };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary capturou:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F3F4F6] p-6">
          <div className="max-w-lg w-full bento-card p-8">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-semibold">Ocorreu um erro inesperado</h1>
            </div>
            <p className="mt-3 text-sm text-slate-600 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 text-xs font-semibold text-white bg-[#001C4D] rounded-full hover:bg-[#0B2D6B] cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
