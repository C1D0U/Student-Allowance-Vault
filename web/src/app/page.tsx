'use client';

import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Label,
  Progress,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Textarea,
  TextInput,
} from 'flowbite-react';
import {
  Landmark,
  PiggyBank,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  WalletCards,
} from 'lucide-react';
import AddTrustline from '@/components/AddTrustline';
import BalanceCard from '@/components/BalanceCard';
import ConnectWallet from '@/components/ConnectWallet';
import FundAccount from '@/components/FundAccount';
import SavingsGoal from '@/components/SavingsGoal';
import SendPayment from '@/components/SendPayment';
import { useStudentVault } from '@/hooks/useStudentVault';
import { useWallet } from '@/hooks/useWallet';
import {
  EXPENSE_CATEGORIES,
  formatMoney,
  type AllowancePeriod,
  type ExpenseCategory,
  type TransactionType,
} from '@/lib/allowanceVault';
import { CONTRACT_ID, NETWORK_PASSPHRASE } from '@/lib/stellar';

const fieldClass =
  'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:ring-emerald-500';
const panelClass = 'border border-slate-800 bg-slate-900/80 shadow-xl shadow-black/10';

export default function Home() {
  const wallet = useWallet();
  const { publicKey, connecting } = wallet;
  const vault = useStudentVault();
  const { data, stats } = vault;

  const [refreshKey, setRefreshKey] = useState(0);
  const [allowanceAmountDraft, setAllowanceAmountDraft] = useState<string | null>(null);
  const [allowancePeriodDraft, setAllowancePeriodDraft] = useState<AllowancePeriod | null>(
    null,
  );
  const [savingsTargetPctDraft, setSavingsTargetPctDraft] = useState<string | null>(null);
  const [allowanceError, setAllowanceError] = useState('');

  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('Food');
  const [expenseNote, setExpenseNote] = useState('');
  const [expenseDate, setExpenseDate] = useState(today());
  const [expenseError, setExpenseError] = useState('');

  const [goalNameDraft, setGoalNameDraft] = useState<string | null>(null);
  const [targetAmountDraft, setTargetAmountDraft] = useState<string | null>(null);
  const [savingsAmount, setSavingsAmount] = useState('');
  const [vaultError, setVaultError] = useState('');
  const [vaultFeedback, setVaultFeedback] = useState('');

  const allowanceAmount =
    allowanceAmountDraft ?? (data.allowance ? String(data.allowance.amount) : '');
  const allowancePeriod = allowancePeriodDraft ?? data.allowance?.period ?? 'weekly';
  const savingsTargetPct =
    savingsTargetPctDraft ?? (data.allowance ? String(data.allowance.savingsTargetPct) : '');
  const goalName = goalNameDraft ?? data.vault.name;
  const targetAmount =
    targetAmountDraft ?? (data.vault.targetAmount ? String(data.vault.targetAmount) : '');

  const refreshBalances = () => setRefreshKey((value) => value + 1);

  const saveAllowance = () => {
    const amount = Number(allowanceAmount);
    const pct = savingsTargetPct === '' ? 0 : Number(savingsTargetPct);

    if (!Number.isFinite(amount) || amount <= 0) {
      setAllowanceError('Allowance amount must be greater than 0.');
      return;
    }
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      setAllowanceError('Savings target percentage must be between 0 and 100.');
      return;
    }

    vault.saveAllowance({
      amount,
      period: allowancePeriod,
      savingsTargetPct: pct,
    });
    setAllowanceError('');
  };

  const addExpense = () => {
    const amount = Number(expenseAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setExpenseError('Expense amount must be greater than 0.');
      return;
    }
    if (!expenseCategory) {
      setExpenseError('Expense category is required.');
      return;
    }
    if (!expenseDate) {
      setExpenseError('Expense date is required.');
      return;
    }

    vault.addExpense({
      amount,
      category: expenseCategory,
      note: expenseNote,
      date: expenseDate,
    });
    setExpenseAmount('');
    setExpenseNote('');
    setExpenseDate(today());
    setExpenseError('');
  };

  const saveGoal = () => {
    const target = targetAmount === '' ? 0 : Number(targetAmount);
    if (!goalName.trim()) {
      setVaultError('Vault goal name is required.');
      return;
    }
    if (!Number.isFinite(target) || target < 0) {
      setVaultError('Target amount must be greater than 0 if provided.');
      return;
    }

    vault.updateVaultGoal({ name: goalName, targetAmount: target });
    setVaultFeedback('Vault goal saved.');
    setVaultError('');
  };

  const addSavings = () => {
    const amount = Number(savingsAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setVaultError('Savings amount must be greater than 0.');
      return;
    }

    vault.addSavings(amount);
    setSavingsAmount('');
    setVaultFeedback('Savings added to your vault.');
    setVaultError('');
  };

  const overviewCards = [
    {
      label: 'Allowance balance',
      value: formatMoney(stats.currentBalance),
      detail: data.allowance
        ? `${data.allowance.period} budget after expenses and vault savings`
        : 'Set your first allowance to start tracking',
    },
    {
      label: `${data.allowance?.period ?? 'Weekly'} budget`,
      value: formatMoney(stats.allowanceBudget),
      detail: stats.suggestedSavings
        ? `${formatMoney(stats.suggestedSavings)} target savings`
        : 'Optional savings target is not set',
    },
    {
      label: 'Total expenses',
      value: formatMoney(stats.totalExpenses),
      detail: `${data.expenses.length} expense${data.expenses.length === 1 ? '' : 's'} tracked`,
    },
    {
      label: 'Saved in vault',
      value: formatMoney(stats.totalSaved),
      detail: stats.remainingToTarget
        ? `${formatMoney(stats.remainingToTarget)} left to target`
        : 'No target gap remaining',
    },
  ];

  return (
    <main className="min-h-screen bg-[#030712] text-slate-100">
      <div className="pointer-events-none fixed inset-0 opacity-70">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.18),transparent_34%),linear-gradient(135deg,rgba(6,182,212,0.08),transparent_45%)]" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 rounded-lg border border-slate-800 bg-slate-950/70 p-5 shadow-2xl shadow-black/20 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge color="success" className="bg-emerald-500/15 text-emerald-300">
                Testnet ready
              </Badge>
              <Badge color="info" className="bg-cyan-500/15 text-cyan-300">
                Local-first MVP
              </Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-normal text-white sm:text-4xl">
              Student Allowance Vault
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              A private student banking dashboard for allowance planning, expense
              tracking, vault savings, and Stellar testnet readiness.
            </p>
          </div>
          <ConnectWallet {...wallet} />
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {overviewCards.map((item) => (
            <Card key={item.label} className={panelClass}>
              <p className="text-sm font-medium text-slate-400">{item.label}</p>
              <p className="mt-2 text-2xl font-bold text-white">{item.value}</p>
              <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
            </Card>
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <Card className={panelClass}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 text-emerald-300">
                    <ShieldCheck className="h-5 w-5" />
                    <h2 className="text-xl font-semibold text-white">Budget health</h2>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">{stats.budgetHealth.detail}</p>
                </div>
                <Badge color={stats.budgetHealth.tone} className="w-fit">
                  {stats.budgetHealth.label}
                </Badge>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-sm text-slate-400">Remaining spendable</p>
                  <p className="mt-2 text-3xl font-bold text-emerald-300">
                    {formatMoney(stats.remainingSpendable)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
                  <div className="mb-2 flex justify-between text-sm text-slate-400">
                    <span>{data.vault.name}</span>
                    <span>{stats.vaultProgressPct}%</span>
                  </div>
                  <Progress
                    progress={stats.vaultProgressPct}
                    color="green"
                    size="lg"
                    className="[&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:via-teal-500 [&>div]:to-cyan-500"
                  />
                </div>
              </div>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className={panelClass}>
                <div className="mb-4 flex items-center gap-2">
                  <Landmark className="h-5 w-5 text-emerald-300" />
                  <h2 className="text-xl font-semibold text-white">Allowance setup</h2>
                </div>
                <div className="space-y-4">
                  <Field label="Allowance amount">
                    <TextInput
                      type="number"
                      min="0"
                      value={allowanceAmount}
                      onChange={(event) => setAllowanceAmountDraft(event.target.value)}
                      placeholder="2500"
                      className={fieldClass}
                    />
                  </Field>
                  <Field label="Allowance period">
                    <Select
                      value={allowancePeriod}
                      onChange={(event) =>
                        setAllowancePeriodDraft(event.target.value as AllowancePeriod)
                      }
                      className={fieldClass}
                    >
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </Select>
                  </Field>
                  <Field label="Savings target percentage">
                    <TextInput
                      type="number"
                      min="0"
                      max="100"
                      value={savingsTargetPct}
                      onChange={(event) => setSavingsTargetPctDraft(event.target.value)}
                      placeholder="20"
                      className={fieldClass}
                    />
                  </Field>
                  {allowanceError && <Alert color="failure">{allowanceError}</Alert>}
                  <Button
                    color="success"
                    onClick={saveAllowance}
                    className="w-full whitespace-nowrap bg-emerald-500 hover:bg-emerald-600"
                  >
                    Save allowance
                  </Button>
                </div>
              </Card>

              <Card className={panelClass}>
                <div className="mb-4 flex items-center gap-2">
                  <PiggyBank className="h-5 w-5 text-cyan-300" />
                  <h2 className="text-xl font-semibold text-white">Savings vault</h2>
                </div>
                <div className="space-y-4">
                  <Field label="Vault goal name">
                    <TextInput
                      value={goalName}
                      onChange={(event) => setGoalNameDraft(event.target.value)}
                      placeholder="Laptop fund"
                      className={fieldClass}
                    />
                  </Field>
                  <Field label="Target amount">
                    <TextInput
                      type="number"
                      min="0"
                      value={targetAmount}
                      onChange={(event) => setTargetAmountDraft(event.target.value)}
                      placeholder="15000"
                      className={fieldClass}
                    />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <Field label="Savings amount">
                      <TextInput
                        type="number"
                        min="0"
                        value={savingsAmount}
                        onChange={(event) => setSavingsAmount(event.target.value)}
                        placeholder="500"
                        className={fieldClass}
                      />
                    </Field>
                    <div className="flex items-end">
                      <Button
                        color="success"
                        onClick={addSavings}
                        className="w-full whitespace-nowrap bg-emerald-500 hover:bg-emerald-600 sm:w-auto"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add savings
                      </Button>
                    </div>
                  </div>
                  <Button
                    color="light"
                    onClick={saveGoal}
                    className="w-full whitespace-nowrap border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                  >
                    Save vault goal
                  </Button>
                  {vaultError && <Alert color="failure">{vaultError}</Alert>}
                  {vaultFeedback && <Alert color="success">{vaultFeedback}</Alert>}
                </div>
              </Card>
            </div>

            <Card className={panelClass}>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-white">Expense tracking</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Log daily spending and keep the vault balance honest.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 lg:grid-cols-[1fr_180px_160px]">
                <Field label="Amount">
                  <TextInput
                    type="number"
                    min="0"
                    value={expenseAmount}
                    onChange={(event) => setExpenseAmount(event.target.value)}
                    placeholder="120"
                    className={fieldClass}
                  />
                </Field>
                <Field label="Category">
                  <Select
                    value={expenseCategory}
                    onChange={(event) =>
                      setExpenseCategory(event.target.value as ExpenseCategory)
                    }
                    className={fieldClass}
                  >
                    {EXPENSE_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Date">
                  <TextInput
                    type="date"
                    value={expenseDate}
                    onChange={(event) => setExpenseDate(event.target.value)}
                    className={fieldClass}
                  />
                </Field>
              </div>
              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto]">
                <Field label="Optional note">
                  <Textarea
                    rows={2}
                    value={expenseNote}
                    onChange={(event) => setExpenseNote(event.target.value)}
                    placeholder="Lunch after class"
                    className={fieldClass}
                  />
                </Field>
                <div className="flex items-end">
                  <Button
                    color="success"
                    onClick={addExpense}
                    className="w-full whitespace-nowrap bg-emerald-500 hover:bg-emerald-600 lg:w-auto"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add expense
                  </Button>
                </div>
              </div>
              {expenseError && <Alert color="failure" className="mt-4">{expenseError}</Alert>}

              <div className="mt-6 overflow-hidden rounded-lg border border-slate-800">
                <Table hoverable>
                  <TableHead className="bg-slate-950 text-slate-400">
                    <TableHeadCell>Expense</TableHeadCell>
                    <TableHeadCell>Date</TableHeadCell>
                    <TableHeadCell>Amount</TableHeadCell>
                    <TableHeadCell>
                      <span className="sr-only">Delete</span>
                    </TableHeadCell>
                  </TableHead>
                  <TableBody className="divide-y divide-slate-800">
                    {data.expenses.length ? (
                      data.expenses.map((expense) => (
                        <TableRow key={expense.id} className="bg-slate-900 text-slate-200">
                          <TableCell>
                            <div className="font-medium text-white">{expense.category}</div>
                            <div className="text-xs text-slate-500">
                              {expense.note || 'No note'}
                            </div>
                          </TableCell>
                          <TableCell>{formatDate(expense.date)}</TableCell>
                          <TableCell>{formatMoney(expense.amount)}</TableCell>
                          <TableCell>
                            <button
                              type="button"
                              title="Delete expense"
                              onClick={() => vault.deleteExpense(expense.id)}
                              className="rounded-md p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow className="bg-slate-900">
                        <TableCell colSpan={4} className="py-8 text-center text-slate-500">
                          No expenses yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>

          <aside className="space-y-6">
            <Card className={panelClass}>
              <div className="flex items-center gap-2">
                <WalletCards className="h-5 w-5 text-cyan-300" />
                <h2 className="text-xl font-semibold text-white">Stellar wallet</h2>
              </div>
              <p className="mt-2 text-sm text-slate-400">
                Freighter connection is optional for v0.1. Local vault records work
                without a wallet.
              </p>
              <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">Status</span>
                  <Badge color={publicKey ? 'success' : connecting ? 'warning' : 'gray'}>
                    {publicKey ? 'Connected' : connecting ? 'Connecting' : 'Disconnected'}
                  </Badge>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Network</span>
                  <span className="text-right font-mono text-xs text-slate-300">
                    {NETWORK_PASSPHRASE}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-slate-400">Contract</span>
                  <span className="text-right font-mono text-xs text-slate-300">
                    {CONTRACT_ID ? `${CONTRACT_ID.slice(0, 8)}...` : 'Not configured'}
                  </span>
                </div>
              </div>
              {publicKey && (
                <>
                  <BalanceCard publicKey={publicKey} refreshKey={refreshKey} />
                  <Button
                    color="light"
                    onClick={refreshBalances}
                    className="mt-3 w-full whitespace-nowrap border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh balance
                  </Button>
                </>
              )}
            </Card>

            <Card className={panelClass}>
              <h2 className="text-xl font-semibold text-white">Soroban foundation</h2>
              <p className="mt-2 text-sm text-slate-400">
                On-chain vault records can be enabled after a Soroban contract ID is
                configured.
              </p>
              <SavingsGoal publicKey={publicKey} />
            </Card>

            {publicKey && (
              <Card className={panelClass}>
                <details>
                  <summary className="cursor-pointer select-none text-sm font-semibold text-white">
                    Wallet Tools
                  </summary>
                  <div className="mt-4 space-y-4">
                    <FundAccount publicKey={publicKey} onFunded={refreshBalances} />
                    <AddTrustline publicKey={publicKey} onDone={refreshBalances} />
                    <SendPayment publicKey={publicKey} onSent={refreshBalances} />
                  </div>
                </details>
              </Card>
            )}

            <Card className={panelClass}>
              <h2 className="text-xl font-semibold text-white">Transaction history</h2>
              <div className="mt-4 space-y-3">
                {data.transactions.length ? (
                  data.transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <Badge color="info" className="bg-cyan-500/15 text-cyan-300">
                          {transactionLabel(transaction.type)}
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {formatDateTime(transaction.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-200">
                        {transaction.description}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {[transaction.amount ? formatMoney(transaction.amount) : null, transaction.category, transaction.goal]
                          .filter(Boolean)
                          .join(' / ') || 'Local record'}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="rounded-lg border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
                    No transactions yet.
                  </p>
                )}
              </div>
            </Card>
          </aside>
        </section>
      </div>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="mb-2 block text-sm font-medium text-slate-300">
        {label}
      </Label>
      {children}
    </div>
  );
}

function transactionLabel(type: TransactionType): string {
  const labels: Record<TransactionType, string> = {
    allowance_setup: 'Allowance',
    expense_added: 'Expense added',
    expense_deleted: 'Expense deleted',
    savings_added: 'Savings',
    vault_goal_updated: 'Vault goal',
  };
  return labels[type];
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}
