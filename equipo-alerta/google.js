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

// En iPhone/iPad (y en la app instalada en la pantalla de inicio) las ventanas emergentes fallan:
// ahí se usa redirección, que lleva a Google en la misma pestaña y regresa al panel.
function usarRedireccion() {
  const ua = navigator.userAgent || '';
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalada = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  return ios || instalada || /Android/i.test(ua);
}

function traducir(e) {
  const codigo = (e && e.code) || '';
  const detalle = codigo || (e && (e.name + ': ' + e.message)) || 'sin detalle';
  console.error('[google]', e);
  return new Error(MENSAJES[codigo] || `No se pudo iniciar sesión con Google. Intenta de nuevo. (${String(detalle).slice(0, 160)})`);
}

/** Abre Google y devuelve el comprobante (idToken) para el servidor. */
export async function entrarConGoogle() {
  try { await preparar(); } catch (e) { throw traducir(e); }
  const proveedor = new m.GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: 'select_account' });
  try {
    if (usarRedireccion()) {
      await m.signInWithRedirect(auth, proveedor);
      return new Promise(() => {}); // la página se va a Google; al volver, comprobanteGuardado() termina la entrada
    }
    const r = await m.signInWithPopup(auth, proveedor);
    return await r.user.getIdToken(true);
  } catch (e) {
    throw traducir(e);
  }
}

/** Si ya había una sesión de Google abierta (o se vuelve de Google), devuelve su comprobante. */
export async function comprobanteGuardado() {
  try { await preparar(); } catch (e) { throw traducir(e); }
  try {
    const r = await m.getRedirectResult(auth);
    if (r && r.user) return r.user.getIdToken(true);
  } catch (e) {
    throw traducir(e);
  }
  await auth.authStateReady();
  return auth.currentUser ? auth.currentUser.getIdToken(true) : '';
}

export async function salirDeGoogle() {
  try { await preparar(); await m.signOut(auth); } catch { /* sin conexión */ }
}
