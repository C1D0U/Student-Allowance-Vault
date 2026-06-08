'use client';

import { useState } from 'react';
import { Button } from 'flowbite-react';
import { Sparkles } from 'lucide-react';
import { fundTestnetAccount } from '@/lib/stellar';

export default function FundAccount({
  publicKey,
  onFunded,
}: {
  publicKey: string;
  onFunded: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fund = async () => {
    setLoading(true);
    setError('');
    try {
      await fundTestnetAccount(publicKey);
      onFunded();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Funding failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Button
        onClick={fund}
        disabled={loading}
        color="warning"
        className="w-full whitespace-nowrap bg-amber-400 text-amber-950 hover:bg-amber-500"
      >
        <Sparkles className="mr-2 h-4 w-4" />
        {loading ? 'Funding...' : 'Fund with Friendbot'}
      </Button>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
    </div>
  );
}
