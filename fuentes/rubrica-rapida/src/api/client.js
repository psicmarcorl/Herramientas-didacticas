// Capa de datos de Rúbrica Rápida sobre Firebase (Auth + Firestore).
//
// Reemplaza al SDK de Base44 con la misma forma de uso, para que las pantallas
// no cambien:
//   api.entities.<Entidad>.get / list / filter / count / create / update /
//   delete / bulkCreate / deleteMany / aggregate
//   api.auth.me / logout
//   api.functions.invoke(nombre, cuerpo)   → funciones locales (src/lib/funciones.js)
//
// Cada documento guarda created_by_id con el uid de quien lo creó. Las reglas de
// Firestore (firestore.rules) solo dejan leer y escribir los documentos propios.

import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig } from '@/firebase-config';
import { funciones } from '@/lib/funciones';

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// Pruebas locales con los emuladores de Firebase: npm run emulador
if (import.meta.env?.MODE === 'emulador') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

/** Entidad de Base44 → colección de Firestore (prefijo rr_ para no chocar con otras apps). */
export const COLECCIONES = {
  Semestre: 'rr_semestres',
  Materia: 'rr_materias',
  Grupo: 'rr_grupos',
  Alumno: 'rr_alumnos',
  Equipo: 'rr_equipos',
  Actividad: 'rr_actividades',
  Evaluacion: 'rr_evaluaciones',
};

const ahora = () => new Date().toISOString();

/** Espera a que Firebase diga si hay sesión (solo la primera vez tarda). */
let usuarioListo;
export const esperarSesion = () => {
  if (!usuarioListo) {
    usuarioListo = new Promise((resolve) => {
      const quitar = onAuthStateChanged(auth, (u) => {
        quitar();
        resolve(u);
      });
    });
  }
  return usuarioListo;
};

export const uidActual = () => {
  const u = auth.currentUser;
  if (!u) {
    const error = new Error('Vuelve a iniciar sesión.');
    error.status = 401;
    throw error;
  }
  return u.uid;
};

const aRegistro = (snap) => ({ id: snap.id, ...snap.data() });

/** Firestore no acepta undefined: se guarda como null. */
export const limpiar = (obj) => {
  const salida = {};
  Object.entries(obj || {}).forEach(([k, v]) => {
    if (k === 'id') return;
    salida[k] = v === undefined ? null : v;
  });
  return salida;
};

const ordenar = (lista, sort) => {
  if (!sort) return lista;
  const desc = sort.startsWith('-');
  const campo = desc ? sort.slice(1) : sort;
  return [...lista].sort((a, b) => {
    const va = a[campo] ?? '';
    const vb = b[campo] ?? '';
    if (va < vb) return desc ? 1 : -1;
    if (va > vb) return desc ? -1 : 1;
    return 0;
  });
};

/**
 * Base44 devolvía a veces un arreglo y a veces { items }. Devolvemos un arreglo
 * que además tiene .items, así funcionan las dos formas de leerlo.
 */
const comoResultado = (lista) => {
  Object.defineProperty(lista, 'items', { value: lista, enumerable: false });
  Object.defineProperty(lista, 'has_more', { value: false, enumerable: false });
  return lista;
};

/** ¿El registro cumple el filtro? Admite igualdad y { $in: [...] }. */
const cumple = (registro, filtros) =>
  Object.entries(filtros || {}).every(([campo, valor]) => {
    if (valor === undefined) return true;
    if (valor && typeof valor === 'object' && !Array.isArray(valor) && '$in' in valor) {
      return (valor.$in || []).includes(registro[campo]);
    }
    return registro[campo] === valor;
  });

/** Lotes de escritura de 400 operaciones (Firestore permite 500). */
const enLotes = async (items, aplicar) => {
  for (let i = 0; i < items.length; i += 400) {
    const lote = writeBatch(db);
    items.slice(i, i + 400).forEach((item) => aplicar(lote, item));
    await lote.commit();
  }
};

/** Opciones de Base44: list('-created_date') o filter(f, { sort, limit }). */
const leerOpciones = (opciones) => (typeof opciones === 'string' ? { sort: opciones } : opciones || {});

function crearEntidad(nombre) {
  const ruta = COLECCIONES[nombre];
  const col = () => collection(db, ruta);

  // Se consulta por dueño (lo exige la regla) y una igualdad simple en Firestore;
  // el resto ($in, más campos) se filtra aquí. Los datos de una persona son pocos.
  const buscar = async (filtros = {}, opciones) => {
    const { sort, limit } = leerOpciones(opciones);
    const condiciones = [where('created_by_id', '==', uidActual())];
    const snap = await getDocs(query(col(), ...condiciones));
    let lista = snap.docs.map(aRegistro).filter((r) => cumple(r, filtros));
    lista = ordenar(lista, sort);
    if (limit) lista = lista.slice(0, limit);
    return comoResultado(lista);
  };

  const nuevoRegistro = (datos) => {
    const marca = ahora();
    return {
      ...limpiar(datos),
      created_by_id: uidActual(),
      created_date: marca,
      updated_date: marca,
    };
  };

  return {
    async get(id) {
      const snap = await getDoc(doc(db, ruta, id));
      if (!snap.exists()) {
        const error = new Error('No se encontró el registro.');
        error.status = 404;
        throw error;
      }
      return aRegistro(snap);
    },

    list: (opciones) => buscar({}, opciones),
    filter: (filtros, opciones) => buscar(filtros, opciones),

    async count(filtros = {}) {
      return (await buscar(filtros)).length;
    },

    async create(datos) {
      const ref = doc(col());
      const registro = nuevoRegistro(datos);
      await setDoc(ref, registro);
      return { id: ref.id, ...registro };
    },

    async update(id, cambios) {
      const datos = { ...limpiar(cambios), updated_date: ahora() };
      delete datos.created_by_id;
      delete datos.created_date;
      await updateDoc(doc(db, ruta, id), datos);
      return { id, ...datos };
    },

    async delete(id) {
      await deleteDoc(doc(db, ruta, id));
    },

    async bulkCreate(lista) {
      const creados = lista.map((datos) => ({ ref: doc(col()), registro: nuevoRegistro(datos) }));
      await enLotes(creados, (lote, { ref, registro }) => lote.set(ref, registro));
      return creados.map(({ ref, registro }) => ({ id: ref.id, ...registro }));
    },

    async deleteMany(filtros = {}) {
      const lista = await buscar(filtros);
      await enLotes(lista, (lote, { id }) => lote.delete(doc(db, ruta, id)));
      return { deleted: lista.length };
    },

    /** aggregate({ query, groupBy, avg: ['campo'] }) → { rows: [{ [groupBy], count, avg_campo }] } */
    async aggregate({ query: filtro = {}, groupBy, avg = [] } = {}) {
      const lista = await buscar(filtro);
      const grupos = {};
      lista.forEach((r) => {
        const clave = r[groupBy];
        (grupos[clave] = grupos[clave] || []).push(r);
      });
      const rows = Object.entries(grupos).map(([valor, registros]) => {
        const fila = { [groupBy]: valor, count: registros.length };
        avg.forEach((campo) => {
          const nums = registros.map((r) => Number(r[campo])).filter((n) => Number.isFinite(n));
          const promedio = nums.length ? nums.reduce((t, n) => t + n, 0) / nums.length : null;
          fila[`avg_${campo}`] = promedio;
          fila[campo] = promedio;
        });
        return fila;
      });
      return { rows };
    },
  };
}

const entities = Object.fromEntries(Object.keys(COLECCIONES).map((n) => [n, crearEntidad(n)]));

const authApi = {
  async me() {
    await esperarSesion();
    const u = auth.currentUser;
    if (!u) {
      const error = new Error('Sin sesión');
      error.status = 401;
      throw error;
    }
    return { id: u.uid, email: u.email, full_name: u.displayName || '' };
  },

  async logout() {
    await signOut(auth);
  },
};

/** Las funciones de servidor de Base44 ahora corren en el navegador. */
const functions = {
  async invoke(nombre, cuerpo) {
    const funcion = funciones[nombre];
    if (!funcion) return { data: { error: `Función desconocida: ${nombre}` } };
    try {
      return { data: await funcion(cuerpo || {}) };
    } catch (error) {
      return { data: { error: error.message || 'Ocurrió un error.' } };
    }
  },
};

export const api = { entities, auth: authApi, functions };
