import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeDollarSign,
  Bell,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  ChartColumnBig,
  ChartPie,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderKanban,
  HandCoins,
  Handshake,
  Landmark,
  Layers,
  LayoutGrid,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  UserCheck,
  UsersRound,
  WalletCards,
  X,
} from 'lucide-react';
import {
  BRAND_LOGO_URL,
  getTodayISO,
  roleLabel,
  TIMEZONE,
} from '../../lib/format';
import type { ERPDataSnapshot, ModuleId, UserProfile } from '../../types/erp';

interface NavGroup {
  label: string;
  items: { id: ModuleId; label: string; icon: React.ReactNode }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Visão Geral',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutGrid className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
    ],
  },
  {
    label: 'Comercial e Clientes',
    items: [
      { id: 'comercial', label: 'Comercial', icon: <Handshake className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'clientes', label: 'Clientes', icon: <UsersRound className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'fornecedores', label: 'Fornecedores', icon: <Building2 className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'servicos', label: 'Serviços', icon: <Layers className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'vendas', label: 'Vendas', icon: <BadgeDollarSign className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
    ],
  },
  {
    label: 'Operações e Stock',
    items: [
      { id: 'compras', label: 'Compras', icon: <ShoppingBag className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'stock', label: 'Stock e Inventário', icon: <Boxes className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'ordens_servico', label: 'Ordens de Serviço', icon: <ClipboardCheck className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'projectos', label: 'Projectos e Tarefas', icon: <FolderKanban className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'agenda', label: 'Agenda', icon: <CalendarDays className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
    ],
  },
  {
    label: 'Finanças e Sócios',
    items: [
      { id: 'financas', label: 'Finanças', icon: <WalletCards className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'caixa', label: 'Caixa e Bancos', icon: <Landmark className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'contas_pagar', label: 'Contas a Pagar', icon: <ReceiptText className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'contas_receber', label: 'Contas a Receber', icon: <HandCoins className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'investidores', label: 'Investidores e Quotas', icon: <ChartPie className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
    ],
  },
  {
    label: 'Recursos Humanos',
    items: [
      { id: 'rh', label: 'Recursos Humanos', icon: <UserCheck className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'assiduidade', label: 'Assiduidade', icon: <CalendarClock className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
    ],
  },
  {
    label: 'Gestão e Sistema',
    items: [
      { id: 'documentos', label: 'Documentos', icon: <FileText className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'relatorios', label: 'Relatórios', icon: <ChartColumnBig className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'utilizadores', label: 'Utilizadores e Permissões', icon: <ShieldCheck className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
      { id: 'configuracoes', label: 'Configurações', icon: <SlidersHorizontal className="w-[15px] h-[15px] shrink-0" strokeWidth={1.9} /> },
    ],
  },
];

const QUICK_HUB_TABS: { id: ModuleId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutGrid className="w-3.5 h-3.5 shrink-0" strokeWidth={2} /> },
  { id: 'agenda', label: 'Agenda', icon: <CalendarDays className="w-3.5 h-3.5 shrink-0" strokeWidth={2} /> },
  { id: 'financas', label: 'Finanças', icon: <WalletCards className="w-3.5 h-3.5 shrink-0" strokeWidth={2} /> },
  { id: 'documentos', label: 'Documentos', icon: <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={2} /> },
];

interface ERPShellProps {
  activeModule: ModuleId;
  onNavigate: (mod: ModuleId) => void;
  profile: UserProfile;
  data: ERPDataSnapshot;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const ERPShell: React.FC<ERPShellProps> = ({
  activeModule,
  onNavigate,
  profile,
  data,
  onSignOut,
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [nowText, setNowText] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      const formatted = new Intl.DateTimeFormat('pt-PT', {
        timeZone: TIMEZONE,
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(d);
      setNowText(formatted.replace(',', ' ·'));
    };
    updateClock();
    const id = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(id);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; sub: string; mod: ModuleId }[] = [];
    for (const g of NAV_GROUPS) {
      for (const it of g.items) {
        if (it.label.toLowerCase().includes(q)) {
          results.push({ label: it.label, sub: `Módulo · ${g.label}`, mod: it.id });
        }
      }
    }
    for (const c of data.clients.filter((x) => !x.archived)) {
      if (c.name.toLowerCase().includes(q)) {
        results.push({ label: c.name, sub: `Cliente · ${c.type}`, mod: 'clientes' });
      }
    }
    for (const s of data.services.filter((x) => !x.archived)) {
      if (s.name.toLowerCase().includes(q)) {
        results.push({ label: s.name, sub: `Serviço · ${s.category}`, mod: 'servicos' });
      }
    }
    for (const sh of data.shareholders.filter((x) => !x.archived)) {
      if (sh.name.toLowerCase().includes(q)) {
        results.push({ label: sh.name, sub: `Sócio · ${sh.quotaType}`, mod: 'investidores' });
      }
    }
    for (const d of data.documents.filter((x) => !x.archived)) {
      if (`${d.code} ${d.title}`.toLowerCase().includes(q)) {
        results.push({ label: `${d.code} — ${d.title}`, sub: 'Documento interno', mod: 'documentos' });
      }
    }
    for (const p of data.projects.filter((x) => !x.archived)) {
      if (p.title.toLowerCase().includes(q)) {
        results.push({ label: p.title, sub: 'Projecto / Tarefa', mod: 'projectos' });
      }
    }
    return results.slice(0, 8);
  }, [searchQuery, data]);

  const notifications = useMemo(() => {
    const today = getTodayISO();
    const list: { id: string; text: string; tone: 'danger' | 'amber' | 'navy'; mod: ModuleId }[] = [];
    const overdueTasks = data.projects.filter(
      (p) => !p.archived && p.status !== 'concluido' && p.status !== 'arquivado' && (p.status === 'atrasado' || (p.dueDate && p.dueDate < today)),
    ).length;
    if (overdueTasks > 0) {
      list.push({
        id: 'overdue-tasks',
        text: `${overdueTasks} tarefa(s)/projecto(s) com prazo atrasado.`,
        tone: 'danger',
        mod: 'projectos',
      });
    }
    const overduePay = data.payables.filter(
      (p) => !p.archived && p.status !== 'pago' && p.status !== 'cancelado' && (p.status === 'atrasado' || (p.dueDate && p.dueDate < today)),
    ).length;
    if (overduePay > 0) {
      list.push({
        id: 'overdue-pay',
        text: `${overduePay} conta(s) a pagar vencida(s).`,
        tone: 'danger',
        mod: 'contas_pagar',
      });
    }
    const pendingOS = data.workOrders.filter(
      (w) => !w.archived && (w.status === 'pendente' || w.status === 'revisao'),
    ).length;
    if (pendingOS > 0) {
      list.push({
        id: 'pending-os',
        text: `${pendingOS} ordem(ns) de serviço aguardando acção.`,
        tone: 'amber',
        mod: 'ordens_servico',
      });
    }
    const pendingUsers = data.users.filter((u) => u.status === 'pendente').length;
    if (pendingUsers > 0 && profile.role === 'admin') {
      list.push({
        id: 'pending-users',
        text: `${pendingUsers} utilizador(es) pendente(s) de aprovação.`,
        tone: 'navy',
        mod: 'utilizadores',
      });
    }
    return list;
  }, [data, profile.role]);

  const selectModule = (id: ModuleId) => {
    onNavigate(id);
    setMobileOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-900 p-2.5 sm:p-4 flex flex-col gap-3.5">
      {/* Top Floating Bento Header matching the reference style */}
      <header className="no-print sticky top-2.5 sm:top-4 z-30 h-16 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-[22px] shadow-[0_2px_14px_-4px_rgba(0,28,77,0.06)] px-3 sm:px-5 flex items-center justify-between gap-3">
        {/* Zone 1: Brand Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden w-9 h-9 rounded-full bg-[#F3F4F6] text-slate-700 hover:bg-slate-200 inline-flex items-center justify-center cursor-pointer"
            aria-label="Abrir menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex w-9 h-9 rounded-full bg-[#F3F4F6] text-slate-600 hover:text-[#001C4D] hover:bg-slate-200/80 items-center justify-center transition-colors cursor-pointer"
            aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => selectModule('dashboard')}
            className="flex items-center gap-2.5 bg-[#F3F4F6] hover:bg-slate-200/70 transition-colors rounded-full pl-2.5 pr-4 py-1.5 cursor-pointer"
          >
            <img
              src={BRAND_LOGO_URL}
              alt="Control Z Estúdios"
              className="h-6 w-auto object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
            <span className="hidden sm:inline text-sm font-semibold tracking-tight text-[#001C4D] whitespace-nowrap">
              Control Z ERP
            </span>
          </button>
        </div>

        {/* Zone 2: Center Pill Navigation Hubs */}
        <nav className="hidden xl:flex items-center gap-1 bg-[#F3F4F6]/80 p-1 rounded-full border border-slate-200/60" aria-label="Atalhos principais">
          {QUICK_HUB_TABS.map((hub) => {
            const isActive = activeModule === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => selectModule(hub.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#001C4D] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white hover:text-[#001C4D]'
                }`}
              >
                {hub.icon}
                {hub.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Circular Utility Buttons + Clock + Avatar */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden 2xl:inline text-[11px] font-medium tabular-nums text-slate-500 mr-1 whitespace-nowrap">
            {nowText}
          </span>

          {/* Global Search toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                setNotifOpen(false);
                setQuickOpen(false);
                setProfileOpen(false);
              }}
              aria-label="Pesquisa global"
              className="w-9 h-9 rounded-full bg-[#F3F4F6] text-slate-600 hover:text-[#001C4D] hover:bg-slate-200/80 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            {searchOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-[20px] shadow-xl p-3 z-40">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Pesquisar módulos, clientes, docs..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#F3F4F6] border border-transparent rounded-full focus:bg-white focus:border-[#001C4D] focus:outline-none"
                  />
                </div>
                {searchQuery.trim().length > 0 && (
                  <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-slate-100">
                    {searchResults.length === 0 ? (
                      <div className="p-3 text-xs text-slate-500 text-center">Sem resultados encontrados.</div>
                    ) : (
                      searchResults.map((res, idx) => (
                        <button
                          key={`${res.mod}-${idx}`}
                          type="button"
                          onClick={() => selectModule(res.mod)}
                          className="w-full text-left px-3 py-2 hover:bg-[#F2F6FC] rounded-xl flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="text-xs font-medium text-slate-900 truncate">{res.label}</span>
                          <span className="text-[11px] text-slate-500 whitespace-nowrap">{res.sub}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setQuickOpen((v) => !v);
                setNotifOpen(false);
                setSearchOpen(false);
                setProfileOpen(false);
              }}
              className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-[#001C4D] bg-[#FFF7E6] hover:bg-[#FFEDC2] border border-[#F5A623]/35 rounded-full whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#9A5D00]" />
              Atalhos
              <ChevronDown className="w-3 h-3 text-[#9A5D00]" />
            </button>
            {quickOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-[20px] shadow-xl py-2 z-40 text-xs">
                {(
                  [
                    ['vendas', 'Nova venda'],
                    ['ordens_servico', 'Nova ordem de serviço'],
                    ['documentos', 'Emitir documento A4'],
                    ['clientes', 'Novo cliente'],
                    ['financas', 'Registar receita / despesa'],
                  ] as [ModuleId, string][]
                ).map(([mod, lbl]) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => {
                      setQuickOpen(false);
                      selectModule(mod);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-[#F2F6FC] text-slate-800 cursor-pointer"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Settings circular icon */}
          <button
            type="button"
            onClick={() => selectModule('configuracoes')}
            aria-label="Configurações"
            className="hidden md:inline-flex w-9 h-9 rounded-[12px] bg-[#F3F4F6] text-slate-600 hover:text-[#001C4D] hover:bg-slate-200/80 items-center justify-center transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.9} />
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setQuickOpen(false);
                setSearchOpen(false);
                setProfileOpen(false);
              }}
              aria-label="Notificações"
              className="relative w-9 h-9 rounded-full bg-[#F3F4F6] text-slate-600 hover:text-[#001C4D] hover:bg-slate-200/80 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F5A623] ring-2 ring-white" />
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-[20px] shadow-xl z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 text-xs font-semibold text-[#001C4D]">
                  Notificações ({notifications.length})
                </div>
                {notifications.length === 0 ? (
                  <div className="p-5 text-xs text-slate-500 text-center">
                    Sem alertas pendentes neste momento.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          selectModule(n.mod);
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-xs text-slate-700 cursor-pointer"
                      >
                        <span
                          className={`inline-block w-1.5 h-1.5 rounded-full mr-2 ${
                            n.tone === 'danger'
                              ? 'bg-red-600'
                              : n.tone === 'amber'
                                ? 'bg-[#F5A623]'
                                : 'bg-[#001C4D]'
                          }`}
                        />
                        {n.text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Profile Avatar */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
                setQuickOpen(false);
                setSearchOpen(false);
              }}
              className="flex items-center rounded-full ring-2 ring-slate-200/80 hover:ring-[#001C4D]/40 transition-all cursor-pointer"
              aria-label="Perfil do utilizador"
            >
              <div className="w-9 h-9 rounded-full bg-[#001C4D] text-white text-xs font-semibold flex items-center justify-center overflow-hidden shrink-0">
                {profile.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt={profile.displayName}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  profile.displayName.slice(0, 2).toUpperCase()
                )}
              </div>
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-[20px] shadow-xl z-40 overflow-hidden text-xs">
                <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70">
                  <div className="font-semibold text-slate-900 truncate">{profile.displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{profile.email}</div>
                  <div className="mt-1 text-[11px] font-medium text-[#001C4D]">
                    {roleLabel(profile.role)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    selectModule('configuracoes');
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  Configurações
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-700 flex items-center gap-2 border-t border-slate-100 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Terminar sessão
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0 gap-3.5">
        {/* Desktop Floating Rounded Sidebar */}
        <aside
          className={`no-print hidden lg:flex flex-col bento-card transition-all duration-200 shrink-0 max-h-[calc(100vh-6.25rem)] sticky top-[5.25rem] ${
            collapsed ? 'w-[72px]' : 'w-[248px]'
          }`}
        >
          <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                {!collapsed && (
                  <div className="px-3 mb-1.5 text-[11px] font-medium text-slate-400">
                    {group.label}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = activeModule === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectModule(item.id)}
                        title={collapsed ? item.label : undefined}
                        className={`group w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[14px] text-[13px] font-medium transition-all cursor-pointer ${
                          collapsed ? 'justify-center px-0' : ''
                        } ${
                          active
                            ? 'bg-[#001C4D] text-white shadow-[0_4px_12px_-3px_rgba(0,28,77,0.35)]'
                            : 'text-slate-600 hover:bg-[#F3F4F6] hover:text-[#001C4D]'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-[10px] inline-flex items-center justify-center shrink-0 transition-colors ${
                            active
                              ? 'bg-white/15 text-[#FFB800]'
                              : 'bg-[#F3F4F6] text-slate-500 group-hover:bg-white group-hover:text-[#001C4D]'
                          }`}
                        >
                          {item.icon}
                        </span>
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
          {!collapsed && (
            <div className="px-4 py-3 border-t border-slate-100 text-[11px] text-slate-500">
              <div className="font-semibold text-[#001C4D]">Control Z Estúdios</div>
              <div>Caála, Huambo · AOA/Kz</div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#001336]/35 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full rounded-r-[24px] flex flex-col shadow-2xl">
              <div className="h-16 px-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    src={BRAND_LOGO_URL}
                    alt="Control Z Estúdios"
                    className="h-6 w-auto object-contain"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-sm font-semibold text-[#001C4D]">Control Z ERP</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 rounded-[10px] bg-[#F3F4F6] text-slate-600 inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <div className="px-3 mb-1 text-[11px] font-medium text-slate-400">
                      {group.label}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const active = activeModule === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectModule(item.id)}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[14px] text-[13px] font-medium ${
                              active
                                ? 'bg-[#001C4D] text-white'
                                : 'text-slate-600 hover:bg-[#F3F4F6]'
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-[10px] inline-flex items-center justify-center shrink-0 ${
                                active ? 'bg-white/15 text-[#FFB800]' : 'bg-[#F3F4F6] text-slate-500'
                              }`}
                            >
                              {item.icon}
                            </span>
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 pb-6 overflow-x-hidden">
          <div className="max-w-[1440px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
};
