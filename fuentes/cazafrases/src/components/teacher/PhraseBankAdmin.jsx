import React, { useState, useEffect } from 'react';
import { base44, crearEnLote } from '@/api/base44Client';
import { FRASES_INICIALES, GRUPOS_INICIALES } from '@/lib/semilla';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Pencil, Power, Check, Trash2, Loader2, Filter, Inbox } from 'lucide-react';

const NIVELES = { 1: 'Lo evidente', 2: 'Lo normalizado', 3: 'Lo disfrazado' };

const VACIO = { texto: '', nivel: 1, es_colonial: true, categoria: '', por_que: '', alternativa: '', activa: true, aprobada: true, propuesta_por: '' };

export default function PhraseBankAdmin() {
  const [frases, setFrases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtroNivel, setFiltroNivel] = useState('todos');
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [editando, setEditando] = useState(null); // frase o nueva
  const [open, setOpen] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    setLoading(true);
    try {
      const res = await base44.entities.Frase.filter({}, { sort: '-created_date', limit: 500 });
      setFrases(res.items || []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { cargar(); }, []);

  // Banco inicial: las 70 frases y los 3 grupos de la versión anterior (Base44).
  const [sembrando, setSembrando] = useState(false);
  const cargarSemilla = async () => {
    if (!confirm('¿Cargar las 70 frases y los 3 grupos de la versión anterior?')) return;
    setSembrando(true);
    try {
      const frasesNuevas = FRASES_INICIALES.map(([texto, nivel, es_colonial, categoria, por_que, alternativa]) => ({
        texto, nivel, es_colonial, categoria, por_que, alternativa,
        activa: true, aprobada: true, propuesta_por: '',
      }));
      await crearEnLote('Frase', frasesNuevas);
      for (const g of GRUPOS_INICIALES) {
        const ya = await base44.entities.Grupo.filter({ codigo: g.codigo }, { limit: 1 });
        if (!ya.items.length) await base44.entities.Grupo.create(g);
      }
      window.location.reload();
    } catch (err) {
      alert('No se pudo cargar el banco inicial: ' + (err?.message || err));
      setSembrando(false);
    }
  };

  const abrirNuevo = () => { setEditando({ ...VACIO }); setOpen(true); };
  const abrirEditar = (f) => { setEditando({ ...f }); setOpen(true); };

  const guardar = async () => {
    if (!editando.texto.trim()) return;
    setGuardando(true);
    try {
      if (editando.id) {
        const { id, ...data } = editando;
        await base44.entities.Frase.update(id, data);
      } else {
        await base44.entities.Frase.create(editando);
      }
      setOpen(false);
      await cargar();
    } catch {}
    setGuardando(false);
  };

  const toggleActiva = async (f) => {
    await base44.entities.Frase.update(f.id, { activa: !f.activa });
    await cargar();
  };

  const aprobar = async (f) => {
    await base44.entities.Frase.update(f.id, { aprobada: true, activa: true });
    await cargar();
  };

  const eliminar = async (f) => {
    if (!confirm(`¿Eliminar la frase “${f.texto}”?`)) return;
    await base44.entities.Frase.delete(f.id);
    await cargar();
  };

  const visibles = frases.filter((f) => {
    if (filtroNivel !== 'todos' && f.nivel !== Number(filtroNivel)) return false;
    if (soloPendientes && f.aprobada) return false;
    return true;
  });

  const pendientesCount = frases.filter((f) => !f.aprobada).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="font-display font-extrabold text-navy text-xl">Banco de frases</h2>
        <Button size="sm" className="bg-navy text-cream hover:bg-navy-dark" onClick={abrirNuevo}>
          <Plus className="w-4 h-4 mr-1" /> Nueva frase
        </Button>
      </div>

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Filter className="w-4 h-4 text-navy/50" />
          <select
            value={filtroNivel}
            onChange={(e) => setFiltroNivel(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-surface text-navy text-sm font-semibold"
            style={{ border: '2px solid hsl(var(--navy) / 0.25)' }}
          >
            <option value="todos">Todos los niveles</option>
            <option value="1">Nivel 1</option>
            <option value="2">Nivel 2</option>
            <option value="3">Nivel 3</option>
          </select>
        </div>
        <button
          onClick={() => setSoloPendientes((v) => !v)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold ${soloPendientes ? 'bg-amber text-navy-dark' : 'bg-surface text-navy'}`}
          style={{ border: '2px solid hsl(var(--navy) / 0.25)' }}
        >
          <Inbox className="w-4 h-4" /> Pendientes ({pendientesCount})
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 text-navy animate-spin" /></div>
      ) : frases.length === 0 ? (
        <div className="card-navy p-6 text-center space-y-3">
          <p className="text-sm text-ink/70">Tu banco de frases está vacío.</p>
          <Button onClick={cargarSemilla} disabled={sembrando} className="bg-navy text-cream hover:bg-navy-dark">
            {sembrando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            Cargar las 70 frases y los 3 grupos de la versión anterior
          </Button>
        </div>
      ) : visibles.length === 0 ? (
        <div className="card-navy p-6 text-center text-ink/50 text-sm">No hay frases con este filtro.</div>
      ) : (
        <div className="space-y-2">
          {visibles.map((f) => (
            <div key={f.id} className="card-navy p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-sm font-semibold text-ink leading-snug">“{f.texto}”</span>
                    {!f.aprobada && (
                      <span className="px-2 py-0.5 rounded-full bg-amber/20 text-amber text-[11px] font-bold">Pendiente</span>
                    )}
                    {f.propuesta_por && (
                      <span className="text-[11px] text-ink/50">propuesta por {f.propuesta_por}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap text-[11px]">
                    <span className="px-1.5 py-0.5 rounded bg-navy/10 text-navy font-semibold">N{f.nivel}</span>
                    {f.es_colonial ? (
                      <span className="text-coral font-semibold">Colonizadora</span>
                    ) : (
                      <span className="text-mint font-semibold">Neutral</span>
                    )}
                    {f.categoria && <span className="text-ink/50">· {f.categoria}</span>}
                    {!f.activa && <span className="text-ink/40">· inactiva</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {!f.aprobada && (
                    <Button size="sm" variant="ghost" className="h-8 px-2 text-mint hover:bg-mint/10" onClick={() => aprobar(f)} title="Aprobar">
                      <Check className="w-4 h-4" />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="h-8 px-2 text-navy hover:bg-navy/10" onClick={() => abrirEditar(f)} title="Editar">
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 px-2 text-ink/60 hover:bg-ink/10" onClick={() => toggleActiva(f)} title={f.activa ? 'Desactivar' : 'Activar'}>
                    <Power className="w-4 h-4" />
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 px-2 text-coral hover:bg-coral/10" onClick={() => eliminar(f)} title="Eliminar">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editando?.id ? 'Editar frase' : 'Nueva frase'}</DialogTitle>
          </DialogHeader>
          {editando && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">Texto de la frase</Label>
                <Textarea value={editando.texto} onChange={(e) => setEditando({ ...editando, texto: e.target.value })} className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-navy text-sm">Nivel</Label>
                  <Select value={String(editando.nivel)} onValueChange={(v) => setEditando({ ...editando, nivel: Number(v) })}>
                    <SelectTrigger className="border-2 border-navy/30 bg-surface"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 · Lo evidente</SelectItem>
                      <SelectItem value="2">2 · Lo normalizado</SelectItem>
                      <SelectItem value="3">3 · Lo disfrazado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-navy text-sm">Tipo</Label>
                  <Select value={editando.es_colonial ? 'colonial' : 'neutral'} onValueChange={(v) => setEditando({ ...editando, es_colonial: v === 'colonial' })}>
                    <SelectTrigger className="border-2 border-navy/30 bg-surface"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="colonial">Colonizadora</SelectItem>
                      <SelectItem value="neutral">Neutral</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">Categoría</Label>
                <Input value={editando.categoria || ''} onChange={(e) => setEditando({ ...editando, categoria: e.target.value })} className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">¿Por qué es colonizadora?</Label>
                <Textarea value={editando.por_que || ''} onChange={(e) => setEditando({ ...editando, por_que: e.target.value })} className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-navy text-sm">Alternativa</Label>
                <Input value={editando.alternativa || ''} onChange={(e) => setEditando({ ...editando, alternativa: e.target.value })} className="border-2 border-navy/30 focus:border-navy bg-surface" />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-navy font-semibold cursor-pointer">
                  <input type="checkbox" checked={editando.activa} onChange={(e) => setEditando({ ...editando, activa: e.target.checked })} className="w-4 h-4" />
                  Activa
                </label>
                <label className="flex items-center gap-2 text-sm text-navy font-semibold cursor-pointer">
                  <input type="checkbox" checked={editando.aprobada} onChange={(e) => setEditando({ ...editando, aprobada: e.target.checked })} className="w-4 h-4" />
                  Aprobada
                </label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={guardar} disabled={guardando} className="bg-navy text-cream hover:bg-navy-dark">
              {guardando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}