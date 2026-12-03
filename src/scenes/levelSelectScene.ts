import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { VIEW_H, VIEW_W } from '../core/constants';
import { LEVELS } from '../data/levels';
import { PLANTS } from '../data/plants';
import { saves } from '../save/saveManager';
import { panel, roundRect, text } from '../render/draw';
import { drawPlant } from '../render/plants';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { drawMenuBg } from './menuBg';
import { MainMenuScene } from './mainMenuScene';
import { startLevel } from './flow';

export class LevelSelectScene implements Scene {
  private buttons: Button[] = [];
  private hoveredId = -1;

  constructor(public game: Game) {}

  enter(): void {
    this.buttons = [
      new Button(40, 28, 150, 48, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'wood', 19),
    ];
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private cardRect(index: number): { x: number; y: number; w: number; h: number } {
    const col = index % 5;
    const row = Math.floor(index / 5);
    const w = 196;
    const h = 210;
    const gapX = 24;
    const gapY = 26;
    const startX = (VIEW_W - (5 * w + 4 * gapX)) / 2;
    const startY = 148;
    return { x: startX + col * (w + gapX), y: startY + row * (h + gapY), w, h };
  }

  private levelAt(x: number, y: number): number {
    for (let i = 0; i < LEVELS.length; i++) {
      const r = this.cardRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return LEVELS[i].id;
    }
    return -1;
  }

  update(_dt: number): void {
    const m = this.game.mouse;
    this.hoveredId = this.levelAt(m.x, m.y);
    const unlocked = saves.data?.unlockedLevel ?? 1;
    const overCard = this.hoveredId > 0 && this.hoveredId <= unlocked;
    const overBtn = this.buttons.some((b) => b.hit(m.x, m.y));
    updateCursor(this.game, overCard || overBtn);
  }

  onPointerDown(p: PointerInfo): void {
    if (clickButtons(this.buttons, p)) return;
    const id = this.levelAt(p.x, p.y);
    const unlocked = saves.data?.unlockedLevel ?? 1;
    if (id > 0 && id <= unlocked) {
      startLevel(this.game, id);
    }
  }

  onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') this.game.setScene(new MainMenuScene(this.game));
  }

  render(ctx: CanvasRenderingContext2D): void {
    const t = this.game.time;
    const d = saves.data;
    const unlocked = d?.unlockedLevel ?? 1;
    const completed = d?.completed ?? [];

    drawMenuBg(ctx, t, false);
    panel(ctx, 48, 98, VIEW_W - 96, VIEW_H - 134, 20);
    text(ctx, '冒险模式 · 白天关卡', VIEW_W / 2, 54, 40, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 7 });

    for (const b of this.buttons) b.draw(ctx, this.game);

    LEVELS.forEach((lv, i) => {
      const r = this.cardRect(i);
      const isUnlocked = lv.id <= unlocked;
      const isDone = completed.includes(lv.id);
      const isHover = this.hoveredId === lv.id && isUnlocked;

      ctx.save();
      const lift = isHover ? -4 : 0;
      roundRect(ctx, r.x, r.y + lift, r.w, r.h, 14);
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
      if (!isUnlocked) {
        g.addColorStop(0, '#5a534a');
        g.addColorStop(1, '#3d3730');
      } else if (isDone) {
        g.addColorStop(0, '#8cc850');
        g.addColorStop(1, '#4f8c22');
      } else {
        g.addColorStop(0, '#d8a65a');
        g.addColorStop(1, '#946224');
      }
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isHover ? '#fff280' : isUnlocked ? '#f0d080' : '#2a241e';
      ctx.stroke();

      text(ctx, lv.name, r.x + r.w / 2, r.y + lift + 32, 30, { color: isUnlocked ? '#fff' : '#aaa', stroke: 'rgba(0,0,0,0.6)', strokeW: 5 });

      if (!isUnlocked) {
        text(ctx, '未解锁', r.x + r.w / 2, r.y + lift + 115, 22, { color: '#bbb' });
      } else {
        // 预览奖励植物或奖杯
        if (lv.reward) {
          drawPlant(ctx, lv.reward, r.x + r.w / 2, r.y + lift + 146, { t: t + i, state: lv.reward === 'potatomine' ? 'armed' : 'idle', stateT: 99 }, 0.85);
          text(ctx, `奖励：${PLANTS[lv.reward].name}`, r.x + r.w / 2, r.y + lift + 172, 15, { color: '#fff8d8', stroke: 'rgba(0,0,0,0.5)', strokeW: 3 });
        } else {
          text(ctx, lv.id === 10 ? '白天最终战' : '进阶挑战', r.x + r.w / 2, r.y + lift + 112, 22, { color: '#ffe89a', stroke: 'rgba(0,0,0,0.5)', strokeW: 4 });
          text(ctx, `${lv.totalWaves} 波僵尸`, r.x + r.w / 2, r.y + lift + 148, 16, { color: '#fff3c8' });
        }
        text(ctx, isDone ? '★ 已通关' : '点击挑战', r.x + r.w / 2, r.y + lift + 195, 15, { color: isDone ? '#fff260' : '#d8ffaa' });
      }
      ctx.restore();
    });
  }
}
