import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { audio } from '../core/audio';
import { SEED_SLOTS, VIEW_H, VIEW_W } from '../core/constants';
import { LEVELS, levelZombieTypes } from '../data/levels';
import { PLANT_ORDER, PLANTS, type PlantType } from '../data/plants';
import { ZOMBIES, type ZombieType } from '../data/zombies';
import { saves } from '../save/saveManager';
import { drawCard, drawLawn } from '../render/lawn';
import { drawZombie, previewZombie } from '../render/zombies';
import { panel, roundRect, text } from '../render/draw';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { BattleScene } from './battleScene';
import { LevelSelectScene } from './levelSelectScene';

export class SeedSelectScene implements Scene {
  private selected: PlantType[] = [];
  private owned: PlantType[] = [];
  private zombies: ZombieType[] = [];
  private startBtn!: Button;
  private backBtn!: Button;
  private levelName = '';

  constructor(public game: Game, private levelId: number) {}

  enter(): void {
    const lv = LEVELS.find((l) => l.id === this.levelId) ?? LEVELS[0];
    this.levelName = lv.name;
    this.zombies = levelZombieTypes(lv);
    const d = saves.data;
    this.owned = PLANT_ORDER.filter((p) => d?.plants.includes(p));
    // 默认先预选向日葵和豌豆射手方便上手
    const defaults: PlantType[] = ['sunflower', 'peashooter'];
    this.selected = defaults.filter((p) => this.owned.includes(p));

    this.startBtn = new Button(215, 622, 260, 56, '开始战斗！', () => {
      if (this.selected.length === 0) return;
      this.game.setScene(new BattleScene(this.game, { levelId: this.levelId, seeds: [...this.selected] }));
    }, 'green', 24);
    this.backBtn = new Button(40, 622, 145, 56, '返回选关', () => {
      this.game.setScene(new LevelSelectScene(this.game));
    }, 'wood', 20);
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private slotRect(i: number) {
    return { x: 100 + i * 74, y: 20, w: 66, h: 88 };
  }

  private poolRect(i: number) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return { x: 82 + col * 140, y: 210 + row * 185, w: 112, h: 146 };
  }

  private hitSlot(x: number, y: number): number {
    for (let i = 0; i < this.selected.length; i++) {
      const r = this.slotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  private hitPool(x: number, y: number): number {
    for (let i = 0; i < this.owned.length; i++) {
      const r = this.poolRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  update(_dt: number): void {
    this.startBtn.disabled = this.selected.length === 0;
    const m = this.game.mouse;
    const hovering =
      this.startBtn.hit(m.x, m.y) ||
      this.backBtn.hit(m.x, m.y) ||
      this.hitSlot(m.x, m.y) >= 0 ||
      this.hitPool(m.x, m.y) >= 0;
    updateCursor(this.game, hovering);
  }

  onPointerDown(p: PointerInfo): void {
    if (clickButtons([this.startBtn, this.backBtn], p)) return;
    const si = this.hitSlot(p.x, p.y);
    if (si >= 0) {
      this.selected.splice(si, 1);
      audio.play('pick');
      return;
    }
    const pi = this.hitPool(p.x, p.y);
    if (pi >= 0) {
      const type = this.owned[pi];
      const idx = this.selected.indexOf(type);
      if (idx >= 0) {
        this.selected.splice(idx, 1);
        audio.play('pick');
      } else if (this.selected.length < SEED_SLOTS) {
        this.selected.push(type);
        audio.play('pick');
      } else {
        audio.play('deny');
      }
    }
  }

  onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') this.game.setScene(new LevelSelectScene(this.game));
  }

  render(ctx: CanvasRenderingContext2D): void {
    const t = this.game.time;
    const lv = LEVELS.find((l) => l.id === this.levelId) ?? LEVELS[0];
    drawLawn(ctx, lv.rows);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 顶部已选卡槽
    panel(ctx, 20, 8, 560, 112, 12);
    text(ctx, `卡槽\n${this.selected.length}/${SEED_SLOTS}`, 56, 56, 17, { color: '#ffe8a0' });
    for (let i = 0; i < SEED_SLOTS; i++) {
      const r = this.slotRect(i);
      roundRect(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();
      if (this.selected[i]) {
        drawCard(ctx, this.selected[i], r.x, r.y, r.w, r.h, t, {
          hover: this.hitSlot(this.game.mouse.x, this.game.mouse.y) === i,
        });
      }
    }

    // 左侧植物选择面板
    panel(ctx, 40, 136, 620, 466, 16);
    text(ctx, `关卡 ${this.levelName} · 请选择出战植物（最多 ${SEED_SLOTS} 张）`, 350, 172, 24, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 5 });

    this.owned.forEach((type, i) => {
      const r = this.poolRect(i);
      const chosen = this.selected.includes(type);
      const hover = this.hitPool(this.game.mouse.x, this.game.mouse.y) === i;
      drawCard(ctx, type, r.x, r.y, r.w, r.h, t, { dim: chosen, hover, selected: chosen });
      text(ctx, PLANTS[type].name, r.x + r.w / 2, r.y + r.h + 18, 16, { color: '#fff3d0', stroke: '#2a1605', strokeW: 3 });
    });

    // 右侧本关僵尸预览
    panel(ctx, 700, 136, 540, 540, 16);
    text(ctx, '本关出没的僵尸', 970, 174, 26, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 5 });
    this.zombies.forEach((zType, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const zx = 795 + col * 175;
      const zy = 350 + row * 215;
      drawZombie(ctx, previewZombie(zType, t + i * 0.8), zx, zy, 0.9);
      text(ctx, ZOMBIES[zType].name, zx, zy + 26, 17, { color: '#fff3d0', stroke: '#2a1605', strokeW: 4 });
    });

    this.startBtn.draw(ctx, this.game);
    this.backBtn.draw(ctx, this.game);
  }
}
