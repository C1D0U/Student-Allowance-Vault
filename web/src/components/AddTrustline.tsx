'use client';

import { useState } from 'react';
import { Button } from 'flowbite-react';
import { BadgePlus } from 'lucide-react';
import { buildAddUsdcTrustlineXDR } from '@/lib/trustline';
import { signAndSubmit } from '@/lib/sign';

type Status = 'idle' | 'working' | 'done' | 'error';

export default function AddTrustline({
  publicKey,
  onDone,
}: {
  publicKey: string;
  onDone: () => void;
}) {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const add = async () => {
    setStatus('working');
    setError('');
    try {
      const xdr = await buildAddUsdcTrustlineXDR(publicKey);
      await signAndSubmit(xdr, publicKey);
      setStatus('done');
      onDone();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to add trustline');
      setStatus('error');
    }
  };

  if (status === 'done') {
    return <p className="text-sm text-emerald-300">USDC trustline added.</p>;
  }

  return (
    <div>
      <Button
        onClick={add}
        disabled={status === 'working'}
        color="light"
        className="w-full whitespace-nowrap border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
      >
        <BadgePlus className="mr-2 h-4 w-4" />
        {status === 'working' ? 'Adding trustline...' : 'Add USDC trustline'}
      </Button>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
    </div>
  );
}
