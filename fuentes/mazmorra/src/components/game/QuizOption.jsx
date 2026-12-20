import React from "react";

const STYLES = {
  idle: "border-[#3b2368] bg-[#0f0a1c] active:bg-[#3b2368]",
  correct: "border-[#00ff66] bg-[#00ff66]/15",
  wrong: "border-[#ff0055] bg-[#ff0055]/15",
  removed: "border-[#3b2368] bg-[#0f0a1c] opacity-30 line-through",
  dim: "border-[#3b2368] bg-[#0f0a1c] opacity-60",
};

export default function QuizOption({ index, text, state, disabled, onClick }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`w-full flex items-start gap-3 text-left px-3 py-2 min-h-[48px] border-2 text-[20px] leading-6 text-[#f6f6f6] ${STYLES[state]}`}
    >
      <span className="font-display text-[14px] text-[#ff2a6d] pt-1">{"ABCD"[index]}</span>
      <span>{text}</span>
    </button>
  );
}
