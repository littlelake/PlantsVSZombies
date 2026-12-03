import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { audio } from '../core/audio';
import { VIEW_H, VIEW_W } from '../core/constants';
import { LEVELS } from '../data/levels';
import { saves } from '../save/saveManager';
import { panel, roundRect, text } from '../render/draw';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { promptText } from '../ui/dom';
import { drawMenuBg, drawTitle } from './menuBg';
import { resumeBattle, startLevel } from './flow';
import { LevelSelectScene } from './levelSelectScene';
import { AlmanacScene } from './almanacScene';
import { OptionsScene } from './optionsScene';
import { SaveSlotsScene } from './saveSlotsScene';

export class MainMenuScene implements Scene {
  private buttons: Button[] = [];
  private needCreatePrompt = false;

  constructor(public game: Game) {}

  enter(): void {
    audio.startMusic('menu');
    this.rebuildButtons();
    if (!saves.data) {
      this.needCreatePrompt = true;
    }
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private async ensureProfile(): Promise<boolean> {
    if (saves.data) return true;
    const name = await promptText('欢迎来到植物大战僵尸！请输入你的名字', '戴夫的邻居', 12);
    if (!name) return false;
    saves.create(0, name);
    this.rebuildButtons();
    return true;
  }

  private rebuildButtons(): void {
    const d = saves.data;
    const bx = 660;
    const bw = 420;
    const bh = 68;
    const btns: Button[] = [];

    const hasBattle = Boolean(d?.battle);
    const nextLv = d ? LEVELS.find((l) => l.id === d.unlockedLevel) ?? LEVELS[0] : LEVELS[0];

    if (hasBattle) {
      const bLv = LEVELS.find((l) => l.id === d!.battle!.levelId) ?? LEVELS[0];
      btns.push(new Button(bx, 185, bw, bh, `继续战斗 (${bLv.name})`, () => {
        resumeBattle(this.game);
      }, 'green', 26));
      btns.push(new Button(bx, 268, bw, 58, `开始冒险 (${nextLv.name})`, async () => {
        if (await this.ensureProfile()) startLevel(this.game, saves.data!.unlockedLevel);
      }, 'wood', 22));
    } else {
      btns.push(new Button(bx, 200, bw, 76, d && d.completed.length > 0 ? `继续冒险 (${nextLv.name})` : '开始冒险模式', async () => {
        if (await this.ensureProfile()) startLevel(this.game, saves.data!.unlockedLevel);
      }, 'green', 28));
    }

    const rowY = hasBattle ? 344 : 300;
    btns.push(new Button(bx, rowY, bw, 58, '关卡选择', async () => {
      if (await this.ensureProfile()) this.game.setScene(new LevelSelectScene(this.game));
    }, 'wood', 22));

    btns.push(new Button(bx, rowY + 72, 202, 58, '图鉴', async () => {
      if (await this.ensureProfile()) this.game.setScene(new AlmanacScene(this.game));
    }, 'wood', 22));

    btns.push(new Button(bx + 218, rowY + 72, 202, 58, '存档管理', () => {
      this.game.setScene(new SaveSlotsScene(this.game));
    }, 'wood', 22));

    btns.push(new Button(bx, rowY + 144, 202, 54, '选项设置', () => {
      this.game.setScene(new OptionsScene(this.game));
    }, 'stone', 20));

    btns.push(new Button(bx + 218, rowY + 144, 202, 54, '全屏切换', () => {
      this.game.toggleFullscreen();
    }, 'stone', 20));

    this.buttons = btns;
  }

  update(_dt: number): void {
    if (this.needCreatePrompt) {
      this.needCreatePrompt = false;
      void this.ensureProfile();
    }
    const m = this.game.mouse;
    updateCursor(this.game, this.buttons.some((b) => b.hit(m.x, m.y)));
  }

  onPointerDown(p: PointerInfo): void {
    clickButtons(this.buttons, p);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const t = this.game.time;
    drawMenuBg(ctx, t, true);
    drawTitle(ctx, 370, 125, 58);

    // 左侧玩家木牌
    const d = saves.data;
    panel(ctx, 90, 235, 430, 195, 16);
    text(ctx, d ? `欢迎回来，${d.name}！` : '尚未创建存档', 305, 282, 26, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 5 });
    if (d) {
      const done = d.completed.length;
      text(ctx, `冒险进度：第 ${d.unlockedLevel} 关（已通关 ${done}/${LEVELS.length}）`, 305, 328, 18, { color: '#fff3d0', bold: false });
      text(ctx, `已解锁植物：${d.plants.length}/8   消灭僵尸：${d.stats.zombiesKilled}`, 305, 362, 17, { color: '#e8d4a0', bold: false });
      if (d.battle) {
        roundRect(ctx, 145, 386, 320, 28, 8);
        ctx.fillStyle = 'rgba(110, 190, 50, 0.35)';
        ctx.fill();
        text(ctx, '检测到中途存档，可随时继续战斗', 305, 400, 15, { color: '#d8ff9a', bold: false });
      }
    } else {
      text(ctx, '点击“开始冒险模式”或“存档管理”创建存档', 305, 340, 17, { color: '#e8d4a0', bold: false });
    }

    // 右侧菜单墓碑底板
    panel(ctx, 625, 145, 490, 445, 22);
    for (const b of this.buttons) b.draw(ctx, this.game);

    // 底部提示
    text(ctx, '单机网页版 · 本地自动存档 · 支持 JSON 导出/导入', VIEW_W / 2, VIEW_H - 22, 15, { color: 'rgba(255,255,255,0.75)', stroke: 'rgba(0,0,0,0.6)', strokeW: 3, bold: false });
  }
}
