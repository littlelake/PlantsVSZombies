import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { audio } from '../core/audio';
import { VIEW_W } from '../core/constants';
import { saves } from '../save/saveManager';
import { ellipse, panel, roundRect, text } from '../render/draw';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { drawMenuBg } from './menuBg';
import { MainMenuScene } from './mainMenuScene';

export class OptionsScene implements Scene {
  private buttons: Button[] = [];
  private dragging: 'sfx' | 'music' | null = null;

  constructor(public game: Game) {}

  enter(): void {
    this.buttons = [
      new Button(VIEW_W / 2 - 150, 468, 300, 54, '全屏切换', () => this.game.toggleFullscreen(), 'wood', 21),
      new Button(VIEW_W / 2 - 150, 540, 300, 56, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'green', 22),
    ];
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private sliderBar(kind: 'sfx' | 'music') {
    return { x: VIEW_W / 2 - 140, y: kind === 'sfx' ? 245 : 325, w: 320, h: 16 };
  }

  private hitSlider(x: number, y: number): 'sfx' | 'music' | null {
    for (const k of ['sfx', 'music'] as const) {
      const b = this.sliderBar(k);
      if (x >= b.x - 16 && x <= b.x + b.w + 16 && y >= b.y - 18 && y <= b.y + b.h + 18) return k;
    }
    return null;
  }

  private setSliderFromX(kind: 'sfx' | 'music', x: number): void {
    const b = this.sliderBar(kind);
    const v = Math.max(0, Math.min(1, (x - b.x) / b.w));
    saves.settings[kind] = Math.round(v * 100) / 100;
    audio.setVolumes(saves.settings.sfx, saves.settings.music);
    saves.saveSettings();
  }

  update(_dt: number): void {
    const m = this.game.mouse;
    const over = this.buttons.some((b) => b.hit(m.x, m.y)) || this.hitSlider(m.x, m.y) !== null;
    updateCursor(this.game, over);
  }

  onPointerDown(p: PointerInfo): void {
    if (clickButtons(this.buttons, p)) return;
    const s = this.hitSlider(p.x, p.y);
    if (s) {
      this.dragging = s;
      this.setSliderFromX(s, p.x);
      if (s === 'sfx') audio.play('pick');
    }
  }

  onPointerMove(p: PointerInfo): void {
    if (this.dragging) this.setSliderFromX(this.dragging, p.x);
  }

  onPointerUp(): void {
    this.dragging = null;
  }

  onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') this.game.setScene(new MainMenuScene(this.game));
  }

  render(ctx: CanvasRenderingContext2D): void {
    drawMenuBg(ctx, this.game.time, false);
    panel(ctx, VIEW_W / 2 - 330, 110, 660, 520, 20);
    text(ctx, '游戏选项', VIEW_W / 2, 165, 38, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 6 });

    for (const [kind, label] of [['sfx', '音效音量'], ['music', '背景音乐']] as const) {
      const b = this.sliderBar(kind);
      const val = saves.settings[kind];
      text(ctx, label, b.x - 80, b.y + 8, 22, { color: '#fff3d0', align: 'center' });
      roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fillStyle = '#2d1c0c';
      ctx.fill();
      roundRect(ctx, b.x, b.y, b.w * val, b.h, 8);
      ctx.fillStyle = '#8ad048';
      ctx.fill();
      ellipse(ctx, b.x + b.w * val, b.y + b.h / 2, 14, 14, '#ffe8a0', '#4a2f17', 3);
      text(ctx, `${Math.round(val * 100)}%`, b.x + b.w + 46, b.y + 8, 18, { color: '#ffe8a0' });
    }

    text(ctx, '快捷键：数字键 1-6 选植物 · S 铲子 · 右键取消 · 空格/ESC 暂停', VIEW_W / 2, 412, 17, { color: '#f0dca8', bold: false });

    for (const b of this.buttons) b.draw(ctx, this.game);
  }
}
