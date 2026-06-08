'use client';

import { useEffect, useState } from 'react';
import { Alert, Button, Progress, TextInput } from 'flowbite-react';
import { Plus, RefreshCw } from 'lucide-react';
import {
  contractConfigured,
  readSavingsState,
  buildContributeXDR,
  type SavingsState,
} from '@/lib/contract';
import { submitSignedXDR, pollTransaction } from '@/lib/payment';
import { NETWORK_PASSPHRASE } from '@/lib/stellar';

export default function SavingsGoal({ publicKey }: { publicKey: string | null }) {
  const configured = contractConfigured();
  const [state, setState] = useState<SavingsState | null>(null);
  const [loading, setLoading] = useState(configured);
  const [refreshToken, setRefreshToken] = useState(0);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const refresh = async () => {
    if (!configured) return;
    setLoading(true);
    setError('');
    setRefreshToken((token) => token + 1);
  };

  useEffect(() => {
    if (!configured) return;

    let active = true;

    const loadState = async () => {
      try {
        const nextState = await readSavingsState();
        if (!active) return;
        setState(nextState);
      } catch (e: unknown) {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Failed to read contract');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadState();

    return () => {
      active = false;
    };
  }, [configured, refreshToken]);

  const contribute = async () => {
    if (!publicKey) return;
    setBusy(true);
    setMsg('');
    setError('');
    try {
      const xdr = await buildContributeXDR(publicKey, Number(amount));
      const freighter = await import('@stellar/freighter-api');
      const signed = await freighter.signTransaction(xdr, {
        networkPassphrase: NETWORK_PASSPHRASE,
        address: publicKey,
      });
      if (signed.error) {
        throw new Error(
          typeof signed.error === 'string' ? signed.error : 'Signing was rejected',
        );
      }
      const hash = await submitSignedXDR(signed.signedTxXdr);
      await pollTransaction(hash);
      setMsg('Contribution recorded on-chain.');
      setAmount('');
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Contribution failed');
    } finally {
      setBusy(false);
    }
  };

  if (!configured) {
    return (
      <div className="mt-4 rounded-lg border border-dashed border-slate-700 bg-slate-950/70 p-4">
        <p className="text-sm text-slate-300">
          On-chain vault records can be enabled after a Soroban contract ID is
          configured.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Set NEXT_PUBLIC_CONTRACT_ID after running scripts/deploy.ps1.
        </p>
      </div>
    );
  }

  const pct =
    state && state.target > 0
      ? Math.min(100, Math.round((state.saved / state.target) * 100))
      : 0;

  return (
    <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
      {loading && <p className="text-sm text-slate-400">Reading contract state...</p>}

      {!loading && state && (
        <>
          <div className="mb-2 flex justify-between text-sm text-slate-400">
            <span>Saved: {state.saved}</span>
            <span>Target: {state.target}</span>
          </div>
          <Progress
            progress={pct}
            color="green"
            className="[&>div]:bg-gradient-to-r [&>div]:from-emerald-500 [&>div]:via-teal-500 [&>div]:to-cyan-500"
          />

          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
            <TextInput
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className="border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:ring-emerald-500"
            />
            <Button
              onClick={contribute}
              disabled={busy || !publicKey || !amount}
              color="success"
              className="whitespace-nowrap bg-emerald-500 hover:bg-emerald-600"
            >
              <Plus className="mr-2 h-4 w-4" />
              {busy ? 'Working...' : 'Contribute'}
            </Button>
          </div>
          <Button
            color="light"
            onClick={refresh}
            className="mt-3 w-full whitespace-nowrap border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh contract state
          </Button>
          {!publicKey && (
            <p className="mt-2 text-xs text-slate-500">
              Connect Freighter to contribute on-chain.
            </p>
          )}
        </>
      )}

      {msg && <Alert color="success" className="mt-3">{msg}</Alert>}
      {error && <Alert color="failure" className="mt-3">{error}</Alert>}
    </div>
  );
}
