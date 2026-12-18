import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { loadSession } from '@/lib/gameSession';
import Podio from '@/components/game/Podio';
import RankingTable from '@/components/game/RankingTable';
import { Button } from '@/components/ui/button';
import { Trophy, Home as HomeIcon, Loader2, RefreshCw } from 'lucide-react';

export default function Ranking() {
  const navigate = useNavigate();
  const session = loadSession();
  const [filas, setFilas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actualizado, setActualizado] = useState(null);

  const cargar = async () => {
    try {
      const res = await base44.entities.Partida.aggregate({
        groupBy: 'alumno',
        max: 'puntaje',
        sort: '-max_puntaje',
        limit: 200,
      });
      setFilas(res.rows || []);
      setActualizado(new Date());
    } catch {
      setFilas([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
    const unsubscribe = base44.entities.Partida.subscribe(() => cargar());
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const destacado = session?.alumno;

  return (
    <div className="min-h-screen dotted-bg">
      <header className="bg-navy text-cream shadow-md sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-6 h-6 text-amber flex-shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-lg leading-tight truncate">Podio y puntajes</div>
              <div className="text-[11px] text-cream/60 leading-tight truncate">Cazafrases · UPN 112 Celaya</div>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="text-cream hover:bg-cream/10" onClick={() => navigate('/')}>
            <HomeIcon className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-navy animate-spin" />
          </div>
        ) : (
          <>
            <div className="text-center mb-5">
              <h1 className="font-display font-extrabold text-navy text-2xl sm:text-3xl">Primeros 3 lugares</h1>
              <p className="text-sm text-ink/60 mt-1">Se actualiza solo cada vez que alguien termina una partida.</p>
            </div>

            <div className="card-navy p-5 sm:p-8 mb-6">
              <Podio filas={filas} destacado={destacado} />
            </div>

            {filas.length === 0 ? (
              <p className="text-center text-sm text-ink/60 py-4">
                Todavía nadie ha terminado una partida. ¡Sé el primero en subir al podio!
              </p>
            ) : filas.length > 3 ? (
              <>
                <h2 className="text-sm font-bold text-navy mb-2">Y el resto de la tabla</h2>
                <RankingTable filas={filas.slice(3)} desde={4} destacado={destacado} />
              </>
            ) : (
              <p className="text-center text-sm text-ink/60 py-4">Aún no hay más alumnos en la tabla.</p>
            )}

            <div className="flex items-center justify-center gap-1.5 mt-5 text-[11px] text-ink/50">
              <RefreshCw className="w-3.5 h-3.5" />
              {actualizado ? `Última actualización: ${actualizado.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}` : 'Sin datos'}
            </div>
          </>
        )}
      </div>
    </div>
  );
}