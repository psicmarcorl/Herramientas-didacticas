// Inicio de sesión con la cuenta de Google del equipo (Firebase Authentication).
// Google solo confirma quién eres; el servidor de Apps Script decide si tu correo
// está autorizado. Las alertas nunca se leen desde el navegador con Firebase.
const V = '10.12.2';
const base = `https://www.gstatic.com/firebasejs/${V}`;

const firebaseConfig = {
  apiKey: 'AIzaSyCVRD7txu3JaA3wvm1NThHkShfP9SL9QPg',
  authDomain: 'herramientas-aula.web.app', // mismo dominio del panel: Safari en iPad/iPhone no bloquea la ventana de Google
  projectId: 'herramientas-aula',
  appId: '1:106921412022:web:0cf65b07d1a12b08dd6d17',
};

let auth = null;
let m = null;

async function preparar() {
  if (auth) return;
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  m = await import(`${base}/firebase-auth.js`);
  auth = m.getAuth(initializeApp(firebaseConfig, 'equipo-alerta'));
  await m.setPersistence(auth, m.browserLocalPersistence);
}

const MENSAJES = {
  'auth/popup-closed-by-user': 'Se cerró la ventana de Google antes de terminar. Intenta de nuevo.',
  'auth/cancelled-popup-request': 'Se cerró la ventana de Google antes de terminar. Intenta de nuevo.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes para esta página e intenta de nuevo.',
  'auth/network-request-failed': 'No hay conexión con Google. Revisa tu internet e intenta de nuevo.',
  'auth/unauthorized-domain': 'Esta dirección no está autorizada para iniciar sesión con Google.',
  'auth/operation-not-allowed': 'El inicio de sesión con Google no está activado en Firebase.',
};

/** Abre la ventana de Google y devuelve el comprobante (idToken) para el servidor. */
export async function entrarConGoogle() {
  await preparar();
  const proveedor = new m.GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: 'select_account' });
  try {
    const r = await m.signInWithPopup(auth, proveedor);
    return await r.user.getIdToken(true);
  } catch (e) {
    throw new Error(MENSAJES[e && e.code] || 'No se pudo iniciar sesión con Google. Intenta de nuevo.');
  }
}

/** Si ya había una sesión de Google abierta en este navegador, devuelve su comprobante. */
export async function comprobanteGuardado() {
  await preparar();
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.getIdToken(true) : '';
}

export async function salirDeGoogle() {
  try { await preparar(); await m.signOut(auth); } catch { /* sin conexión */ }
}
