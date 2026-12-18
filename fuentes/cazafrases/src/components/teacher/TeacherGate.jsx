import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '@/api/base44Client';
import { CORREO_DOCENTE } from '@/firebase-config';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Lock, ArrowLeft, Loader2 } from 'lucide-react';

// Entrada al panel con la cuenta docente de Firebase (la misma de las demás
// herramientas del sitio). Las reglas de Firestore solo dejan ver los datos
// de los alumnos a esa cuenta.
export default function TeacherGate({ usuarioAjeno }) {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState(CORREO_DOCENTE);
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [entrando, setEntrando] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    setError('');
    setEntrando(true);
    try {
      await signInWithEmailAndPassword(auth, correo.trim(), clave);
    } catch (err) {
      const codigo = err?.code || '';
      setError(
        codigo.includes('invalid-credential') || codigo.includes('wrong-password') || codigo.includes('user-not-found')
          ? 'Correo o contraseña incorrectos.'
          : codigo.includes('too-many-requests')
            ? 'Demasiados intentos. Espera unos minutos.'
            : 'No se pudo entrar. Revisa tu conexión e intenta de nuevo.'
      );
      setClave('');
    }
    setEntrando(false);
  };

  return (
    <div className="min-h-screen dotted-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="card-navy p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-full bg-navy flex items-center justify-center mx-auto mb-3">
              <Lock className="w-7 h-7 text-amber" />
            </div>
            <h1 className="font-display font-extrabold text-navy text-2xl">Panel docente</h1>
            <p className="text-sm text-ink/60 mt-1">Entra con tu cuenta docente de Herramientas didácticas.</p>
          </div>

          {usuarioAjeno ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-ink/80">
                La cuenta <strong>{usuarioAjeno}</strong> no tiene acceso a este panel.
              </p>
              <Button onClick={() => signOut(auth)} className="w-full h-11 font-bold bg-navy text-cream hover:bg-navy-dark">
                Cerrar sesión y entrar con otra cuenta
              </Button>
            </div>
          ) : (
            <form onSubmit={entrar} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="correo-docente" className="text-navy text-sm">Correo</Label>
                <Input
                  id="correo-docente"
                  type="email"
                  autoComplete="username"
                  value={correo}
                  onChange={(e) => { setCorreo(e.target.value); setError(''); }}
                  className="border-2 border-navy/30 focus:border-navy bg-surface"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="clave-docente" className="text-navy text-sm">Contraseña</Label>
                <Input
                  id="clave-docente"
                  type="password"
                  autoComplete="current-password"
                  autoFocus
                  value={clave}
                  onChange={(e) => { setClave(e.target.value); setError(''); }}
                  placeholder="Tu contraseña"
                  className="border-2 border-navy/30 focus:border-navy bg-surface"
                />
                {error && <p className="text-sm text-destructive font-medium">{error}</p>}
              </div>
              <Button type="submit" disabled={!clave || !correo.trim() || entrando} className="w-full h-11 font-bold bg-navy text-cream hover:bg-navy-dark">
                {entrando ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Entrar al panel'}
              </Button>
            </form>
          )}
        </div>

        <button
          onClick={() => navigate('/')}
          className="w-full mt-4 flex items-center justify-center gap-1.5 text-sm text-navy/70 hover:text-navy"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al inicio
        </button>
      </div>
    </div>
  );
}
