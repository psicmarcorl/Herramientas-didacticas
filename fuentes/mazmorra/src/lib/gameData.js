import { Heart, BookOpen, Shield, Zap, ShieldCheck, Droplet, Bomb } from "lucide-react";

export const MAX_ATTR = 5;
export const START_POINTS = 5;

export const ATTRIBUTES = [
  { key: "empatia", name: "EMPATIA", icon: Heart, color: "#ff2a6d", desc: "Tu ataque especial espera menos turnos y gasta menos MP." },
  { key: "sabiduria", name: "SABIDURIA", icon: BookOpen, color: "#05d9e8", desc: "Pistas por piso que eliminan respuestas incorrectas." },
  { key: "resistencia", name: "RESISTENCIA", icon: Shield, color: "#00ff66", desc: "Aumenta tu HP máximo en 15 por punto." },
  { key: "conciencia", name: "CONCIENCIA", icon: Zap, color: "#ffe600", desc: "Más probabilidad y más daño de golpe crítico." },
];

export const ITEMS = [
  { id: "escudo", name: "ESCUDO", icon: ShieldCheck, desc: "Escudo del Respeto: el próximo golpe enemigo hace la mitad de daño." },
  { id: "eter", name: "ETER", icon: Droplet, desc: "Éter de Empatía: recupera 20 MP." },
  { id: "bomba", name: "BOMBA", icon: Bomb, desc: "Bomba de Igualdad: gran daño directo al jefe." },
];

export const INITIAL_ITEMS = { escudo: 1, eter: 2, bomba: 1 };

export const ENEMIES = [
  { name: "RACISMO", type: "racismo", shape: "demon", colors: { M: "#ff2a6d", D: "#7a0f3a", E: "#ffe600" }, hp: 45, atk: 7, intro: "Discrimina por origen étnico o color de piel.", attack: "lanza un estereotipo" },
  { name: "SEXISMO", type: "sexismo", shape: "ghost", colors: { M: "#b967ff", D: "#4b1d7a", E: "#05d9e8" }, hp: 55, atk: 8, intro: "Discrimina por sexo o género.", attack: "impone un rol de género" },
  { name: "EDADISMO", type: "edadismo", shape: "demon", colors: { M: "#ff9f1c", D: "#7a3e00", E: "#f6f6f6" }, hp: 65, atk: 9, intro: "Discrimina por la edad.", attack: "te llama \"demasiado joven\"" },
  { name: "CAPACITISMO", type: "capacitismo", shape: "golem", colors: { M: "#00c2a8", D: "#005c50", E: "#ff2a6d" }, hp: 75, atk: 11, intro: "Discrimina a personas con discapacidad.", attack: "levanta una barrera" },
  { name: "XENOFOBIA", type: "xenofobia", shape: "ghost", colors: { M: "#ffe600", D: "#7a6a00", E: "#ff0055" }, hp: 85, atk: 12, intro: "Rechaza a las personas extranjeras.", attack: "grita \"¡vuelve a tu país!\"" },
  { name: "HOMOFOBIA", type: "homofobia", shape: "demon", colors: { M: "#ff0055", D: "#5c0020", E: "#00ff66" }, hp: 95, atk: 13, intro: "Discrimina por orientación sexual.", attack: "lanza un insulto de odio" },
  { name: "INTOLERANCIA", type: "general", shape: "golem", colors: { M: "#6b3fd4", D: "#2a1552", E: "#ff2a6d" }, hp: 130, atk: 15, intro: "La jefa final: la raíz de toda discriminación.", attack: "desata su furia" },
];

export function derivedStats(attrs, level) {
  return {
    maxHp: 60 + attrs.resistencia * 15 + (level - 1) * 5,
    maxMp: 30,
    mpCost: 16 - attrs.empatia * 2,
    cooldown: [3, 2, 2, 1, 1, 0][attrs.empatia],
    critChance: 0.05 + attrs.conciencia * 0.08,
    critMult: 1.5 + attrs.conciencia * 0.15,
    hints: attrs.sabiduria,
  };
}
