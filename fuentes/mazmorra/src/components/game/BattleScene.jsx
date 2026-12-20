import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import PixelSprite from "./PixelSprite";
import StatBar from "./StatBar";
import Torch from "./Torch";
import { SHAPES, HERO_COLORS } from "@/lib/sprites";

const SHAKE = { x: [0, -8, 8, -5, 5, 0] };

export default function BattleScene({ enemy, enemyHp, fx, shield }) {
  const dead = enemyHp <= 0;
  const enemyHit = fx?.target === "enemy";
  const playerHit = fx?.target === "player" && fx.text.startsWith("-");
  return (
    <div className="dungeon-bg relative flex-1 min-h-[190px] overflow-hidden">
      <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-b from-[#1f1438] to-[#0f0a1c] border-t-4 border-[#2a1a4a]" />
      <Torch className="left-4 top-[34%]" />
      <Torch className="right-4 top-[34%]" />

      <div className="absolute left-3 right-3 top-3 z-10 pixel-frame px-3 py-2">
        <p className="font-display text-[14px] mb-1" style={{ color: enemy.colors.M }}>{enemy.name}</p>
        <StatBar value={enemyHp} max={enemy.hp} color="#ff0055" />
      </div>

      <div className="absolute right-[8%] top-[34%] w-[38%] max-w-[170px]">
        <div className="absolute -bottom-2 left-[10%] right-[10%] h-3 bg-black/50 rounded-[50%]" />
        <motion.div key={enemyHit ? fx.key : "e"} animate={enemyHit ? SHAKE : { x: 0 }} transition={{ duration: 0.4 }}>
          <motion.div animate={dead ? { opacity: 0, scale: 0.5, y: 20 } : { y: [0, -6, 0] }} transition={dead ? { duration: 0.8 } : { repeat: Infinity, duration: 1.6 }}>
            <PixelSprite rows={SHAPES[enemy.shape]} colors={{ k: "#000000", W: "#f6f6f6", ...enemy.colors }} />
          </motion.div>
        </motion.div>
      </div>

      <div className="absolute left-[10%] bottom-[7%] w-[26%] max-w-[115px]">
        <div className="absolute -bottom-1 left-[5%] right-[5%] h-3 bg-black/50 rounded-[50%]" />
        <motion.div key={playerHit ? fx.key : "p"} animate={playerHit ? SHAKE : { x: 0 }} transition={{ duration: 0.4 }}>
          <motion.div animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
            <PixelSprite rows={SHAPES.hero} colors={HERO_COLORS} />
          </motion.div>
        </motion.div>
        {shield && <ShieldCheck className="absolute -top-3 -right-4 w-7 h-7 text-[#05d9e8]" />}
      </div>

      <AnimatePresence>
        {fx && (
          <motion.span
            key={fx.key}
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -44 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
            className={`absolute z-20 font-display text-[16px] ${fx.target === "enemy" ? "right-[14%] top-[36%]" : "left-[10%] bottom-[42%]"}`}
            style={{ color: fx.color, textShadow: "2px 2px 0 #000" }}
          >
            {fx.text}
          </motion.span>
        )}
      </AnimatePresence>
      {fx?.flash && (
        <motion.div key={`f${fx.key}`} className="absolute inset-0 z-10 pointer-events-none" style={{ background: fx.flash }} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 0.5 }} />
      )}
    </div>
  );
}
