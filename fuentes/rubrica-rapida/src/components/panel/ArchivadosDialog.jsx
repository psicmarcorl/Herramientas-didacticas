import React from 'react';
import { Archive, ChevronRight, RotateCcw } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import EmptyState from '@/components/EmptyState';

export default function ArchivadosDialog({ open, onOpenChange, semestres, onAbrir, onRestaurar }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[380px] rounded-2xl border-line bg-white p-5">
        <DialogHeader>
          <DialogTitle className="font-heading text-[17px] font-semibold text-ink">
            Semestres archivados
          </DialogTitle>
        </DialogHeader>
        <p className="mt-1 text-[12.5px] text-ink/50">
          Puedes consultarlos en solo lectura o restaurarlos cuando los necesites.
        </p>
        <div className="mt-4 max-h-[60vh] space-y-2 overflow-y-auto">
          {semestres.length === 0 ? (
            <EmptyState
              icon={Archive}
              compact
              title="Sin semestres archivados"
              description="Cuando archives un semestre aparecerá aquí."
            />
          ) : (
            semestres.map((s) => (
              <div key={s.id} className="rounded-xl border border-line bg-canvas/60 p-3">
                <p className="font-heading text-[14px] font-semibold text-ink">{s.nombre}</p>
                <p className="mt-0.5 text-[12px] text-ink/50">{s.resumen}</p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onAbrir(s)}
                    className="tap flex h-10 flex-1 items-center justify-center gap-1 rounded-lg border border-line bg-white text-[13px] font-medium text-navy"
                  >
                    Abrir
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRestaurar(s)}
                    className="tap flex h-10 flex-1 items-center justify-center gap-1 rounded-lg bg-navy-soft text-[13px] font-medium text-navy"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                    Restaurar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}