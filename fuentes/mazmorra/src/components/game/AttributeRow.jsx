import React from "react";
import { Plus, Minus } from "lucide-react";
import { MAX_ATTR } from "@/lib/gameData";

function Step({ onClick, disabled, children, label }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="w-11 h-11 flex items-center justify-center bg-[#0f0a1c] border-4 border-double border-[#6b4fa8] text-[#f6f6f6] active:translate-y-[2px] disabled:opacity-30"
    >
      {children}
    </button>
  );
}

export default function AttributeRow({ attr, value, detail, canInc, canDec, onInc, onDec }) {
  const Icon = attr.icon;
  return (
    <div className="pixel-frame p-3 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Icon className="w-5 h-5 shrink-0" style={{ color: attr.color }} />
          <span className="font-display text-[14px]" style={{ color: attr.color }}>{attr.name}</span>
        </div>
        <p className="text-[18px] leading-5 text-[#a093c4] mt-1">{attr.desc}</p>
        <div className="flex items-center gap-1 mt-2">
          {Array.from({ length: MAX_ATTR }).map((_, i) => (
            <span key={i} className="w-5 h-3 border-2 border-[#0f0a1c]" style={{ background: i < value ? attr.color : "#3b2368" }} />
          ))}
          <span className="ml-2 text-[18px] leading-none text-[#f6f6f6]">{detail}</span>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Step onClick={onInc} disabled={!canInc} label={`Subir ${attr.name}`}><Plus className="w-5 h-5" /></Step>
        <Step onClick={onDec} disabled={!canDec} label={`Bajar ${attr.name}`}><Minus className="w-5 h-5" /></Step>
      </div>
    </div>
  );
}
