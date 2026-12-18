// Capa de datos de Cazafrases sobre Firebase (Firestore + Authentication).
//
// Reemplaza al SDK de Base44 con la misma forma de uso, para que las pantallas
// del juego casi no cambien:
//   base44.entities.<Entidad>.filter / count / create / update / delete /
//   aggregate / subscribe
//   base44.auth.logout
//
// Colecciones (todas empiezan con cf_; sus reglas están en firestore.rules,
// sección «Cazafrases»):
//   cf_grupos/{CODIGO}   grupos; el id del documento es el código del grupo
//   cf_frases            banco de frases (y propuestas de alumnos sin aprobar)
//   cf_partidas          partidas terminadas (públicas, para el podio)
//   cf_reescrituras      retos de reescritura (solo la cuenta docente los lee)
//   cf_reflexiones       reflexiones de cierre (solo la cuenta docente las lee)

import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signOut } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  getCountFromServer,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig } from '@/firebase-config';

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// Pruebas locales con los emuladores de Firebase: npm run emulador
if (import.meta.env?.MODE === 'emulador') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

const COLECCION = {
  Grupo: 'cf_grupos',
  Frase: 'cf_frases',
  Partida: 'cf_partidas',
  Reescritura: 'cf_reescrituras',
  Reflexion: 'cf_reflexiones',
};

// Convierte un documento de Firestore en un objeto simple con id y fechas en texto.
function aObjeto(snap) {
  const datos = snap.data() || {};
  const o = { id: snap.id };
  for (const [k, v] of Object.entries(datos)) {
    o[k] = v && typeof v.toDate === 'function' ? v.toDate().toISOString() : v;
  }
  if (!o.created_date) o.created_date = '';
  return o;
}

// Ordena en el navegador (así Firestore no necesita índices compuestos).
function ordenar(items, sort) {
  if (!sort) return items;
  const desc = sort.startsWith('-');
  const campo = desc ? sort.slice(1) : sort;
  return [...items].sort((a, b) => {
    const x = a[campo] ?? '';
    const y = b[campo] ?? '';
    if (x < y) return desc ? 1 : -1;
    if (x > y) return desc ? -1 : 1;
    return 0;
  });
}

function condiciones(filtro = {}) {
  return Object.entries(filtro)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => where(k, '==', v));
}

function entidad(nombre) {
  const ruta = COLECCION[nombre];
  const col = () => collection(db, ruta);

  return {
    async filter(filtro = {}, opciones = {}) {
      // Los grupos se buscan por código (es el id del documento): los alumnos
      // pueden abrir un grupo con su código, pero no listar todos.
      if (nombre === 'Grupo' && filtro.codigo && Object.keys(filtro).length === 1) {
        const s = await getDoc(doc(db, ruta, String(filtro.codigo).trim().toUpperCase()));
        return { items: s.exists() ? [aObjeto(s)] : [] };
      }
      const s = await getDocs(query(col(), ...condiciones(filtro)));
      let items = ordenar(s.docs.map(aObjeto), opciones.sort);
      if (opciones.limit) items = items.slice(0, opciones.limit);
      return { items };
    },

    async count(filtro = {}) {
      const s = await getCountFromServer(query(col(), ...condiciones(filtro)));
      return s.data().count;
    },

    async create(datos) {
      const limpio = Object.fromEntries(Object.entries(datos).filter(([, v]) => v !== undefined));
      if (nombre === 'Grupo') {
        const codigo = String(limpio.codigo || '').trim().toUpperCase();
        if (!codigo) throw new Error('El grupo necesita un código.');
        const r = doc(db, ruta, codigo);
        if ((await getDoc(r)).exists()) throw new Error('Ya existe un grupo con ese código.');
        await setDoc(r, { ...limpio, codigo, created_date: serverTimestamp() });
        return { id: codigo, ...limpio, codigo };
      }
      const r = await addDoc(col(), { ...limpio, created_date: serverTimestamp() });
      return { id: r.id, ...limpio };
    },

    async update(id, datos) {
      const { id: _id, created_date: _c, ...resto } = datos;
      await updateDoc(doc(db, ruta, id), resto);
    },

    async delete(id) {
      await deleteDoc(doc(db, ruta, id));
    },

    // Mejor puntaje por alumno (como el podio de la versión anterior).
    async aggregate({ groupBy, max, limit } = {}) {
      const s = await getDocs(col());
      const mapa = new Map();
      s.docs.map(aObjeto).forEach((p) => {
        const clave = p[groupBy];
        const valor = Number(p[max]) || 0;
        const actual = mapa.get(clave);
        if (!actual || valor > actual[`max_${max}`]) mapa.set(clave, { [groupBy]: clave, [`max_${max}`]: valor });
      });
      let rows = [...mapa.values()].sort((a, b) => b[`max_${max}`] - a[`max_${max}`]);
      if (limit) rows = rows.slice(0, limit);
      return { rows };
    },

    // Avisa cada vez que cambia la colección. Devuelve la función para dejar de escuchar.
    subscribe(callback) {
      let primera = true;
      return onSnapshot(
        col(),
        () => {
          if (primera) { primera = false; return; }
          callback();
        },
        () => {},
      );
    },
  };
}

// Carga en lote (la usa el panel docente para el banco inicial de frases).
export async function crearEnLote(nombre, lista) {
  const ruta = COLECCION[nombre];
  for (let i = 0; i < lista.length; i += 400) {
    const lote = writeBatch(db);
    lista.slice(i, i + 400).forEach((datos) => {
      const r = nombre === 'Grupo' ? doc(db, ruta, datos.codigo) : doc(collection(db, ruta));
      lote.set(r, { ...datos, created_date: serverTimestamp() });
    });
    await lote.commit();
  }
}

export const base44 = {
  entities: Object.fromEntries(Object.keys(COLECCION).map((n) => [n, entidad(n)])),
  auth: {
    async logout() {
      await signOut(auth);
    },
  },
};
