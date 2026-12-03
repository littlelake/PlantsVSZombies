import type { Game } from '../core/game';
import type { PointerInfo, Scene } from '../core/scene';
import { audio } from '../core/audio';
import { CELL_H, CELL_W, COLS, LAWN_X, LAWN_Y, ROWS, VIEW_H, VIEW_W, colX, rowY } from '../core/constants';
import { PLANTS, type PlantType } from '../data/plants';
import { LEVELS } from '../data/levels';
import { World } from '../battle/world';
import type { BattleState, EffectE } from '../battle/state';
import { saves } from '../save/saveManager';
import { drawCard, drawLawn, drawMower } from '../render/lawn';
import { drawPlant } from '../render/plants';
import { drawBucket, drawCone, drawZombie } from '../render/zombies';
import { drawSun, ellipse, panel, roundRect, text, wrapText } from '../render/draw';
import { Button, clickButtons, updateCursor } from '../ui/button';
import { MainMenuScene } from './mainMenuScene';
import { startLevel } from './flow';

type Held = PlantType | 'shovel' | null;

const CARD_X = 100;
const CARD_Y = 12;
const CARD_W = 64;
const CARD_H = 86;
const CARD_GAP = 70;

export class BattleScene implements Scene {
  world: World;
  held: Held = null;
  private dragFrom: { x: number; y: number } | null = null;
  private paused = false;
  private speed = 1;
  private autosaveT = 0;
  private overlay: 'none' | 'pause' | 'won' | 'lost' = 'none';
  private overlayButtons: Button[] = [];
  private hudButtons: Button[] = [];
  private resultHandled = false;
  private tipT = 0;

  constructor(public game: Game, opts: { levelId: number; seeds: PlantType[] } | { state: BattleState }) {
    if ('state' in opts) {
      this.world = new World(opts.state);
      // 读档后若处于开场动画之外，直接显示暂停菜单方便玩家准备
      if (this.world.s.phase === 'play') this.openPause();
    } else {
      this.world = World.create(opts.levelId, opts.seeds);
    }
    const d = saves.data;
    const reward = this.world.level.reward;
    this.world.rewardPlant = reward && d && !d.plants.includes(reward) ? reward : null;
    this.hudButtons = [
      new Button(1150, 10, 116, 42, '菜单', () => this.openPause(), 'wood', 20),
      new Button(1024, 10, 116, 42, '加速 ×1', () => this.toggleSpeed(), 'wood', 18),
    ];
  }

  enter(): void {
    audio.startMusic('battle');
  }

  exit(): void {
    updateCursor(this.game, false);
  }

  private get s(): BattleState {
    return this.world.s;
  }

  private toggleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : 1;
    this.hudButtons[1].label = `加速 ×${this.speed}`;
  }

  // ------------------------------------------------------------------
  // 存档
  // ------------------------------------------------------------------
  private saveBattle(): void {
    const d = saves.data;
    if (!d) return;
    if (this.s.phase === 'play' || this.s.phase === 'intro' || this.s.phase === 'reward') {
      d.battle = JSON.parse(JSON.stringify(this.s)) as BattleState;
      if (d.battle.phase === 'intro') d.battle.phaseT = 0;
      saves.save();
    }
  }

  onSuspend(): void {
    if (!this.resultHandled) this.saveBattle();
  }

  // ------------------------------------------------------------------
  // 覆盖层菜单
  // ------------------------------------------------------------------
  private openPause(): void {
    if (this.overlay !== 'none') return;
    this.paused = true;
    this.overlay = 'pause';
    this.held = null;
    const cx = VIEW_W / 2 - 140;
    this.overlayButtons = [
      new Button(cx, 260, 280, 56, '继续游戏', () => this.closePause(), 'green'),
      new Button(cx, 330, 280, 56, '重新开始本关', () => this.restart(), 'wood'),
      new Button(cx, 400, 280, 56, '保存并退出', () => {
        this.saveBattle();
        this.resultHandled = true;
        this.game.setScene(new MainMenuScene(this.game));
      }, 'wood'),
      new Button(cx, 470, 280, 56, '放弃本关', () => {
        const d = saves.data;
        if (d) { d.battle = null; saves.save(); }
        this.resultHandled = true;
        this.game.setScene(new MainMenuScene(this.game));
      }, 'red'),
    ];
  }

  private closePause(): void {
    this.paused = false;
    this.overlay = 'none';
    this.overlayButtons = [];
  }

  private restart(): void {
    this.resultHandled = true;
    startLevel(this.game, this.s.levelId);
  }

  private handleWin(): void {
    if (this.resultHandled) return;
    this.resultHandled = true;
    const d = saves.data;
    const lv = this.world.level;
    const newPlant = this.world.rewardPlant;
    if (d) {
      if (!d.completed.includes(lv.id)) d.completed.push(lv.id);
      d.unlockedLevel = Math.max(d.unlockedLevel, Math.min(LEVELS.length, lv.id + 1));
      if (newPlant && !d.plants.includes(newPlant)) d.plants.push(newPlant);
      d.stats.wins++;
      d.stats.zombiesKilled += this.s.killed;
      d.stats.plantsPlanted += this.s.planted;
      d.battle = null;
      saves.save();
    }
    audio.play('win');
    audio.stopMusic();
    this.overlay = 'won';
    const next = LEVELS.find((l) => l.id === lv.id + 1);
    const cx = VIEW_W / 2;
    this.overlayButtons = [];
    if (next) {
      this.overlayButtons.push(new Button(cx - 250, 560, 230, 58, `下一关 ${next.name}`, () => startLevel(this.game, next.id), 'green'));
      this.overlayButtons.push(new Button(cx + 20, 560, 230, 58, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'wood'));
    } else {
      this.overlayButtons.push(new Button(cx - 115, 560, 230, 58, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'green'));
    }
  }

  private handleLose(): void {
    if (this.resultHandled) return;
    this.resultHandled = true;
    const d = saves.data;
    if (d) {
      d.stats.losses++;
      d.stats.zombiesKilled += this.s.killed;
      d.stats.plantsPlanted += this.s.planted;
      d.battle = null;
      saves.save();
    }
    this.overlay = 'lost';
    const cx = VIEW_W / 2;
    this.overlayButtons = [
      new Button(cx - 250, 520, 230, 58, '再试一次', () => this.restart(), 'green'),
      new Button(cx + 20, 520, 230, 58, '返回主菜单', () => this.game.setScene(new MainMenuScene(this.game)), 'wood'),
    ];
  }

  // ------------------------------------------------------------------
  // 更新
  // ------------------------------------------------------------------
  update(dt: number): void {
    const s = this.s;
    if (!this.paused) {
      for (let i = 0; i < this.speed; i++) this.world.update(dt);
      if (s.phase === 'play') {
        this.tipT += dt;
        this.autosaveT += dt;
        if (this.autosaveT > 10) {
          this.autosaveT = 0;
          this.saveBattle();
        }
      }
      if (s.reward && s.reward.state === 'collect' && s.reward.t > 1.6 && s.phase === 'reward') {
        s.phase = 'won';
        this.handleWin();
      }
      if (s.phase === 'lost' && s.phaseT > 3 && this.overlay !== 'lost') {
        this.handleLose();
      }
    }
    // 鼠标悬停指针
    const m = this.game.mouse;
    const overBtn = [...this.hudButtons, ...this.overlayButtons].some((b) => b.hit(m.x, m.y));
    updateCursor(this.game, overBtn || this.cardIndexAt(m.x, m.y) >= 0 || this.shovelHit(m.x, m.y));
  }

  // ------------------------------------------------------------------
  // 输入
  // ------------------------------------------------------------------
  private get bankW(): number {
    return CARD_X + this.s.cards.length * CARD_GAP + 4;
  }

  private shovelRect(): { x: number; y: number; w: number; h: number } {
    return { x: this.bankW + 18, y: 10, w: 84, h: 90 };
  }

  private shovelHit(x: number, y: number): boolean {
    const r = this.shovelRect();
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  private cardIndexAt(x: number, y: number): number {
    if (y < CARD_Y || y > CARD_Y + CARD_H) return -1;
    for (let i = 0; i < this.s.cards.length; i++) {
      const cx = CARD_X + i * CARD_GAP;
      if (x >= cx && x <= cx + CARD_W) return i;
    }
    return -1;
  }

  private cellAt(x: number, y: number): { row: number; col: number } | null {
    const col = Math.floor((x - LAWN_X) / CELL_W);
    const row = Math.floor((y - LAWN_Y) / CELL_H);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    return { row, col };
  }

  private selectCard(i: number): void {
    const c = this.s.cards[i];
    if (!c) return;
    if (this.held === c.type) { this.held = null; return; }
    if (c.cd > 0 || this.s.sun < PLANTS[c.type].cost) {
      audio.play('deny');
      return;
    }
    this.held = c.type;
    audio.play('pick');
  }

  private tryUseHeld(x: number, y: number): boolean {
    const cell = this.cellAt(x, y);
    if (!cell || !this.held) return false;
    if (this.held === 'shovel') {
      if (this.world.shovel(cell.row, cell.col)) { this.held = null; return true; }
      return false;
    }
    if (this.world.placePlant(this.held, cell.row, cell.col)) {
      this.held = null;
      return true;
    }
    audio.play('deny');
    return false;
  }

  onPointerDown(p: PointerInfo): void {
    const s = this.s;
    if (this.overlay !== 'none') {
      clickButtons(this.overlayButtons, p);
      return;
    }
    if (p.button === 2) { this.held = null; return; }
    if (clickButtons(this.hudButtons, p)) return;
    if (s.phase === 'intro' || s.phase === 'lost' || s.phase === 'won') return;
    if (this.world.clickReward(p.x, p.y)) { this.held = null; return; }
    if (this.world.collectSunAt(p.x, p.y)) return;
    const ci = this.cardIndexAt(p.x, p.y);
    if (ci >= 0) {
      this.selectCard(ci);
      this.dragFrom = { x: p.x, y: p.y };
      return;
    }
    if (this.shovelHit(p.x, p.y)) {
      this.held = this.held === 'shovel' ? null : 'shovel';
      if (this.held) audio.play('pick');
      this.dragFrom = { x: p.x, y: p.y };
      return;
    }
    if (this.held) {
      this.tryUseHeld(p.x, p.y);
    }
  }

  onPointerUp(p: PointerInfo): void {
    // 支持从卡片拖拽到草坪种植
    if (this.dragFrom && this.held && this.overlay === 'none') {
      const moved = Math.hypot(p.x - this.dragFrom.x, p.y - this.dragFrom.y) > 30;
      if (moved && this.cellAt(p.x, p.y)) this.tryUseHeld(p.x, p.y);
    }
    this.dragFrom = null;
  }

  onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      if (this.held) this.held = null;
      else if (this.overlay === 'pause') this.closePause();
      else this.openPause();
      return;
    }
    if (this.overlay !== 'none') return;
    if (e.key === ' ') { e.preventDefault(); this.openPause(); return; }
    const n = Number(e.key);
    if (n >= 1 && n <= this.s.cards.length) this.selectCard(n - 1);
    if (e.key === 's' || e.key === 'S') this.held = this.held === 'shovel' ? null : 'shovel';
  }

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------
  render(ctx: CanvasRenderingContext2D): void {
    const s = this.s;
    const t = this.game.time;
    drawLawn(ctx, this.world.level.rows);

    // 小推车
    for (const m of s.mowers) {
      if (m.state !== 'gone') drawMower(ctx, m.x, rowY(m.row) + 30, t, m.state === 'run');
    }

    // 种植预览
    this.renderGhost(ctx);

    // 按行绘制植物与僵尸，保证前后遮挡关系
    for (let row = 0; row < ROWS; row++) {
      for (const p of s.plants) {
        if (p.row !== row) continue;
        drawPlant(ctx, p.type, colX(p.col), rowY(p.row) + 38, {
          t: t + p.id * 0.37, state: p.state, stateT: p.stateT, hpRatio: p.hp / p.maxHp, flash: p.flash > 0, timer: p.timer,
        });
        if (p.type === 'potatomine' && p.state === 'arming') {
          // 准备进度
          const k = 1 - p.timer / 15;
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(colX(p.col) - 20, rowY(p.row) + 46, 40, 5);
          ctx.fillStyle = '#ffd040';
          ctx.fillRect(colX(p.col) - 20, rowY(p.row) + 46, 40 * k, 5);
        }
      }
      const zs = s.zombies.filter((z) => z.row === row).sort((a, b) => b.x - a.x);
      for (const z of zs) {
        if (z.x > VIEW_W + 80) continue;
        drawZombie(ctx, z, z.x, rowY(z.row) + 40);
      }
    }

    // 子弹
    for (const pr of s.projs) {
      ellipse(ctx, pr.x, rowY(pr.row) + 38, 9, 3, 'rgba(0,0,0,0.2)');
      const g = ctx.createRadialGradient(pr.x - 3, pr.y - 3, 1, pr.x, pr.y, 11);
      if (pr.kind === 'snow') {
        g.addColorStop(0, '#f0ffff');
        g.addColorStop(1, '#5ec8f0');
      } else {
        g.addColorStop(0, '#d8ffa0');
        g.addColorStop(1, '#48b020');
      }
      ellipse(ctx, pr.x, pr.y, 10, 10, g, pr.kind === 'snow' ? '#2a7aa0' : '#2a6a10', 1.5);
    }

    // 特效
    for (const e of s.effects) this.renderEffect(ctx, e, t);

    // 奖励
    if (s.reward) this.renderReward(ctx);

    // 阳光
    for (const sun of s.suns) {
      const fade = sun.state === 'idle' && sun.life < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(sun.life * 8)) : 1;
      drawSun(ctx, sun.x, sun.y, 30, t + sun.id, fade);
    }

    // HUD
    this.renderHud(ctx, t);

    // 手持物跟随鼠标
    if (this.held && this.overlay === 'none') {
      const m = this.game.mouse;
      if (this.held === 'shovel') this.drawShovel(ctx, m.x, m.y + 10, 1);
      else {
        ctx.globalAlpha = 0.85;
        drawPlant(ctx, this.held, m.x, m.y + 36, { t, state: this.held === 'potatomine' ? 'armed' : 'idle', stateT: 99 }, 0.9);
        ctx.globalAlpha = 1;
      }
    }

    this.renderBanners(ctx);
    this.renderOverlay(ctx, t);
  }

  private renderGhost(ctx: CanvasRenderingContext2D): void {
    if (!this.held || this.overlay !== 'none') return;
    const m = this.game.mouse;
    const cell = this.cellAt(m.x, m.y);
    if (!cell) return;
    const x = LAWN_X + cell.col * CELL_W;
    const y = LAWN_Y + cell.row * CELL_H;
    if (this.held === 'shovel') {
      if (this.world.plantAt(cell.row, cell.col)) {
        ctx.fillStyle = 'rgba(255,80,40,0.25)';
        ctx.fillRect(x, y, CELL_W, CELL_H);
      }
      return;
    }
    if (!this.world.canPlant(cell.row, cell.col)) return;
    // 行列高亮
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(LAWN_X, y, COLS * CELL_W, CELL_H);
    ctx.fillRect(x, LAWN_Y, CELL_W, ROWS * CELL_H);
    ctx.globalAlpha = 0.45;
    drawPlant(ctx, this.held, colX(cell.col), rowY(cell.row) + 38, { t: 0, state: this.held === 'potatomine' ? 'armed' : 'idle', stateT: 99 });
    ctx.globalAlpha = 1;
  }

  private renderEffect(ctx: CanvasRenderingContext2D, e: EffectE, t: number): void {
    const k = e.t / e.dur;
    switch (e.kind) {
      case 'boom': {
        const r = (e.r ?? 120) * (0.3 + 0.7 * Math.min(1, k * 2));
        ctx.save();
        ctx.globalAlpha = 1 - k;
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
        g.addColorStop(0, '#fff7c0');
        g.addColorStop(0.4, '#ffb020');
        g.addColorStop(0.8, '#e0401a');
        g.addColorStop(1, 'rgba(120,20,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (k < 0.6) text(ctx, '轰！', e.x, e.y - r * 0.2, 46 + k * 30, { color: '#ffe060', stroke: '#7a1a00', strokeW: 6 });
        ctx.restore();
        break;
      }
      case 'splat':
      case 'snowsplat': {
        const color = e.kind === 'snowsplat' ? 'rgba(170,230,255,' : 'rgba(110,200,50,';
        for (let i = 0; i < 5; i++) {
          const a = i * 1.3;
          const d = 6 + k * 14;
          ellipse(ctx, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 4 * (1 - k) + 1, 4 * (1 - k) + 1, color + (1 - k) + ')');
        }
        break;
      }
      case 'dirt': {
        for (let i = 0; i < 7; i++) {
          const a = Math.PI + (i / 6) * Math.PI;
          const d = 10 + k * 30;
          ellipse(ctx, e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.6 + k * k * 20, 5 * (1 - k) + 1, 4 * (1 - k) + 1, `rgba(110,75,35,${1 - k})`);
        }
        break;
      }
      case 'head': {
        ctx.save();
        ctx.globalAlpha = 1 - Math.max(0, k - 0.7) / 0.3;
        ctx.translate(e.x, e.y);
        ctx.rotate(e.t * 6);
        ellipse(ctx, 0, 0, 18, 20, '#a9b98f', '#3a4030', 2);
        ellipse(ctx, -6, -4, 4, 5, '#f4f0d8');
        ctx.restore();
        break;
      }
      case 'armor': {
        ctx.save();
        ctx.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
        ctx.translate(e.x, e.y);
        ctx.rotate(e.t * 5);
        ctx.scale(0.8, 0.8);
        if (e.armor === 'cone') drawCone(ctx, 2);
        else drawBucket(ctx, 2);
        ctx.restore();
        break;
      }
      case 'paper': {
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.globalAlpha = 1 - k;
          ctx.translate(e.x - 30 + i * 10 + Math.sin(t * 4 + i) * 6, e.y + 40 + k * 60 * ((i % 3) + 1) - 40);
          ctx.rotate(t * 3 + i);
          ctx.fillStyle = '#f4f1e6';
          ctx.fillRect(-7, -5, 14, 10);
          ctx.restore();
        }
        break;
      }
      case 'text': {
        ctx.globalAlpha = 1 - k;
        text(ctx, e.text ?? '', e.x, e.y - k * 30, 28, { color: '#ffe060', stroke: '#5a2a00', strokeW: 5 });
        ctx.globalAlpha = 1;
        break;
      }
    }
  }

  private renderReward(ctx: CanvasRenderingContext2D): void {
    const r = this.s.reward!;
    let x = r.x;
    let y = r.y;
    let sc = 1;
    if (r.state === 'collect') {
      const k = Math.min(1, r.t / 1.2);
      const e = 1 - Math.pow(1 - k, 3);
      x = r.x + (VIEW_W / 2 - r.x) * e;
      y = r.y + (VIEW_H / 2 - 40 - r.y) * e;
      sc = 1 + e * 1.2;
      // 背景变亮
      ctx.fillStyle = `rgba(255,255,230,${Math.min(0.85, r.t / 1.6)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    // 光芒
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.game.time);
    ctx.fillStyle = 'rgba(255,250,180,0.5)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(0, 80 * sc);
      ctx.lineTo(8, 0);
      ctx.fill();
    }
    ctx.restore();
    const bob = r.state === 'idle' ? Math.sin(r.t * 3) * 4 : 0;
    if (r.plant) {
      drawCard(ctx, r.plant, x - 32 * sc, y - 43 * sc + bob, 64 * sc, 86 * sc, 0);
    } else {
      this.drawTrophy(ctx, x, y + bob, sc);
    }
    if (r.state === 'idle') {
      text(ctx, '点击领取！', x, y + 66, 20, { color: '#fff', stroke: '#000', strokeW: 4 });
    }
  }

  private drawTrophy(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    const g = ctx.createLinearGradient(-30, 0, 30, 0);
    g.addColorStop(0, '#c8901a');
    g.addColorStop(0.5, '#ffe68a');
    g.addColorStop(1, '#b07a10');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#6a4a05';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, -36);
    ctx.lineTo(28, -36);
    ctx.quadraticCurveTo(26, 6, 0, 10);
    ctx.quadraticCurveTo(-26, 6, -28, -36);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#d8a83a';
    ctx.beginPath();
    ctx.arc(-30, -22, 10, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(30, -22, 10, Math.PI * 1.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.fillStyle = g;
    ctx.fillRect(-5, 10, 10, 16);
    roundRect(ctx, -20, 26, 40, 10, 3);
    ctx.fill();
    ctx.restore();
  }

  private drawShovel(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.rotate(-0.6);
    ctx.fillStyle = '#8a5a2a';
    ctx.fillRect(-3, -34, 6, 34);
    ctx.fillRect(-9, -40, 18, 6);
    const g = ctx.createLinearGradient(-12, 0, 12, 0);
    g.addColorStop(0, '#9aa0a6');
    g.addColorStop(0.5, '#e8ecf0');
    g.addColorStop(1, '#7a8086');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#3a3f44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.lineTo(10, 18);
    ctx.lineTo(0, 28);
    ctx.lineTo(-10, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private renderHud(ctx: CanvasRenderingContext2D, t: number): void {
    const s = this.s;
    // 种子槽
    ctx.save();
    roundRect(ctx, 6, 4, this.bankW, 104, 10);
    const g = ctx.createLinearGradient(0, 4, 0, 108);
    g.addColorStop(0, '#8a5a2e');
    g.addColorStop(1, '#5a3818');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3a2208';
    ctx.stroke();
    ctx.restore();
    // 阳光计数
    roundRect(ctx, 14, 12, 78, 88, 8);
    ctx.fillStyle = '#3a2208';
    ctx.fill();
    drawSun(ctx, 53, 44, 24, t * 0.5);
    roundRect(ctx, 20, 74, 66, 22, 6);
    ctx.fillStyle = '#f4ecd0';
    ctx.fill();
    text(ctx, String(s.sun), 53, 86, 19, { color: '#1a1205' });
    // 卡片
    s.cards.forEach((c, i) => {
      const def = PLANTS[c.type];
      const x = CARD_X + i * CARD_GAP;
      const affordable = s.sun >= def.cost;
      const hover = this.cardIndexAt(this.game.mouse.x, this.game.mouse.y) === i;
      const lift = this.held === c.type ? 6 : 0;
      drawCard(ctx, c.type, x, CARD_Y + lift, CARD_W, CARD_H, t, {
        cdRatio: c.cd > 0 ? c.cd / def.cooldown : 0,
        dim: !affordable || c.cd > 0 || this.held === c.type,
        selected: this.held === c.type,
        hover,
      });
      if (hover && this.overlay === 'none') {
        const label = `${def.name}${c.cd > 0 ? '（冷却中）' : !affordable ? '（阳光不足）' : ''}  [${i + 1}]`;
        ctx.font = `bold 15px sans-serif`;
        const w = ctx.measureText(label).width + 20;
        roundRect(ctx, x + 32 - w / 2, CARD_Y + CARD_H + 10, w, 26, 6);
        ctx.fillStyle = 'rgba(255,248,220,0.95)';
        ctx.fill();
        ctx.strokeStyle = '#5a3a10';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        text(ctx, label, x + 32, CARD_Y + CARD_H + 23, 15, { color: '#3a2208' });
      }
    });
    // 铲子
    const r = this.shovelRect();
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = '#6a4420';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3a2208';
    ctx.stroke();
    if (this.held !== 'shovel') this.drawShovel(ctx, r.x + r.w / 2 + 4, r.y + r.h / 2 + 6, 1.1);
    text(ctx, '铲子 [S]', r.x + r.w / 2, r.y + r.h - 10, 13, { color: '#f4dca0' });

    for (const b of this.hudButtons) b.draw(ctx, this.game);

    // 关卡与进度条
    const lv = this.world.level;
    const bx = 1010;
    const by = 684;
    const bw = 240;
    text(ctx, `关卡 ${lv.name}`, bx - 60, by + 9, 20, { color: '#fff', stroke: '#000', strokeW: 4 });
    roundRect(ctx, bx, by, bw, 18, 9);
    ctx.fillStyle = '#3a2a10';
    ctx.fill();
    const prog = this.world.progress();
    if (prog > 0) {
      roundRect(ctx, bx + bw * (1 - prog), by + 2, bw * prog - 2, 14, 7);
      ctx.fillStyle = '#7ad040';
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#d4a85a';
    roundRect(ctx, bx, by, bw, 18, 9);
    ctx.stroke();
    for (const fw of lv.flagWaves) {
      const fx = bx + bw * (1 - (fw + 1) / lv.totalWaves) + 4;
      const reached = s.waveIndex > fw;
      ctx.strokeStyle = '#5a3a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx, by + 18);
      ctx.lineTo(fx, by - 14 - (reached ? 4 : 0));
      ctx.stroke();
      ctx.fillStyle = '#c8241a';
      ctx.fillRect(fx, by - 14 - (reached ? 4 : 0), 14, 9);
    }
    // 僵尸头标记
    const hx = bx + bw * (1 - prog);
    ellipse(ctx, hx, by + 9, 11, 12, '#a9b98f', '#3a4030', 2);
    ellipse(ctx, hx - 4, by + 7, 3, 3, '#fff');

    // 关卡提示
    if (s.phase === 'play' && this.tipT < 9 && s.time < 30) {
      const a = Math.min(1, this.tipT, (9 - this.tipT));
      ctx.globalAlpha = a;
      roundRect(ctx, VIEW_W / 2 - 330, VIEW_H - 64, 660, 44, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fill();
      text(ctx, lv.tip, VIEW_W / 2, VIEW_H - 42, 20, { color: '#fff3c0' });
      ctx.globalAlpha = 1;
    }
  }

  private renderBanners(ctx: CanvasRenderingContext2D): void {
    const s = this.s;
    if (s.phase === 'intro') {
      const words = ['准备…', '安放…', '植物！'];
      const idx = Math.min(2, Math.floor(s.phaseT / 0.85));
      const local = s.phaseT - idx * 0.85;
      const sc = idx === 2 ? 1 + Math.max(0, 0.3 - local) * 2 : 1 + Math.max(0, 0.2 - local);
      ctx.save();
      ctx.translate(VIEW_W / 2, VIEW_H / 2);
      ctx.scale(sc, sc);
      text(ctx, words[idx], 0, 0, idx === 2 ? 96 : 72, { color: idx === 2 ? '#ff4a2a' : '#ffe14a', stroke: '#3a0a00', strokeW: 10 });
      ctx.restore();
    }
    if (s.banner) {
      const b = s.banner;
      const a = Math.min(1, b.t * 4, (b.dur - b.t) * 3);
      const sc = 1 + Math.max(0, 0.25 - b.t) * 2;
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(VIEW_W / 2, VIEW_H / 2);
      ctx.scale(sc, sc);
      text(ctx, b.text, 0, 0, b.big ? 64 : 40, { color: '#ff3a1a', stroke: '#2a0500', strokeW: 9 });
      ctx.restore();
    }
  }

  private renderOverlay(ctx: CanvasRenderingContext2D, t: number): void {
    if (this.overlay === 'none') return;
    if (this.overlay === 'pause') {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      panel(ctx, VIEW_W / 2 - 200, 160, 400, 400);
      text(ctx, '游戏暂停', VIEW_W / 2, 210, 36, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 6 });
      text(ctx, `当前关卡 ${this.world.level.name} · 阳光 ${this.s.sun}`, VIEW_W / 2, 540, 16, { color: '#f4dca0', bold: false });
    } else if (this.overlay === 'lost') {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const sc = 1 + Math.sin(t * 3) * 0.03;
      ctx.save();
      ctx.translate(VIEW_W / 2, 280);
      ctx.scale(sc, sc);
      text(ctx, '僵尸吃掉了', 0, -50, 64, { color: '#b8e070', stroke: '#1a2a05', strokeW: 10 });
      text(ctx, '你的脑子！', 0, 40, 76, { color: '#b8e070', stroke: '#1a2a05', strokeW: 10 });
      ctx.restore();
      text(ctx, `本局消灭僵尸：${this.s.killed}`, VIEW_W / 2, 440, 22, { color: '#fff' });
    } else if (this.overlay === 'won') {
      ctx.fillStyle = 'rgba(20,10,0,0.55)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const plant = this.world.rewardPlant;
      panel(ctx, VIEW_W / 2 - 330, 90, 660, 560);
      if (plant) {
        const def = PLANTS[plant];
        text(ctx, '你得到了一株新植物！', VIEW_W / 2, 140, 34, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 6 });
        roundRect(ctx, VIEW_W / 2 - 280, 175, 560, 360, 12);
        ctx.fillStyle = '#f4ecd0';
        ctx.fill();
        roundRect(ctx, VIEW_W / 2 - 260, 195, 200, 200, 12);
        ctx.fillStyle = '#8ac860';
        ctx.fill();
        drawPlant(ctx, plant, VIEW_W / 2 - 160, 370, { t, state: plant === 'potatomine' ? 'armed' : 'idle', stateT: 99 }, 1.8);
        text(ctx, def.name, VIEW_W / 2 + 90, 215, 30, { color: '#3a2208' });
        text(ctx, `阳光：${def.cost}   冷却：${def.cooldown} 秒`, VIEW_W / 2 + 90, 255, 17, { color: '#7a4a10' });
        wrapText(ctx, def.stats, VIEW_W / 2 - 30, 285, 300, 24, 16, '#5a3a10');
        wrapText(ctx, def.desc, VIEW_W / 2 - 260, 415, 520, 25, 17, '#3a2208');
      } else {
        const last = this.world.level.id === LEVELS.length;
        text(ctx, last ? '恭喜通关！' : '关卡完成！', VIEW_W / 2, 150, 44, { color: '#ffe8a0', stroke: '#3a2208', strokeW: 7 });
        this.drawTrophy(ctx, VIEW_W / 2, 300, 2);
        const msg = last
          ? '你成功击退了白天的所有僵尸，守住了你的房子！\n可以在“关卡选择”中重新挑战任意关卡。'
          : `你击退了 ${this.world.level.name} 的所有僵尸！`;
        wrapText(ctx, msg, VIEW_W / 2 - 260, 400, 520, 30, 20, '#ffe8c0');
      }
    }
    for (const b of this.overlayButtons) b.draw(ctx, this.game);
  }
}
