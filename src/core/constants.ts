// 全局常量：逻辑分辨率与草坪布局
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const ROWS = 5;
export const COLS = 9;
export const LAWN_X = 250; // 草坪左上角
export const LAWN_Y = 130;
export const CELL_W = 100;
export const CELL_H = 112;
export const LAWN_RIGHT = LAWN_X + COLS * CELL_W; // 1150

export const SEED_SLOTS = 6;
export const SUN_VALUE = 25;

/** 某行中心 y（僵尸/植物脚底参考） */
export function rowY(row: number): number {
  return LAWN_Y + row * CELL_H + CELL_H / 2;
}
/** 某列中心 x */
export function colX(col: number): number {
  return LAWN_X + col * CELL_W + CELL_W / 2;
}
