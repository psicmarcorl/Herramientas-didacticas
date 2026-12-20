import React, { useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb } from "lucide-react";
import QuizOption from "./QuizOption";
import PixelButton from "./PixelButton";

const LABELS = { special: "ATAQUE ESPECIAL", potion: "POCIÓN HP", item: "OBJETO" };

export default function QuizBox({ quiz, hints, onHint, onResolve }) {
  const { question } = quiz;
  const [selected, setSelected] = useState(null);
  const [removed, setRemoved] = useState([]);
  const answered = selected !== null;
  const correct = selected === question.answer;
  const canHint = !answered && hints > 0 && removed.length < 2;

  const applyHint = () => {
    const wrong = question.options.map((_, i) => i).filter((i) => i !== question.answer && !removed.includes(i));
    setRemoved([...removed, wrong[Math.floor(Math.random() * wrong.length)]]);
    onHint();
  };

  const stateOf = (i) => {
    if (removed.includes(i)) return "removed";
    if (!answered) return "idle";
    if (i === question.answer) return "correct";
    return i === selected ? "wrong" : "dim";
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-30 bg-[#0f0a1c]/90 p-3 flex flex-col">
      <motion.div initial={{ y: 30 }} animate={{ y: 0 }} className="pixel-frame flex-1 min-h-0 flex flex-col p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-[14px] text-[#ff2a6d]">¡DESAFIO!</span>
          <span className="text-[18px] text-[#05d9e8]">{LABELS[quiz.action]}</span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto mt-2 space-y-2 pr-1">
          <p className="text-[22px] leading-6 mb-3">{question.q}</p>
          {question.options.map((opt, i) => (
            <QuizOption key={i} index={i} text={opt} state={stateOf(i)} disabled={answered || removed.includes(i)} onClick={() => setSelected(i)} />
          ))}
          {answered && (
            <div className={`border-2 p-2 text-[18px] leading-5 ${correct ? "border-[#00ff66] text-[#00ff66]" : "border-[#ff0055] text-[#ff0055]"}`}>
              {correct ? "¡Correcto! " : "¡Incorrecto! Pierdes tu turno. "}
              <span className="text-[#f6f6f6]">{question.explain}</span>
            </div>
          )}
        </div>
        <div className="pt-3">
          {answered ? (
            <PixelButton variant={correct ? "green" : "pink"} className="w-full" onClick={() => onResolve(correct)}>CONTINUAR ▶</PixelButton>
          ) : (
            <PixelButton variant="cyan" className="w-full flex items-center justify-center gap-2" disabled={!canHint} onClick={applyHint}>
              <Lightbulb className="w-4 h-4" /> PISTA ({hints})
            </PixelButton>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
