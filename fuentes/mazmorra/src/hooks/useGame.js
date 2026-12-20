import { useState, useRef } from "react";
import { ENEMIES, INITIAL_ITEMS, MAX_ATTR, START_POINTS, derivedStats } from "@/lib/gameData";
import { pickQuestion } from "@/lib/questions";

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const ZERO = { empatia: 0, sabiduria: 0, resistencia: 0, conciencia: 0 };

export default function useGame() {
  const [phase, setPhase] = useState("setup");
  const [attrs, setAttrs] = useState(ZERO);
  const [base, setBase] = useState(ZERO);
  const [points, setPoints] = useState(START_POINTS);
  const [level, setLevel] = useState(1);
  const [floor, setFloor] = useState(0);
  const [player, setPlayer] = useState({ hp: 60, mp: 30 });
  const [enemyHp, setEnemyHp] = useState(ENEMIES[0].hp);
  const [potions, setPotions] = useState(3);
  const [items, setItems] = useState(INITIAL_ITEMS);
  const [cooldown, setCooldown] = useState(0);
  const [shield, setShield] = useState(false);
  const [hints, setHints] = useState(0);
  const [log, setLog] = useState("");
  const [busy, setBusy] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [itemsOpen, setItemsOpen] = useState(false);
  const [fx, setFx] = useState(null);
  const used = useRef(new Set());

  const stats = derivedStats(attrs, level);
  const enemy = ENEMIES[floor];
  const showFx = (target, text, color, flash) => setFx({ target, text, color, flash, key: Date.now() + Math.random() });

  const changeAttr = (key, delta) => {
    if (delta > 0 && (points <= 0 || attrs[key] >= MAX_ATTR)) return;
    if (delta < 0 && attrs[key] <= base[key]) return;
    setAttrs({ ...attrs, [key]: attrs[key] + delta });
    setPoints(points - delta);
  };

  const startFloor = () => {
    const next = phase === "setup" ? 0 : floor + 1;
    const e = ENEMIES[next];
    setFloor(next);
    setEnemyHp(e.hp);
    setPlayer(phase === "setup" ? { hp: stats.maxHp, mp: stats.maxMp } : { hp: Math.min(stats.maxHp, player.hp + Math.ceil(stats.maxHp / 2)), mp: stats.maxMp });
    setHints(attrs.sabiduria);
    setCooldown(0);
    setShield(false);
    setBusy(false);
    setQuiz(null);
    setFx(null);
    setLog(`Piso ${next + 1}: ¡${e.name} aparece! ${e.intro}`);
    setPhase("battle");
  };

  const winFloor = () => {
    setBusy(false);
    if (floor === ENEMIES.length - 1) return setPhase("win");
    setLevel(level + 1);
    setPoints((p) => p + 2);
    setPotions((p) => p + 1);
    setBase({ ...attrs });
    setPhase("upgrade");
  };

  const enemyTurn = (hp, mp, shieldOn) => {
    setBusy(true);
    setTimeout(() => {
      let dmg = rand(enemy.atk - 2, enemy.atk + 3);
      if (shieldOn) dmg = Math.ceil(dmg / 2);
      const newHp = Math.max(0, hp - dmg);
      setPlayer({ hp: newHp, mp: Math.min(stats.maxMp, mp + 4) });
      setShield(false);
      setCooldown((c) => Math.max(0, c - 1));
      showFx("player", `-${dmg}`, "#ff0055");
      setLog(`${enemy.name} ${enemy.attack}. ¡Recibes ${dmg} de daño!${shieldOn ? " (El escudo lo redujo)" : ""}`);
      if (newHp <= 0) return setTimeout(() => setPhase("gameover"), 1000);
      setBusy(false);
    }, 1000);
  };

  const hitEnemy = (dmgBase, label, flash) => {
    const crit = Math.random() < stats.critChance;
    const dmg = Math.round(dmgBase * (crit ? stats.critMult : 1));
    const newHp = Math.max(0, enemyHp - dmg);
    setEnemyHp(newHp);
    showFx("enemy", `${crit ? "¡CRIT! " : ""}-${dmg}`, crit ? "#ffe600" : "#f6f6f6", flash);
    setLog(`${label} Causas ${dmg} de daño${crit ? ". ¡GOLPE CRÍTICO!" : "."}`);
    return newHp;
  };

  const afterHit = (newEnemyHp, hp, mp, shieldOn) => {
    if (newEnemyHp > 0) return enemyTurn(hp, mp, shieldOn);
    setBusy(true);
    setTimeout(() => setLog(`¡Derrotaste a ${enemy.name}!`), 700);
    setTimeout(winFloor, 1800);
  };

  const attack = () => {
    if (busy) return;
    afterHit(hitEnemy(rand(6, 10) + level * 2, "¡Ataque normal!"), player.hp, player.mp, shield);
  };

  const requestQuiz = (action, itemId) => {
    setItemsOpen(false);
    setQuiz({ question: pickQuestion(enemy.type, used.current), action, itemId });
  };

  const resolveQuiz = (correct) => {
    const { action, itemId } = quiz;
    const { hp, mp } = player;
    setQuiz(null);
    if (!correct) {
      setLog("¡Respuesta incorrecta! Pierdes tu turno.");
      return enemyTurn(hp, mp, shield);
    }
    if (action === "special") {
      const nmp = mp - stats.mpCost;
      setPlayer({ hp, mp: nmp });
      setCooldown(stats.cooldown + 1);
      return afterHit(hitEnemy(rand(20, 28) + level * 4, "¡Correcto! ¡ATAQUE ESPECIAL!", "#ff2a6d"), hp, nmp, shield);
    }
    if (action === "potion") {
      const heal = Math.ceil(stats.maxHp * 0.4);
      const nhp = Math.min(stats.maxHp, hp + heal);
      setPotions(potions - 1);
      setPlayer({ hp: nhp, mp });
      showFx("player", `+${nhp - hp} HP`, "#00ff66");
      setLog(`¡Correcto! Bebes una poción y recuperas ${nhp - hp} HP.`);
      return enemyTurn(nhp, mp, shield);
    }
    setItems({ ...items, [itemId]: items[itemId] - 1 });
    if (itemId === "escudo") {
      setShield(true);
      setLog("¡Correcto! Escudo del Respeto activado.");
      return enemyTurn(hp, mp, true);
    }
    if (itemId === "eter") {
      const nmp = Math.min(stats.maxMp, mp + 20);
      setPlayer({ hp, mp: nmp });
      showFx("player", `+${nmp - mp} MP`, "#05d9e8");
      setLog(`¡Correcto! El Éter de Empatía te da ${nmp - mp} MP.`);
      return enemyTurn(hp, nmp, shield);
    }
    afterHit(hitEnemy(30 + level * 4, "¡Correcto! ¡Bomba de Igualdad!", "#05d9e8"), hp, mp, shield);
  };

  const restart = () => {
    used.current.clear();
    setAttrs(ZERO); setBase(ZERO); setPoints(START_POINTS); setLevel(1); setFloor(0);
    setPlayer({ hp: 60, mp: 30 }); setEnemyHp(ENEMIES[0].hp); setPotions(3); setItems(INITIAL_ITEMS);
    setCooldown(0); setShield(false); setBusy(false); setQuiz(null); setItemsOpen(false); setFx(null);
    setPhase("setup");
  };

  return {
    phase, attrs, base, points, level, floor, player, enemy, enemyHp, potions, items, cooldown, shield,
    hints, log, busy, quiz, itemsOpen, fx, stats,
    canSpecial: player.mp >= stats.mpCost && cooldown === 0,
    canPotion: potions > 0 && player.hp < stats.maxHp,
    itemCount: Object.values(items).reduce((a, b) => a + b, 0),
    changeAttr, startFloor, attack, requestQuiz, resolveQuiz, restart, setItemsOpen,
    spendHint: () => setHints((h) => h - 1),
  };
}
