import { CELL_H, CELL_W, COLS, LAWN_RIGHT, LAWN_X, LAWN_Y, ROWS, VIEW_H, VIEW_W } from '../core/constants';
import { PLANTS, type PlantType } from '../data/plants';
import { drawPlant } from './plants';
import { ellipse, roundRect, text } from './draw';

const cache = new Map<string, HTMLCanvasElement>();

/** 绘制白天草坪背景（离屏缓存） */
export function drawLawn(ctx: CanvasRenderingContext2D, rows: number[]): void {
  const key = rows.join(',');
  let c = cache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = VIEW_W * 2;
    c.height = VIEW_H * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    paintLawn(g, rows);
    cache.set(key, c);
  }
  ctx.drawImage(c, 0, 0, VIEW_W, VIEW_H);
}

function paintLawn(ctx: CanvasRenderingContext2D, rows: number[]): void {
  // 天空
  const sky = ctx.createLinearGradient(0, 0, 0, LAWN_Y);
  sky.addColorStop(0, '#8fd3ff');
  sky.addColorStop(1, '#d6f0ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, LAWN_Y);
  // 远处树丛
  for (let i = 0; i < 24; i++) {
    const x = i * 58 + (i % 2) * 20;
    ellipse(ctx, x, 70, 48, 34, i % 2 ? '#3e8a2c' : '#4a9a34');
  }
  // 木栅栏
  ctx.fillStyle = '#efe6d0';
  ctx.strokeStyle = '#a89878';
  ctx.lineWidth = 1.5;
  for (let x = 150; x < VIEW_W; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 122);
    ctx.lineTo(x, 78);
    ctx.lineTo(x + 9, 68);
    ctx.lineTo(x + 18, 78);
    ctx.lineTo(x + 18, 122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillRect(150, 86, VIEW_W - 150, 7);
  ctx.fillRect(150, 106, VIEW_W - 150, 7);
  // 灌木
  for (let x = 140; x < VIEW_W + 40; x += 46) {
    ellipse(ctx, x, 124, 34, 16, '#2f7a22');
  }
  // 草坪底色
  ctx.fillStyle = '#3d8a26';
  ctx.fillRect(0, LAWN_Y - 6, VIEW_W, VIEW_H - LAWN_Y + 6);

  // 房子
  const wall = ctx.createLinearGradient(0, 0, 150, 0);
  wall.addColorStop(0, '#c9b590');
  wall.addColorStop(1, '#e8d8b4');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 40, 150, VIEW_H - 40);
  ctx.strokeStyle = 'rgba(120,96,60,0.35)';
  ctx.lineWidth = 2;
  for (let y = 52; y < VIEW_H; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(150, y);
    ctx.stroke();
  }
  // 屋檐
  ctx.fillStyle = '#7a3a2a';
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(176, 46);
  ctx.lineTo(176, 60);
  ctx.lineTo(0, 40);
  ctx.closePath();
  ctx.fill();
  // 门与窗
  ctx.fillStyle = '#6a3f20';
  roundRect(ctx, 30, 330, 80, 150, 6);
  ctx.fill();
  ellipse(ctx, 96, 410, 5, 5, '#e8c050');
  ctx.fillStyle = '#9ed2f0';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.fillRect(30, 150, 84, 90);
  ctx.strokeRect(30, 150, 84, 90);
  ctx.beginPath();
  ctx.moveTo(72, 150);
  ctx.lineTo(72, 240);
  ctx.moveTo(30, 195);
  ctx.lineTo(114, 195);
  ctx.stroke();
  // 门廊石板路
  ctx.fillStyle = '#b8b0a0';
  ctx.fillRect(150, LAWN_Y - 6, LAWN_X - 150, ROWS * CELL_H + 12);
  ctx.strokeStyle = '#8a8270';
  ctx.lineWidth = 2;
  for (let r = 0; r <= ROWS * 2; r++) {
    const y = LAWN_Y - 6 + r * (CELL_H / 2);
    ctx.beginPath();
    ctx.moveTo(150, y);
    ctx.lineTo(LAWN_X, y);
    ctx.stroke();
  }

  // 草坪格子
  for (let r = 0; r < ROWS; r++) {
    for (let col = 0; col < COLS; col++) {
      const x = LAWN_X + col * CELL_W;
      const y = LAWN_Y + r * CELL_H;
      if (!rows.includes(r)) {
        // 未铺草皮的泥地
        ctx.fillStyle = (col + r) % 2 === 0 ? '#8a6a3e' : '#7f6038';
        ctx.fillRect(x, y, CELL_W, CELL_H);
        continue;
      }
      const light = (col + r) % 2 === 0;
      ctx.fillStyle = light ? '#6fc23e' : '#5fb233';
      ctx.fillRect(x, y, CELL_W, CELL_H);
      // 草叶纹理
      ctx.strokeStyle = light ? 'rgba(40,110,20,0.35)' : 'rgba(150,220,90,0.25)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 7; i++) {
        const gx = x + ((i * 37 + col * 13 + r * 29) % (CELL_W - 10)) + 5;
        const gy = y + ((i * 53 + col * 7 + r * 17) % (CELL_H - 14)) + 10;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 2, gy - 7);
        ctx.moveTo(gx + 3, gy);
        ctx.lineTo(gx + 4, gy - 6);
        ctx.stroke();
      }
    }
  }
  // 草坪边缘阴影
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(LAWN_X, LAWN_Y, COLS * CELL_W, 6);

  // 右侧人行道和马路
  ctx.fillStyle = '#c8c2b4';
  ctx.fillRect(LAWN_RIGHT, LAWN_Y - 6, 50, VIEW_H - LAWN_Y + 6);
  ctx.strokeStyle = '#9a9484';
  for (let y = LAWN_Y; y < VIEW_H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(LAWN_RIGHT, y);
    ctx.lineTo(LAWN_RIGHT + 50, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a5a5e';
  ctx.fillRect(LAWN_RIGHT + 50, LAWN_Y - 6, VIEW_W - LAWN_RIGHT - 50, VIEW_H - LAWN_Y + 6);
  ctx.fillStyle = '#e8d860';
  for (let y = LAWN_Y; y < VIEW_H; y += 60) ctx.fillRect(LAWN_RIGHT + 95, y, 6, 32);

  // 底部
  ctx.fillStyle = '#2f6e1e';
  ctx.fillRect(LAWN_X, LAWN_Y + ROWS * CELL_H, COLS * CELL_W, VIEW_H - LAWN_Y - ROWS * CELL_H);
}

/** 小推车 */
export function drawMower(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, running: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  if (running) ctx.translate(0, Math.sin(t * 40) * 1.5);
  ellipse(ctx, 0, 8, 34, 7, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = '#c8281e';
  ctx.strokeStyle = '#5a0a05';
  ctx.lineWidth = 2;
  roundRect(ctx, -28, -26, 50, 28, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#333';
  roundRect(ctx, -18, -36, 26, 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -20);
  ctx.lineTo(-44, -48);
  ctx.lineTo(-36, -50);
  ctx.stroke();
  ellipse(ctx, -18, 2, 9, 9, '#222', '#555', 2);
  ellipse(ctx, 14, 2, 9, 9, '#222', '#555', 2);
  ellipse(ctx, -18, 2, 3, 3, '#aaa');
  ellipse(ctx, 14, 2, 3, 3, '#aaa');
  ctx.restore();
}

/** 种子卡片 */
export function drawCard(
  ctx: CanvasRenderingContext2D,
  type: PlantType,
  x: number, y: number, w: number, h: number,
  t: number,
  opts: { cdRatio?: number; dim?: boolean; selected?: boolean; hover?: boolean; hideCost?: boolean } = {},
): void {
  ctx.save();
  roundRect(ctx, x, y, w, h, 6);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#fdf6d8');
  g.addColorStop(1, '#d9c690');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = opts.selected ? '#ffef3a' : '#6a5226';
  ctx.stroke();
  // 绘制区
  roundRect(ctx, x + 5, y + 5, w - 10, h - 30, 4);
  ctx.fillStyle = '#b9d98a';
  ctx.fill();
  ctx.save();
  roundRect(ctx, x + 5, y + 5, w - 10, h - 30, 4);
  ctx.clip();
  const sc = (w / 64) * 0.62;
  drawPlant(ctx, type, x + w / 2 - (type === 'peashooter' || type === 'snowpea' || type === 'repeater' ? 4 * sc : 0), y + h - 34, { t: 0, state: type === 'potatomine' ? 'armed' : 'idle', stateT: 99 }, sc);
  ctx.restore();
  if (!opts.hideCost) {
    text(ctx, String(PLANTS[type].cost), x + w / 2, y + h - 13, 16, { color: '#2a1a05' });
  }
  if (opts.dim) {
    roundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
  }
  if (opts.cdRatio && opts.cdRatio > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x, y, w, h * opts.cdRatio);
  }
  if (opts.hover && !opts.dim) {
    roundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fill();
  }
  ctx.restore();
  void t;
}
