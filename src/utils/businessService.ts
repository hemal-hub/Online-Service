import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, IS_FIREBASE_CONFIGURED, OperationType } from '../firebase';
import {
  ActiveWorkspace,
  ActivityLogEntry,
  CustomerRecord,
  DailyLedgerEntry,
  DueLedgerEntry,
  ExpenseRecord,
  InventoryItem,
  PosInvoice,
  PrintScanOrder,
  StaffMemberRecord,
  SystemSettingsConfig,
  ThemeMode,
} from '../types';
import {
  BUSINESS_SCHEMA_LIMITS,
  createDefaultSystemSettings,
  createSeedStaffMembers,
  sanitizeBusinessId,
  sortActivityLogsRecent,
} from './businessLogic';
import {
  createDefaultFeatureVisibility,
  FEATURE_VISIBILITY_EVENT,
  FEATURE_VISIBILITY_STORAGE_KEY,
  FeatureVisibilityConfig,
  normalizeHiddenWorkspaces,
} from './featureVisibilityLogic';
import {
  buildDailyEntryId,
  sanitizeMoneyAmount,
  upsertDailyLedgerEntry,
} from './dailyIncomeLogic';
import {
  computeDueStatus,
  sanitizeDueAmount,
  upsertDueLedgerEntry,
} from './dueLedgerLogic';
import {
  mergeCustomersPreservingLocalPhotos,
  sanitizeCustomerPhotoDataUrl,
} from './customerPhoto';
import { isFirestorePermissionDeniedMessage } from './userErrorMessage';

export interface SaveCustomerResult {
  localOnlyPhoto?: boolean;
}

const LS_THEME_KEY = 'hos_theme_mode_v1';
const LS_STAFF_KEY = 'hos_admin_staff_v1';
const LS_ACTIVITY_KEY = 'hos_admin_activity_logs_v1';
const LS_SYSTEM_SETTINGS_KEY = 'hos_system_settings_v1';

function userBusinessKeys(uid: string) {
  const safe = (uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  return {
    INVOICES: `hos_pos_invoices_${safe}`,
    CUSTOMERS: `hos_customers_${safe}`,
    INVENTORY: `hos_inventory_${safe}`,
    EXPENSES: `hos_expenses_${safe}`,
    PRINT_ORDERS: `hos_print_orders_${safe}`,
    DAILY_LEDGER: `hos_daily_ledger_${safe}`,
    DUE_LEDGER: `hos_due_ledger_${safe}`,
  };
}

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function canUseFirebaseForUser(uid: string): boolean {
  return Boolean(
    IS_FIREBASE_CONFIGURED &&
      auth.currentUser &&
      auth.currentUser.uid === uid &&
      auth.currentUser.emailVerified
  );
}

/* ---------- Theme Mode (Light / Dark) ---------- */

export function loadThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = localStorage.getItem(LS_THEME_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function applyThemeMode(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem(LS_THEME_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

/* ---------- Generic User-Scoped Subcollection Helpers ---------- */

function readLocalList<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalList<T>(key: string, list: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export interface UserBusinessBundle {
  invoices: PosInvoice[];
  customers: CustomerRecord[];
  inventory: InventoryItem[];
  expenses: ExpenseRecord[];
  printOrders: PrintScanOrder[];
  dailyLedger: DailyLedgerEntry[];
  dueLedger: DueLedgerEntry[];
}

export async function loadUserBusinessBundle(uid: string): Promise<UserBusinessBundle> {
  const keys = userBusinessKeys(uid);
  const localBundle: UserBusinessBundle = {
    invoices: readLocalList<PosInvoice>(keys.INVOICES, []),
    customers: readLocalList<CustomerRecord>(keys.CUSTOMERS, []),
    inventory: readLocalList<InventoryItem>(keys.INVENTORY, []),
    expenses: readLocalList<ExpenseRecord>(keys.EXPENSES, []),
    printOrders: readLocalList<PrintScanOrder>(keys.PRINT_ORDERS, []),
    dailyLedger: readLocalList<DailyLedgerEntry>(keys.DAILY_LEDGER, []),
    dueLedger: readLocalList<DueLedgerEntry>(keys.DUE_LEDGER, []),
  };

  if (!canUseFirebaseForUser(uid)) {
    return localBundle;
  }

  try {
    const [invSnap, custSnap, stockSnap, expSnap, ordSnap, ledgerSnap, dueSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'invoices'), orderBy('updatedAt', 'desc'), limit(150))).catch(() => null),
      getDocs(query(collection(db, 'users', uid, 'customers'), orderBy('updatedAt', 'desc'), limit(150))).catch(() => null),
      getDocs(query(collection(db, 'users', uid, 'inventory'), orderBy('updatedAt', 'desc'), limit(150))).catch(() => null),
      getDocs(query(collection(db, 'users', uid, 'expenses'), orderBy('createdAt', 'desc'), limit(150))).catch(() => null),
      getDocs(query(collection(db, 'users', uid, 'printOrders'), orderBy('updatedAt', 'desc'), limit(150))).catch(() => null),
      getDocs(query(collection(db, 'users', uid, 'dailyLedger'), orderBy('date', 'desc'), limit(365))).catch(() => null),
      getDocs(query(collection(db, 'users', uid, 'dueLedger'), orderBy('updatedAt', 'desc'), limit(300))).catch(() => null),
    ]);

    const invoices = invSnap
      ? invSnap.docs.map((d) => {
          const data = d.data();
          return { ...(data as PosInvoice), id: d.id, createdAt: toIso(data.createdAt), updatedAt: toIso(data.updatedAt) };
        })
      : localBundle.invoices;

    const customers = custSnap
      ? mergeCustomersPreservingLocalPhotos(
          custSnap.docs.map((d) => {
            const data = d.data();
            return {
              ...(data as CustomerRecord),
              id: d.id,
              createdAt: toIso(data.createdAt),
              updatedAt: toIso(data.updatedAt),
            };
          }),
          localBundle.customers
        )
      : localBundle.customers;

    const inventory = stockSnap
      ? stockSnap.docs.map((d) => {
          const data = d.data();
          return { ...(data as InventoryItem), id: d.id, createdAt: toIso(data.createdAt), updatedAt: toIso(data.updatedAt) };
        })
      : localBundle.inventory;

    const expenses = expSnap
      ? expSnap.docs.map((d) => {
          const data = d.data();
          return { ...(data as ExpenseRecord), id: d.id, createdAt: toIso(data.createdAt) };
        })
      : localBundle.expenses;

    const printOrders = ordSnap
      ? ordSnap.docs.map((d) => {
          const data = d.data();
          return { ...(data as PrintScanOrder), id: d.id, createdAt: toIso(data.createdAt), updatedAt: toIso(data.updatedAt) };
        })
      : localBundle.printOrders;

    const dailyLedger = ledgerSnap
      ? ledgerSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as DailyLedgerEntry),
            id: d.id,
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        })
      : localBundle.dailyLedger;

    const dueLedger = dueSnap
      ? dueSnap.docs.map((d) => {
          const data = d.data();
          return {
            ...(data as DueLedgerEntry),
            id: d.id,
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        })
      : localBundle.dueLedger;

    if (invSnap) writeLocalList(keys.INVOICES, invoices);
    if (custSnap) writeLocalList(keys.CUSTOMERS, customers);
    if (stockSnap) writeLocalList(keys.INVENTORY, inventory);
    if (expSnap) writeLocalList(keys.EXPENSES, expenses);
    if (ordSnap) writeLocalList(keys.PRINT_ORDERS, printOrders);
    if (ledgerSnap) writeLocalList(keys.DAILY_LEDGER, dailyLedger);
    if (dueSnap) writeLocalList(keys.DUE_LEDGER, dueLedger);

    return { invoices, customers, inventory, expenses, printOrders, dailyLedger, dueLedger };
  } catch {
    return localBundle;
  }
}

export async function savePosInvoiceForUser(uid: string, invoice: PosInvoice): Promise<void> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<PosInvoice>(keys.INVOICES, []);
  const cleanId = sanitizeBusinessId(invoice.id, 'inv');
  const nextRecord: PosInvoice = {
    ...invoice,
    id: cleanId,
    ownerId: uid,
    customerName: invoice.customerName.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NAME_MAX),
    customerPhone: invoice.customerPhone.trim().slice(0, BUSINESS_SCHEMA_LIMITS.PHONE_MAX),
    customerAddress: invoice.customerAddress.trim().slice(0, BUSINESS_SCHEMA_LIMITS.ADDRESS_MAX),
    note: invoice.note.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NOTE_MAX),
    items: invoice.items.slice(0, BUSINESS_SCHEMA_LIMITS.ITEMS_MAX),
    updatedAt: new Date().toISOString(),
  };

  const idx = current.findIndex((i) => i.id === cleanId);
  const nextList = idx !== -1 ? current.map((i, k) => (k === idx ? nextRecord : i)) : [nextRecord, ...current];
  writeLocalList(keys.INVOICES, nextList);

  if (!canUseFirebaseForUser(uid)) return;
  const path = `users/${uid}/invoices/${cleanId}`;
  const ref = doc(db, 'users', uid, 'invoices', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { createdAt: _omitCreated, id: _omitId, ownerId: _omitOwner, ...mutableFields } = nextRecord;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...nextRecord,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePosInvoiceForUser(uid: string, invoiceId: string): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.INVOICES,
    readLocalList<PosInvoice>(keys.INVOICES, []).filter((i) => i.id !== invoiceId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'invoices', invoiceId));
  } catch {
    // ignore background delete failures when offline
  }
}

export async function saveCustomerForUser(
  uid: string,
  customer: CustomerRecord
): Promise<SaveCustomerResult> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<CustomerRecord>(keys.CUSTOMERS, []);
  const cleanId = sanitizeBusinessId(customer.id, 'cust');
  const cleanPhoto = sanitizeCustomerPhotoDataUrl(customer.photoDataUrl);
  const nextRecord: CustomerRecord = {
    ...customer,
    id: cleanId,
    ownerId: uid,
    name: customer.name.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NAME_MAX),
    shopOrOrg: customer.shopOrOrg.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NAME_MAX),
    mobile: customer.mobile.trim().slice(0, BUSINESS_SCHEMA_LIMITS.PHONE_MAX),
    email: customer.email.trim().slice(0, BUSINESS_SCHEMA_LIMITS.EMAIL_MAX),
    address: customer.address.trim().slice(0, BUSINESS_SCHEMA_LIMITS.ADDRESS_MAX),
    notes: customer.notes.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NOTE_MAX),
    photoDataUrl: cleanPhoto,
    updatedAt: new Date().toISOString(),
  };

  const idx = current.findIndex((c) => c.id === cleanId);
  const nextList = idx !== -1 ? current.map((c, k) => (k === idx ? nextRecord : c)) : [nextRecord, ...current];
  writeLocalList(keys.CUSTOMERS, nextList);

  if (!canUseFirebaseForUser(uid)) return {};
  const path = `users/${uid}/customers/${cleanId}`;
  const ref = doc(db, 'users', uid, 'customers', cleanId);
  let exists = false;
  let existingHasPhoto = false;
  try {
    const existingSnap = await getDoc(ref);
    exists = existingSnap.exists();
    existingHasPhoto = exists && Object.prototype.hasOwnProperty.call(existingSnap.data() || {}, 'photoDataUrl');
    if (exists) {
      const {
        createdAt: _omitCreated,
        id: _omitId,
        ownerId: _omitOwner,
        photoDataUrl: _omitPhoto,
        ...mutableFields
      } = nextRecord;
      const shouldSendPhoto = Boolean(cleanPhoto) || existingHasPhoto;
      await updateDoc(ref, {
        ...mutableFields,
        ...(shouldSendPhoto ? { photoDataUrl: cleanPhoto } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { photoDataUrl: _omitPhoto, ...baseFields } = nextRecord;
      await setDoc(ref, {
        ...baseFields,
        ...(cleanPhoto ? { photoDataUrl: cleanPhoto } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {};
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    const sentPhotoField = Boolean(cleanPhoto) || (exists && existingHasPhoto);
    if (sentPhotoField && isFirestorePermissionDeniedMessage(errMsg)) {
      // Live Firestore rules may not yet include the optional photoDataUrl field.
      // Save core customer fields to Firestore while retaining the photo in localStorage.
      try {
        if (exists) {
          const {
            createdAt: _omitCreated,
            id: _omitId,
            ownerId: _omitOwner,
            photoDataUrl: _omitPhoto,
            ...mutableFields
          } = nextRecord;
          await updateDoc(ref, {
            ...mutableFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          const { photoDataUrl: _omitPhoto, ...baseFields } = nextRecord;
          await setDoc(ref, {
            ...baseFields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return { localOnlyPhoto: true };
      } catch (retryErr) {
        handleFirestoreError(retryErr, OperationType.WRITE, path);
      }
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCustomerForUser(uid: string, customerId: string): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.CUSTOMERS,
    readLocalList<CustomerRecord>(keys.CUSTOMERS, []).filter((c) => c.id !== customerId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customers', customerId));
  } catch {
    // ignore
  }
}

export async function saveInventoryItemForUser(uid: string, item: InventoryItem): Promise<void> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<InventoryItem>(keys.INVENTORY, []);
  const cleanId = sanitizeBusinessId(item.id, 'stk');
  const nextRecord: InventoryItem = {
    ...item,
    id: cleanId,
    ownerId: uid,
    sku: item.sku.trim().slice(0, BUSINESS_SCHEMA_LIMITS.SKU_MAX),
    name: item.name.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NAME_MAX),
    unit: item.unit.trim().slice(0, 30) || 'পিস',
    transactions: (item.transactions || []).slice(0, BUSINESS_SCHEMA_LIMITS.TX_MAX),
    updatedAt: new Date().toISOString(),
  };
  const idx = current.findIndex((i) => i.id === cleanId);
  const nextList = idx !== -1 ? current.map((i, k) => (k === idx ? nextRecord : i)) : [nextRecord, ...current];
  writeLocalList(keys.INVENTORY, nextList);

  if (!canUseFirebaseForUser(uid)) return;
  const path = `users/${uid}/inventory/${cleanId}`;
  const ref = doc(db, 'users', uid, 'inventory', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { createdAt: _omitCreated, id: _omitId, ownerId: _omitOwner, ...mutableFields } = nextRecord;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...nextRecord,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteInventoryItemForUser(uid: string, itemId: string): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.INVENTORY,
    readLocalList<InventoryItem>(keys.INVENTORY, []).filter((i) => i.id !== itemId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'inventory', itemId));
  } catch {
    // ignore
  }
}

export async function saveExpenseForUser(uid: string, expense: ExpenseRecord): Promise<void> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<ExpenseRecord>(keys.EXPENSES, []);
  const cleanId = sanitizeBusinessId(expense.id, 'exp');
  const nextRecord: ExpenseRecord = {
    ...expense,
    id: cleanId,
    ownerId: uid,
    title: expense.title.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NAME_MAX),
    note: expense.note.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NOTE_MAX),
  };
  const idx = current.findIndex((e) => e.id === cleanId);
  const nextList = idx !== -1 ? current.map((e, k) => (k === idx ? nextRecord : e)) : [nextRecord, ...current];
  writeLocalList(keys.EXPENSES, nextList);

  if (!canUseFirebaseForUser(uid)) return;
  const path = `users/${uid}/expenses/${cleanId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'expenses', cleanId), {
      ...nextRecord,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteExpenseForUser(uid: string, expenseId: string): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.EXPENSES,
    readLocalList<ExpenseRecord>(keys.EXPENSES, []).filter((e) => e.id !== expenseId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch {
    // ignore
  }
}

export async function savePrintOrderForUser(uid: string, order: PrintScanOrder): Promise<void> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<PrintScanOrder>(keys.PRINT_ORDERS, []);
  const cleanId = sanitizeBusinessId(order.id, 'ord');
  const nextRecord: PrintScanOrder = {
    ...order,
    id: cleanId,
    ownerId: uid,
    customerName: order.customerName.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NAME_MAX),
    customerPhone: order.customerPhone.trim().slice(0, BUSINESS_SCHEMA_LIMITS.PHONE_MAX),
    notes: order.notes.trim().slice(0, BUSINESS_SCHEMA_LIMITS.NOTE_MAX),
    updatedAt: new Date().toISOString(),
  };
  const idx = current.findIndex((o) => o.id === cleanId);
  const nextList = idx !== -1 ? current.map((o, k) => (k === idx ? nextRecord : o)) : [nextRecord, ...current];
  writeLocalList(keys.PRINT_ORDERS, nextList);

  if (!canUseFirebaseForUser(uid)) return;
  const path = `users/${uid}/printOrders/${cleanId}`;
  const ref = doc(db, 'users', uid, 'printOrders', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { createdAt: _omitCreated, id: _omitId, ownerId: _omitOwner, ...mutableFields } = nextRecord;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...nextRecord,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deletePrintOrderForUser(uid: string, orderId: string): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.PRINT_ORDERS,
    readLocalList<PrintScanOrder>(keys.PRINT_ORDERS, []).filter((o) => o.id !== orderId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'printOrders', orderId));
  } catch {
    // ignore
  }
}

export async function saveDailyLedgerEntryForUser(
  uid: string,
  entry: DailyLedgerEntry
): Promise<DailyLedgerEntry> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<DailyLedgerEntry>(keys.DAILY_LEDGER, []);
  const cleanId = sanitizeBusinessId(entry.id || buildDailyEntryId(entry.date), 'day');
  const income = sanitizeMoneyAmount(entry.income);
  const expense = sanitizeMoneyAmount(entry.expense);
  const netProfit = Math.round((income - expense) * 100) / 100;
  const nowIso = new Date().toISOString();

  const nextRecord: DailyLedgerEntry = {
    id: cleanId,
    ownerId: uid,
    date: (entry.date || '').slice(0, 10),
    income,
    expense,
    netProfit,
    note: (entry.note || '').trim().slice(0, 300),
    createdAt: entry.createdAt || nowIso,
    updatedAt: nowIso,
  };

  writeLocalList(keys.DAILY_LEDGER, upsertDailyLedgerEntry(current, nextRecord));

  if (!canUseFirebaseForUser(uid)) return nextRecord;
  const path = `users/${uid}/dailyLedger/${cleanId}`;
  const ref = doc(db, 'users', uid, 'dailyLedger', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        date: nextRecord.date,
        income: nextRecord.income,
        expense: nextRecord.expense,
        netProfit: nextRecord.netProfit,
        note: nextRecord.note,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: nextRecord.id,
        ownerId: nextRecord.ownerId,
        date: nextRecord.date,
        income: nextRecord.income,
        expense: nextRecord.expense,
        netProfit: nextRecord.netProfit,
        note: nextRecord.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return nextRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDailyLedgerEntryForUser(
  uid: string,
  entryId: string
): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.DAILY_LEDGER,
    readLocalList<DailyLedgerEntry>(keys.DAILY_LEDGER, []).filter((e) => e.id !== entryId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dailyLedger', entryId));
  } catch {
    // ignore background delete failures when offline
  }
}

export async function saveDueLedgerEntryForUser(
  uid: string,
  entry: DueLedgerEntry
): Promise<DueLedgerEntry> {
  const keys = userBusinessKeys(uid);
  const current = readLocalList<DueLedgerEntry>(keys.DUE_LEDGER, []);
  const cleanId = sanitizeBusinessId(entry.id, 'due');
  const totalAmount = sanitizeDueAmount(entry.totalAmount);
  const paidAmount = Math.min(totalAmount, sanitizeDueAmount(entry.paidAmount));
  const remainingDue = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
  const status = computeDueStatus(totalAmount, paidAmount);
  const nowIso = new Date().toISOString();

  const nextRecord: DueLedgerEntry = {
    id: cleanId,
    ownerId: uid,
    date: (entry.date || '').slice(0, 10),
    customerName: (entry.customerName || '').trim().slice(0, 120),
    customerPhone: (entry.customerPhone || '').trim().slice(0, 25),
    description: (entry.description || '').trim().slice(0, 300),
    totalAmount,
    paidAmount,
    remainingDue,
    status,
    payments: Array.isArray(entry.payments) ? entry.payments.slice(0, 100) : [],
    createdAt: entry.createdAt || nowIso,
    updatedAt: nowIso,
  };

  writeLocalList(keys.DUE_LEDGER, upsertDueLedgerEntry(current, nextRecord));

  if (!canUseFirebaseForUser(uid)) return nextRecord;
  const path = `users/${uid}/dueLedger/${cleanId}`;
  const ref = doc(db, 'users', uid, 'dueLedger', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        date: nextRecord.date,
        customerName: nextRecord.customerName,
        customerPhone: nextRecord.customerPhone,
        description: nextRecord.description,
        totalAmount: nextRecord.totalAmount,
        paidAmount: nextRecord.paidAmount,
        remainingDue: nextRecord.remainingDue,
        status: nextRecord.status,
        payments: nextRecord.payments,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...nextRecord,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return nextRecord;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDueLedgerEntryForUser(
  uid: string,
  entryId: string
): Promise<void> {
  const keys = userBusinessKeys(uid);
  writeLocalList(
    keys.DUE_LEDGER,
    readLocalList<DueLedgerEntry>(keys.DUE_LEDGER, []).filter((e) => e.id !== entryId)
  );
  if (!canUseFirebaseForUser(uid)) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'dueLedger', entryId));
  } catch {
    // ignore background delete failures when offline
  }
}

/* ---------- Admin Staff, Activity Logs & System Settings ---------- */

export async function listStaffMembersForAdmin(): Promise<StaffMemberRecord[]> {
  const local = readLocalList<StaffMemberRecord>(LS_STAFF_KEY, createSeedStaffMembers());
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return local;
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'staff'), orderBy('updatedAt', 'desc'), limit(100))
    );
    if (snap.empty) return local;
    const list = snap.docs.map((d) => ({
      ...(d.data() as StaffMemberRecord),
      id: d.id,
      createdAt: toIso(d.data().createdAt),
      updatedAt: toIso(d.data().updatedAt),
    }));
    writeLocalList(LS_STAFF_KEY, list);
    return list;
  } catch {
    return local;
  }
}

export async function saveStaffMemberForAdmin(member: StaffMemberRecord): Promise<void> {
  const cleanId = sanitizeBusinessId(member.id, 'staff');
  const nextMember: StaffMemberRecord = {
    ...member,
    id: cleanId,
    name: member.name.trim().slice(0, 100),
    email: member.email.trim().toLowerCase().slice(0, 150),
    mobile: member.mobile.trim().slice(0, 25),
    updatedAt: new Date().toISOString(),
  };
  const current = readLocalList<StaffMemberRecord>(LS_STAFF_KEY, createSeedStaffMembers());
  const idx = current.findIndex((s) => s.id === cleanId);
  const nextList = idx !== -1 ? current.map((s, k) => (k === idx ? nextMember : s)) : [nextMember, ...current];
  writeLocalList(LS_STAFF_KEY, nextList);

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) return;
  const path = `staff/${cleanId}`;
  const ref = doc(db, 'staff', cleanId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const { createdAt: _omitCreated, id: _omitId, ...mutableFields } = nextMember;
      await updateDoc(ref, {
        ...mutableFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...nextMember,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStaffMemberForAdmin(staffId: string): Promise<void> {
  const current = readLocalList<StaffMemberRecord>(LS_STAFF_KEY, createSeedStaffMembers());
  writeLocalList(
    LS_STAFF_KEY,
    current.filter((s) => s.id !== staffId)
  );
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'staff', staffId));
  } catch {
    // ignore
  }
}

export async function listActivityLogsForAdmin(): Promise<ActivityLogEntry[]> {
  const local = sortActivityLogsRecent(readLocalList<ActivityLogEntry>(LS_ACTIVITY_KEY, []));
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return local;
  }
  try {
    const snap = await getDocs(
      query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(150))
    );
    const list = snap.docs.map((d) => ({
      ...(d.data() as ActivityLogEntry),
      id: d.id,
      createdAt: toIso(d.data().createdAt),
    }));
    const sorted = sortActivityLogsRecent(list);
    writeLocalList(LS_ACTIVITY_KEY, sorted);
    return sorted;
  } catch {
    return local;
  }
}

export async function recordActivityLog(
  entry: Omit<ActivityLogEntry, 'id' | 'createdAt'>
): Promise<void> {
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();
  const full: ActivityLogEntry = {
    id,
    actorUid: sanitizeBusinessId(entry.actorUid || 'system', 'actor'),
    actorName: (entry.actorName || 'System').slice(0, 100),
    actorRole: (entry.actorRole || 'user').slice(0, 40),
    action: (entry.action || 'Action').slice(0, 100),
    target: (entry.target || '').slice(0, 120),
    details: (entry.details || '').slice(0, 300),
    createdAt: nowIso,
  };

  const current = readLocalList<ActivityLogEntry>(LS_ACTIVITY_KEY, []);
  writeLocalList(LS_ACTIVITY_KEY, sortActivityLogsRecent([full, ...current]).slice(0, 200));

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) return;
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      ...full,
      actorUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch {
    // non-fatal audit log write
  }
}

export async function fetchSystemSettings(): Promise<SystemSettingsConfig> {
  let local = createDefaultSystemSettings();
  try {
    const raw = localStorage.getItem(LS_SYSTEM_SETTINGS_KEY);
    if (raw) local = { ...local, ...JSON.parse(raw), id: 'system' };
  } catch {
    // ignore
  }
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return local;
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'system'));
    if (!snap.exists()) return local;
    const merged: SystemSettingsConfig = {
      ...local,
      ...(snap.data() as Partial<SystemSettingsConfig>),
      id: 'system',
      updatedAt: toIso(snap.data().updatedAt),
    };
    localStorage.setItem(LS_SYSTEM_SETTINGS_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return local;
  }
}

export async function saveSystemSettingsForAdmin(
  settings: Omit<SystemSettingsConfig, 'updatedAt'>
): Promise<SystemSettingsConfig> {
  const next: SystemSettingsConfig = {
    ...createDefaultSystemSettings(),
    ...settings,
    id: 'system',
    platformName: (settings.platformName || 'Hemal Online Service').trim().slice(0, 100),
    currencySymbol: (settings.currencySymbol || '৳').trim().slice(0, 8),
    defaultTaxPercent: Math.min(100, Math.max(0, Number(settings.defaultTaxPercent) || 0)),
    invoicePrefix: (settings.invoicePrefix || 'INV').trim().slice(0, 12) || 'INV',
    defaultLowStockAlert: Math.max(0, Math.round(Number(settings.defaultLowStockAlert) || 0)),
    enableDarkModeToggle: Boolean(settings.enableDarkModeToggle),
    maintenanceBanner: (settings.maintenanceBanner || '').trim().slice(0, 250),
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(LS_SYSTEM_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return next;
  }
  const path = 'settings/system';
  try {
    await setDoc(doc(db, 'settings', 'system'), {
      ...next,
      updatedAt: serverTimestamp(),
    });
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function loadLocalFeatureVisibility(): FeatureVisibilityConfig {
  const def = createDefaultFeatureVisibility();
  try {
    const raw = localStorage.getItem(FEATURE_VISIBILITY_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<FeatureVisibilityConfig>;
    return {
      id: 'featureVisibility',
      hiddenWorkspaces: normalizeHiddenWorkspaces(parsed.hiddenWorkspaces),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return def;
  }
}

function cacheAndBroadcastFeatureVisibility(config: FeatureVisibilityConfig): void {
  try {
    localStorage.setItem(FEATURE_VISIBILITY_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FEATURE_VISIBILITY_EVENT, { detail: config }));
  }
}

export async function fetchFeatureVisibility(): Promise<FeatureVisibilityConfig> {
  const local = loadLocalFeatureVisibility();
  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return local;
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'featureVisibility'));
    if (!snap.exists()) return local;
    const data = snap.data();
    const merged: FeatureVisibilityConfig = {
      id: 'featureVisibility',
      hiddenWorkspaces: normalizeHiddenWorkspaces(data.hiddenWorkspaces),
      updatedAt: toIso(data.updatedAt),
    };
    try {
      localStorage.setItem(FEATURE_VISIBILITY_STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
    return merged;
  } catch {
    return local;
  }
}

export function subscribeFeatureVisibility(
  onUpdate: (config: FeatureVisibilityConfig) => void
): () => void {
  onUpdate(loadLocalFeatureVisibility());

  const handleLocalEvent = (e: Event) => {
    const detail = (e as CustomEvent<FeatureVisibilityConfig>).detail;
    if (detail) {
      onUpdate({
        id: 'featureVisibility',
        hiddenWorkspaces: normalizeHiddenWorkspaces(detail.hiddenWorkspaces),
        updatedAt: detail.updatedAt,
      });
    } else {
      onUpdate(loadLocalFeatureVisibility());
    }
  };

  const handleStorageEvent = (e: StorageEvent) => {
    if (e.key === FEATURE_VISIBILITY_STORAGE_KEY) {
      onUpdate(loadLocalFeatureVisibility());
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(FEATURE_VISIBILITY_EVENT, handleLocalEvent);
    window.addEventListener('storage', handleStorageEvent);
  }

  let unsubFirestore: (() => void) | null = null;
  if (IS_FIREBASE_CONFIGURED && auth.currentUser) {
    try {
      unsubFirestore = onSnapshot(
        doc(db, 'settings', 'featureVisibility'),
        (snap) => {
          if (!snap.exists()) {
            onUpdate(loadLocalFeatureVisibility());
            return;
          }
          const data = snap.data();
          const next: FeatureVisibilityConfig = {
            id: 'featureVisibility',
            hiddenWorkspaces: normalizeHiddenWorkspaces(data.hiddenWorkspaces),
            updatedAt: toIso(data.updatedAt),
          };
          try {
            localStorage.setItem(FEATURE_VISIBILITY_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          onUpdate(next);
        },
        () => {
          onUpdate(loadLocalFeatureVisibility());
        }
      );
    } catch {
      // fallback to local only
    }
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(FEATURE_VISIBILITY_EVENT, handleLocalEvent);
      window.removeEventListener('storage', handleStorageEvent);
    }
    if (unsubFirestore) unsubFirestore();
  };
}

export async function saveFeatureVisibilityForAdmin(
  hiddenWorkspaces: readonly ActiveWorkspace[]
): Promise<FeatureVisibilityConfig> {
  const next: FeatureVisibilityConfig = {
    id: 'featureVisibility',
    hiddenWorkspaces: normalizeHiddenWorkspaces(hiddenWorkspaces),
    updatedAt: new Date().toISOString(),
  };

  cacheAndBroadcastFeatureVisibility(next);

  if (!IS_FIREBASE_CONFIGURED || !auth.currentUser) {
    return next;
  }

  const path = 'settings/featureVisibility';
  try {
    await setDoc(doc(db, 'settings', 'featureVisibility'), {
      id: 'featureVisibility',
      hiddenWorkspaces: next.hiddenWorkspaces,
      updatedAt: serverTimestamp(),
    });
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
