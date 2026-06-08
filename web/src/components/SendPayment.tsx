'use client';

import { useState } from 'react';
import { Alert, Button, Label, TextInput } from 'flowbite-react';
import { Send } from 'lucide-react';
import DarkSelect from '@/components/DarkSelect';
import {
  buildPaymentXDR,
  submitSignedXDR,
  pollTransaction,
  type AssetCode,
} from '@/lib/payment';
import { NETWORK_PASSPHRASE } from '@/lib/stellar';

type Status =
  | 'idle'
  | 'building'
  | 'signing'
  | 'submitting'
  | 'polling'
  | 'success'
  | 'error';

const STATUS_LABEL: Record<Status, string> = {
  idle: 'Send payment',
  building: 'Building...',
  signing: 'Waiting for Freighter...',
  submitting: 'Submitting...',
  polling: 'Confirming...',
  success: 'Send payment',
  error: 'Send payment',
};

const fieldClass =
  'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:ring-emerald-500';
const assetOptions = [
  { value: 'XLM', label: 'XLM' },
  { value: 'USDC', label: 'USDC' },
] satisfies { value: AssetCode; label: string }[];

export default function SendPayment({
  publicKey,
  onSent,
}: {
  publicKey: string;
  onSent: () => void;
}) {
  const [destination, setDestination] = useState('');
  const [amount, setAmount] = useState('');
  const [asset, setAsset] = useState<AssetCode>('XLM');
  const [status, setStatus] = useState<Status>('idle');
  const [txHash, setTxHash] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const busy = ['building', 'signing', 'submitting', 'polling'].includes(status);

  const handleSend = async () => {
    setStatus('building');
    setErrorMsg('');
    setTxHash('');
    try {
      const xdr = await buildPaymentXDR(publicKey, destination.trim(), amount, asset);

      setStatus('signing');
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

      setStatus('submitting');
      const hash = await submitSignedXDR(signed.signedTxXdr);
      setTxHash(hash);

      setStatus('polling');
      await pollTransaction(hash);
      setStatus('success');
      onSent();
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Payment failed');
      setStatus('error');
    }
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4">
      <h3 className="text-sm font-semibold text-white">Send testnet payment</h3>

      <div className="mt-4 space-y-3">
        <div>
          <Label className="mb-2 block text-sm text-slate-300">Asset</Label>
          <DarkSelect
            value={asset}
            options={assetOptions}
            onChange={setAsset}
          />
        </div>

        <div>
          <Label className="mb-2 block text-sm text-slate-300">Destination</Label>
          <TextInput
            type="text"
            placeholder="G... funded testnet account"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            className={fieldClass}
          />
        </div>

        <div>
          <Label className="mb-2 block text-sm text-slate-300">Amount</Label>
          <TextInput
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className={fieldClass}
          />
        </div>

        <Button
          onClick={handleSend}
          disabled={busy || !destination || !amount}
          color="success"
          className="w-full whitespace-nowrap bg-emerald-500 hover:bg-emerald-600"
        >
          <Send className="mr-2 h-4 w-4" />
          {STATUS_LABEL[status]}
        </Button>
      </div>

      {status === 'success' && (
        <Alert color="success" className="mt-4">
          Payment confirmed.{' '}
          <a
            href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
          >
            View transaction
          </a>
        </Alert>
      )}

      {status === 'error' && (
        <Alert color="failure" className="mt-4">
          {errorMsg}
        </Alert>
      )}
    </div>
  );
}
