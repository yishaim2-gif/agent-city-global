'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '@/lib/export';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  size?: 'xs' | 'sm';
  variant?: 'subtle' | 'accent';
  className?: string;
}

export function CopyButton({
  text,
  label = 'העתק',
  copiedLabel = 'הועתק!',
  size = 'sm',
  variant = 'subtle',
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
    }
  }

  const sizeClass =
    size === 'xs' ? 'px-2.5 py-1 text-[11px] gap-1.5' : 'px-3 py-1.5 text-xs gap-1.5';

  const variantClass = copied
    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
    : variant === 'accent'
      ? 'border-amber-400/40 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25 hover:border-amber-300/60'
      : 'border-white/10 bg-zinc-900/90 text-zinc-200 hover:border-white/25 hover:bg-zinc-800';

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border font-medium transition-all active:scale-[0.97] cursor-pointer ${sizeClass} ${variantClass} ${className}`}
      aria-label={label}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 opacity-80" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
