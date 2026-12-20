import React from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function DialogueBox({ text, busy }) {
  return (
    <div className="px-3 pt-2">
      <div className="pixel-frame px-3 py-2 min-h-[84px] relative">
        <AnimatePresence mode="wait">
          <motion.p key={text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-[20px] leading-6 pr-4">
            {text}
          </motion.p>
        </AnimatePresence>
        {!busy && (
          <motion.span className="absolute right-3 bottom-1 text-[#ff2a6d] text-[18px]" animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 1 }}>
            ▼
          </motion.span>
        )}
      </div>
    </div>
  );
}
