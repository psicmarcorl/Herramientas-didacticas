import React from "react";
import { motion } from "framer-motion";

export default function StatBar({ label, value, max, color }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="flex items-center gap-2">
      {label && <span className="font-display text-[14px] w-9" style={{ color }}>{label}</span>}
      <div className="flex-1 h-5 bg-[#0f0a1c] border-2 border-[#3b2368] p-[2px]">
        <motion.div
          className="h-full"
          style={{ background: color, backgroundImage: "repeating-linear-gradient(90deg, transparent 0 6px, rgba(0,0,0,0.3) 6px 8px)" }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.35 }}
        />
      </div>
      <span className="text-[20px] leading-none min-w-[64px] text-right tabular-nums">{Math.ceil(value)}/{max}</span>
    </div>
  );
}
