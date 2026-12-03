import { CELL_H, COLS, LAWN_RIGHT, LAWN_X, LAWN_Y, ROWS, SUN_VALUE, VIEW_W, colX, rowY } from '../core/constants';
import { audio } from '../core/audio';
import {
  CHOMPER_CHEW_TIME, EXPLODE_DAMAGE, MINE_ARM_TIME, PEA_DAMAGE, PLANTS, SHOOT_INTERVAL, SUNFLOWER_INTERVAL,
  type PlantType,
} from '../data/plants';
import { ZOMBIES, type ZombieType } from '../data/zombies';
import { LEVELS, generateWaves, type LevelDef } from '../data/levels';
import type { BattleState, PlantE, ZombieE } from './state';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** 战斗模拟：只操作纯数据状态，渲染和输入由 BattleScene 负责 */
export class World {
  s: BattleState;
  level: LevelDef;
  /** 本关通关奖励的新植物（已拥有则为 null，由场景设置） */
  rewardPlant: PlantType | null = null;

  constructor(state: BattleState) {
    this.s = state;
    this.level = LEVELS.find((l) => l.id === state.levelId) ?? LEVELS[0];
  }

  static create(levelId: number, seeds: PlantType[]): World {
    const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
    const s: BattleState = {
      v: 1,
      levelId: level.id,
      sun: level.startSun,
      time: 0,
      nextId: 1,
      plants: [],
      zombies: [],
      projs: [],
      suns: [],
      mowers: level.rows.map((row) => ({ row, x: LAWN_X - 48, state: 'idle' as const })),
      effects: [],
      cards: seeds.map((type) => ({ type, cd: PLANTS[type].startCooldown ? PLANTS[type].cooldown : 0 })),
      waves: generateWaves(level),
      waveIndex: 0,
      waveTimer: level.id === 1 ? 22 : 18,
      waveHpStart: 0,
      sinceWave: 0,
      hugeWarn: 0,
      skySunTimer: 4,
      phase: 'intro',
      phaseT: 0,
      banner: null,
      reward: null,
      lastDeath: { x: 700, y: 400 },
      loserId: -1,
      killed: 0,
      planted: 0,
    };
    return new World(s);
  }

  // ------------------------------------------------------------------
  // 玩家操作
  // ------------------------------------------------------------------
  plantAt(row: number, col: number): PlantE | undefined {
    return this.s.plants.find((p) => p.row === row && p.col === col);
  }

  canPlant(row: number, col: number): boolean {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
    if (!this.level.rows.includes(row)) return false;
    return !this.plantAt(row, col);
  }

  placePlant(type: PlantType, row: number, col: number): boolean {
    const card = this.s.cards.find((c) => c.type === type);
    const def = PLANTS[type];
    if (!card || card.cd > 0 || this.s.sun < def.cost || !this.canPlant(row, col)) return false;
    this.s.sun -= def.cost;
    card.cd = def.cooldown;
    const p: PlantE = {
      id: this.s.nextId++, type, row, col, hp: def.hp, maxHp: def.hp,
      timer: 0, state: 'idle', stateT: 0, targetId: -1, flash: 0, age: 0, burst: 0,
    };
    switch (type) {
      case 'peashooter': case 'snowpea': case 'repeater': p.timer = 0.6; break;
      case 'sunflower': p.timer = rand(3, 12); break;
      case 'cherrybomb': p.state = 'fuse'; p.timer = 1.1; break;
      case 'potatomine': p.state = 'arming'; p.timer = MINE_ARM_TIME; break;
    }
    this.s.plants.push(p);
    this.s.planted++;
    this.s.effects.push({ kind: 'dirt', x: colX(col), y: rowY(row) + 30, t: 0, dur: 0.5 });
    audio.play('plant');
    return true;
  }

  shovel(row: number, col: number): boolean {
    const p = this.plantAt(row, col);
    if (!p) return false;
    this.s.plants = this.s.plants.filter((q) => q !== p);
    this.s.effects.push({ kind: 'dirt', x: colX(col), y: rowY(row) + 30, t: 0, dur: 0.5 });
    audio.play('shovel');
    return true;
  }

  /** 点击收集阳光，返回是否命中 */
  collectSunAt(x: number, y: number): boolean {
    for (let i = this.s.suns.length - 1; i >= 0; i--) {
      const sun = this.s.suns[i];
      if (sun.state === 'collect') continue;
      if (Math.hypot(sun.x - x, sun.y - y) < 42) {
        sun.state = 'collect';
        sun.t = 0;
        sun.fromX = sun.x;
        sun.fromY = sun.y;
        this.s.sun = Math.min(9990, this.s.sun + SUN_VALUE);
        audio.play('sun');
        return true;
      }
    }
    return false;
  }

  // ------------------------------------------------------------------
  // 主更新
  // ------------------------------------------------------------------
  update(dt: number): void {
    const s = this.s;
    s.phaseT += dt;
    if (s.banner) {
      s.banner.t += dt;
      if (s.banner.t >= s.banner.dur) s.banner = null;
    }
    if (s.phase === 'intro') {
      if (s.phaseT > 2.6) {
        s.phase = 'play';
        s.phaseT = 0;
      }
      return;
    }
    if (s.phase === 'lost' || s.phase === 'won') {
      // 失败时让“吃脑子”的僵尸继续往前走一点
      if (s.phase === 'lost') {
        const z = s.zombies.find((q) => q.id === s.loserId);
        if (z && z.x > 90) { z.x -= 30 * dt; z.age += dt; }
      }
      this.updateEffects(dt);
      return;
    }
    s.time += dt;
    for (const c of s.cards) if (c.cd > 0) c.cd = Math.max(0, c.cd - dt);
    if (s.phase === 'play') {
      this.updateWaves(dt);
      this.updateSkySun(dt);
    }
    this.updatePlants(dt);
    this.updateProjectiles(dt);
    this.updateZombies(dt);
    this.updateMowers(dt);
    this.updateSuns(dt);
    this.updateEffects(dt);
    this.updateReward(dt);
    this.checkEnd();
  }

  private aliveZombies(): ZombieE[] {
    return this.s.zombies.filter((z) => z.state !== 'dying' && z.state !== 'ash');
  }

  private totalZombieHp(): number {
    return this.aliveZombies().reduce((sum, z) => sum + z.hp + z.armorHp, 0);
  }

  // ---------------- 波次 ----------------
  private updateWaves(dt: number): void {
    const s = this.s;
    if (s.waveIndex >= s.waves.length) return;
    s.sinceWave += dt;
    if (s.hugeWarn > 0) {
      s.hugeWarn -= dt;
      if (s.hugeWarn <= 0) this.spawnWave();
      return;
    }
    s.waveTimer -= dt;
    const hpLow = s.waveIndex > 0 && s.sinceWave > 6 && this.totalZombieHp() <= s.waveHpStart * 0.35;
    if (s.waveTimer <= 0 || hpLow) {
      const isFlag = this.level.flagWaves.includes(s.waveIndex);
      if (isFlag) {
        s.hugeWarn = 4;
        s.banner = { text: '一大波僵尸正在接近！', t: 0, dur: 3.5, big: true };
        audio.play('siren');
      } else {
        this.spawnWave();
      }
    }
  }

  private spawnWave(): void {
    const s = this.s;
    const list = s.waves[s.waveIndex];
    const isLast = s.waveIndex === s.waves.length - 1;
    list.forEach((type, i) => {
      const row = this.level.rows[Math.floor(Math.random() * this.level.rows.length)];
      const x = type === 'flag' ? VIEW_W + 20 : VIEW_W + 30 + rand(0, 60) + (i % 6) * 14;
      this.spawnZombie(type, row, x);
    });
    s.waveIndex++;
    s.sinceWave = 0;
    s.waveTimer = rand(23, 28);
    s.waveHpStart = this.totalZombieHp();
    if (isLast) s.banner = { text: '最后一波！', t: 0, dur: 2.5, big: true };
    if (Math.random() < 0.7) audio.play('groan');
  }

  spawnZombie(type: ZombieType, row: number, x: number): ZombieE {
    const def = ZOMBIES[type];
    const z: ZombieE = {
      id: this.s.nextId++, type, row, x,
      hp: def.hp, maxHp: def.hp, armor: def.armor, armorHp: def.armorHp, armorMax: def.armorHp,
      state: 'walk', stateT: 0, slowT: 0, jumped: false, raged: false, jumpFrom: 0, jumpTo: 0,
      speedMul: rand(0.85, 1.15), flash: 0, age: rand(0, 10), headless: false,
    };
    this.s.zombies.push(z);
    return z;
  }

  // ---------------- 阳光 ----------------
  private updateSkySun(dt: number): void {
    const s = this.s;
    s.skySunTimer -= dt;
    if (s.skySunTimer <= 0) {
      s.skySunTimer = rand(9, 12);
      const x = rand(LAWN_X + 40, LAWN_RIGHT - 40);
      s.suns.push({
        id: s.nextId++, x, y: -40, vx: 0, vy: 60,
        targetY: rand(LAWN_Y + 60, LAWN_Y + CELL_H * ROWS - 50),
        state: 'fall', life: 9, t: 0, fromX: 0, fromY: 0,
      });
    }
  }

  private updateSuns(dt: number): void {
    const s = this.s;
    for (const sun of s.suns) {
      sun.t += dt;
      if (sun.state === 'fall') {
        sun.y += sun.vy * dt;
        if (sun.y >= sun.targetY) { sun.y = sun.targetY; sun.state = 'idle'; sun.t = 0; }
      } else if (sun.state === 'pop') {
        sun.vy += 600 * dt;
        sun.x += sun.vx * dt;
        sun.y += sun.vy * dt;
        if (sun.vy > 0 && sun.y >= sun.targetY) { sun.y = sun.targetY; sun.state = 'idle'; sun.t = 0; }
      } else if (sun.state === 'idle') {
        sun.life -= dt;
      } else if (sun.state === 'collect') {
        const k = Math.min(1, sun.t / 0.45);
        const e = 1 - Math.pow(1 - k, 3);
        sun.x = sun.fromX + (52 - sun.fromX) * e;
        sun.y = sun.fromY + (44 - sun.fromY) * e;
      }
    }
    s.suns = s.suns.filter((sun) => (sun.state === 'idle' ? sun.life > 0 : sun.state !== 'collect' || sun.t < 0.45));
  }

  // ---------------- 植物 ----------------
  private zombieInLaneAhead(p: PlantE, maxX = VIEW_W - 20): boolean {
    const px = colX(p.col);
    return this.s.zombies.some(
      (z) => z.row === p.row && z.state !== 'dying' && z.state !== 'ash' && z.x > px - 20 && z.x < maxX,
    );
  }

  private shoot(p: PlantE, kind: 'pea' | 'snow'): void {
    this.s.projs.push({ id: this.s.nextId++, row: p.row, x: colX(p.col) + 32, y: rowY(p.row) - 28, kind });
    audio.play('shoot');
  }

  private updatePlants(dt: number): void {
    const s = this.s;
    for (const p of s.plants) {
      p.age += dt;
      if (p.flash > 0) p.flash -= dt;
      p.stateT += dt;
      switch (p.type) {
        case 'peashooter':
        case 'snowpea':
        case 'repeater': {
          p.timer -= dt;
          if (p.burst > 0) {
            p.burst -= dt;
            if (p.burst <= 0) this.shoot(p, 'pea');
          }
          if (p.timer <= 0 && this.zombieInLaneAhead(p)) {
            p.timer = SHOOT_INTERVAL;
            p.stateT = 0;
            this.shoot(p, p.type === 'snowpea' ? 'snow' : 'pea');
            if (p.type === 'repeater') p.burst = 0.18;
          } else if (p.timer < 0) {
            p.timer = 0;
          }
          break;
        }
        case 'sunflower': {
          p.timer -= dt;
          if (p.timer <= 0) {
            p.timer = SUNFLOWER_INTERVAL;
            p.stateT = 0;
            const x = colX(p.col);
            const y = rowY(p.row);
            s.suns.push({
              id: s.nextId++, x: x + rand(-10, 10), y: y - 30, vx: rand(-40, 40), vy: -220,
              targetY: y + 20, state: 'pop', life: 9, t: 0, fromX: 0, fromY: 0,
            });
          }
          break;
        }
        case 'cherrybomb': {
          p.timer -= dt;
          if (p.timer <= 0) {
            const cx = colX(p.col);
            const cy = rowY(p.row);
            for (const z of this.aliveZombies()) {
              if (Math.abs(z.row - p.row) <= 1 && Math.abs(z.x - cx) <= 150) {
                this.damageZombie(z, EXPLODE_DAMAGE, 'explode');
              }
            }
            s.effects.push({ kind: 'boom', x: cx, y: cy - 10, t: 0, dur: 0.8, r: 170 });
            audio.play('explode');
            p.hp = 0;
          }
          break;
        }
        case 'potatomine': {
          if (p.state === 'arming') {
            p.timer -= dt;
            if (p.timer <= 0) { p.state = 'armed'; p.stateT = 0; audio.play('plant'); }
          } else if (p.state === 'armed') {
            const cx = colX(p.col);
            const trigger = this.aliveZombies().some((z) => z.row === p.row && z.x - cx > -30 && z.x - cx < 55 && z.state !== 'jump');
            if (trigger) {
              for (const z of this.aliveZombies()) {
                if (z.row === p.row && Math.abs(z.x - cx - 10) < 70) this.damageZombie(z, EXPLODE_DAMAGE, 'explode');
              }
              s.effects.push({ kind: 'boom', x: cx, y: rowY(p.row) + 10, t: 0, dur: 0.6, r: 90 });
              s.effects.push({ kind: 'text', x: cx, y: rowY(p.row) - 30, t: 0, dur: 1.2, text: '土豆泥!' });
              audio.play('explode');
              p.hp = 0;
            }
          }
          break;
        }
        case 'chomper': {
          const cx = colX(p.col);
          if (p.state === 'idle') {
            const target = this.aliveZombies()
              .filter((z) => z.row === p.row && z.x - cx > -10 && z.x - cx < 130 && z.state !== 'jump')
              .sort((a, b) => a.x - b.x)[0];
            if (target) { p.state = 'bite'; p.stateT = 0; p.targetId = target.id; }
          } else if (p.state === 'bite') {
            if (p.stateT >= 0.5) {
              const z = s.zombies.find((q) => q.id === p.targetId && q.state !== 'dying' && q.state !== 'ash');
              if (z && z.x - cx < 150) {
                s.zombies = s.zombies.filter((q) => q !== z);
                this.onZombieKilled(z);
                audio.play('chomp');
                p.state = 'chew';
                p.stateT = 0;
                p.timer = CHOMPER_CHEW_TIME;
              } else {
                p.state = 'idle';
                p.stateT = 0;
              }
            }
          } else if (p.state === 'chew') {
            p.timer -= dt;
            if (p.timer <= 0) { p.state = 'idle'; p.stateT = 0; }
          }
          break;
        }
        case 'wallnut':
          break;
      }
    }
    s.plants = s.plants.filter((p) => p.hp > 0);
  }

  // ---------------- 子弹 ----------------
  private updateProjectiles(dt: number): void {
    const s = this.s;
    for (const pr of s.projs) {
      pr.x += 420 * dt;
      let hit: ZombieE | null = null;
      for (const z of s.zombies) {
        if (z.row !== pr.row || z.state === 'dying' || z.state === 'ash') continue;
        if (z.x > VIEW_W - 10) continue;
        if (pr.x >= z.x - 28 && pr.x <= z.x + 30) {
          if (!hit || z.x < hit.x) hit = z;
        }
      }
      if (hit) {
        const hadArmor = hit.armorHp > 0 ? hit.armor : 'none';
        this.damageZombie(hit, PEA_DAMAGE, pr.kind);
        if (pr.kind === 'snow') {
          if (hit.slowT <= 0) audio.play('freeze');
          hit.slowT = 10;
        }
        audio.play(hadArmor === 'bucket' ? 'metal' : 'hit');
        s.effects.push({ kind: pr.kind === 'snow' ? 'snowsplat' : 'splat', x: pr.x, y: pr.y, t: 0, dur: 0.25 });
        pr.x = 99999;
      }
    }
    s.projs = s.projs.filter((p) => p.x < VIEW_W + 40);
  }

  damageZombie(z: ZombieE, dmg: number, kind: 'pea' | 'snow' | 'explode' | 'mower'): void {
    const s = this.s;
    if (z.state === 'dying' || z.state === 'ash') return;
    z.flash = 0.12;
    if (kind === 'explode') {
      z.hp = 0;
      z.armorHp = 0;
      z.state = 'ash';
      z.stateT = 0;
      this.onZombieKilled(z);
      return;
    }
    if (kind === 'mower') {
      z.hp = 0;
      z.state = 'dying';
      z.stateT = 0;
      this.onZombieKilled(z);
      return;
    }
    let rest = dmg;
    if (z.armorHp > 0) {
      const absorbed = Math.min(z.armorHp, rest);
      z.armorHp -= absorbed;
      rest -= absorbed;
      if (z.armorHp <= 0) {
        s.effects.push({ kind: z.armor === 'paper' ? 'paper' : 'armor', x: z.x, y: rowY(z.row) - 75, t: 0, dur: 1, vx: rand(20, 60), vy: -160, armor: z.armor });
        if (z.armor === 'paper' && !z.raged) {
          z.state = 'rage';
          z.stateT = 0;
        }
      }
    }
    if (rest > 0) {
      z.hp -= rest;
      if (!z.headless && z.hp <= z.maxHp * 0.3) {
        z.headless = true;
        s.effects.push({ kind: 'head', x: z.x, y: rowY(z.row) - 70, t: 0, dur: 1.2, vx: rand(10, 50), vy: -120 });
      }
      if (z.hp <= 0) {
        z.state = 'dying';
        z.stateT = 0;
        this.onZombieKilled(z);
      }
    }
  }

  private onZombieKilled(z: ZombieE): void {
    this.s.killed++;
    this.s.lastDeath = { x: Math.min(Math.max(z.x, LAWN_X + 60), LAWN_RIGHT - 40), y: rowY(z.row) };
  }

  // ---------------- 僵尸 ----------------
  private plantBlocking(z: ZombieE): PlantE | undefined {
    let best: PlantE | undefined;
    for (const p of this.s.plants) {
      if (p.row !== z.row) continue;
      const d = z.x - colX(p.col);
      if (d > -10 && d < 48) {
        if (!best || p.col > best.col) best = p;
      }
    }
    return best;
  }

  private updateZombies(dt: number): void {
    const s = this.s;
    for (const z of s.zombies) {
      z.stateT += dt;
      if (z.flash > 0) z.flash -= dt;
      if (z.slowT > 0) z.slowT -= dt;
      const slowMul = z.slowT > 0 ? 0.5 : 1;
      if (z.state === 'dying') continue;
      if (z.state === 'ash') continue;
      z.age += dt * slowMul;
      const def = ZOMBIES[z.type];
      let speed = def.speed * z.speedMul;
      if (z.type === 'polevault' && z.jumped) speed = 16 * z.speedMul;
      if (z.type === 'newspaper' && z.raged) speed = 42 * z.speedMul;
      speed *= slowMul;

      if (z.state === 'rage') {
        if (z.stateT > 1.2) { z.raged = true; z.state = 'walk'; z.stateT = 0; audio.play('groan'); }
        continue;
      }
      if (z.state === 'jump') {
        const k = Math.min(1, z.stateT / 0.9);
        z.x = z.jumpFrom + (z.jumpTo - z.jumpFrom) * k;
        if (k >= 1) { z.state = 'walk'; z.jumped = true; z.stateT = 0; }
        continue;
      }
      const target = this.plantBlocking(z);
      if (target) {
        if (z.type === 'polevault' && !z.jumped) {
          z.state = 'jump';
          z.stateT = 0;
          z.jumpFrom = z.x;
          z.jumpTo = colX(target.col) - 70;
          continue;
        }
        if (z.state !== 'eat') { z.state = 'eat'; z.stateT = 0; }
        const eatMul = z.type === 'newspaper' && z.raged ? 2 : 1;
        target.hp -= def.eatDps * eatMul * slowMul * dt;
        target.flash = 0.08;
        if (Math.floor(z.stateT * 2.5) !== Math.floor((z.stateT - dt) * 2.5)) audio.play('bite');
        if (target.hp <= 0) {
          target.hp = 0;
          audio.play('chomp');
          // 僵尸吃掉豆苗后，处理撑杆僵尸跳跃逻辑等不再需要
        }
      } else {
        if (z.state === 'eat') { z.state = 'walk'; z.stateT = 0; }
        z.x -= speed * dt;
      }
      if (Math.random() < 0.0008) audio.play('groan');
    }
    // 被吃掉的植物移除
    s.plants = s.plants.filter((p) => p.hp > 0);
    // 移除死亡动画结束的僵尸
    s.zombies = s.zombies.filter((z) => !((z.state === 'dying' && z.stateT > 1.4) || (z.state === 'ash' && z.stateT > 1.6)));
  }

  // ---------------- 小推车 ----------------
  private updateMowers(dt: number): void {
    const s = this.s;
    for (const m of s.mowers) {
      if (m.state === 'idle') {
        const trigger = this.aliveZombies().some((z) => z.row === m.row && z.x < LAWN_X - 10);
        if (trigger) { m.state = 'run'; audio.play('mower'); }
      } else if (m.state === 'run') {
        m.x += 460 * dt;
        for (const z of this.aliveZombies()) {
          if (z.row === m.row && Math.abs(z.x - m.x) < 45) this.damageZombie(z, 9999, 'mower');
        }
        if (m.x > VIEW_W + 60) m.state = 'gone';
      }
    }
    // 失败判定：僵尸越过小推车位置且该行没有可用小推车
    if (s.phase === 'play' || s.phase === 'reward') {
      for (const z of this.aliveZombies()) {
        if (z.x < LAWN_X - 85) {
          const m = s.mowers.find((q) => q.row === z.row);
          if (!m || m.state === 'gone') {
            s.phase = 'lost';
            s.phaseT = 0;
            s.loserId = z.id;
            audio.play('lose');
            audio.stopMusic();
            return;
          }
        }
      }
    }
  }

  // ---------------- 特效 ----------------
  private updateEffects(dt: number): void {
    const s = this.s;
    for (const e of s.effects) {
      e.t += dt;
      if (e.vx !== undefined && e.vy !== undefined) {
        e.vy += 500 * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
    }
    s.effects = s.effects.filter((e) => e.t < e.dur);
  }

  // ---------------- 奖励与结束 ----------------
  private updateReward(dt: number): void {
    const r = this.s.reward;
    if (!r) return;
    r.t += dt;
    if (r.state === 'drop') {
      r.vy += 500 * dt;
      r.y += r.vy * dt;
      if (r.vy > 0 && r.y >= r.targetY) { r.y = r.targetY; r.state = 'idle'; r.t = 0; }
    }
  }

  private checkEnd(): void {
    const s = this.s;
    if (s.phase !== 'play') return;
    if (s.waveIndex >= s.waves.length && s.hugeWarn <= 0 && this.aliveZombies().length === 0) {
      s.phase = 'reward';
      s.phaseT = 0;
      s.reward = {
        x: s.lastDeath.x, y: s.lastDeath.y - 40, plant: this.rewardPlant,
        state: 'drop', t: 0, vy: -260, targetY: s.lastDeath.y,
      };
    }
  }

  /** 点击奖励 */
  clickReward(x: number, y: number): boolean {
    const r = this.s.reward;
    if (!r || r.state === 'collect') return false;
    if (Math.abs(x - r.x) < 50 && Math.abs(y - r.y) < 55) {
      r.state = 'collect';
      r.t = 0;
      audio.play('reward');
      return true;
    }
    return false;
  }

  /** 进度（0~1），用于进度条 */
  progress(): number {
    const s = this.s;
    if (s.waves.length === 0) return 1;
    return Math.min(1, s.waveIndex / s.waves.length);
  }
}
