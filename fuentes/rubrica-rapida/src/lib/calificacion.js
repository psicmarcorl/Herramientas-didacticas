export const NIVELES_BASE = [
  { valor: 6, etiqueta: 'Sobresaliente' },
  { valor: 5, etiqueta: 'Destacado' },
  { valor: 4, etiqueta: 'Excelente' },
  { valor: 3, etiqueta: 'Bueno' },
  { valor: 2, etiqueta: 'Regular' },
  { valor: 1, etiqueta: 'Insuficiente' },
];

const VALORES_POR_CANTIDAD = {
  2: [4, 1],
  3: [4, 3, 2],
  4: [4, 3, 2, 1],
  5: [5, 4, 3, 2, 1],
  6: [6, 5, 4, 3, 2, 1],
};

export function nivelesDeActividad(actividad) {
  const n = Math.min(6, Math.max(2, Math.round(Number(actividad?.num_niveles) || 4)));
  return VALORES_POR_CANTIDAD[n]
    .map((valor) => NIVELES_BASE.find((nivel) => nivel.valor === valor))
    .filter(Boolean);
}

export function nivelMaximo(actividad) {
  return nivelesDeActividad(actividad)[0]?.valor || 4;
}

export function descriptoresDe(niveles, numNiveles) {
  const validos = nivelesDeActividad({ num_niveles: numNiveles }).map((n) => n.valor);
  return validos
    .map((valor) => {
      const v = Number(valor);
      const base = NIVELES_BASE.find((n) => n.valor === v);
      return { valor: v, etiqueta: base?.etiqueta, texto: niveles?.[String(valor)] || '' };
    })
    .filter((d) => d.etiqueta);
}

export function pesoTotal(criterios = []) {
  return criterios.reduce((total, c) => total + (Number(c.peso) || 0), 0);
}

export function criteriosCompletos(criterios = [], niveles = {}, numNiveles) {
  if (criterios.length === 0) return false;
  return criterios.every((c) => niveles?.[c.id] != null);
}

export function calcularCalificacion(criterios = [], niveles = {}, actividad) {
  const max = nivelMaximo(actividad);
  const total = criterios.reduce((suma, c) => {
    const valor = Number(niveles?.[c.id]);
    if (!valor) return suma;
    return suma + ((Number(c.peso) || 0) * valor) / max;
  }, 0);
  const escala = Number(actividad?.escala) || 10;
  return Math.round((total / 100) * escala * 10) / 10;
}

export function formatearCalificacion(valor) {
  if (valor == null || Number.isNaN(Number(valor))) return '—';
  return Number(valor).toFixed(1);
}

export function promedio(valores = []) {
  const limpios = valores.filter((v) => v != null && !Number.isNaN(Number(v)));
  if (limpios.length === 0) return null;
  const suma = limpios.reduce((t, v) => t + Number(v), 0);
  return Math.round((suma / limpios.length) * 10) / 10;
}

export function etiquetaEstado(estado, promedioValor) {
  if (estado === 'borrador') return 'Borrador';
  if (estado === 'cerrada') {
    return promedioValor == null ? 'Cerrada' : `Cerrada · ${formatearCalificacion(promedioValor)}`;
  }
  return 'En curso';
}

export function claveEstado(estado) {
  if (estado === 'borrador') return 'borrador';
  if (estado === 'cerrada') return 'cerrada';
  return 'en_curso';
}