import type { PlantType } from '../data/plants';
import type { BattleState } from '../battle/state';

export const SAVE_VERSION = 1;
const PREFIX = 'pvz_web.';
export const SLOT_COUNT = 3;

export interface SlotData {
  version: number;
  name: string;
  /** 可以进入的最高关卡 */
  unlockedLevel: number;
  completed: number[];
  plants: PlantType[];
  /** 未完成的战斗（中途存档） */
  battle: BattleState | null;
  stats: { zombiesKilled: number; plantsPlanted: number; wins: number; losses: number };
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  sfx: number;
  music: number;
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(PREFIX + key, value);
    return true;
  } catch (e) {
    console.error('存档写入失败', e);
    return false;
  }
}
function safeRemove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* 忽略 */
  }
}

export function newSlot(name: string): SlotData {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    name,
    unlockedLevel: 1,
    completed: [],
    plants: ['peashooter'],
    battle: null,
    stats: { zombiesKilled: 0, plantsPlanted: 0, wins: 0, losses: 0 },
    createdAt: now,
    updatedAt: now,
  };
}

/** 校验并补全存档数据，兼容旧版本/外部导入 */
function normalize(raw: unknown): SlotData | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SlotData>;
  if (typeof r.name !== 'string' || typeof r.unlockedLevel !== 'number') return null;
  const base = newSlot(r.name.slice(0, 16));
  return {
    ...base,
    ...r,
    version: SAVE_VERSION,
    completed: Array.isArray(r.completed) ? r.completed.filter((n) => typeof n === 'number') : [],
    plants: Array.isArray(r.plants) && r.plants.length > 0 ? r.plants : ['peashooter'],
    battle: r.battle && typeof r.battle === 'object' && (r.battle as BattleState).v === 1 ? r.battle : null,
    stats: { ...base.stats, ...(r.stats ?? {}) },
  };
}

class SaveManager {
  current = -1;
  data: SlotData | null = null;
  settings: Settings = { sfx: 0.7, music: 0.35 };

  init(): void {
    const s = safeGet('settings');
    if (s) {
      try {
        this.settings = { ...this.settings, ...JSON.parse(s) };
      } catch {
        /* 使用默认设置 */
      }
    }
    const cur = Number(safeGet('current') ?? '-1');
    if (cur >= 0 && cur < SLOT_COUNT && this.readSlot(cur)) {
      this.select(cur);
    }
  }

  readSlot(i: number): SlotData | null {
    const s = safeGet('slot.' + i);
    if (!s) return null;
    try {
      return normalize(JSON.parse(s));
    } catch {
      return null;
    }
  }

  select(i: number): boolean {
    const d = this.readSlot(i);
    if (!d) return false;
    this.current = i;
    this.data = d;
    safeSet('current', String(i));
    return true;
  }

  create(i: number, name: string): void {
    const d = newSlot(name);
    safeSet('slot.' + i, JSON.stringify(d));
    this.select(i);
  }

  remove(i: number): void {
    safeRemove('slot.' + i);
    if (this.current === i) {
      this.current = -1;
      this.data = null;
      safeRemove('current');
    }
  }

  rename(i: number, name: string): void {
    const d = this.readSlot(i);
    if (!d) return;
    d.name = name;
    safeSet('slot.' + i, JSON.stringify(d));
    if (this.current === i && this.data) this.data.name = name;
  }

  /** 把当前存档写入 localStorage */
  save(): boolean {
    if (!this.data || this.current < 0) return false;
    this.data.updatedAt = Date.now();
    return safeSet('slot.' + this.current, JSON.stringify(this.data));
  }

  saveSettings(): void {
    safeSet('settings', JSON.stringify(this.settings));
  }

  /** 导出存档为 JSON 文件 */
  exportSlot(i: number): boolean {
    const d = this.readSlot(i);
    if (!d) return false;
    const payload = { app: 'pvz-web', exportedAt: new Date().toISOString(), slot: d };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `植物大战僵尸存档-${d.name}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
    return true;
  }

  /** 从 JSON 文本导入到指定存档位 */
  importSlot(i: number, text: string): boolean {
    try {
      const obj = JSON.parse(text);
      const d = normalize(obj && obj.app === 'pvz-web' ? obj.slot : obj);
      if (!d) return false;
      safeSet('slot.' + i, JSON.stringify(d));
      this.select(i);
      return true;
    } catch {
      return false;
    }
  }
}

export const saves = new SaveManager();
