import React from "react";
import { motion } from "framer-motion";

export default function Torch({ className = "" }) {
  return (
    <div className={`absolute flex flex-col items-center ${className}`}>
      <motion.div
        className="w-3 h-4 bg-[#ffb800]"
        style={{ boxShadow: "0 0 18px 8px rgba(255,120,0,0.4)" }}
        animate={{ opacity: [1, 0.6, 1], scaleY: [1, 1.25, 0.9, 1] }}
        transition={{ repeat: Infinity, duration: 0.8 }}
      />
      <div className="w-2 h-5 bg-[#5c3a1a]" />
    </div>
  );
}
