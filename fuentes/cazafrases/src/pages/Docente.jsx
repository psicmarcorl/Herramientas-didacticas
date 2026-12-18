import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { downloadCSV } from '@/lib/csv';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import GroupsView from '@/components/teacher/GroupsView';
import StudentDetail from '@/components/teacher/StudentDetail';
import PhraseBankAdmin from '@/components/teacher/PhraseBankAdmin';
import MasEscapadas from '@/components/teacher/MasEscapadas';
import TeacherGate from '@/components/teacher/TeacherGate';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/api/base44Client';
import { CORREO_DOCENTE } from '@/firebase-config';
import { Users, BookOpen, AlertTriangle, LogOut, Home as HomeIcon, Download } from 'lucide-react';

const TABS = [
  { id: 'grupos', label: 'Grupos y estudiantes', icon: Users },
  { id: 'escapadas', label: 'Las que más se escapan', icon: AlertTriangle },
  { id: 'banco', label: 'Banco de frases', icon: BookOpen },
];

export default function Docente() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('grupos');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedGrupo, setSelectedGrupo] = useState(null);
  const [grupos, setGrupos] = useState([]);
  const [partidas, setPartidas] = useState([]);
  const [loading, setLoading] = useState(true);
  // undefined = revisando la sesión; null = sin sesión; objeto = usuario de Firebase
  const [usuario, setUsuario] = useState(undefined);
  useEffect(() => onAuthStateChanged(auth, (u) => setUsuario(u || null)), []);
  const desbloqueado = !!usuario && (usuario.email || '').toLowerCase() === CORREO_DOCENTE;

  const cargarGrupos = async () => {
    const res = await base44.entities.Grupo.filter({}, { sort: 'nombre', limit: 200 });
    setGrupos(res.items || []);
  };

  const cargarPartidas = async () => {
    const res = await base44.entities.Partida.filter({}, { sort: '-fecha', limit: 500 });
    setPartidas(res.items || []);
  };

  useEffect(() => {
    if (!desbloqueado) return;
    (async () => {
      try {
        await Promise.all([cargarGrupos(), cargarPartidas()]);
      } catch {}
      setLoading(false);
    })();
  }, [desbloqueado]);

  const exportar = () => {
    const rows = partidas.map((p) => ({
      Alumno: p.alumno,
      Grupo: p.grupo,
      Fecha: p.fecha ? new Date(p.fecha).toLocaleString('es-MX') : '',
      Nivel_alcanzado: p.nivel_alcanzado,
      Puntaje: p.puntaje,
      Atrapadas: (p.atrapadas || []).length,
      Escapadas: (p.escapadas || []).length,
      Errores: (p.errores || []).length,
      Insignias: (p.insignias || []).join('; '),
    }));
    downloadCSV(`cazafrases_partidas_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  if (usuario === undefined) {
    return (
      <div className="min-h-screen dotted-bg flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (!desbloqueado) {
    return <TeacherGate usuarioAjeno={usuario ? usuario.email : ''} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen dotted-bg flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-navy/20 border-t-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (selectedStudent) {
    return (
      <StudentDetail
        alumno={selectedStudent}
        grupoNombre={selectedGrupo}
        onBack={() => setSelectedStudent(null)}
      />
    );
  }

  return (
    <div className="min-h-screen dotted-bg">
      <header className="bg-navy text-cream shadow-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-6 h-6 text-amber flex-shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-lg leading-tight truncate">Panel docente</div>
              <div className="text-[11px] text-cream/60 leading-tight truncate">Cazafrases · UPN 112 Celaya</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="text-cream hover:bg-cream/10" onClick={exportar}>
              <Download className="w-4 h-4 mr-1.5" /> Exportar
            </Button>
            <Button variant="ghost" size="sm" className="text-cream hover:bg-cream/10" onClick={() => navigate('/')}>
              <HomeIcon className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="text-cream hover:bg-cream/10" onClick={async () => { await base44.auth.logout(); navigate('/'); }}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === t.id ? 'bg-navy text-cream shadow-md' : 'bg-surface text-navy hover:bg-navy/5'
              }`}
              style={{ border: `2px solid ${tab === t.id ? 'hsl(var(--navy-dark))' : 'hsl(var(--navy) / 0.25)'}` }}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'grupos' && (
          <GroupsView
            grupos={grupos}
            partidas={partidas}
            onReload={async () => { await cargarGrupos(); await cargarPartidas(); }}
            onSelectStudent={(alumno, grupoNombre) => { setSelectedGrupo(grupoNombre); setSelectedStudent(alumno); }}
          />
        )}
        {tab === 'escapadas' && <MasEscapadas grupos={grupos} partidas={partidas} />}
        {tab === 'banco' && <PhraseBankAdmin />}
      </div>
    </div>
  );
}