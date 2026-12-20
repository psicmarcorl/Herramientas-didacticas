import React from "react";
import { motion } from "framer-motion";
import { ATTRIBUTES, ENEMIES } from "@/lib/gameData";
import { MAX_ATTR } from "@/lib/gameData";
import AttributeRow from "./AttributeRow";
import PixelButton from "./PixelButton";

export default function AttributeMenu({ phase, attrs, base, points, stats, nextFloor, onChange, onStart }) {
  const isSetup = phase === "setup";
  const details = {
    empatia: `Espera ${stats.cooldown} · ${stats.mpCost} MP`,
    sabiduria: `${stats.hints} pistas/piso`,
    resistencia: `HP máx ${stats.maxHp}`,
    conciencia: `Crít ${Math.round(stats.critChance * 100)}% · x${stats.critMult.toFixed(2)}`,
  };
  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 overflow-y-auto px-3 pt-3 pb-3 space-y-3">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-center py-1">
          <h1 className="font-display text-[20px] leading-[1.5] text-[#ff2a6d]">{isSetup ? "MAZMORRA DE LA IGUALDAD" : "¡PISO SUPERADO!"}</h1>
          <p className="text-[20px] leading-6 text-[#a093c4] mt-2">
            {isSetup
              ? "Siete monstruos de la discriminación dominan la mazmorra. Reparte tus puntos y derrótalos con conocimiento."
              : `Subes de nivel, ganas +2 puntos y +1 poción. Próximo jefe: ${ENEMIES[nextFloor].name}.`}
          </p>
        </motion.div>
        <div className="pixel-frame flex items-center justify-between px-3 py-2">
          <span className="font-display text-[14px]">PUNTOS</span>
          <span className="font-display text-[22px] text-[#ffe600]">{points}</span>
        </div>
        {ATTRIBUTES.map((a) => (
          <AttributeRow
            key={a.key}
            attr={a}
            value={attrs[a.key]}
            detail={details[a.key]}
            canInc={points > 0 && attrs[a.key] < MAX_ATTR}
            canDec={attrs[a.key] > base[a.key]}
            onInc={() => onChange(a.key, 1)}
            onDec={() => onChange(a.key, -1)}
          />
        ))}
      </div>
      <div className="p-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t-4 border-double border-[#3b2368] bg-[#1a102f]">
        <PixelButton variant="pink" className="w-full" onClick={onStart}>
          {isSetup ? "▶ ENTRAR A LA MAZMORRA" : `▶ IR AL PISO ${nextFloor + 1}`}
        </PixelButton>
      </div>
    </div>
  );
}
