import { VIEW_H, VIEW_W } from '../core/constants';
import { drawPlant } from '../render/plants';
import { drawZombie, previewZombie } from '../render/zombies';
import { ellipse, roundRect, text } from '../render/draw';

/** 菜单类界面共用背景：黄昏下的后院与墓碑 */
export function drawMenuBg(ctx: CanvasRenderingContext2D, t: number, decorate = true): void {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2a3a6a');
  sky.addColorStop(0.45, '#c97a5a');
  sky.addColorStop(0.7, '#f0c070');
  sky.addColorStop(1, '#f0c070');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // 太阳
  ellipse(ctx, 980, 330, 90, 90, 'rgba(255,220,140,0.6)');
  ellipse(ctx, 980, 330, 60, 60, '#ffe3a0');
  // 云
  for (let i = 0; i < 5; i++) {
    const x = ((i * 300 + t * 10) % (VIEW_W + 300)) - 150;
    ellipse(ctx, x, 90 + i * 25, 80, 18, 'rgba(255,230,210,0.35)');
  }
  // 远山
  ctx.fillStyle = '#4a6a3a';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= VIEW_W; x += 40) ctx.lineTo(x, 450 + Math.sin(x * 0.01) * 30);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.fill();
  ctx.fillStyle = '#3a7a2a';
  ctx.beginPath();
  ctx.moveTo(0, 540);
  for (let x = 0; x <= VIEW_W; x += 40) ctx.lineTo(x, 530 + Math.sin(x * 0.006 + 1) * 24);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.fill();
  // 墓碑
  const stones = [[90, 600, 0.9], [250, 640, 1.1], [1180, 610, 1], [1060, 660, 0.8]] as const;
  for (const [x, y, s] of stones) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#8a8f88';
    ctx.strokeStyle = '#4a4f48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, 30);
    ctx.lineTo(-30, -30);
    ctx.arc(0, -30, 30, Math.PI, 0);
    ctx.lineTo(30, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    text(ctx, 'R.I.P', 0, -20, 14, { color: '#4a4f48' });
    ctx.restore();
  }
  if (decorate) {
    drawPlant(ctx, 'peashooter', 360, 650, { t, stateT: 99 }, 1.3);
    drawPlant(ctx, 'sunflower', 230, 680, { t, stateT: 99 }, 1.2);
    drawZombie(ctx, previewZombie('normal', t * 0.6), 1150, 690, 1.15);
  }
}

/** 游戏标题 */
export function drawTitle(ctx: CanvasRenderingContext2D, x: number, y: number, size = 64): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.03);
  roundRect(ctx, -size * 4.2, -size * 0.85, size * 8.4, size * 1.7, 20);
  ctx.fillStyle = 'rgba(40,20,5,0.55)';
  ctx.fill();
  text(ctx, '植物', -size * 2.4, 0, size, { color: '#7be04a', stroke: '#1a4a08', strokeW: 10 });
  text(ctx, '大战', 0, 0, size * 0.8, { color: '#ffe14a', stroke: '#5a3a05', strokeW: 9 });
  text(ctx, '僵尸', size * 2.4, 0, size, { color: '#b8c8a0', stroke: '#2a3020', strokeW: 10 });
  ctx.restore();
}
