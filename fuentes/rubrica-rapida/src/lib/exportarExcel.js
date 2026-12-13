import { api } from '@/api/client';

const TIPO_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function descargar(base64, nombre) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: TIPO_XLSX }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export async function exportarAExcel({ materiaId, grupoId }) {
  const respuesta = await api.functions.invoke('exportarExcel', {
    materia_id: materiaId,
    grupo_id: grupoId || null,
  });
  if (respuesta.data?.error) throw new Error(respuesta.data.error);
  descargar(respuesta.data.archivo, respuesta.data.nombre);
}