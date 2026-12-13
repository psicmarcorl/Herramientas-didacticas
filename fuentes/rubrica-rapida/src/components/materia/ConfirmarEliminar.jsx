import React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function ConfirmarEliminar({ abierto, titulo, descripcion, borrando, onCancelar, onConfirmar }) {
  return (
    <AlertDialog open={abierto} onOpenChange={(valor) => !valor && onCancelar()}>
      <AlertDialogContent className="max-w-[340px] rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-[16px] text-ink">{titulo}</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] leading-relaxed text-ink/60">
            {descripcion}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row gap-2">
          <AlertDialogCancel
            onClick={onCancelar}
            className="mt-0 h-11 flex-1 rounded-xl border border-line bg-white text-[13.5px] font-semibold text-ink/70"
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirmar}
            disabled={borrando}
            className="mt-0 h-11 flex-1 rounded-xl bg-destructive text-[13.5px] font-semibold text-white hover:bg-destructive/90"
          >
            {borrando ? 'Eliminando…' : 'Eliminar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}