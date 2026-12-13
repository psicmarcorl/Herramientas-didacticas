export function parsearCSV(texto) {
  const limpio = String(texto || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!limpio) return [];

  const primeraLinea = limpio.split('\n')[0];
  const comas = (primeraLinea.match(/,/g) || []).length;
  const puntos = (primeraLinea.match(/;/g) || []).length;
  const separador = puntos > comas ? ';' : ',';

  const filas = [];
  let actual = [];
  let campo = '';
  let entreComillas = false;

  for (let i = 0; i < limpio.length; i += 1) {
    const c = limpio[i];
    if (entreComillas) {
      if (c === '"' && limpio[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') {
        entreComillas = false;
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === separador) {
      actual.push(campo);
      campo = '';
    } else if (c === '\n') {
      actual.push(campo);
      filas.push(actual);
      actual = [];
      campo = '';
    } else {
      campo += c;
    }
  }
  actual.push(campo);
  filas.push(actual);

  return filas.map((f) => f.map((v) => v.trim())).filter((f) => f.some((v) => v.length > 0));
}

const normalizar = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export function filasDeListado(filasCrudas) {
  if (filasCrudas.length === 0) return [];
  const encabezado = filasCrudas[0].map(normalizar);
  const idxGrupo = encabezado.findIndex((h) => h.startsWith('grupo'));
  const idxAlumno = encabezado.findIndex((h) => h.startsWith('alumno') || h.includes('nombre'));
  const idxEquipo = encabezado.findIndex((h) => h.startsWith('equipo'));

  const tieneEncabezado = idxGrupo >= 0 || idxAlumno >= 0;
  const cuerpo = tieneEncabezado ? filasCrudas.slice(1) : filasCrudas;

  return cuerpo
    .map((f) => {
      const grupo = tieneEncabezado ? f[idxGrupo] : f[0];
      const alumno = tieneEncabezado ? f[idxAlumno] : f[1];
      const equipo = tieneEncabezado ? f[idxEquipo] : f[2];
      const numero = Number(String(equipo || '').replace(/[^\d.]/g, ''));
      return {
        grupo: (grupo || 'Sin grupo').trim(),
        alumno: (alumno || '').trim(),
        equipo: Number.isFinite(numero) && numero > 0 ? numero : null,
      };
    })
    .filter((f) => f.alumno.length > 0);
}

export function descargarPlantilla() {
  const contenido = 'Grupo,Alumno,Equipo\n3.º A,"Pérez López, Ana",1\n3.º A,"Ramírez Soto, Luis",1\n3.º A,"Hernández Cruz, Mariana",2\n';
  const blob = new Blob([`\uFEFF${contenido}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = 'plantilla-listado.csv';
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}