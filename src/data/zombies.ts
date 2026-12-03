export type ZombieType = 'normal' | 'flag' | 'conehead' | 'polevault' | 'buckethead' | 'newspaper';
export type ArmorType = 'none' | 'cone' | 'bucket' | 'paper';

export interface ZombieDef {
  type: ZombieType;
  name: string;
  hp: number;
  armor: ArmorType;
  armorHp: number;
  /** 行走速度（像素/秒） */
  speed: number;
  /** 啃食伤害（每秒） */
  eatDps: number;
  /** 出现在波次中消耗的“点数” */
  cost: number;
  desc: string;
  stats: string;
}

export const ZOMBIES: Record<ZombieType, ZombieDef> = {
  normal: {
    type: 'normal', name: '普通僵尸', hp: 200, armor: 'none', armorHp: 0, speed: 16, eatDps: 100, cost: 1,
    desc: '这种僵尸喜爱脑髓，贪婪而不知足。\n脑髓，脑髓，脑髓，夜以继日地追求着。',
    stats: '韧性：低\n速度：普通',
  },
  flag: {
    type: 'flag', name: '旗帜僵尸', hp: 200, armor: 'none', armorHp: 0, speed: 22, eatDps: 100, cost: 1,
    desc: '旗帜僵尸标志着一大波僵尸即将到来。\n毫无疑问，摇旗僵尸喜爱脑髓。',
    stats: '韧性：低\n速度：较快',
  },
  conehead: {
    type: 'conehead', name: '路障僵尸', hp: 200, armor: 'cone', armorHp: 370, speed: 16, eatDps: 100, cost: 2,
    desc: '他的路障头盔使他比普通僵尸坚韧两倍。\n路障僵尸不知道他头上戴的是什么，他只知道很安全。',
    stats: '韧性：中等\n速度：普通',
  },
  polevault: {
    type: 'polevault', name: '撑杆僵尸', hp: 340, armor: 'none', armorHp: 0, speed: 34, eatDps: 100, cost: 2,
    desc: '撑杆僵尸会用撑杆跳过他遇到的第一株植物。\n一些僵尸渴望走得更远、得到更多，这也促使他们由普通成为非凡。',
    stats: '韧性：中等\n速度：快，跳跃后变为普通\n特点：跃过遇到的第一株植物',
  },
  buckethead: {
    type: 'buckethead', name: '铁桶僵尸', hp: 200, armor: 'bucket', armorHp: 1100, speed: 16, eatDps: 100, cost: 4,
    desc: '他的铁桶帽子能极大程度地承受伤害。\n铁桶僵尸经常戴着水桶，在冷漠的世界里显得独一无二。',
    stats: '韧性：高\n速度：普通',
  },
  newspaper: {
    type: 'newspaper', name: '读报僵尸', hp: 200, armor: 'paper', armorHp: 150, speed: 16, eatDps: 100, cost: 2,
    desc: '他的报纸只能提供有限的防御。报纸被打掉后，他会暴跳如雷！\n他正在看一篇关于数独的文章，只差一个数字就解开了。',
    stats: '韧性：低\n速度：普通，报纸破碎后变快\n特点：报纸破碎后加速并加快啃食',
  },
};

export const ZOMBIE_ORDER: ZombieType[] = ['normal', 'flag', 'conehead', 'polevault', 'buckethead', 'newspaper'];
