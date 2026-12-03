import type { PlantType } from '../data/plants';
import { ellipse } from './draw';

export interface PlantDrawOpts {
  t: number; // 动画时间
  state?: string;
  stateT?: number;
  hpRatio?: number;
  flash?: boolean;
  /** 樱桃炸弹引信剩余 */
  timer?: number;
}

/** 优雅弯曲的植物茎 */
function drawStem(ctx: CanvasRenderingContext2D, h: number, sway: number, main = '#3c9624', light = '#74d648', dark = '#215c10'): void {
  ctx.save();
  ctx.lineCap = 'round';
  // 暗色描边
  ctx.strokeStyle = dark;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway - 7, -h * 0.5, sway, -h);
  ctx.stroke();
  // 主色
  ctx.strokeStyle = main;
  ctx.lineWidth = 6.5;
  ctx.stroke();
  // 左侧高光
  ctx.strokeStyle = light;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1.5, -2);
  ctx.quadraticCurveTo(sway - 8, -h * 0.5, sway - 1.5, -h + 2);
  ctx.stroke();
  ctx.restore();
}

/** 单片带叶脉的尖叶 */
function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, len: number, wid: number, ang: number,
  c1 = '#6ed840', c2 = '#328818', stroke = '#1c540b',
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, -wid, len, wid);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 中央叶脉
  ctx.strokeStyle = 'rgba(220,255,180,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(3, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid * 0.12, len * 0.82, 0);
  ctx.stroke();
  ctx.restore();
}

/** 底部四片交错托叶 */
function baseLeaves(ctx: CanvasRenderingContext2D, c1 = '#6ed840', c2 = '#328818', stroke = '#1c540b'): void {
  drawLeaf(ctx, -2, -3, 28, 10, Math.PI + 0.45, c2, stroke, stroke);
  drawLeaf(ctx, 2, -3, 28, 10, -0.45, c2, stroke, stroke);
  drawLeaf(ctx, -1, 0, 32, 11, Math.PI - 0.12, c1, c2, stroke);
  drawLeaf(ctx, 1, 0, 32, 11, 0.12, c1, c2, stroke);
}

/** 灵动的卡通眼睛（白眼仁 + 黑瞳孔 + 双高光） */
function drawEye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, blink: boolean, lookX = 0.25): void {
  if (blink) {
    ctx.strokeStyle = '#1d1408';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y + 1, r * 0.85, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    return;
  }
  ellipse(ctx, x, y, r, r * 1.15, '#ffffff', '#222', 1.4);
  ellipse(ctx, x + r * lookX, y, r * 0.6, r * 0.72, '#141414');
  ellipse(ctx, x + r * (lookX + 0.2), y - r * 0.35, r * 0.24, r * 0.24, '#ffffff');
  ellipse(ctx, x + r * (lookX - 0.18), y + r * 0.28, r * 0.12, r * 0.12, 'rgba(255,255,255,0.75)');
}

function isBlink(t: number, seed = 0): boolean {
  return ((t + seed) % 4.2) < 0.13;
}

/** 射手系列：豌豆 / 寒冰 / 双发 */
function drawShooter(ctx: CanvasRenderingContext2D, o: PlantDrawOpts, kind: 'pea' | 'snow' | 'repeater'): void {
  const isSnow = kind === 'snow';
  const isRep = kind === 'repeater';
  const main = isSnow ? '#64c6eb' : isRep ? '#3ca626' : '#65cc35';
  const light = isSnow ? '#d8f7ff' : isRep ? '#8ce864' : '#b7f57a';
  const dark = isSnow ? '#216e91' : isRep ? '#19540e' : '#246610';
  const leafC1 = isSnow ? '#76d4f2' : isRep ? '#4cb832' : '#6ed840';
  const leafC2 = isSnow ? '#2e88ad' : isRep ? '#236e12' : '#328818';

  const bob = Math.sin(o.t * 3.2) * 2.4;
  const sway = Math.sin(o.t * 2.1) * 2;
  const shootK = o.stateT !== undefined && o.stateT < 0.18 ? 1 - o.stateT / 0.18 : 0;
  const recoil = -6 * shootK;
  const puff = 1 + shootK * 0.12;

  baseLeaves(ctx, leafC1, leafC2, dark);
  drawStem(ctx, 38, sway, isSnow ? '#3d98bd' : '#3c9624', light, dark);

  ctx.save();
  ctx.translate(sway + recoil, -52 + bob);
  ctx.scale(puff, 2 - puff);

  // 脑后装饰（小卷叶 / 冰晶棘刺 / 硬汉叶冠）
  if (isSnow) {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.72 + i * 0.34;
      ctx.save();
      ctx.rotate(a);
      const ig = ctx.createLinearGradient(0, -16, 0, -38);
      ig.addColorStop(0, '#72d4f5');
      ig.addColorStop(1, '#f0fdff');
      ctx.fillStyle = ig;
      ctx.strokeStyle = '#2a82a8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, -16);
      ctx.lineTo(0, -34 - (i % 2) * 6);
      ctx.lineTo(5, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (isRep) {
    for (let i = 0; i < 4; i++) {
      drawLeaf(ctx, -12, -10 + i * 6, 26 + (i === 1 ? 5 : 0), 7, Math.PI - 0.55 + i * 0.35, '#58c93a', '#1d6910', dark);
    }
  } else {
    drawLeaf(ctx, -16, -6, 20, 7, Math.PI + 0.35, light, main, dark);
  }

  // 头部与嘴管无缝融合的一体轮廓
  const hg = ctx.createRadialGradient(-7, -9, 3, 2, 0, 32);
  hg.addColorStop(0, light);
  hg.addColorStop(0.58, main);
  hg.addColorStop(1, dark);
  ctx.fillStyle = hg;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  // 从头顶出发，顺时针自然过渡到嘴管上沿 -> 喇叭口 -> 嘴管下沿 -> 下巴 -> 后脑
  ctx.moveTo(-2, -21);
  ctx.bezierCurveTo(10, -21, 15, -13, 18, -9);
  ctx.quadraticCurveTo(24, -10, 31, -13);
  ctx.lineTo(31, 11);
  ctx.quadraticCurveTo(24, 9, 17, 9);
  ctx.bezierCurveTo(13, 16, 6, 21, -2, 21);
  ctx.bezierCurveTo(-16, 21, -24, 12, -24, 0);
  ctx.bezierCurveTo(-24, -12, -16, -21, -2, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 额头柔和反光与嘴管顶部高光
  ellipse(ctx, -8, -10, 7, 4, 'rgba(255,255,255,0.36)', undefined, 0, -0.4);
  ellipse(ctx, 21, -6, 6, 2.2, 'rgba(255,255,255,0.22)', undefined, 0, -0.15);

  if (isRep) {
    // 双发嘴筒加固环
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.lineTo(22, 9);
    ctx.stroke();
  }
  // 喇叭口端面
  const lipG = ctx.createLinearGradient(0, -13, 0, 12);
  lipG.addColorStop(0, light);
  lipG.addColorStop(0.5, main);
  lipG.addColorStop(1, dark);
  ellipse(ctx, 32, -1, 6.2, 12.8, lipG, dark, 2.4);
  ellipse(ctx, 33, -1, 3.6, 8.2, isSnow ? '#0e3c54' : '#133808');

  // 眼睛与神态（避开嘴管根部）
  drawEye(ctx, 4, -7, 5.2, isBlink(o.t, 1.3), 0.3);
  if (isRep) {
    // 凶猛粗黑怒眉
    ctx.strokeStyle = '#141414';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.lineTo(12, -11);
    ctx.stroke();
  } else if (isSnow) {
    // 冷静微压冰眉
    ctx.strokeStyle = '#185470';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, -15);
    ctx.lineTo(11, -13);
    ctx.stroke();
    // 飘浮小冰晶
    for (let i = 0; i < 3; i++) {
      const ft = (o.t * 1.4 + i * 2.1) % 3;
      const fx = -16 + i * 16 + Math.sin(o.t * 3 + i) * 5;
      const fy = -24 - ft * 8;
      ctx.globalAlpha = Math.max(0, 1 - ft / 3) * 0.8;
      ellipse(ctx, fx, fy, 2.2, 2.2, '#e8fcff');
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** 向日葵 */
function drawSunflower(ctx: CanvasRenderingContext2D, o: PlantDrawOpts): void {
  const sway = Math.sin(o.t * 2.4) * 4.5;
  baseLeaves(ctx);
  drawStem(ctx, 38, sway * 0.45);

  ctx.save();
  ctx.translate(sway * 0.45, -58);
  ctx.rotate(sway * 0.024);

  // 产阳光时的金色辉光
  const glow = o.stateT !== undefined && o.stateT < 1.0 ? 1 - o.stateT : 0;
  if (glow > 0) {
    const gg = ctx.createRadialGradient(0, 0, 14, 0, 0, 52);
    gg.addColorStop(0, `rgba(255,248,150,${glow * 0.8})`);
    gg.addColorStop(1, 'rgba(255,220,60,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外层偏橙花瓣（8片）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + o.t * 0.08 + 0.2;
    ctx.save();
    ctx.rotate(a);
    const pg = ctx.createLinearGradient(14, 0, 36, 0);
    pg.addColorStop(0, '#f29f05');
    pg.addColorStop(1, '#ffcf24');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#b86c00';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.quadraticCurveTo(30, -9, 36, 0);
    ctx.quadraticCurveTo(30, 9, 14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // 内层亮金花瓣（8片交错）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + o.t * 0.08;
    ctx.save();
    ctx.rotate(a);
    const pg = ctx.createLinearGradient(14, 0, 35, 0);
    pg.addColorStop(0, '#ffb800');
    pg.addColorStop(1, '#fff06a');
    ctx.fillStyle = pg;
    ctx.strokeStyle = '#c47b00';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.quadraticCurveTo(28, -9, 34, 0);
    ctx.quadraticCurveTo(28, 9, 14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 花盘主体
  const fg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 21);
  fg.addColorStop(0, '#cc8b45');
  fg.addColorStop(0.75, '#8c531e');
  fg.addColorStop(1, '#5e340e');
  ellipse(ctx, 0, 0, 20, 19, fg, '#4a280a', 2.2);
  // 边缘微弱瓜子纹点
  ctx.fillStyle = 'rgba(70,36,8,0.45)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 15, Math.sin(a) * 14, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // 腮红
  ellipse(ctx, -11, 3, 4, 2.4, 'rgba(255,115,90,0.45)');
  ellipse(ctx, 11, 3, 4, 2.4, 'rgba(255,115,90,0.45)');
  // 眼睛与大笑嘴
  drawEye(ctx, -6.5, -4, 3.8, isBlink(o.t, 2.1), 0.1);
  drawEye(ctx, 6.5, -4, 3.8, isBlink(o.t, 2.1), 0.1);
  ctx.strokeStyle = '#381d06';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 2, 7.5, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** 樱桃炸弹 */
function drawCherry(ctx: CanvasRenderingContext2D, o: PlantDrawOpts): void {
  const fuse = o.timer !== undefined && o.state === 'fuse' ? 1 - Math.max(0, o.timer) / 1.1 : 0;
  const sc = 1 + fuse * 0.42;
  const shake = fuse > 0 ? Math.sin(o.t * 68) * fuse * 4 : 0;
  ctx.save();
  ctx.translate(shake, 0);
  ctx.scale(sc, sc);

  // 交织果梗与大绿叶
  ctx.strokeStyle = '#256612';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -34);
  ctx.bezierCurveTo(-18, -58, -4, -66, 2, -68);
  ctx.moveTo(16, -30);
  ctx.bezierCurveTo(18, -54, 8, -62, 2, -68);
  ctx.stroke();
  ctx.strokeStyle = '#5ac434';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawLeaf(ctx, 2, -68, 24, 9, -0.45, '#72de44', '#318a18', '#1c540b');

  // 引爆火星
  if (fuse > 0.1) {
    const sparkR = 4 + Math.sin(o.t * 45) * 2;
    ellipse(ctx, 2, -68, sparkR * 2, sparkR * 2, 'rgba(255,180,30,0.45)');
    ellipse(ctx, 2, -68, sparkR, sparkR, '#fff5a0');
  }

  const hot = fuse > 0 && Math.floor(o.t * 14) % 2 === 0;
  const cherries = [
    { cx: -16, cy: -22, r: 19, tilt: -0.1 },
    { cx: 16, cy: -18, r: 17.5, tilt: 0.12 },
  ];
  for (const ch of cherries) {
    ctx.save();
    ctx.translate(ch.cx, ch.cy);
    ctx.rotate(ch.tilt);
    const cg = ctx.createRadialGradient(-6, -7, 2, 0, 0, ch.r + 3);
    cg.addColorStop(0, hot ? '#ffcab8' : '#ff8c7a');
    cg.addColorStop(0.45, hot ? '#ff4a28' : '#db1a1a');
    cg.addColorStop(1, '#6e0606');
    ellipse(ctx, 0, 0, ch.r, ch.r * 0.96, cg, '#4f0404', 2.4);
    // 玻璃感高光点
    ellipse(ctx, -7, -8, 5, 3, 'rgba(255,255,255,0.48)', undefined, 0, -0.5);
    // 嚣张怒目与龇牙嘴
    ellipse(ctx, -5, -1, 3.8, 4.2, '#fff', '#200', 1.2);
    ellipse(ctx, 5, -1, 3.8, 4.2, '#fff', '#200', 1.2);
    ellipse(ctx, -4.5, -1, 1.8, 2.1, '#111');
    ellipse(ctx, 4.5, -1, 1.8, 2.1, '#111');
    ctx.strokeStyle = '#1a0202';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-1, -4);
    ctx.moveTo(10, -8);
    ctx.lineTo(1, -4);
    ctx.stroke();
    // 龇牙咧嘴
    ctx.fillStyle = '#380505';
    ctx.beginPath();
    ctx.ellipse(0, 8, 7.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-5, 5, 10, 3);
    ctx.restore();
  }
  ctx.restore();
}

/** 坚果墙 */
function drawWallnut(ctx: CanvasRenderingContext2D, o: PlantDrawOpts): void {
  const hp = o.hpRatio ?? 1;
  const wob = Math.sin(o.t * 1.6) * 0.035;
  ctx.save();
  ctx.translate(0, -40);
  ctx.rotate(wob);

  // 略带凹凸感的花生/坚果外形
  const g = ctx.createRadialGradient(-10, -14, 4, 2, 0, 46);
  g.addColorStop(0, '#f2ca8c');
  g.addColorStop(0.55, '#c4863c');
  g.addColorStop(1, '#7a4a16');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#4e2d0b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -41);
  ctx.bezierCurveTo(28, -41, 35, -16, 32, 4);
  ctx.bezierCurveTo(34, 26, 20, 41, 0, 41);
  ctx.bezierCurveTo(-22, 41, -34, 26, -32, 4);
  ctx.bezierCurveTo(-35, -16, -26, -41, 0, -41);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 顶部反光与外壳凹点纹理
  ellipse(ctx, -10, -24, 10, 5, 'rgba(255,240,200,0.28)', undefined, 0, -0.35);
  ctx.fillStyle = 'rgba(92,52,14,0.28)';
  for (const [dx, dy, rx] of [[-18, 12, 3.2], [18, -14, 2.8], [16, 20, 3.4], [-14, -14, 2.4]] as const) {
    ellipse(ctx, dx, dy, rx, rx * 0.7, 'rgba(92,52,14,0.28)');
  }

  // 3 阶段损伤表现
  const hurt = hp < 0.67;
  const critical = hp < 0.34;

  // 眼睛（大而呆萌，重伤时眼角含泪）
  drawEye(ctx, -9, -8, 6.5, isBlink(o.t, 0.7), 0.15);
  drawEye(ctx, 11, -8, 5.8, isBlink(o.t, 0.7), 0.15);

  if (critical) {
    // 委屈八字眉 + 眼泪
    ctx.strokeStyle = '#4a2808';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-16, -15); ctx.lineTo(-4, -18);
    ctx.moveTo(18, -15); ctx.lineTo(6, -18);
    ctx.stroke();
    ellipse(ctx, -14, 1, 2.5, 4, '#7cd8ff');
    ellipse(ctx, 16, 2, 2.2, 3.5, '#7cd8ff');
  }

  // 嘴巴
  ctx.strokeStyle = '#3a1f08';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (critical) ctx.arc(1, 18, 7.5, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (hurt) { ctx.moveTo(-6, 12); ctx.quadraticCurveTo(2, 10, 9, 13); }
  else ctx.arc(1, 8, 8, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  // 裂纹与啃咬缺口
  if (hurt) {
    ctx.strokeStyle = '#4a2606';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-31, -12); ctx.lineTo(-19, -8); ctx.lineTo(-24, 2); ctx.lineTo(-13, 8);
    ctx.stroke();
    // 顶部小咬痕
    ellipse(ctx, 18, -32, 6, 4, '#6b3e12');
  }
  if (critical) {
    ctx.strokeStyle = '#3d1d04';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(28, 4); ctx.lineTo(16, 14); ctx.lineTo(22, 24); ctx.lineTo(10, 32);
    ctx.moveTo(2, -40); ctx.lineTo(-2, -26); ctx.lineTo(8, -18);
    ctx.stroke();
    ellipse(ctx, -22, 22, 7, 5, '#59310b');
  }
  ctx.restore();
}

/** 土豆地雷 */
function drawPotatoMine(ctx: CanvasRenderingContext2D, o: PlantDrawOpts): void {
  const armed = o.state === 'armed';
  if (!armed) {
    // 准备中的土堆与微弱天线
    ellipse(ctx, 0, -4, 28, 10, '#6e4a24', '#3f2810', 2);
    ellipse(ctx, -12, -7, 8, 5, '#7e562c', '#3f2810', 1.5);
    ellipse(ctx, 12, -6, 9, 5, '#5e3d1c', '#3f2810', 1.5);
    ellipse(ctx, 0, -11, 13, 7, '#c99c5e', '#755022', 2);
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, -28);
    ctx.stroke();
    ellipse(ctx, 0, -30, 3.5, 3.5, '#7a2020', '#300', 1.2);
    return;
  }

  const pop = o.stateT !== undefined && o.stateT < 0.28 ? Math.sin((o.stateT / 0.28) * Math.PI * 0.6) * 1.05 : 1;
  ctx.save();
  ctx.translate(0, -16 * pop);
  // 周围翻出的土块
  ellipse(ctx, 0, 9, 34, 10, '#684320', '#3b240d', 2);
  ellipse(ctx, -20, 10, 7, 4.5, '#82572d', '#3b240d', 1.5);
  ellipse(ctx, 20, 11, 8, 5, '#5e3b1b', '#3b240d', 1.5);
  ellipse(ctx, 4, 14, 7, 4, '#7a5128', '#3b240d', 1.5);

  // 土豆本体
  const g = ctx.createRadialGradient(-9, -8, 3, 0, 0, 32);
  g.addColorStop(0, '#f2d096');
  g.addColorStop(0.65, '#bd8944');
  g.addColorStop(1, '#7a521e');
  ellipse(ctx, 0, 0, 29, 21, g, '#4e310c', 2.6);
  // 小雀斑
  ellipse(ctx, -16, 4, 2.2, 1.6, 'rgba(110,68,20,0.4)');
  ellipse(ctx, 17, 2, 2.5, 1.8, 'rgba(110,68,20,0.4)');
  ellipse(ctx, -10, -11, 6, 3, 'rgba(255,244,210,0.3)', undefined, 0, -0.3);

  // 眼睛与大板牙笑脸
  drawEye(ctx, -8.5, -4, 4.5, isBlink(o.t, 1.7), 0.1);
  drawEye(ctx, 8.5, -4, 4.5, isBlink(o.t, 1.7), 0.1);
  ctx.strokeStyle = '#3a1f08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 3, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#3a1f08';
  ctx.lineWidth = 1.2;
  ctx.fillRect(-3.5, 7.5, 7, 5);
  ctx.strokeRect(-3.5, 7.5, 7, 5);

  // 闪烁红灯天线
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(0, -34);
  ctx.stroke();
  const on = Math.floor(o.t * 3.5) % 2 === 0;
  if (on) {
    const lg = ctx.createRadialGradient(0, -37, 2, 0, -37, 15);
    lg.addColorStop(0, 'rgba(255,70,50,0.75)');
    lg.addColorStop(1, 'rgba(255,40,30,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, -37, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ellipse(ctx, 0, -37, 5.5, 5.5, on ? '#ff3a2a' : '#8e1b14', '#3d0804', 1.6);
  if (on) ellipse(ctx, -1.8, -38.8, 1.8, 1.8, '#ffd4cc');
  ctx.restore();
}

/** 大嘴花 */
function drawChomper(ctx: CanvasRenderingContext2D, o: PlantDrawOpts): void {
  const st = o.state ?? 'idle';
  const stT = o.stateT ?? 0;
  const bob = Math.sin(o.t * 2.6) * 3.2;

  baseLeaves(ctx, '#58c432', '#2b7a16', '#184a0a');
  // 粗壮弯曲带刺绿茎
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1b520c';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-24, -18, 14, -38, -4, -60 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#48a828';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  let lunge = 0;
  let open = 0.36 + Math.sin(o.t * 2.6) * 0.08;
  if (st === 'bite') {
    const k = stT / 0.5;
    lunge = k < 0.6 ? (k / 0.6) * 34 : 34 * (1 - (k - 0.6) / 0.4);
    open = k < 0.5 ? 0.36 + k * 1.3 : Math.max(0, 1.0 - (k - 0.5) * 4.2);
  }
  ctx.translate(4 + lunge, -68 + bob);

  // 颈部尖刺叶领
  for (let i = 0; i < 4; i++) {
    drawLeaf(ctx, -16, -6 + i * 5, 18, 5, Math.PI - 0.8 + i * 0.55, '#68cf3e', '#2d7a16', '#1a4c0b');
  }

  if (st === 'chew') {
    // 咀嚼状态：鼓鼓囊囊的紫头左右蠕动
    const chew = Math.sin(o.t * 6.5) * 3.5;
    const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, 36);
    g.addColorStop(0, '#d882eb');
    g.addColorStop(0.65, '#8c31a6');
    g.addColorStop(1, '#4c135e');
    ellipse(ctx, 2, 0, 33 + chew * 0.55, 27 - chew * 0.45, g, '#380b45', 2.8);
    // 紫色斑点
    ellipse(ctx, -12, -10, 5, 4, 'rgba(255,210,255,0.22)');
    ellipse(ctx, -4, 12, 4, 3, 'rgba(255,210,255,0.2)');
    // 紧闭的咀嚼嘴缝
    ctx.strokeStyle = '#380b45';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(16, 7 + chew, 32, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 粉红口腔与舌头
  ellipse(ctx, 18, 0, 23, Math.max(2, open * 28), '#6b1032');
  ellipse(ctx, 22, 6, 12, Math.max(1, open * 10), '#e85a84');

  const drawJaw = (sign: number) => {
    ctx.save();
    ctx.rotate(-sign * open);
    const jg = ctx.createLinearGradient(0, -30 * sign, 0, 0);
    jg.addColorStop(0, '#cf6be3');
    jg.addColorStop(0.65, '#8c2ea6');
    jg.addColorStop(1, '#58156b');
    ctx.fillStyle = jg;
    ctx.strokeStyle = '#380b45';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-12, -32 * sign, 20, -24 * sign);
    ctx.quadraticCurveTo(42, -16 * sign, 46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 嘴唇白边与尖刺
    ctx.fillStyle = '#f8f2ff';
    ctx.strokeStyle = '#380b45';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const tx = 8 + i * 9.5;
      ctx.beginPath();
      ctx.moveTo(tx - 3.5, 0);
      ctx.lineTo(tx, 9 * sign);
      ctx.lineTo(tx + 3.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // 背部白点花纹
    ellipse(ctx, 6, -15 * sign, 4, 3, 'rgba(255,220,255,0.28)');
    ellipse(ctx, 20, -13 * sign, 3, 2.2, 'rgba(255,220,255,0.25)');
    ctx.restore();
  };
  drawJaw(1);
  drawJaw(-1);
  ctx.restore();
}

export function drawPlant(ctx: CanvasRenderingContext2D, type: PlantType, x: number, y: number, o: PlantDrawOpts, scale = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // 柔和落地阴影
  ellipse(ctx, 0, 3, 32, 8.5, 'rgba(0,0,0,0.26)');
  switch (type) {
    case 'peashooter': drawShooter(ctx, o, 'pea'); break;
    case 'snowpea': drawShooter(ctx, o, 'snow'); break;
    case 'repeater': drawShooter(ctx, o, 'repeater'); break;
    case 'sunflower': drawSunflower(ctx, o); break;
    case 'cherrybomb': drawCherry(ctx, o); break;
    case 'wallnut': drawWallnut(ctx, o); break;
    case 'potatomine': drawPotatoMine(ctx, o); break;
    case 'chomper': drawChomper(ctx, o); break;
  }
  ctx.restore();

  if (o.flash) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fff5a0';
    ctx.beginPath();
    ctx.ellipse(0, -40, 32, 42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
