import type { PlantType } from './plants';
import type { ZombieType } from './zombies';
import { ZOMBIES } from './zombies';

export interface LevelDef {
  id: number; // 1..10
  name: string; // 1-1
  /** 可以出现僵尸并种植的行 */
  rows: number[];
  totalWaves: number;
  /** 旗帜波（0 起始的波次下标），最后一波一定是旗帜波 */
  flagWaves: number[];
  pool: Partial<Record<ZombieType, number>>;
  baseBudget: number;
  growth: number;
  startSun: number;
  reward: PlantType | null;
  tip: string;
}

export const LEVELS: LevelDef[] = [
  { id: 1, name: '1-1', rows: [2], totalWaves: 4, flagWaves: [3], pool: { normal: 1 }, baseBudget: 1, growth: 0.34, startSun: 150, reward: 'sunflower', tip: '点击收集掉落的阳光，然后在草坪上种下豌豆射手！' },
  { id: 2, name: '1-2', rows: [1, 2, 3], totalWaves: 6, flagWaves: [5], pool: { normal: 1 }, baseBudget: 1, growth: 0.4, startSun: 50, reward: 'cherrybomb', tip: '多种向日葵！它们能为你提供源源不断的阳光。' },
  { id: 3, name: '1-3', rows: [0, 1, 2, 3, 4], totalWaves: 8, flagWaves: [7], pool: { normal: 3, conehead: 1 }, baseBudget: 1, growth: 0.45, startSun: 50, reward: 'wallnut', tip: '樱桃炸弹能消灭一大片僵尸，留到危急时刻使用吧！' },
  { id: 4, name: '1-4', rows: [0, 1, 2, 3, 4], totalWaves: 10, flagWaves: [9], pool: { normal: 3, conehead: 1.5 }, baseBudget: 1.5, growth: 0.5, startSun: 50, reward: 'potatomine', tip: '把坚果墙种在豌豆射手前面，可以挡住僵尸。' },
  { id: 5, name: '1-5', rows: [0, 1, 2, 3, 4], totalWaves: 10, flagWaves: [9], pool: { normal: 3, conehead: 2 }, baseBudget: 2, growth: 0.55, startSun: 50, reward: 'snowpea', tip: '土豆地雷很便宜，但需要 15 秒才能准备就绪。' },
  { id: 6, name: '1-6', rows: [0, 1, 2, 3, 4], totalWaves: 15, flagWaves: [9, 14], pool: { normal: 3, conehead: 2, polevault: 1.5 }, baseBudget: 2, growth: 0.5, startSun: 50, reward: 'chomper', tip: '小心撑杆僵尸！他会跳过遇到的第一株植物。' },
  { id: 7, name: '1-7', rows: [0, 1, 2, 3, 4], totalWaves: 15, flagWaves: [9, 14], pool: { normal: 3, conehead: 2, polevault: 1.5 }, baseBudget: 2, growth: 0.55, startSun: 50, reward: 'repeater', tip: '大嘴花能一口吞下整只僵尸，但咀嚼时间很长。' },
  { id: 8, name: '1-8', rows: [0, 1, 2, 3, 4], totalWaves: 15, flagWaves: [9, 14], pool: { normal: 3, conehead: 2, polevault: 1, buckethead: 1 }, baseBudget: 2, growth: 0.6, startSun: 50, reward: null, tip: '铁桶僵尸非常耐打，集中火力对付他！' },
  { id: 9, name: '1-9', rows: [0, 1, 2, 3, 4], totalWaves: 20, flagWaves: [9, 19], pool: { normal: 3, conehead: 2, polevault: 1, buckethead: 1, newspaper: 1.5 }, baseBudget: 2, growth: 0.55, startSun: 50, reward: null, tip: '打掉读报僵尸的报纸后，他会变得非常愤怒！' },
  { id: 10, name: '1-10', rows: [0, 1, 2, 3, 4], totalWaves: 20, flagWaves: [9, 19], pool: { normal: 3, conehead: 2.5, polevault: 1.5, buckethead: 1.5, newspaper: 1.5 }, baseBudget: 2.5, growth: 0.65, startSun: 50, reward: null, tip: '白天的最后一战！挡住所有僵尸，保卫你的房子！' },
];

/** 生成某关所有波次的僵尸列表 */
export function generateWaves(level: LevelDef): ZombieType[][] {
  const waves: ZombieType[][] = [];
  for (let w = 0; w < level.totalWaves; w++) {
    const isFlag = level.flagWaves.includes(w);
    let budget = Math.floor(level.baseBudget + w * level.growth);
    if (isFlag) budget = Math.floor(budget * 2.5);
    budget = Math.max(1, budget);
    const list: ZombieType[] = [];
    if (isFlag) list.push('flag');
    // 前两波只出现普通僵尸
    const pool = w < 2 ? { normal: 1 } : level.pool;
    let guard = 100;
    while (budget > 0 && guard-- > 0) {
      const options = (Object.keys(pool) as ZombieType[]).filter((t) => ZOMBIES[t].cost <= budget);
      if (options.length === 0) break;
      const total = options.reduce((s, t) => s + (pool[t] ?? 0), 0);
      let r = Math.random() * total;
      let pick = options[0];
      for (const t of options) {
        r -= pool[t] ?? 0;
        if (r <= 0) { pick = t; break; }
      }
      list.push(pick);
      budget -= ZOMBIES[pick].cost;
    }
    waves.push(list);
  }
  return waves;
}

/** 某关会出现的僵尸种类（用于选卡界面预览） */
export function levelZombieTypes(level: LevelDef): ZombieType[] {
  const set = new Set<ZombieType>(Object.keys(level.pool) as ZombieType[]);
  set.add('normal');
  set.add('flag');
  return [...set];
}

/** 通关第 n 关前已解锁的植物 */
export function plantsUnlockedBefore(levelId: number): PlantType[] {
  const list: PlantType[] = ['peashooter'];
  for (const l of LEVELS) {
    if (l.id < levelId && l.reward) list.push(l.reward);
  }
  return list;
}
