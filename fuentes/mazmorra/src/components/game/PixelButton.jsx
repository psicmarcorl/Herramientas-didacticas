import React from "react";

const VARIANTS = {
  pink: "bg-[#ff2a6d] text-[#0f0a1c] border-[#ffb3cc]",
  cyan: "bg-[#05d9e8] text-[#0f0a1c] border-[#b3f7fc]",
  green: "bg-[#00ff66] text-[#0f0a1c] border-[#b3ffd1]",
  dark: "bg-[#1a102f] text-[#f6f6f6] border-[#6b4fa8]",
};

export default function PixelButton({ variant = "dark", className = "", children, ...props }) {
  return (
    <button
      {...props}
      className={`font-display text-[14px] min-h-[48px] px-4 py-3 border-4 border-double shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.3),4px_4px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[inset_-4px_-4px_0_rgba(0,0,0,0.3)] disabled:opacity-40 disabled:pointer-events-none select-none ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
