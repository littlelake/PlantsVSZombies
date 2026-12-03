// 通用绘制工具
export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export const FONT = '"PingFang SC","Microsoft YaHei","Hiragino Sans GB",sans-serif';

export function text(
  ctx: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  opts: { color?: string; stroke?: string; strokeW?: number; align?: CanvasTextAlign; bold?: boolean; baseline?: CanvasTextBaseline; maxW?: number } = {},
): void {
  ctx.font = `${opts.bold === false ? '' : 'bold '}${size}px ${FONT}`;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = opts.baseline ?? 'middle';
  if (opts.stroke) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = opts.strokeW ?? Math.max(2, size / 6);
    ctx.strokeStyle = opts.stroke;
    ctx.strokeText(str, x, y, opts.maxW);
  }
  ctx.fillStyle = opts.color ?? '#fff';
  ctx.fillText(str, x, y, opts.maxW);
}

/** 多行文本（按 \n 与宽度自动换行） */
export function wrapText(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, maxW: number, lineH: number, size: number, color: string): number {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  let cy = y;
  for (const para of str.split('\n')) {
    let line = '';
    for (const ch of para) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, cy);
        cy += lineH;
        line = ch;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, x, cy);
    cy += lineH;
  }
  return cy;
}

export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, stroke?: string, lw = 2, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

/** 木质面板 */
export function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 16): void {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, r);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#7a5230');
  g.addColorStop(1, '#4a2f17');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#d4a85a';
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, r - 4);
  ctx.stroke();
}

/** 阳光 */
export function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.6);
  glow.addColorStop(0, 'rgba(255,240,120,0.9)');
  glow.addColorStop(1, 'rgba(255,220,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(t * 0.8);
  ctx.fillStyle = 'rgba(255,200,40,0.85)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(-r * 0.22, r * 0.75);
    ctx.lineTo(0, r * 1.35);
    ctx.lineTo(r * 0.22, r * 0.75);
    ctx.fill();
  }
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#fffbd0');
  g.addColorStop(0.5, '#ffe14a');
  g.addColorStop(1, '#f5a312');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 通用按钮 */
export interface ButtonStyle {
  kind?: 'green' | 'wood' | 'stone' | 'red';
}

export function drawButton(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  label: string, hover: boolean, disabled = false, kind: ButtonStyle['kind'] = 'green', size = 22,
): void {
  const colors: Record<string, [string, string, string]> = {
    green: ['#9be05a', '#4c9a1f', '#2d5a12'],
    wood: ['#c99a5b', '#8a5a2b', '#4d3115'],
    stone: ['#a9b0a6', '#6d756b', '#3d433b'],
    red: ['#f07a5a', '#b5361f', '#5e1a0e'],
  };
  const [c1, c2, border] = disabled ? ['#888', '#555', '#333'] : colors[kind];
  ctx.save();
  const lift = hover && !disabled ? -2 : 0;
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y + lift, w, h, 12);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, hover && !disabled ? lighten(c1) : c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = border;
  roundRect(ctx, x, y + lift, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x + 4, y + lift + 3, w - 8, h * 0.4, 8);
  ctx.fill();
  text(ctx, label, x + w / 2, y + h / 2 + lift + 1, size, { color: disabled ? '#ccc' : '#fff', stroke: 'rgba(0,0,0,0.6)', strokeW: 4 });
}

function lighten(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 25);
  const g = Math.min(255, ((n >> 8) & 255) + 25);
  const b = Math.min(255, (n & 255) + 25);
  return `rgb(${r},${g},${b})`;
}
