import type { Game } from '../core/game';
import type { PointerInfo } from '../core/scene';
import { audio } from '../core/audio';
import { drawButton, type ButtonStyle } from '../render/draw';

/** 画布内按钮 */
export class Button {
  disabled = false;
  visible = true;
  constructor(
    public x: number,
    public y: number,
    public w: number,
    public h: number,
    public label: string,
    public onClick: () => void,
    public kind: ButtonStyle['kind'] = 'green',
    public size = 22,
  ) {}

  hit(px: number, py: number): boolean {
    return this.visible && px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
  }

  draw(ctx: CanvasRenderingContext2D, game: Game): void {
    if (!this.visible) return;
    drawButton(ctx, this.x, this.y, this.w, this.h, this.label, this.hit(game.mouse.x, game.mouse.y), this.disabled, this.kind, this.size);
  }
}

/** 一组按钮的点击分发 */
export function clickButtons(buttons: Button[], p: PointerInfo): boolean {
  for (const b of buttons) {
    if (b.hit(p.x, p.y)) {
      if (b.disabled) {
        audio.play('deny');
        return true;
      }
      audio.play('click');
      b.onClick();
      return true;
    }
  }
  return false;
}

export function updateCursor(game: Game, hovering: boolean): void {
  game.canvas.style.cursor = hovering ? 'pointer' : 'default';
}
