import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { audio } from '../core/audio';
import { VIEW_W } from '../core/constants';
import { PLANT_ORDER, PLANTS, type PlantType } from '../data/plants';
import { ZOMBIE_ORDER, ZOMBIES, type ZombieType } from '../data/zombies';
import { saves } from '../save/saveManager';
import { drawCard } from '../render/lawn';
import { drawPlant } from '../render/plants';
import { drawZombie, previewZombie } from '../render/zombies';
import { panel, roundRect, text, wrapText } from '../render/draw';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { drawMenuBg } from './menuBg';
import { MainMenuScene } from './mainMenuScene';

export class AlmanacScene implements Scene {
  private tab: 'plants' | 'zombies' = 'plants';
  private plantSel: PlantType = 'peashooter';
  private zombieSel: ZombieType = 'normal';
  private buttons: Button[] = [];

  constructor(public game: Game) {}

  enter(): void {
    this.buttons = [
      new Button(40, 28, 150, 48, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'wood', 19),
      new Button(430, 28, 180, 48, '植物图鉴', () => { this.tab = 'plants'; }, 'green', 20),
      new Button(630, 28, 180, 48, '僵尸图鉴', () => { this.tab = 'zombies'; }, 'stone', 20),
    ];
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private itemRect(i: number) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return { x: 86 + col * 145, y: 150 + row * 170, w: 122, h: 145 };
  }

  private hitIndex(x: number, y: number): number {
    const count = this.tab === 'plants' ? PLANT_ORDER.length : ZOMBIE_ORDER.length;
    for (let i = 0; i < count; i++) {
      const r = this.itemRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  update(_dt: number): void {
    const m = this.game.mouse;
    const over = this.buttons.some((b) => b.hit(m.x, m.y)) || this.hitIndex(m.x, m.y) >= 0;
    updateCursor(this.game, over);
  }

  onPointerDown(p: PointerInfo): void {
    if (clickButtons(this.buttons, p)) return;
    const idx = this.hitIndex(p.x, p.y);
    if (idx >= 0) {
      audio.play('pick');
      if (this.tab === 'plants') this.plantSel = PLANT_ORDER[idx];
      else this.zombieSel = ZOMBIE_ORDER[idx];
    }
  }

  onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') this.game.setScene(new MainMenuScene(this.game));
  }

  render(ctx: CanvasRenderingContext2D): void {
    const t = this.game.time;
    const owned = saves.data?.plants ?? ['peashooter'];
    drawMenuBg(ctx, t, false);
    text(ctx, '郊区图鉴', VIEW_W - 140, 54, 34, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 6 });

    this.buttons[1].kind = this.tab === 'plants' ? 'green' : 'wood';
    this.buttons[2].kind = this.tab === 'zombies' ? 'green' : 'wood';
    for (const b of this.buttons) b.draw(ctx, this.game);

    // 左侧列表面板
    panel(ctx, 52, 106, 628, 574, 18);
    // 右侧详情面板
    panel(ctx, 706, 106, 522, 574, 18);

    if (this.tab === 'plants') {
      PLANT_ORDER.forEach((type, i) => {
        const r = this.itemRect(i);
        const unlocked = owned.includes(type);
        const selected = this.plantSel === type;
        if (unlocked) {
          drawCard(ctx, type, r.x, r.y, r.w, r.h, t, { selected, hover: this.hitIndex(this.game.mouse.x, this.game.mouse.y) === i });
          text(ctx, PLANTS[type].name, r.x + r.w / 2, r.y + r.h + 14, 15, { color: '#fff3d0' });
        } else {
          roundRect(ctx, r.x, r.y, r.w, r.h, 8);
          ctx.fillStyle = '#3d3328';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = selected ? '#ffef3a' : '#6a5226';
          ctx.stroke();
          text(ctx, '?', r.x + r.w / 2, r.y + r.h / 2 - 8, 48, { color: '#8a7a60' });
          text(ctx, '未解锁', r.x + r.w / 2, r.y + r.h - 20, 15, { color: '#9a8a70' });
        }
      });

      const unlocked = owned.includes(this.plantSel);
      const def = PLANTS[this.plantSel];
      roundRect(ctx, 738, 138, 458, 510, 12);
      ctx.fillStyle = '#f4ecd0';
      ctx.fill();
      roundRect(ctx, 845, 162, 244, 210, 14);
      ctx.fillStyle = '#7cc248';
      ctx.fill();
      if (unlocked) {
        drawPlant(ctx, this.plantSel, 967, 344, { t, state: this.plantSel === 'potatomine' ? 'armed' : 'idle', stateT: 99 }, 1.7);
        text(ctx, def.name, 967, 405, 30, { color: '#3a2208' });
        text(ctx, `阳光：${def.cost}   冷却：${def.cooldown} 秒`, 967, 440, 17, { color: '#7a4a10' });
        const nextY = wrapText(ctx, def.stats, 766, 466, 404, 24, 16, '#6a3a08');
        wrapText(ctx, def.desc, 766, nextY + 8, 404, 24, 16, '#3a2208');
      } else {
        text(ctx, '???', 967, 265, 54, { color: '#3a5a20' });
        text(ctx, '通关冒险模式以解锁该植物', 967, 440, 20, { color: '#6a4a20' });
      }
    } else {
      ZOMBIE_ORDER.forEach((type, i) => {
        const r = this.itemRect(i);
        const selected = this.zombieSel === type;
        roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.fillStyle = '#5c6658';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = selected ? '#ffef3a' : '#2e342c';
        ctx.stroke();
        ctx.save();
        roundRect(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.clip();
        drawZombie(ctx, previewZombie(type, t + i), r.x + r.w / 2 + 8, r.y + r.h - 10, 0.62);
        ctx.restore();
        text(ctx, ZOMBIES[type].name, r.x + r.w / 2, r.y + r.h + 14, 15, { color: '#fff3d0' });
      });

      const def = ZOMBIES[this.zombieSel];
      roundRect(ctx, 738, 138, 458, 510, 12);
      ctx.fillStyle = '#e8ece2';
      ctx.fill();
      roundRect(ctx, 845, 162, 244, 220, 14);
      ctx.fillStyle = '#5a7a42';
      ctx.fill();
      ctx.save();
      roundRect(ctx, 845, 162, 244, 220, 14);
      ctx.clip();
      drawZombie(ctx, previewZombie(this.zombieSel, t), 982, 372, 1.0);
      ctx.restore();
      text(ctx, def.name, 967, 412, 30, { color: '#2a3020' });
      const nextY = wrapText(ctx, def.stats, 766, 446, 404, 24, 16, '#4a5a38');
      wrapText(ctx, def.desc, 766, nextY + 10, 404, 24, 16, '#2a3020');
    }
  }
}
