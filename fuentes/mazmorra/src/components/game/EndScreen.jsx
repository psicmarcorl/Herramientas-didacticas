import React from "react";
import { motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import PixelSprite from "./PixelSprite";
import PixelButton from "./PixelButton";
import { SHAPES, HERO_COLORS } from "@/lib/sprites";

export default function EndScreen({ win, enemy, floor, onRestart }) {
  const sprite = win
    ? <PixelSprite rows={SHAPES.hero} colors={HERO_COLORS} />
    : <PixelSprite rows={SHAPES[enemy.shape]} colors={{ k: "#000000", W: "#f6f6f6", ...enemy.colors }} />;
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-6">
      <motion.div className="w-32" animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.4 }}>{sprite}</motion.div>
      <h1 className={`font-display text-[22px] leading-[1.5] ${win ? "text-[#00ff66]" : "text-[#ff0055]"}`}>{win ? "¡VICTORIA!" : "GAME OVER"}</h1>
      <p className="text-[22px] leading-7 text-[#a093c4]">
        {win
          ? "Derrotaste a todas las formas de discriminación. ¡La mazmorra ahora es un lugar de respeto e igualdad!"
          : `${enemy.name} te venció en el piso ${floor + 1}. Repasa, mejora tus atributos y vuelve a intentarlo.`}
      </p>
      <PixelButton variant="pink" onClick={onRestart} className="flex items-center gap-2">
        <RotateCcw className="w-4 h-4" /> {win ? "JUGAR DE NUEVO" : "REINTENTAR"}
      </PixelButton>
    </div>
  );
}
