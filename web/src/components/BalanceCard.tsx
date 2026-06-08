'use client';

import { useEffect, useState } from 'react';
import { fetchBalances, type Balances } from '@/lib/balances';

export default function BalanceCard({
  publicKey,
  refreshKey,
}: {
  publicKey: string;
  refreshKey: number;
}) {
  const requestKey = `${publicKey}:${refreshKey}`;
  const [result, setResult] = useState<{
    requestKey: string;
    balances: Balances | null;
    failed: boolean;
  }>({
    requestKey: '',
    balances: null,
    failed: false,
  });
  const loading = result.requestKey !== requestKey;

  useEffect(() => {
    let active = true;

    fetchBalances(publicKey)
      .then((balances) => {
        if (!active) return;
        setResult({ requestKey, balances, failed: false });
      })
      .catch(() => {
        if (!active) return;
        setResult({ requestKey, balances: null, failed: true });
      });

    return () => {
      active = false;
    };
  }, [publicKey, requestKey]);

  if (loading) {
    return (
      <div className="mt-4 grid animate-pulse grid-cols-2 gap-3">
        <div className="h-20 rounded-lg bg-slate-800" />
        <div className="h-20 rounded-lg bg-slate-800" />
      </div>
    );
  }

  if (result.failed) {
    return <p className="mt-4 text-sm text-red-300">Failed to load balances.</p>;
  }

  const balances = result.balances;

  if (balances && !balances.funded) {
    return (
      <p className="mt-4 rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-200">
        This account is not funded yet. Use Friendbot in Wallet Tools.
      </p>
    );
  }

  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-500">XLM</p>
        <p className="mt-1 text-2xl font-bold text-white">{balances?.xlm ?? '0.00'}</p>
      </div>
      <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
        <p className="text-xs uppercase tracking-wide text-slate-500">USDC</p>
        <p className="mt-1 text-2xl font-bold text-white">{balances?.usdc ?? '0.00'}</p>
      </div>
    </div>
  );
}
