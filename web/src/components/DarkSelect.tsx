'use client';

import { useEffect, useRef, useState } from 'react';
import { ListGroup } from 'flowbite-react';
import { Check, ChevronDown } from 'lucide-react';

export interface DarkSelectOption<T extends string> {
  value: T;
  label: string;
}

interface DarkSelectProps<T extends string> {
  id?: string;
  value: T;
  options: DarkSelectOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export default function DarkSelect<T extends string>({
  id,
  value,
  options,
  onChange,
  className = '',
}: DarkSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        className="flex h-[42px] w-full items-center justify-between gap-3 rounded-lg border border-[#22304A] bg-slate-950 px-3 text-sm text-slate-50 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/40"
      >
        <span className="truncate">{selected.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? 'rotate-180 text-emerald-300' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-lg border border-[#22304A] bg-[#0F172A] p-1 shadow-2xl shadow-black/40">
          <ListGroup className="border-0 bg-transparent" role="listbox">
            {options.map((option) => {
              const active = option.value === value;

              return (
                <li key={option.value} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-50 hover:bg-[#16213A]'
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ListGroup>
        </div>
      )}
    </div>
  );
}
