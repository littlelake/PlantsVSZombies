import type { Game } from './game';

export interface PointerInfo {
  x: number;
  y: number;
  button: number;
}

/** 场景接口：每个界面（主菜单、战斗等）实现一个场景 */
export interface Scene {
  game: Game;
  enter?(): void;
  exit?(): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  onPointerDown?(p: PointerInfo): void;
  onPointerMove?(p: PointerInfo): void;
  onPointerUp?(p: PointerInfo): void;
  onKeyDown?(e: KeyboardEvent): void;
  /** 页面隐藏/关闭前回调（用于自动存档） */
  onSuspend?(): void;
}
