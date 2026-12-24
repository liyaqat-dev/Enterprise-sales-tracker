import {
  addDoc, collection, doc, getDocs, onSnapshot, updateDoc, writeBatch,
  type Firestore
} from 'firebase/firestore';

export type FinancialYear = '2026' | '2027' | '2028' | '2029' | '2030';
export interface Staff { id: string; name: string; archived?: boolean }
export interface Product { id: string; name: string; rate: number; archived?: boolean }
export interface Transaction {
  id: string; staff_id: string; product_id: string;
  quantity: number; rate: number; total: number;
  timestamp: string; created_at: string; archived?: boolean;
}
export interface DisbursementLine { product_id: string; quantity: number; rate: number }

export function transactionCollection(year: FinancialYear): string {
  if (!['2026', '2027', '2028', '2029', '2030'].includes(year)) {
    throw new Error('Unsupported financial year');
  }
  return 'transaction_' + year;
}

export function financialYear(value: string): FinancialYear {
  transactionCollection(value as FinancialYear);
  return value as FinancialYear;
}

export function makeTransaction(
  staffId: string, line: DisbursementLine, timestamp: string, createdAt: string
): Omit<Transaction, 'id'> {
  if (!staffId || !line.product_id || !Number.isFinite(line.quantity) ||
      line.quantity <= 0 || !Number.isFinite(line.rate) || line.rate < 0 ||
      !timestamp || !createdAt || Number.isNaN(Date.parse(createdAt))) {
    throw new Error('Invalid transaction');
  }
  return {
    staff_id: staffId, product_id: line.product_id, quantity: line.quantity,
    rate: line.rate, total: line.rate * line.quantity, timestamp, created_at: createdAt
  };
}

// The caller supplies the Firestore instance. No project settings are stored here.
export function createRepository(db: Firestore) {
  async function read<T>(path: string): Promise<T[]> {
    const snapshot = await getDocs(collection(db, path));
    return snapshot.docs.map(d => ({ ...d.data(), id: d.id }) as T);
  }
  return {
    subscribe(
      year: FinancialYear,
      handlers: {
        staff: (rows: Staff[]) => void;
        products: (rows: Product[]) => void;
        transactions: (rows: Transaction[]) => void;
        error: (error: Error) => void;
      }
    ) {
      function listen<T>(path: string, receive: (rows: T[]) => void) {
        return onSnapshot(collection(db, path), snapshot => {
          receive(snapshot.docs.map(d => ({ ...d.data(), id: d.id }) as T));
        }, handlers.error);
      }
      const stops = [
        listen<Staff>('staff', handlers.staff),
        listen<Product>('products', handlers.products),
        listen<Transaction>(transactionCollection(year), rows => {
          handlers.transactions(rows.filter(row => !row.archived)
            .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')));
        })
      ];
      return () => stops.forEach(stop => stop());
    },
    listStaff: () => read<Staff>('staff'),
    listProducts: () => read<Product>('products'),
    async listTransactions(year: FinancialYear) {
      const rows = await read<Transaction>(transactionCollection(year));
      return rows.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    },
    async addStaff(name: string) {
      if (!name.trim()) throw new Error('Name is required');
      const data = { name: name.trim() };
      const ref = await addDoc(collection(db, 'staff'), data);
      return { id: ref.id, ...data };
    },
    async updateStaff(id: string, name: string) {
      if (!name.trim()) throw new Error('Name is required');
      await updateDoc(doc(db, 'staff', id), { name: name.trim() });
    },
    async addProduct(name: string, rate: number) {
      if (!name.trim() || !Number.isFinite(rate) || rate < 0) throw new Error('Invalid product');
      const data = { name: name.trim(), rate };
      const ref = await addDoc(collection(db, 'products'), data);
      return { id: ref.id, ...data };
    },
    async updateProduct(id: string, name: string, rate: number) {
      if (!name.trim() || !Number.isFinite(rate) || rate < 0) throw new Error('Invalid product');
      await updateDoc(doc(db, 'products', id), { name: name.trim(), rate });
    },
    async archiveStaff(id: string) {
      await updateDoc(doc(db, 'staff', id), { archived: true });
    },
    async archiveProduct(id: string) {
      await updateDoc(doc(db, 'products', id), { archived: true });
    },
    async archiveTransaction(year: FinancialYear, id: string) {
      await updateDoc(doc(db, transactionCollection(year), id), { archived: true });
    },
    async logDisbursement(
      year: FinancialYear, staffId: string, lines: DisbursementLine[],
      timestamp: string, createdAt: string
    ): Promise<Transaction[]> {
      if (!lines.length || lines.length > 500) throw new Error('Expected 1 to 500 lines');
      const path = transactionCollection(year);
      const values = lines.map(line => makeTransaction(staffId, line, timestamp, createdAt));
      const batch = writeBatch(db);
      const rows = values.map(value => {
        const ref = doc(collection(db, path));
        batch.set(ref, value);
        return { id: ref.id, ...value };
      });
      await batch.commit();
      return rows;
    }
  };
}
