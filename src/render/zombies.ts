import type { ArmorType, ZombieType } from '../data/zombies';
import { ellipse, roundRect } from './draw';

export interface ZombieLook {
  type: ZombieType;
  state: string;
  stateT: number;
  age: number;
  armor: ArmorType;
  armorHp: number;
  armorMax: number;
  headless: boolean;
  slowT: number;
  flash: number;
  raged: boolean;
  jumped: boolean;
}

interface Palette {
  skin: string;
  skinLight: string;
  skinDark: string;
  coat: string;
  coatDark: string;
  pants: string;
  pantsDark: string;
  shirt: string;
  tie: string;
  shoe: string;
}

function palette(z: ZombieLook): Palette {
  if (z.state === 'ash') {
    return {
      skin: '#2a2a2a', skinLight: '#3c3c3c', skinDark: '#121212',
      coat: '#222', coatDark: '#101010', pants: '#1a1a1a', pantsDark: '#0e0e0e',
      shirt: '#2e2e2e', tie: '#1a1a1a', shoe: '#111',
    };
  }
  const p: Palette = {
    skin: '#9fb582', skinLight: '#c4d6a8', skinDark: '#62754a',
    coat: '#6c583c', coatDark: '#40321d',
    pants: '#44506a', pantsDark: '#2b3448',
    shirt: '#ece4ce', tie: '#c2281c', shoe: '#3a2a1d',
  };
  if (z.type === 'polevault') {
    p.coat = '#f0efe8'; p.coatDark = '#9e9c92';
    p.pants = '#2b55b5'; p.pantsDark = '#1a3678';
    p.shirt = '#d62e24'; p.tie = '#d62e24'; p.shoe = '#e8e8e8';
  } else if (z.type === 'newspaper') {
    p.coat = '#8b7d6b'; p.coatDark = '#524739';
    p.pants = '#625648'; p.pantsDark = '#3d342a';
    p.shirt = '#f2ead6'; p.tie = '#6e4c2e';
  }
  if (z.raged) {
    p.skin = '#c48f82'; p.skinLight = '#e0b0a4'; p.skinDark = '#824b3e';
  }
  if (z.slowT > 0) {
    p.skin = '#8cb7df'; p.skinLight = '#c4e2fa'; p.skinDark = '#4c729c';
    p.coat = '#496894'; p.coatDark = '#284062';
    p.pants = '#344c72'; p.pantsDark = '#1e2f4a';
  }
  if (z.flash > 0) {
    p.skin = '#dcefc2'; p.skinLight = '#f4ffe6'; p.coat = '#9e8c6a';
  }
  return p;
}

function armorDamage(z: ZombieLook): number {
  if (z.armorMax <= 0) return 0;
  const r = z.armorHp / z.armorMax;
  return r > 0.66 ? 0 : r > 0.33 ? 1 : 2;
}

/** 路障（橘红圆锥 + 白色反光条 + 3 阶段破损） */
export function drawCone(ctx: CanvasRenderingContext2D, dmg: number): void {
  ctx.save();
  if (dmg >= 2) ctx.rotate(0.14);
  const g = ctx.createLinearGradient(-22, 0, 22, 0);
  g.addColorStop(0, '#c45208');
  g.addColorStop(0.4, '#ff9428');
  g.addColorStop(1, '#b84805');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#6e2a02';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-23, 2);
  ctx.lineTo(-4, -50 + dmg * 6);
  ctx.lineTo(4 - dmg * 2, -50 + dmg * 8);
  ctx.lineTo(22, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 白色反光条
  ctx.fillStyle = 'rgba(255,250,235,0.82)';
  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.lineTo(13, -18);
  ctx.lineTo(10, -28);
  ctx.lineTo(-11, -28);
  ctx.closePath();
  ctx.fill();

  // 底部方沿
  ctx.fillStyle = '#e86810';
  roundRect(ctx, -27, -3, 54, 8, 3);
  ctx.fill();
  ctx.stroke();

  if (dmg >= 1) {
    ctx.strokeStyle = '#5e2202';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -34); ctx.lineTo(-4, -26); ctx.lineTo(-12, -16);
    ctx.stroke();
  }
  if (dmg >= 2) {
    ellipse(ctx, 8, -14, 5, 4, '#5e2202');
    ctx.beginPath();
    ctx.moveTo(6, -38); ctx.lineTo(14, -22);
    ctx.stroke();
  }
  ctx.restore();
}

/** 铁桶（金属渐变 + 提手 + 滴落红漆 + 3 阶段凹痕） */
export function drawBucket(ctx: CanvasRenderingContext2D, dmg: number): void {
  ctx.save();
  if (dmg >= 2) ctx.rotate(-0.12);
  const g = ctx.createLinearGradient(-24, 0, 24, 0);
  g.addColorStop(0, '#6e767e');
  g.addColorStop(0.35, '#e8eef2');
  g.addColorStop(0.7, '#9aa2aa');
  g.addColorStop(1, '#525860');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#2d3238';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-25, 5);
  ctx.lineTo(-19, -36);
  ctx.lineTo(19, -36);
  ctx.lineTo(25, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 桶口卷边
  ctx.fillStyle = '#a4acb4';
  roundRect(ctx, -27, -1, 54, 8, 3);
  ctx.fill();
  ctx.stroke();

  // 红色油漆滴痕
  ctx.fillStyle = '#c83226';
  ctx.beginPath();
  ctx.moveTo(-12, -35);
  ctx.lineTo(4, -35);
  ctx.lineTo(4, -22);
  ctx.quadraticCurveTo(0, -16, -2, -24);
  ctx.lineTo(-6, -18);
  ctx.quadraticCurveTo(-10, -14, -12, -24);
  ctx.closePath();
  ctx.fill();

  // 铁丝提手
  ctx.strokeStyle = '#3a4046';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -4, 24, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  if (dmg >= 1) {
    ellipse(ctx, 10, -20, 6, 4.5, '#5a6068', '#2d3238', 1.4);
    ctx.beginPath();
    ctx.moveTo(-14, -28); ctx.lineTo(-6, -18);
    ctx.stroke();
  }
  if (dmg >= 2) {
    ellipse(ctx, -6, -10, 7, 5, '#3a4046', '#1e2226', 1.6);
    ctx.beginPath();
    ctx.moveTo(14, -34); ctx.lineTo(8, -18); ctx.lineTo(18, -10);
    ctx.stroke();
  }
  ctx.restore();
}

/** 报纸（双页展开 + 标题条 + 图片框 + 3 阶段破洞） */
export function drawPaper(ctx: CanvasRenderingContext2D, dmg: number): void {
  ctx.save();
  ctx.fillStyle = '#f5f0e1';
  ctx.strokeStyle = '#7a7362';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-22, -28);
  ctx.lineTo(0, -24);
  ctx.lineTo(22, -30);
  ctx.lineTo(24, 24);
  ctx.lineTo(0, 28);
  ctx.lineTo(-20, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 中缝折痕
  ctx.strokeStyle = 'rgba(110,102,86,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(0, 28);
  ctx.stroke();
  // 报头与排版条
  ctx.fillStyle = '#524c3e';
  ctx.fillRect(-16, -21, 13, 4);
  ctx.fillRect(4, -22, 15, 4);
  ctx.fillStyle = '#9a9382';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(-16, -13 + i * 7, 12, 2.4);
    ctx.fillRect(4, -14 + i * 7, i < 2 ? 14 : 11, 2.4);
  }
  ctx.fillStyle = '#7e7665';
  ctx.fillRect(6, 4, 11, 12);

  if (dmg >= 1) {
    ellipse(ctx, 10, -4, 5.5, 4.5, '#5a4e3e');
    ctx.strokeStyle = '#5a4e3e';
    ctx.beginPath();
    ctx.moveTo(-18, 10); ctx.lineTo(-8, 14);
    ctx.stroke();
  }
  if (dmg >= 2) {
    ellipse(ctx, -10, -8, 6.5, 5.5, '#5a4e3e');
    ellipse(ctx, 6, 14, 5, 4, '#5a4e3e');
  }
  ctx.restore();
}

/** 僵尸头部（经典一大一小凸眼 + 黑眼圈 + 歪牙 + 呆毛 + 专属装饰） */
function drawHead(ctx: CanvasRenderingContext2D, z: ZombieLook, p: Palette, eating: boolean): void {
  const chomp = eating ? Math.abs(Math.sin(z.stateT * 8.5)) * 7 : 0;

  // 头部轮廓（上宽下略窄的卡通颅骨感）
  const hg = ctx.createRadialGradient(-7, -10, 3, 0, 0, 28);
  hg.addColorStop(0, p.skinLight);
  hg.addColorStop(0.6, p.skin);
  hg.addColorStop(1, p.skinDark);
  ctx.fillStyle = hg;
  ctx.strokeStyle = '#2d3622';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-22, -4);
  ctx.bezierCurveTo(-24, -26, 20, -30, 22, -4);
  ctx.bezierCurveTo(22, 16, 12, 24, -4, 24);
  ctx.bezierCurveTo(-18, 24, -22, 12, -22, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 后脑小耳朵
  ellipse(ctx, 21, 0, 4.5, 6, p.skin, '#2d3622', 1.6);

  // 头发 / 发带 / 花白卷发
  if (z.type === 'polevault') {
    // 红色运动发带
    ctx.fillStyle = '#d62820';
    ctx.strokeStyle = '#6e100a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-21, -13);
    ctx.quadraticCurveTo(0, -18, 21, -12);
    ctx.lineTo(22, -5);
    ctx.quadraticCurveTo(0, -10, -22, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 脑后飘带
    const w = Math.sin(z.age * 10) * 4;
    ctx.strokeStyle = '#d62820';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(21, -8); ctx.quadraticCurveTo(32, -12 + w, 38, -4 + w);
    ctx.moveTo(21, -6); ctx.quadraticCurveTo(31, -2 - w, 36, 6 - w);
    ctx.stroke();
  } else if (z.type === 'newspaper') {
    // 两侧花白稀疏头发
    ellipse(ctx, 16, -14, 7, 5, '#d6d4cc', '#6a6860', 1.4);
    ellipse(ctx, 19, -8, 6, 4.5, '#d6d4cc', '#6a6860', 1.4);
    ellipse(ctx, -14, -18, 5, 3.5, '#d6d4cc', '#6a6860', 1.2);
  } else if (z.armor === 'none' || z.armorHp <= 0) {
    // 几根孤零零的呆毛
    ctx.strokeStyle = '#25281c';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5, -24); ctx.quadraticCurveTo(-8, -33, -1, -30);
    ctx.moveTo(1, -24); ctx.quadraticCurveTo(5, -34, 9, -27);
    ctx.stroke();
  }

  // 黑眼圈
  ellipse(ctx, -11, -4, 8.5, 9, 'rgba(55,48,38,0.28)');
  ellipse(ctx, 1.5, -5, 7, 7.5, 'rgba(55,48,38,0.25)');

  // 经典一大一小凸眼（朝左）
  const pupil = z.raged ? '#e62218' : '#141414';
  ellipse(ctx, -11, -5, 7.5, 8.5, '#f8f5e2', '#2d3622', 1.6);
  ellipse(ctx, 1.5, -6, 6, 6.8, '#f8f5e2', '#2d3622', 1.6);
  ellipse(ctx, -13, -4.5, 2.7, 2.7, pupil);
  ellipse(ctx, 0, -5.5, 2.1, 2.1, pupil);
  ellipse(ctx, -14, -6, 1, 1, '#fff');
  ellipse(ctx, -1, -7, 0.9, 0.9, '#fff');

  // 读报僵尸圆眼镜
  if (z.type === 'newspaper') {
    ctx.save();
    if (z.raged) ctx.translate(-2, 4); // 暴怒时眼镜滑落
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-11, -5, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -6, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-3, -6); ctx.lineTo(-5, -6);
    ctx.moveTo(9, -6); ctx.lineTo(20, -4);
    ctx.stroke();
    ctx.restore();
  }

  // 暴怒眉毛与头上红感叹号
  if (z.raged || z.state === 'rage') {
    ctx.strokeStyle = '#200';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-19, -15); ctx.lineTo(-6, -11);
    ctx.moveTo(8, -14); ctx.lineTo(-2, -11);
    ctx.stroke();
    if (z.state === 'rage') {
      ctx.fillStyle = '#ff3020';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', -4, -34);
    }
  }

  // 塌鼻孔
  ellipse(ctx, -14, 3, 1.8, 1.2, '#424e32');

  // 嘴巴与参差歪牙
  ctx.fillStyle = '#3d1510';
  ctx.strokeStyle = '#26100a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-8, 13 + chomp * 0.45, 9.5, 3.8 + chomp, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 歪牙
  ctx.fillStyle = '#f0e8c4';
  ctx.fillRect(-14, 9.5, 3.5, 3.8);
  ctx.fillRect(-7.5, 9.5, 3.2, 4.2);
  ctx.fillRect(-11, 14 + chomp * 0.6, 3, 3);
}

/** 绘制僵尸（x 为身体中心，y 为脚底） */
export function drawZombie(ctx: CanvasRenderingContext2D, z: ZombieLook, x: number, y: number, scale = 1): void {
  const p = palette(z);
  const walking = z.state === 'walk';
  const eating = z.state === 'eat';
  const runningPole = z.type === 'polevault' && !z.jumped && z.state === 'walk';
  const swingSpeed = runningPole ? 9.5 : z.raged ? 8.5 : 4.2;
  const swing = walking ? Math.sin(z.age * swingSpeed) * 0.38 : 0;
  const stepBounce = walking ? Math.abs(Math.sin(z.age * swingSpeed)) * 3.5 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // 柔和阴影
  if (z.state !== 'jump') ellipse(ctx, 0, 3, 30, 8.5, 'rgba(0,0,0,0.26)');

  let alpha = 1;
  if (z.state === 'dying') {
    const k = Math.min(1, z.stateT / 0.7);
    ctx.rotate(k * (Math.PI / 2.2));
    if (z.stateT > 0.9) alpha = Math.max(0, 1 - (z.stateT - 0.9) / 0.5);
  }
  if (z.state === 'ash') {
    if (z.stateT > 0.8) alpha = Math.max(0, 1 - (z.stateT - 0.8) / 0.8);
  }
  if (z.state === 'jump') {
    const k = Math.min(1, z.stateT / 0.9);
    ctx.translate(0, -Math.sin(k * Math.PI) * 95);
    ctx.rotate(-Math.sin(k * Math.PI) * 0.45);
  }
  ctx.globalAlpha = alpha;
  ctx.translate(0, -stepBounce);

  const bodyLean = runningPole ? -0.18 : z.raged ? -0.14 : eating ? -0.09 : -0.05;
  ctx.rotate(bodyLean);

  // 两段关节腿（大腿+小腿+破皮鞋/运动鞋）
  const drawLeg = (ang: number, front: boolean) => {
    ctx.save();
    ctx.translate(front ? -4 : 6, -44);
    ctx.rotate(ang);
    ctx.fillStyle = front ? p.pants : p.pantsDark;
    ctx.strokeStyle = '#1f2228';
    ctx.lineWidth = 1.8;
    // 大腿
    roundRect(ctx, -6, 0, 12, 20, 4);
    ctx.fill();
    ctx.stroke();
    // 膝盖微弯小腿
    ctx.translate(0, 18);
    ctx.rotate(ang > 0 ? 0.18 : -0.08);
    if (z.type === 'polevault') {
      // 运动短裤露小腿与白袜
      ctx.fillStyle = p.skin;
      ctx.fillRect(-4.5, 0, 9, 10);
      ctx.fillStyle = '#f2f2f2';
      ctx.fillRect(-4.5, 10, 9, 9);
    } else {
      ctx.fillStyle = front ? p.pants : p.pantsDark;
      roundRect(ctx, -5.5, 0, 11, 19, 3);
      ctx.fill();
      ctx.stroke();
    }
    // 鞋子
    ctx.fillStyle = p.shoe;
    ctx.strokeStyle = '#1a120a';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -11, 17, 21, 8.5, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  drawLeg(-swing, false);

  // 两段关节手臂（朝左前伸：前臂从右侧肩跨胸前伸，后臂从左侧身背后伸出）
  const armBase = eating ? 1.25 + Math.sin(z.stateT * 9) * 0.28 : 1.38 + Math.sin(z.age * 4) * 0.1;
  const drawArm = (dy: number, front: boolean) => {
    if (z.type === 'newspaper' && z.armorHp > 0) return;
    ctx.save();
    ctx.translate(front ? 6 : -10, -86 + dy);
    ctx.rotate(armBase + (front ? -0.08 : 0.08));
    ctx.fillStyle = front ? p.coat : p.coatDark;
    ctx.strokeStyle = '#261e12';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -5, 0, 10.5, 22, 4);
    ctx.fill();
    ctx.stroke();
    // 前臂与僵硬小手
    ctx.translate(0, 20);
    ctx.rotate(eating ? 0.32 + Math.sin(z.stateT * 9) * 0.2 : 0.14);
    ctx.fillStyle = p.skin;
    roundRect(ctx, -4.5, 0, 9, 15, 3);
    ctx.fill();
    ctx.stroke();
    ellipse(ctx, 0, 17, 6, 5, p.skin, '#2d3622', 1.5);
    ctx.restore();
  };
  drawArm(-2, false);

  // 躯干西装（带锯齿撕裂下摆与领口）
  const cg = ctx.createLinearGradient(-20, -96, 20, -40);
  cg.addColorStop(0, p.coat);
  cg.addColorStop(1, p.coatDark);
  ctx.fillStyle = cg;
  ctx.strokeStyle = '#261d12';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-18, -96);
  ctx.lineTo(18, -96);
  ctx.lineTo(20, -40);
  // 下摆破损锯齿
  ctx.lineTo(11, -45);
  ctx.lineTo(4, -39);
  ctx.lineTo(-4, -44);
  ctx.lineTo(-12, -39);
  ctx.lineTo(-20, -43);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (z.type === 'polevault') {
    // 运动服红条纹与号码
    ctx.fillStyle = '#d62e24';
    ctx.fillRect(-18, -86, 36, 7);
    ctx.fillStyle = '#2b55b5';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('7', 5, -60);
  } else {
    // 衬衫 V 领 + 翻领 + 红领带 + 补丁
    ctx.fillStyle = p.shirt;
    ctx.beginPath();
    ctx.moveTo(-10, -96);
    ctx.lineTo(5, -96);
    ctx.lineTo(-2, -62);
    ctx.closePath();
    ctx.fill();
    // 领带
    ctx.fillStyle = p.tie;
    ctx.strokeStyle = '#5a0c06';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5.5, -94);
    ctx.lineTo(0.5, -94);
    ctx.lineTo(2, -70);
    ctx.lineTo(-2.5, -63);
    ctx.lineTo(-7, -70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 衣服补丁
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(6, -64, 9, 9);
  }

  // 前腿
  drawLeg(swing, true);

  // 头部与护甲
  if (!z.headless) {
    ctx.save();
    const headBob = eating ? Math.sin(z.stateT * 8.5) * 2.5 : Math.sin(z.age * 4.2) * 1.8;
    ctx.translate(-4, -119 + headBob);
    drawHead(ctx, z, p, eating);
    if (z.armorHp > 0 && z.armor === 'cone') {
      ctx.translate(2, -16);
      drawCone(ctx, armorDamage(z));
    }
    if (z.armorHp > 0 && z.armor === 'bucket') {
      ctx.translate(2, -11);
      drawBucket(ctx, armorDamage(z));
    }
    ctx.restore();
  } else {
    ellipse(ctx, -2, -98, 9, 5, '#6e1610', '#2e0604', 1.5);
  }

  // 前手臂
  drawArm(4, true);

  // 读报僵尸报纸与双手
  if (z.type === 'newspaper' && z.armorHp > 0) {
    ctx.save();
    ctx.translate(-32, -78);
    drawPaper(ctx, armorDamage(z));
    ellipse(ctx, -18, 4, 5.5, 6, p.skin, '#2d3622', 1.4);
    ellipse(ctx, 18, 0, 5.5, 6, p.skin, '#2d3622', 1.4);
    ctx.restore();
  }

  // 旗帜僵尸红旗（握在前伸的手掌位置 x ≈ -32）
  if (z.type === 'flag') {
    const fx = -32;
    ctx.strokeStyle = '#5c3a18';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, -54);
    ctx.lineTo(fx, -184);
    ctx.stroke();
    ellipse(ctx, fx, -186, 4.5, 4.5, '#d8b454', '#6e4e10', 1.5);

    const wave = Math.sin(z.age * 5.5) * 4.5;
    const fg = ctx.createLinearGradient(fx - 48, -180, fx, -134);
    fg.addColorStop(0, '#a81810');
    fg.addColorStop(0.5, '#dc2c20');
    fg.addColorStop(1, '#94140c');
    ctx.fillStyle = fg;
    ctx.strokeStyle = '#5a0804';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, -180);
    ctx.quadraticCurveTo(fx - 22, -172 + wave, fx - 48, -178);
    ctx.lineTo(fx - 42, -162);
    ctx.lineTo(fx - 49, -148);
    ctx.lineTo(fx - 46, -136);
    ctx.quadraticCurveTo(fx - 22, -132 + wave, fx, -138);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 立体粉色大脑图标
    ellipse(ctx, fx - 23, -158, 12.5, 9.5, '#f6a8ba', '#9c4256', 1.6);
    ctx.strokeStyle = '#b4566a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx - 23, -167); ctx.lineTo(fx - 23, -149);
    ctx.moveTo(fx - 30, -158); ctx.quadraticCurveTo(fx - 26, -163, fx - 23, -158);
    ctx.moveTo(fx - 16, -158); ctx.quadraticCurveTo(fx - 19, -153, fx - 23, -158);
    ctx.stroke();
  }

  // 撑杆
  if (z.type === 'polevault' && !z.jumped) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#5e3c14';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    if (z.state === 'jump') {
      const k = Math.min(1, z.stateT / 0.9);
      const a = -Math.PI / 2 - (k - 0.5) * 1.65;
      ctx.moveTo(-10, -70);
      ctx.lineTo(-10 + Math.cos(a) * -94, -70 - Math.sin(a) * -94);
    } else {
      ctx.moveTo(32, -78);
      ctx.lineTo(-104, -62);
    }
    ctx.stroke();
    ctx.strokeStyle = '#e6b868';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  // 冰冻减速时的表面微霜粒子
  if (z.slowT > 0 && z.state !== 'ash') {
    for (let i = 0; i < 3; i++) {
      const fx = -14 + i * 14 + Math.sin(z.age * 3 + i) * 4;
      const fy = -50 - ((z.age * 16 + i * 24) % 70);
      ellipse(ctx, fx, fy, 2.4, 2.4, 'rgba(220,248,255,0.85)');
    }
  }

  ctx.restore();
}

/** 用于图鉴/预览的静态僵尸外观 */
export function previewZombie(type: ZombieType, age: number): ZombieLook {
  const armor: ArmorType = type === 'conehead' ? 'cone' : type === 'buckethead' ? 'bucket' : type === 'newspaper' ? 'paper' : 'none';
  return {
    type, state: 'walk', stateT: 0, age, armor, armorHp: armor === 'none' ? 0 : 1, armorMax: 1,
    headless: false, slowT: 0, flash: 0, raged: false, jumped: false,
  };
}
