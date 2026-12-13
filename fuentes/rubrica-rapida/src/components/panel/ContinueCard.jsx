import React from 'react';
import { ArrowRight, PlayCircle } from 'lucide-react';
import ProgressBar from '@/components/ProgressBar';

export default function ContinueCard({ ultima, onOpen, onNew }) {
  if (!ultima) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-white/60 p-4">
        <p className="flex items-center gap-2 font-heading text-[13.5px] font-semibold text-ink/70">
          <PlayCircle className="h-4 w-4 text-navy/50" strokeWidth={1.75} />
          Continuar donde te quedaste
        </p>
        <p className="mt-1 text-[12.5px] leading-relaxed text-ink/50">
          Cuando abras una rúbrica aparecerá aquí para retomarla en un toque.
        </p>
        <button
          type="button"
          onClick={onNew}
          className="tap mt-3 flex h-10 items-center gap-1.5 rounded-full bg-navy/5 px-3.5 text-[12.5px] font-semibold text-navy"
        >
          Crear una rúbrica
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
        </button>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl bg-navy p-4 text-white shadow-[0_6px_20px_rgba(35,64,125,0.22)]">
      <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/5" />
      <div className="absolute -bottom-12 -left-6 h-24 w-24 rounded-full bg-gold/10" />
      <div className="relative">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/60">
          Continuar donde te quedaste
        </p>
        <p className="mt-1.5 font-heading text-[16px] font-semibold leading-snug">{ultima.titulo}</p>
        <p className="mt-0.5 text-[12.5px] text-white/70">{ultima.detalle}</p>
        <div className="mt-3">
          <ProgressBar value={ultima.hechos} max={ultima.total} />
          <p className="mt-1.5 text-[11.5px] text-white/60">
            {ultima.hechos} de {ultima.total} evaluados
          </p>
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="tap mt-3 flex h-11 items-center gap-2 rounded-xl bg-gold px-4 font-heading text-[14px] font-semibold text-ink"
        >
          Abrir
          <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
}