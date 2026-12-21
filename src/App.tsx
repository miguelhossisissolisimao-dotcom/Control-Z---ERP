import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Clock, LogOut, ShieldAlert } from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  testConnection,
} from './lib/firebase';
import {
  fetchCollection,
  fetchSettings,
  seedBusinessPlanV31,
} from './lib/erpService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  BRAND_LOGO_URL,
} from './lib/format';
import { DEFAULT_SETTINGS } from './data/businessPlanV31';
import {
  ErrorBoundary,
  ToastContainer,
  type ToastMessage,
} from './components/ui/ERPPrimitives';
import { ERPShell } from './components/layout/ERPShell';
import { ModuleRegistry } from './components/modules/ModuleRegistry';
import type {
  AgendaEvent,
  Attendance,
  AuditLog,
  Client,
  Employee,
  ERPDataSnapshot,
  FinancialAccount,
  InternalDocument,
  InventoryItem,
  ModuleId,
  Opportunity,
  Payable,
  ProjectTask,
  Purchase,
  Receivable,
  Sale,
  ServiceItem,
  Shareholder,
  Supplier,
  SystemSettings,
  Transaction,
  UserProfile,
  WorkOrder,
} from './types/erp';

const EMPTY_DATA: ERPDataSnapshot = {
  opportunities: [],
  clients: [],
  suppliers: [],
  services: [],
  sales: [],
  purchases: [],
  inventory: [],
  accounts: [],
  transactions: [],
  payables: [],
  receivables: [],
  shareholders: [],
  employees: [],
  attendance: [],
  workOrders: [],
  projects: [],
  events: [],
  documents: [],
  auditLogs: [],
  users: [],
};

function ERPApp() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [data, setData] = useState<ERPDataSnapshot>(EMPTY_DATA);
  const [settings, setSettings] = useState<SystemSettings>({
    ...DEFAULT_SETTINGS,
    updatedAt: null,
  });
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((tone: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isBootstrappedAdmin =
    Boolean(fbUser?.emailVerified) &&
    fbUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const isAdmin = isBootstrappedAdmin || (profile?.role === 'admin' && profile?.status === 'activo');
  const isActive = isBootstrappedAdmin || profile?.status === 'activo';

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthError('');
      if (!user) {
        setProfile(null);
        setData(EMPTY_DATA);
        setAuthReady(true);
        return;
      }

      try {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);
        const isRootAdmin =
          Boolean(user.emailVerified) &&
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        if (!snap.exists()) {
          const newProfile = {
            uid: user.uid,
            displayName: (user.displayName || user.email?.split('@')[0] || 'Utilizador').slice(0, 120),
            email: (user.email || '').slice(0, 160),
            photoURL: (user.photoURL || '').slice(0, 500),
            cargo: isRootAdmin ? 'Director Geral' : 'Membro da equipa',
            department: isRootAdmin ? 'Coordenação Executiva' : 'Geral',
            role: isRootAdmin ? 'admin' : 'visualizador',
            status: isRootAdmin ? 'activo' : 'pendente',
            allowedModules: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(ref, newProfile);
          setProfile({ id: user.uid, ...newProfile } as unknown as UserProfile);
        } else {
          setProfile({ id: snap.id, ...(snap.data() as Omit<UserProfile, 'id'>) });
        }
      } catch (err) {
        console.error('Erro ao carregar perfil:', err);
        setAuthError(
          'Não foi possível validar o seu perfil na base de dados. Verifique a ligação e tente novamente.',
        );
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const loadAllData = useCallback(async () => {
    if (!fbUser || !isActive) return;
    setLoading(true);
    try {
      const canSeeAudit =
        isAdmin || profile?.role === 'direccao' || profile?.role === 'financas';

      const [
        cfg,
        opportunities,
        clients,
        suppliers,
        services,
        sales,
        purchases,
        inventory,
        accounts,
        transactions,
        payables,
        receivables,
        shareholders,
        employees,
        attendance,
        workOrders,
        projects,
        events,
        documents,
        auditLogs,
        users,
      ] = await Promise.all([
        fetchSettings(),
        fetchCollection<Opportunity>('opportunities'),
        fetchCollection<Client>('clients'),
        fetchCollection<Supplier>('suppliers'),
        fetchCollection<ServiceItem>('services'),
        fetchCollection<Sale>('sales'),
        fetchCollection<Purchase>('purchases'),
        fetchCollection<InventoryItem>('inventory'),
        fetchCollection<FinancialAccount>('accounts'),
        fetchCollection<Transaction>('transactions'),
        fetchCollection<Payable>('payables'),
        fetchCollection<Receivable>('receivables'),
        fetchCollection<Shareholder>('shareholders'),
        fetchCollection<Employee>('employees'),
        fetchCollection<Attendance>('attendance'),
        fetchCollection<WorkOrder>('workOrders'),
        fetchCollection<ProjectTask>('projects'),
        fetchCollection<AgendaEvent>('events'),
        fetchCollection<InternalDocument>('documents'),
        canSeeAudit ? fetchCollection<AuditLog>('auditLogs', 80) : Promise.resolve([]),
        isAdmin ? fetchCollection<UserProfile>('users', 50) : Promise.resolve([]),
      ]);

      // Sort audit logs newest first
      auditLogs.sort((a, b) => {
        const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return tb - ta;
      });

      setSettings(cfg);
      setData({
        opportunities,
        clients,
        suppliers,
        services,
        sales,
        purchases,
        inventory,
        accounts,
        transactions,
        payables,
        receivables,
        shareholders,
        employees,
        attendance,
        workOrders,
        projects,
        events,
        documents,
        auditLogs,
        users,
      });
    } catch (err) {
      console.error('Erro ao sincronizar dados:', err);
      pushToast('error', 'Erro ao carregar dados do Cloud Firestore.');
    } finally {
      setLoading(false);
    }
  }, [fbUser, isActive, isAdmin, profile?.role, pushToast]);

  useEffect(() => {
    if (authReady && fbUser && isActive) {
      void loadAllData();
    }
  }, [authReady, fbUser, isActive, loadAllData]);

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Janela de autenticação fechada antes de concluir.');
      } else {
        setAuthError('Não foi possível iniciar sessão com Google. Tente novamente.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setProfile(null);
    setData(EMPTY_DATA);
  };

  const handleSeedPlan = async () => {
    if (!isAdmin) return;
    setSeeding(true);
    try {
      const res = await seedBusinessPlanV31();
      pushToast(
        'success',
        `Plano v3.1 carregado: ${res.services} serviços, ${res.shareholders} sócios, ${res.inventory} itens de inventário, ${res.accounts} contas e ${res.events} marcos.`,
      );
      await loadAllData();
    } catch {
      pushToast('error', 'Não foi possível inicializar os dados do Plano v3.1.');
    } finally {
      setSeeding(false);
    }
  };

  // Loading auth state
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img
            src={BRAND_LOGO_URL}
            alt="Control Z Estúdios"
            className="h-12 w-auto mx-auto object-contain rounded-2xl"
            referrerPolicy="no-referrer"
          />
          <p className="text-xs font-medium text-slate-600">A iniciar o Control Z ERP...</p>
        </div>
      </div>
    );
  }

  // Login Gate
  if (!fbUser || !profile) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bento-card p-9 space-y-6">
          <div className="text-center space-y-3.5">
            <div className="inline-flex items-center justify-center bg-[#F3F4F6] rounded-full px-5 py-2.5">
              <img
                src={BRAND_LOGO_URL}
                alt="Control Z Estúdios"
                className="h-10 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-[#001C4D] tracking-tight">
                Control Z ERP
              </h1>
              <p className="mt-1 text-[13px] text-slate-500">
                Plataforma integrada de gestão empresarial · Control Z Estúdios
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={signingIn}
            className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#001C4D] hover:bg-[#0B2D6B] rounded-full transition-colors shadow-xs disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2.5"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.92 2.29-1.96 2.99v2.48h3.17c1.85-1.71 2.92-4.23 2.92-7.21 0-.41-.04-.82-.22-1.24z"
              />
              <path
                fill="#FFB800"
                d="M12.17 22c2.65 0 4.87-.88 6.49-2.38l-3.17-2.48c-.88.59-2 .94-3.32.94-2.55 0-4.72-1.72-5.49-4.04H3.41v2.56C5.02 19.79 8.34 22 12.17 22z"
              />
              <path
                fill="#FFFFFF"
                fillOpacity="0.85"
                d="M6.68 14.04a5.98 5.98 0 0 1 0-3.83V7.65H3.41a9.99 9.99 0 0 0 0 8.95l3.27-2.56z"
              />
              <path
                fill="#FFFFFF"
                fillOpacity="0.95"
                d="M12.17 6.17c1.44 0 2.73.5 3.75 1.47l2.81-2.81C17.03 3.24 14.81 2.25 12.17 2.25 8.34 2.25 5.02 4.46 3.41 7.65l3.27 2.56c.77-2.32 2.94-4.04 5.49-4.04z"
              />
            </svg>
            {signingIn ? 'A autenticar...' : 'Entrar com Google'}
          </button>

          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-500 text-center space-y-1">
            <div>Caála, Província do Huambo, Angola</div>
            <div>Moeda: Kwanza (AOA/Kz) · Fuso: Africa/Luanda</div>
          </div>
        </div>
      </div>
    );
  }

  // Pending Activation Gate for non-admin new accounts
  if (!isActive) {
    return (
      <div className="min-h-screen bg-[#F3F4F6] flex items-center justify-center p-4">
        <div className="w-full max-w-md bento-card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FFF7E6] text-[#9A5D00] flex items-center justify-center mx-auto ring-4 ring-[#FFF3CC]">
            <Clock className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-semibold text-[#001C4D]">
            Conta pendente de activação
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Olá, <strong>{profile.displayName}</strong>. A sua conta ({profile.email}) foi registada com sucesso, mas aguarda aprovação e atribuição de cargo pela Direcção Geral da Control Z Estúdios.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-medium text-slate-700 bg-[#F3F4F6] rounded-full hover:bg-slate-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Terminar sessão
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ERPShell
        activeModule={activeModule}
        onNavigate={setActiveModule}
        profile={profile}
        data={data}
        onSignOut={handleSignOut}
      >
        <ModuleRegistry
          activeModule={activeModule}
          data={data}
          settings={settings}
          profile={profile}
          isAdmin={isAdmin}
          loading={loading}
          seeding={seeding}
          onSeedPlan={handleSeedPlan}
          onNavigate={setActiveModule}
          onRefresh={loadAllData}
          onToast={pushToast}
        />
      </ERPShell>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ERPApp />
    </ErrorBoundary>
  );
}
