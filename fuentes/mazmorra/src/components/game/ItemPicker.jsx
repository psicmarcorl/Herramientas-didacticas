import React from "react";
import { motion } from "framer-motion";
import { ITEMS } from "@/lib/gameData";
import PixelButton from "./PixelButton";

export default function ItemPicker({ items, onChoose, onClose }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-30 bg-[#0f0a1c]/85 p-3 flex flex-col justify-end">
      <motion.div initial={{ y: 30 }} animate={{ y: 0 }} className="pixel-frame p-3 space-y-2 max-h-full overflow-y-auto">
        <h2 className="font-display text-[14px] text-[#05d9e8]">MOCHILA</h2>
        <p className="text-[18px] leading-5 text-[#a093c4]">Responde bien una pregunta para usar el objeto.</p>
        {ITEMS.map((it) => {
          const Icon = it.icon;
          return (
            <button
              key={it.id}
              disabled={!items[it.id]}
              onClick={() => onChoose(it.id)}
              className="w-full flex items-center gap-3 p-2 min-h-[56px] border-2 border-[#3b2368] bg-[#0f0a1c] text-left active:bg-[#3b2368] disabled:opacity-40"
            >
              <Icon className="w-6 h-6 shrink-0 text-[#05d9e8]" />
              <div className="flex-1 min-w-0">
                <p className="font-display text-[14px] text-[#f6f6f6]">{it.name}</p>
                <p className="text-[18px] leading-5 text-[#a093c4]">{it.desc}</p>
              </div>
              <span className="font-display text-[14px] text-[#05d9e8]">x{items[it.id]}</span>
            </button>
          );
        })}
        <PixelButton className="w-full" onClick={onClose}>CERRAR</PixelButton>
      </motion.div>
    </motion.div>
  );
}
