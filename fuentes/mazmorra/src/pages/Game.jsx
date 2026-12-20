import React from "react";
import useGame from "@/hooks/useGame";
import { ENEMIES } from "@/lib/gameData";
import HUD from "@/components/game/HUD";
import AttributeMenu from "@/components/game/AttributeMenu";
import BattleScene from "@/components/game/BattleScene";
import DialogueBox from "@/components/game/DialogueBox";
import QuizBox from "@/components/game/QuizBox";
import ItemPicker from "@/components/game/ItemPicker";
import ActionGrid from "@/components/game/ActionGrid";
import EndScreen from "@/components/game/EndScreen";

export default function Game() {
  const g = useGame();
  const isMenu = g.phase === "setup" || g.phase === "upgrade";
  return (
    <div className="min-h-[100dvh] bg-[#07040f] flex justify-center">
      <div className="scanlines relative w-full max-w-[max(320px,calc(100dvh*9/16))] h-[100dvh] bg-[#0f0a1c] text-[#f6f6f6] font-body flex flex-col overflow-hidden">
        <HUD
          hp={g.phase === "setup" ? g.stats.maxHp : g.player.hp}
          maxHp={g.stats.maxHp}
          mp={g.phase === "setup" ? g.stats.maxMp : g.player.mp}
          maxMp={g.stats.maxMp}
          level={g.level}
          floor={g.floor}
          total={ENEMIES.length}
          points={g.points}
        />
        {isMenu && (
          <AttributeMenu phase={g.phase} attrs={g.attrs} base={g.base} points={g.points} stats={g.stats} nextFloor={g.phase === "setup" ? 0 : g.floor + 1} onChange={g.changeAttr} onStart={g.startFloor} />
        )}
        {g.phase === "battle" && (
          <>
            <div className="relative flex-1 min-h-0 flex flex-col pb-2">
              <BattleScene enemy={g.enemy} enemyHp={g.enemyHp} fx={g.fx} shield={g.shield} />
              <DialogueBox text={g.log} busy={g.busy} />
              {g.quiz && <QuizBox key={g.quiz.question.id} quiz={g.quiz} hints={g.hints} onHint={g.spendHint} onResolve={g.resolveQuiz} />}
              {g.itemsOpen && <ItemPicker items={g.items} onChoose={(id) => g.requestQuiz("item", id)} onClose={() => g.setItemsOpen(false)} />}
            </div>
            <ActionGrid
              disabled={g.busy || !!g.quiz || g.itemsOpen}
              stats={g.stats}
              cooldown={g.cooldown}
              canSpecial={g.canSpecial}
              canPotion={g.canPotion}
              potions={g.potions}
              itemCount={g.itemCount}
              onAttack={g.attack}
              onSpecial={() => g.requestQuiz("special")}
              onPotion={() => g.requestQuiz("potion")}
              onItems={() => g.setItemsOpen(true)}
            />
          </>
        )}
        {(g.phase === "gameover" || g.phase === "win") && <EndScreen win={g.phase === "win"} enemy={g.enemy} floor={g.floor} onRestart={g.restart} />}
      </div>
    </div>
  );
}
