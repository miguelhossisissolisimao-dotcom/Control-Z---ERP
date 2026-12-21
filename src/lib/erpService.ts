import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logAudit,
  OperationType,
} from './firebase';
import {
  DEFAULT_SETTINGS,
  SEED_ACCOUNTS,
  SEED_EMPLOYEES,
  SEED_EVENTS,
  SEED_INVENTORY,
  SEED_SERVICES,
  SEED_SHAREHOLDERS,
} from '../data/businessPlanV31';
import { DOCUMENT_PREFIXES } from './format';
import type {
  CollectionName,
  DocumentType,
  SystemSettings,
  UserProfile,
} from '../types/erp';

function cleanPayload(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function fetchCollection<T>(
  name: CollectionName,
  maxItems = 150,
): Promise<T[]> {
  if (!auth.currentUser) return [];
  try {
    const q = query(collection(db, name), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Record<string, unknown>),
    })) as T[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, name);
  }
}

export async function fetchSettings(): Promise<SystemSettings> {
  if (!auth.currentUser) {
    return { ...DEFAULT_SETTINGS, updatedAt: null };
  }
  try {
    const ref = doc(db, 'settings', 'main');
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { ...DEFAULT_SETTINGS, updatedAt: null };
    }
    return { ...DEFAULT_SETTINGS, ...(snap.data() as Partial<SystemSettings>) } as SystemSettings;
  } catch (error) {
    console.warn('Configurações ainda não inicializadas:', error);
    return { ...DEFAULT_SETTINGS, updatedAt: null };
  }
}

export async function saveSettings(
  data: Partial<SystemSettings>,
  isNew = false,
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sessão expirada.');
  const ref = doc(db, 'settings', 'main');
  const payload = cleanPayload({
    ...DEFAULT_SETTINGS,
    ...data,
    updatedBy: user.uid,
    updatedAt: serverTimestamp(),
  });
  try {
    if (isNew) {
      await setDoc(ref, payload);
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, cleanPayload({ ...data, updatedBy: user.uid, updatedAt: serverTimestamp() }));
      }
    }
    await logAudit({
      action: 'CONFIG_GUARDADA',
      module: 'Configurações',
      entityId: 'main',
      summary: 'Actualizou parâmetros institucionais do Control Z ERP.',
      severity: 'aviso',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/main');
  }
}

export async function createRecord(
  colName: Exclude<CollectionName, 'auditLogs' | 'users'>,
  data: Record<string, unknown>,
  moduleLabel: string,
  summaryText: string,
): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Utilizador não autenticado.');
  try {
    const payload = cleanPayload({
      ...data,
      archived: false,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const ref = await addDoc(collection(db, colName), payload);
    await logAudit({
      action: 'CRIAR',
      module: moduleLabel,
      entityId: ref.id,
      summary: summaryText,
      severity: 'info',
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colName);
  }
}

export async function updateRecord(
  colName: Exclude<CollectionName, 'auditLogs' | 'users'>,
  id: string,
  data: Record<string, unknown>,
  moduleLabel: string,
  summaryText: string,
  severity: 'info' | 'aviso' | 'critico' = 'info',
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Utilizador não autenticado.');
  try {
    const payload = cleanPayload({
      ...data,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, colName, id), payload);
    await logAudit({
      action: 'EDITAR',
      module: moduleLabel,
      entityId: id,
      summary: summaryText,
      severity,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function toggleArchiveRecord(
  colName: Exclude<CollectionName, 'auditLogs' | 'users'>,
  id: string,
  archived: boolean,
  moduleLabel: string,
  summaryText: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, colName, id), {
      archived,
      updatedAt: serverTimestamp(),
    });
    await logAudit({
      action: archived ? 'ARQUIVAR' : 'RESTAURAR',
      module: moduleLabel,
      entityId: id,
      summary: summaryText,
      severity: archived ? 'aviso' : 'info',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${colName}/${id}`);
  }
}

export async function deleteRecord(
  colName: Exclude<CollectionName, 'auditLogs' | 'users'>,
  id: string,
  moduleLabel: string,
  summaryText: string,
): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, id));
    await logAudit({
      action: 'ELIMINAR',
      module: moduleLabel,
      entityId: id,
      summary: summaryText,
      severity: 'critico',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${id}`);
  }
}

export async function updateUserProfileAdmin(
  userId: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'cargo' | 'department' | 'role' | 'status' | 'allowedModules'>>,
  targetName: string,
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'users', userId),
      cleanPayload({
        ...updates,
        updatedAt: serverTimestamp(),
      }),
    );
    await logAudit({
      action: 'PERMISSOES',
      module: 'Utilizadores e Permissões',
      entityId: userId,
      summary: `Actualizou perfil/permissões de ${targetName} (${updates.role ?? ''}, ${updates.status ?? ''}).`,
      severity: 'critico',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userId}`);
  }
}

export async function nextDocumentCode(docType: DocumentType): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sessão expirada.');
  const prefix = DOCUMENT_PREFIXES[docType] ?? 'DOC';
  const year = new Date().getFullYear();
  try {
    const ref = doc(db, 'settings', 'main');
    const snap = await getDoc(ref);
    const currentCounters: Record<string, number> = snap.exists()
      ? { ...(snap.data().docCounters ?? {}) }
      : { ...(DEFAULT_SETTINGS.docCounters ?? {}) };
    const nextNum = (Number(currentCounters[docType]) || 0) + 1;
    currentCounters[docType] = nextNum;
    if (snap.exists()) {
      await updateDoc(ref, {
        docCounters: currentCounters,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...DEFAULT_SETTINGS,
        docCounters: currentCounters,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    }
    return `${prefix}-${year}-${String(nextNum).padStart(4, '0')}`;
  } catch {
    const fallback = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${year}-${fallback}`;
  }
}

/**
 * Inicialização explícita e idempotente dos dados estruturais do Plano de Negócio Control Z v3.1.
 * NÃO cria vendas/receitas/despesas fictícias — apenas catálogo real, 9 sócios/quotas, equipa,
 * inventário das Fases 1 e 2, contas institucionais (0 Kz) e marcos da agenda.
 */
export async function seedBusinessPlanV31(): Promise<{
  services: number;
  shareholders: number;
  employees: number;
  inventory: number;
  accounts: number;
  events: number;
}> {
  const user = auth.currentUser;
  if (!user) throw new Error('Autenticação necessária.');

  const settingsRef = doc(db, 'settings', 'main');
  const now = serverTimestamp();

  try {
    // Batch 1: settings + services + accounts + events
    const b1 = writeBatch(db);
    b1.set(
      settingsRef,
      {
        ...DEFAULT_SETTINGS,
        seededPlanV31: true,
        updatedBy: user.uid,
        updatedAt: now,
      },
      { merge: true },
    );

    for (const s of SEED_SERVICES) {
      const { id, ...rest } = s;
      b1.set(doc(db, 'services', id), {
        ...rest,
        archived: false,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const a of SEED_ACCOUNTS) {
      const { id, ...rest } = a;
      b1.set(doc(db, 'accounts', id), {
        ...rest,
        archived: false,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const ev of SEED_EVENTS) {
      const { id, ...rest } = ev;
      b1.set(doc(db, 'events', id), {
        ...rest,
        archived: false,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }
    await b1.commit();

    // Batch 2: 9 shareholders + 9 employees
    const b2 = writeBatch(db);
    for (const sh of SEED_SHAREHOLDERS) {
      const { id, ...rest } = sh;
      b2.set(doc(db, 'shareholders', id), {
        ...rest,
        archived: false,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const emp of SEED_EMPLOYEES) {
      const { id, ...rest } = emp;
      b2.set(doc(db, 'employees', id), {
        ...rest,
        archived: false,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }
    await b2.commit();

    // Batch 3: 17 inventory items (Fase 1 & Fase 2)
    const b3 = writeBatch(db);
    for (const item of SEED_INVENTORY) {
      const { id, ...rest } = item;
      b3.set(doc(db, 'inventory', id), {
        ...rest,
        totalValue: item.quantity * item.unitCost,
        archived: false,
        createdBy: user.uid,
        createdAt: now,
        updatedAt: now,
      });
    }
    await b3.commit();

    await logAudit({
      action: 'INICIALIZACAO',
      module: 'Sistema',
      entityId: 'plan-v3.1',
      summary:
        'Carregou dados estruturais reais do Plano de Negócio Control Z v3.1 (8 serviços, 9 sócios, 9 membros, 17 itens de inventário, 3 contas e 3 marcos de agenda).',
      severity: 'aviso',
    });

    return {
      services: SEED_SERVICES.length,
      shareholders: SEED_SHAREHOLDERS.length,
      employees: SEED_EMPLOYEES.length,
      inventory: SEED_INVENTORY.length,
      accounts: SEED_ACCOUNTS.length,
      events: SEED_EVENTS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed/plan-v3.1');
  }
}
