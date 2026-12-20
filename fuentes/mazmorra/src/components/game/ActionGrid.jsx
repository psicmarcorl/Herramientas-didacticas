import React from "react";
import { Swords, Sparkles, FlaskConical, Backpack } from "lucide-react";
import PixelButton from "./PixelButton";

function ActionButton({ variant, icon: Icon, title, sub, ...props }) {
  return (
    <PixelButton variant={variant} className="flex flex-col items-start justify-center gap-1 text-left min-h-[70px] px-3 py-2" {...props}>
      <span className="flex items-center gap-2"><Icon className="w-4 h-4 shrink-0" />{title}</span>
      <span className="font-body text-[18px] leading-none">{sub}</span>
    </PixelButton>
  );
}

export default function ActionGrid({ disabled, stats, cooldown, canSpecial, canPotion, potions, itemCount, onAttack, onSpecial, onPotion, onItems }) {
  const specialSub = cooldown > 0 ? `Espera ${cooldown} turno${cooldown > 1 ? "s" : ""}` : `${stats.mpCost} MP · pregunta`;
  return (
    <div className="grid grid-cols-2 gap-3 p-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-[#1a102f] border-t-4 border-double border-[#3b2368]">
      <ActionButton variant="dark" icon={Swords} title="ATAQUE" sub="Normal · directo" disabled={disabled} onClick={onAttack} />
      <ActionButton variant="pink" icon={Sparkles} title="ESPECIAL" sub={specialSub} disabled={disabled || !canSpecial} onClick={onSpecial} />
      <ActionButton variant="green" icon={FlaskConical} title="POCION" sub={`x${potions} · pregunta`} disabled={disabled || !canPotion} onClick={onPotion} />
      <ActionButton variant="cyan" icon={Backpack} title="ITEMS" sub={`${itemCount} · pregunta`} disabled={disabled || itemCount === 0} onClick={onItems} />
    </div>
  );
}
