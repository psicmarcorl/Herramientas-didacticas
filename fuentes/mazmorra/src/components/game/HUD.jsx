import React from "react";
import { Star } from "lucide-react";
import StatBar from "./StatBar";

export default function HUD({ hp, maxHp, mp, maxMp, level, floor, total, points }) {
  return (
    <div className="px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2 space-y-2 bg-[#1a102f] border-b-4 border-double border-[#3b2368]">
      <div className="flex items-center justify-between">
        <span className="font-display text-[14px] text-[#05d9e8]">NV {level}</span>
        <span className="font-display text-[14px] text-[#a093c4]">PISO {floor + 1}/{total}</span>
        <span className="font-display text-[14px] text-[#ffe600] flex items-center gap-1">
          <Star className="w-4 h-4 fill-[#ffe600]" />
          {points}
        </span>
      </div>
      <StatBar label="HP" value={hp} max={maxHp} color={hp / maxHp < 0.3 ? "#ff0055" : "#00ff66"} />
      <StatBar label="MP" value={mp} max={maxMp} color="#05d9e8" />
    </div>
  );
}
