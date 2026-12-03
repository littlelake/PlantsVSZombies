import type { Game } from '../core/game';
import { SEED_SLOTS } from '../core/constants';
import { saves } from '../save/saveManager';
import { PLANT_ORDER } from '../data/plants';
import { BattleScene } from './battleScene';
import { SeedSelectScene } from './seedSelectScene';

/** 开始某一关：植物数量超过卡槽时先进入选卡界面 */
export function startLevel(game: Game, levelId: number): void {
  const d = saves.data;
  if (!d) return;
  // 开新关卡会丢弃未完成的中途存档
  d.battle = null;
  saves.save();
  const owned = PLANT_ORDER.filter((p) => d.plants.includes(p));
  if (owned.length > SEED_SLOTS) {
    game.setScene(new SeedSelectScene(game, levelId));
  } else {
    game.setScene(new BattleScene(game, { levelId, seeds: owned }));
  }
}

/** 继续中途存档的战斗 */
export function resumeBattle(game: Game): boolean {
  const d = saves.data;
  if (!d || !d.battle) return false;
  game.setScene(new BattleScene(game, { state: d.battle }));
  return true;
}
