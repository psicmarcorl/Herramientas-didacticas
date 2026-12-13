import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import GoldButton from '@/components/GoldButton';

export default function NuevoSemestreDialog({ open, onOpenChange, onCreate }) {
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);

  const submit = async () => {
    if (!nombre.trim()) return;
    setGuardando(true);
    try {
      await onCreate(nombre.trim());
      setNombre('');
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[360px] rounded-2xl border-line bg-white p-5">
        <DialogHeader>
          <DialogTitle className="font-heading text-[17px] font-semibold text-ink">Nuevo semestre</DialogTitle>
        </DialogHeader>
        <div className="mt-1 space-y-3">
          <label className="block text-[12.5px] font-medium text-ink/60" htmlFor="semestre-nombre">
            Nombre del semestre
          </label>
          <input
            id="semestre-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ago–Dic 2026"
            className="h-12 w-full rounded-xl border border-line bg-canvas px-4 text-[15px] text-ink outline-none placeholder:text-ink/35 focus:border-navy focus:bg-white"
          />
          <GoldButton onClick={submit} disabled={!nombre.trim() || guardando}>
            {guardando ? 'Guardando…' : 'Crear semestre'}
          </GoldButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}