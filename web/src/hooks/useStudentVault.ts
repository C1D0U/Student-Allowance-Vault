'use client';

import { useEffect, useState } from 'react';
import {
  calculateVaultStats,
  createTransaction,
  defaultVaultData,
  loadVaultData,
  saveVaultData,
  withTransaction,
  type AllowancePeriod,
  type ExpenseCategory,
  type StudentVaultData,
} from '@/lib/allowanceVault';

interface AllowanceInput {
  amount: number;
  period: AllowancePeriod;
  savingsTargetPct: number;
}

interface ExpenseInput {
  amount: number;
  category: ExpenseCategory;
  note: string;
  date: string;
}

interface VaultGoalInput {
  name: string;
  targetAmount: number;
}

export function useStudentVault() {
  const [data, setData] = useState<StudentVaultData>(defaultVaultData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setData(loadVaultData());
      setReady(true);
    });
  }, []);

  const updateData = (recipe: (current: StudentVaultData) => StudentVaultData) => {
    setData((current) => {
      const next = recipe(current);
      saveVaultData(next);
      return next;
    });
  };

  const saveAllowance = (input: AllowanceInput) => {
    updateData((current) =>
      withTransaction(
        {
          ...current,
          allowance: {
            amount: input.amount,
            period: input.period,
            savingsTargetPct: input.savingsTargetPct,
            updatedAt: new Date().toISOString(),
          },
        },
        createTransaction(
          'allowance_setup',
          `${input.period === 'weekly' ? 'Weekly' : 'Monthly'} allowance set`,
          { amount: input.amount },
        ),
      ),
    );
  };

  const addExpense = (input: ExpenseInput) => {
    updateData((current) => {
      const expense = {
        id: crypto.randomUUID(),
        amount: input.amount,
        category: input.category,
        note: input.note.trim(),
        date: input.date,
        createdAt: new Date().toISOString(),
      };

      return withTransaction(
        { ...current, expenses: [expense, ...current.expenses] },
        createTransaction('expense_added', `${input.category} expense added`, {
          amount: input.amount,
          category: input.category,
        }),
      );
    });
  };

  const deleteExpense = (expenseId: string) => {
    updateData((current) => {
      const expense = current.expenses.find((item) => item.id === expenseId);
      if (!expense) return current;

      return withTransaction(
        {
          ...current,
          expenses: current.expenses.filter((item) => item.id !== expenseId),
        },
        createTransaction('expense_deleted', `${expense.category} expense deleted`, {
          amount: expense.amount,
          category: expense.category,
        }),
      );
    });
  };

  const updateVaultGoal = (input: VaultGoalInput) => {
    updateData((current) =>
      withTransaction(
        {
          ...current,
          vault: {
            ...current.vault,
            name: input.name.trim() || 'Student vault',
            targetAmount: input.targetAmount,
            updatedAt: new Date().toISOString(),
          },
        },
        createTransaction('vault_goal_updated', 'Vault goal updated', {
          amount: input.targetAmount,
          goal: input.name.trim() || 'Student vault',
        }),
      ),
    );
  };

  const addSavings = (amount: number) => {
    updateData((current) =>
      withTransaction(
        {
          ...current,
          vault: {
            ...current.vault,
            savedAmount: current.vault.savedAmount + amount,
            updatedAt: new Date().toISOString(),
          },
        },
        createTransaction('savings_added', 'Savings added to vault', {
          amount,
          goal: current.vault.name,
        }),
      ),
    );
  };

  return {
    data,
    ready,
    stats: calculateVaultStats(data),
    saveAllowance,
    addExpense,
    deleteExpense,
    updateVaultGoal,
    addSavings,
  };
}
