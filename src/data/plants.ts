export type PlantType =
  | 'peashooter' | 'sunflower' | 'cherrybomb' | 'wallnut'
  | 'potatomine' | 'snowpea' | 'chomper' | 'repeater';

export interface PlantDef {
  type: PlantType;
  name: string;
  cost: number;
  /** 种子冷却（秒） */
  cooldown: number;
  /** 关卡开始时是否需要先冷却 */
  startCooldown: boolean;
  hp: number;
  desc: string;
  stats: string;
}

export const PLANTS: Record<PlantType, PlantDef> = {
  peashooter: {
    type: 'peashooter', name: '豌豆射手', cost: 100, cooldown: 7.5, startCooldown: false, hp: 300,
    desc: '豌豆射手是你的第一道防线，它们会朝僵尸发射豌豆。\n“我怎么能就这样站着不动呢？”他说，“我得做点什么！”',
    stats: '伤害：中等\n攻击：每 1.4 秒发射一颗豌豆',
  },
  sunflower: {
    type: 'sunflower', name: '向日葵', cost: 50, cooldown: 7.5, startCooldown: false, hp: 300,
    desc: '向日葵是你获取额外阳光必不可少的植物。多种几棵吧！\n向日葵情不自禁地随着节拍舞动。',
    stats: '阳光产量：每 24 秒产生 25 阳光',
  },
  cherrybomb: {
    type: 'cherrybomb', name: '樱桃炸弹', cost: 150, cooldown: 50, startCooldown: true, hp: 300,
    desc: '樱桃炸弹能炸掉一定区域内的所有僵尸。种下后会立即引爆。\n“我想爆炸！”樱桃一号说。“不，我们是要引爆！”樱桃二号说。',
    stats: '伤害：极高\n范围：3×3 范围内所有僵尸\n用法：一次性使用',
  },
  wallnut: {
    type: 'wallnut', name: '坚果墙', cost: 50, cooldown: 30, startCooldown: true, hp: 4000,
    desc: '坚果墙拥有坚硬的外壳，你可以用它来保护其他植物。\n“人们总是问我，被僵尸啃是什么感觉。”坚果墙说。',
    stats: '韧性：高',
  },
  potatomine: {
    type: 'potatomine', name: '土豆地雷', cost: 25, cooldown: 30, startCooldown: true, hp: 300,
    desc: '土豆地雷能给僵尸带来毁灭性的打击，但需要一点时间来准备。\n有些人说土豆地雷很懒，其实它只是喜欢把能量攒起来。',
    stats: '伤害：极高\n范围：单格内所有僵尸\n用法：一次性使用，需要 15 秒准备',
  },
  snowpea: {
    type: 'snowpea', name: '寒冰射手', cost: 175, cooldown: 7.5, startCooldown: false, hp: 300,
    desc: '寒冰射手发射的冰冻豌豆不仅能伤害僵尸，还能使其减速。\n人们常说寒冰射手很“冷酷”，其实它内心很温暖。',
    stats: '伤害：中等，减速\n攻击：每 1.4 秒发射一颗冰冻豌豆',
  },
  chomper: {
    type: 'chomper', name: '大嘴花', cost: 150, cooldown: 7.5, startCooldown: false, hp: 300,
    desc: '大嘴花可以一口吞掉一整只僵尸，但咀嚼时非常脆弱。\n大嘴花差一点就能当上马戏团的明星了。',
    stats: '伤害：吞噬\n范围：极近\n咀嚼时间：42 秒',
  },
  repeater: {
    type: 'repeater', name: '双发射手', cost: 200, cooldown: 7.5, startCooldown: false, hp: 300,
    desc: '双发射手一次可以发射两颗豌豆。\n双发射手很凶猛，他来自街头。',
    stats: '伤害：中等（每次两颗）\n攻击：每 1.4 秒发射两颗豌豆',
  },
};

export const PLANT_ORDER: PlantType[] = [
  'peashooter', 'sunflower', 'cherrybomb', 'wallnut', 'potatomine', 'snowpea', 'chomper', 'repeater',
];

// 战斗数值
export const PEA_DAMAGE = 20;
export const SHOOT_INTERVAL = 1.4;
export const SUNFLOWER_INTERVAL = 24;
export const EXPLODE_DAMAGE = 1800;
export const MINE_ARM_TIME = 15;
export const CHOMPER_CHEW_TIME = 42;
