export type AllowancePeriod = 'weekly' | 'monthly';

export type ExpenseCategory =
  | 'Food'
  | 'Transportation'
  | 'School'
  | 'Bills'
  | 'Entertainment'
  | 'Miscellaneous';

export type TransactionType =
  | 'allowance_setup'
  | 'expense_added'
  | 'expense_deleted'
  | 'savings_added'
  | 'vault_goal_updated';

export interface AllowanceSetup {
  amount: number;
  period: AllowancePeriod;
  savingsTargetPct: number;
  updatedAt: string;
}

export interface Expense {
  id: string;
  amount: number;
  category: ExpenseCategory;
  note: string;
  date: string;
  createdAt: string;
}

export interface VaultGoal {
  name: string;
  targetAmount: number;
  savedAmount: number;
  updatedAt: string;
}

export interface VaultTransaction {
  id: string;
  type: TransactionType;
  amount?: number;
  category?: ExpenseCategory;
  goal?: string;
  createdAt: string;
  description: string;
}

export interface StudentVaultData {
  allowance: AllowanceSetup | null;
  expenses: Expense[];
  vault: VaultGoal;
  transactions: VaultTransaction[];
}

export interface VaultStats {
  allowanceBudget: number;
  totalExpenses: number;
  totalSaved: number;
  currentBalance: number;
  remainingSpendable: number;
  vaultProgressPct: number;
  remainingToTarget: number;
  suggestedSavings: number;
  budgetHealth: {
    label: string;
    tone: 'gray' | 'success' | 'warning' | 'failure' | 'info';
    detail: string;
  };
}

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Transportation',
  'School',
  'Bills',
  'Entertainment',
  'Miscellaneous',
];

const STORAGE_KEY = 'student-allowance-vault:v0.1';
const TRANSACTION_LIMIT = 75;

export const defaultVaultData: StudentVaultData = {
  allowance: null,
  expenses: [],
  vault: {
    name: 'Student vault',
    targetAmount: 0,
    savedAmount: 0,
    updatedAt: '',
  },
  transactions: [],
};

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 2,
  }).format(value);
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function calculateVaultStats(data: StudentVaultData): VaultStats {
  const allowanceBudget = data.allowance?.amount ?? 0;
  const totalExpenses = data.expenses.reduce((sum, item) => sum + item.amount, 0);
  const totalSaved = data.vault.savedAmount;
  const currentBalance = allowanceBudget - totalExpenses - totalSaved;
  const remainingSpendable = Math.max(0, currentBalance);
  const remainingToTarget =
    data.vault.targetAmount > 0
      ? Math.max(0, data.vault.targetAmount - totalSaved)
      : 0;
  const vaultProgressPct =
    data.vault.targetAmount > 0
      ? Math.min(100, Math.round((totalSaved / data.vault.targetAmount) * 100))
      : 0;
  const suggestedSavings = data.allowance
    ? (allowanceBudget * data.allowance.savingsTargetPct) / 100
    : 0;

  return {
    allowanceBudget,
    totalExpenses,
    totalSaved,
    currentBalance,
    remainingSpendable,
    vaultProgressPct,
    remainingToTarget,
    suggestedSavings,
    budgetHealth: getBudgetHealth(allowanceBudget, currentBalance),
  };
}

export function createTransaction(
  type: TransactionType,
  description: string,
  details: Pick<VaultTransaction, 'amount' | 'category' | 'goal'> = {},
): VaultTransaction {
  return {
    id: makeId('txn'),
    type,
    createdAt: new Date().toISOString(),
    description,
    ...details,
  };
}

export function withTransaction(
  data: StudentVaultData,
  transaction: VaultTransaction,
): StudentVaultData {
  return {
    ...data,
    transactions: [transaction, ...data.transactions].slice(0, TRANSACTION_LIMIT),
  };
}

export function loadVaultData(): StudentVaultData {
  if (typeof window === 'undefined') return defaultVaultData;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultVaultData;
    return normalizeVaultData(JSON.parse(raw));
  } catch {
    return defaultVaultData;
  }
}

export function saveVaultData(data: StudentVaultData): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getBudgetHealth(allowanceBudget: number, currentBalance: number) {
  if (!allowanceBudget) {
    return {
      label: 'Setup needed',
      tone: 'gray' as const,
      detail: 'Set an allowance to activate budget health.',
    };
  }
  if (currentBalance < 0) {
    return {
      label: 'Over budget',
      tone: 'failure' as const,
      detail: 'Expenses and vault allocations exceed this allowance.',
    };
  }
  const ratio = currentBalance / allowanceBudget;
  if (ratio >= 0.5) {
    return {
      label: 'Healthy',
      tone: 'success' as const,
      detail: 'Plenty of spendable allowance remains.',
    };
  }
  if (ratio >= 0.2) {
    return {
      label: 'Watch',
      tone: 'warning' as const,
      detail: 'Spending is still controlled, but the buffer is getting thinner.',
    };
  }
  return {
    label: 'Tight',
    tone: 'info' as const,
    detail: 'Spend carefully until the next allowance period.',
  };
}

function normalizeVaultData(value: unknown): StudentVaultData {
  if (!isRecord(value)) return defaultVaultData;

  return {
    allowance: normalizeAllowance(value.allowance),
    expenses: Array.isArray(value.expenses)
      ? value.expenses.map(normalizeExpense).filter(isExpense)
      : [],
    vault: normalizeVault(value.vault),
    transactions: Array.isArray(value.transactions)
      ? value.transactions
          .map(normalizeTransaction)
          .filter(isVaultTransaction)
          .slice(0, TRANSACTION_LIMIT)
      : [],
  };
}

function normalizeAllowance(value: unknown): AllowanceSetup | null {
  if (!isRecord(value)) return null;
  const amount = positiveNumber(value.amount);
  const period = value.period === 'monthly' ? 'monthly' : 'weekly';
  const savingsTargetPct = clamp(percentNumber(value.savingsTargetPct), 0, 100);
  if (amount <= 0) return null;
  return {
    amount,
    period,
    savingsTargetPct,
    updatedAt: stringOrNow(value.updatedAt),
  };
}

function normalizeExpense(value: unknown): Expense | null {
  if (!isRecord(value)) return null;
  const amount = positiveNumber(value.amount);
  if (amount <= 0 || !isExpenseCategory(value.category)) return null;
  return {
    id: typeof value.id === 'string' ? value.id : makeId('expense'),
    amount,
    category: value.category,
    note: typeof value.note === 'string' ? value.note : '',
    date: typeof value.date === 'string' && value.date ? value.date : today(),
    createdAt: stringOrNow(value.createdAt),
  };
}

function normalizeVault(value: unknown): VaultGoal {
  if (!isRecord(value)) return defaultVaultData.vault;
  return {
    name: typeof value.name === 'string' && value.name.trim() ? value.name : 'Student vault',
    targetAmount: Math.max(0, Number(value.targetAmount) || 0),
    savedAmount: Math.max(0, Number(value.savedAmount) || 0),
    updatedAt: stringOrNow(value.updatedAt),
  };
}

function normalizeTransaction(value: unknown): VaultTransaction | null {
  if (!isRecord(value)) return null;
  if (!isTransactionType(value.type) || typeof value.description !== 'string') {
    return null;
  }
  return {
    id: typeof value.id === 'string' ? value.id : makeId('txn'),
    type: value.type,
    amount: Number.isFinite(Number(value.amount)) ? Number(value.amount) : undefined,
    category: isExpenseCategory(value.category) ? value.category : undefined,
    goal: typeof value.goal === 'string' ? value.goal : undefined,
    createdAt: stringOrNow(value.createdAt),
    description: value.description,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return typeof value === 'string' && EXPENSE_CATEGORIES.includes(value as ExpenseCategory);
}

function isExpense(value: Expense | null): value is Expense {
  return value !== null;
}

function isVaultTransaction(
  value: VaultTransaction | null,
): value is VaultTransaction {
  return value !== null;
}

function isTransactionType(value: unknown): value is TransactionType {
  return (
    value === 'allowance_setup' ||
    value === 'expense_added' ||
    value === 'expense_deleted' ||
    value === 'savings_added' ||
    value === 'vault_goal_updated'
  );
}

function positiveNumber(value: unknown): number {
  const next = Number(value);
  return Number.isFinite(next) && next > 0 ? next : 0;
}

function percentNumber(value: unknown): number {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function stringOrNow(value: unknown): string {
  return typeof value === 'string' && value ? value : new Date().toISOString();
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}
