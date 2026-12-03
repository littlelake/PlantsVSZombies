import { VIEW_H, VIEW_W } from './constants';
import type { PointerInfo, Scene } from './scene';
import { audio } from './audio';

/** 游戏主体：负责画布缩放、主循环、场景切换与输入分发 */
export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  scene: Scene | null = null;
  private scale = 1;
  private offX = 0;
  private offY = 0;
  private dpr = 1;
  private last = 0;
  private acc = 0;
  /** 全局时间（秒），用于动画 */
  time = 0;
  mouse = { x: -1000, y: -1000 };
  /** 覆盖层（淡入淡出）透明度 */
  private fade = 0;
  private fadeTarget: Scene | null = null;
  private fadeDir = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器不支持 Canvas 2D');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => {
      this.resize();
      window.setTimeout(() => this.resize(), 150);
    });
    this.bindInput();
  }

  private resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.scale = Math.min(w / VIEW_W, h / VIEW_H);
    this.offX = (w - VIEW_W * this.scale) / 2;
    this.offY = (h - VIEW_H * this.scale) / 2;
  }

  private toLogical(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left - this.offX) / this.scale,
      y: (e.clientY - r.top - this.offY) / this.scale,
    };
  }

  private bindInput(): void {
    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());

    const handleDown = (clientX: number, clientY: number, button: number) => {
      audio.unlock();
      const p = this.toLogical({ clientX, clientY });
      this.mouse = p;
      if (this.fadeDir !== 0) return;
      const info: PointerInfo = { ...p, button };
      this.scene?.onPointerDown?.(info);
    };
    const handleMove = (clientX: number, clientY: number, button: number) => {
      const p = this.toLogical({ clientX, clientY });
      this.mouse = p;
      this.scene?.onPointerMove?.({ ...p, button });
    };
    const handleUp = (clientX: number, clientY: number, button: number) => {
      const p = this.toLogical({ clientX, clientY });
      if (this.fadeDir !== 0) return;
      this.scene?.onPointerUp?.({ ...p, button });
    };

    const hasPointer = typeof window.PointerEvent !== 'undefined';
    if (hasPointer) {
      c.addEventListener('pointerdown', (e) => handleDown(e.clientX, e.clientY, e.button));
      window.addEventListener('pointermove', (e) => handleMove(e.clientX, e.clientY, e.button));
      window.addEventListener('pointerup', (e) => handleUp(e.clientX, e.clientY, e.button));
    } else {
      // 兼容 iOS 12 Safari 等不支持 PointerEvent 的老系统
      let activeTouchId: number | null = null;
      let lastTouchTime = 0;
      c.addEventListener('touchstart', (e) => {
        if (e.changedTouches.length === 0) return;
        e.preventDefault();
        lastTouchTime = Date.now();
        const t = e.changedTouches[0];
        activeTouchId = t.identifier;
        handleDown(t.clientX, t.clientY, 0);
      }, { passive: false });
      window.addEventListener('touchmove', (e) => {
        if (activeTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === activeTouchId) {
            if (e.cancelable) e.preventDefault();
            handleMove(t.clientX, t.clientY, 0);
            break;
          }
        }
      }, { passive: false });
      const endTouch = (e: TouchEvent) => {
        if (activeTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === activeTouchId) {
            activeTouchId = null;
            lastTouchTime = Date.now();
            handleUp(t.clientX, t.clientY, 0);
            break;
          }
        }
      };
      window.addEventListener('touchend', endTouch, { passive: true });
      window.addEventListener('touchcancel', endTouch, { passive: true });
      c.addEventListener('mousedown', (e) => {
        if (Date.now() - lastTouchTime < 500) return;
        handleDown(e.clientX, e.clientY, e.button);
      });
      window.addEventListener('mousemove', (e) => {
        if (Date.now() - lastTouchTime < 500) return;
        handleMove(e.clientX, e.clientY, e.button);
      });
      window.addEventListener('mouseup', (e) => {
        if (Date.now() - lastTouchTime < 500) return;
        handleUp(e.clientX, e.clientY, e.button);
      });
    }

    window.addEventListener('keydown', (e) => {
      audio.unlock();
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      this.scene?.onKeyDown?.(e);
    });
    const suspend = () => this.scene?.onSuspend?.();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) suspend();
    });
    window.addEventListener('pagehide', suspend);
    window.addEventListener('beforeunload', suspend);
  }

  /** 切换场景（带淡入淡出） */
  setScene(next: Scene, instant = false): void {
    if (instant || !this.scene) {
      this.scene?.exit?.();
      this.scene = next;
      next.enter?.();
      return;
    }
    this.fadeTarget = next;
    this.fadeDir = 1;
  }

  start(): void {
    this.last = performance.now();
    const loop = (now: number) => {
      let dt = (now - this.last) / 1000;
      this.last = now;
      if (dt > 0.25) dt = 0.25; // 切后台回来时避免跳帧
      this.acc += dt;
      const step = 1 / 60;
      while (this.acc >= step) {
        this.acc -= step;
        this.time += step;
        this.tickFade(step);
        this.scene?.update(step);
      }
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private tickFade(dt: number): void {
    if (this.fadeDir === 1) {
      this.fade += dt * 4;
      if (this.fade >= 1) {
        this.fade = 1;
        this.scene?.exit?.();
        this.scene = this.fadeTarget;
        this.fadeTarget = null;
        this.scene?.enter?.();
        this.fadeDir = -1;
      }
    } else if (this.fadeDir === -1) {
      this.fade -= dt * 4;
      if (this.fade <= 0) {
        this.fade = 0;
        this.fadeDir = 0;
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const s = this.scale * this.dpr;
    ctx.setTransform(s, 0, 0, s, this.offX * this.dpr, this.offY * this.dpr);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    ctx.clip();
    this.scene?.render(ctx);
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${this.fade})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  toggleFullscreen(): void {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => undefined);
  }
}
