import type { PlantType } from '../data/plants';
import type { ArmorType, ZombieType } from '../data/zombies';

// 所有战斗实体都是纯数据对象，便于直接 JSON 序列化实现“中途存档”

export interface PlantE {
  id: number;
  type: PlantType;
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  /** 通用计时器：射击/产阳光/引信/准备/咀嚼 */
  timer: number;
  state: 'idle' | 'arming' | 'armed' | 'fuse' | 'bite' | 'chew';
  stateT: number;
  targetId: number;
  flash: number;
  age: number;
  /** 双发射手第二颗豌豆延迟 */
  burst: number;
}

export interface ZombieE {
  id: number;
  type: ZombieType;
  row: number;
  x: number;
  hp: number;
  maxHp: number;
  armor: ArmorType;
  armorHp: number;
  armorMax: number;
  state: 'walk' | 'eat' | 'jump' | 'rage' | 'dying' | 'ash';
  stateT: number;
  slowT: number;
  jumped: boolean;
  raged: boolean;
  jumpFrom: number;
  jumpTo: number;
  speedMul: number;
  flash: number;
  age: number;
  /** 掉头标记（低血量时头掉落） */
  headless: boolean;
}

export interface ProjE {
  id: number;
  row: number;
  x: number;
  y: number;
  kind: 'pea' | 'snow';
}

export interface SunE {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  state: 'fall' | 'pop' | 'idle' | 'collect';
  life: number;
  t: number;
  fromX: number;
  fromY: number;
}

export interface MowerE {
  row: number;
  x: number;
  state: 'idle' | 'run' | 'gone';
}

export interface EffectE {
  kind: 'boom' | 'splat' | 'snowsplat' | 'dirt' | 'head' | 'paper' | 'text' | 'armor';
  x: number;
  y: number;
  t: number;
  dur: number;
  vx?: number;
  vy?: number;
  r?: number;
  text?: string;
  armor?: ArmorType;
}

export interface RewardE {
  x: number;
  y: number;
  plant: PlantType | null;
  state: 'drop' | 'idle' | 'collect';
  t: number;
  vy: number;
  targetY: number;
}

export interface CardS {
  type: PlantType;
  cd: number;
}

export interface BattleState {
  v: 1;
  levelId: number;
  sun: number;
  time: number;
  nextId: number;
  plants: PlantE[];
  zombies: ZombieE[];
  projs: ProjE[];
  suns: SunE[];
  mowers: MowerE[];
  effects: EffectE[];
  cards: CardS[];
  waves: ZombieType[][];
  waveIndex: number;
  waveTimer: number;
  waveHpStart: number;
  sinceWave: number;
  hugeWarn: number;
  skySunTimer: number;
  phase: 'intro' | 'play' | 'reward' | 'won' | 'lost';
  phaseT: number;
  banner: { text: string; t: number; dur: number; big: boolean } | null;
  reward: RewardE | null;
  lastDeath: { x: number; y: number };
  loserId: number;
  killed: number;
  planted: number;
}
