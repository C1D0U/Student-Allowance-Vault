'use client';

import { useState } from 'react';
import { Button } from 'flowbite-react';
import { Copy, LogOut, Wallet } from 'lucide-react';
import type { WalletState } from '@/hooks/useWallet';

export default function ConnectWallet({
  publicKey,
  connecting,
  error,
  connect,
  disconnect,
}: WalletState) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!publicKey) return;
    await navigator.clipboard.writeText(publicKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (publicKey) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={copy}
          title="Copy full address"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-200 transition-colors hover:border-emerald-500 hover:text-emerald-300"
        >
          <Copy className="h-4 w-4" />
          {copied ? 'Copied' : `${publicKey.slice(0, 6)}...${publicKey.slice(-6)}`}
        </button>
        <button
          onClick={disconnect}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-300 transition hover:bg-red-500/10"
        >
          <LogOut className="h-4 w-4" />
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <div className="text-left lg:text-right">
      <Button
        onClick={connect}
        disabled={connecting}
        color="success"
        className="whitespace-nowrap bg-emerald-500 hover:bg-emerald-600"
      >
        <Wallet className="mr-2 h-4 w-4" />
        {connecting ? 'Connecting...' : 'Connect Freighter'}
      </Button>
      {error && <p className="mt-2 max-w-xs text-sm text-red-300">{error}</p>}
    </div>
  );
}
