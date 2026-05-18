// 宠物物种数据库
const SPECIES = {
  // 🔴 词根系 (Etymo) - 克制语序系
  etymo: {
    label: '词根系',
    color: '#e74c3c',
    emoji: '🤖',
    beats: 'order',
    N:   { name: 'Alphabet Bot',    cn: '字母机器人', hp: 100, atk: 20,  def: 10, spd: 15, desc: '一个长着四条细腿的"A"字形小机器，屏幕上天天闪基础单词。' },
    R:   { name: 'Prefix Hound',     cn: '前缀猎犬',   hp: 150, atk: 45,  def: 25, spd: 30, desc: '会咬人的机械狗，后背有一排机械脊椎，可根据前缀更换。' },
    SR:  { name: 'Suffix Golem',     cn: '后缀魔像',   hp: 220, atk: 90,  def: 50, spd: 25, desc: '巨大的石头人，两条大胳膊由"-tion","-ment","-ly"拼成。' },
    SSR: { name: 'Root Dragon',      cn: '词根巨龙',   hp: 400, atk: 280, def: 150,spd: 60, desc: '全身亮着霓虹灯的东方巨龙，龙鳞上刻满拉丁语和希腊语词根。' },
    UR:  { name: 'Chronos Logos',    cn: '时空词圣',   hp: 1200,atk: 850, def: 400,spd: 200,desc: '背后六片闪金光羽翼，脸上LED屏幕实时滚动全班英语难词。' },
  },
  // 🔵 语序系 (Order) - 克制语感系
  order: {
    label: '语序系',
    color: '#3498db',
    emoji: '🧙',
    beats: 'sprachgefuehl',
    N:   { name: 'Comma Float',      cn: '逗号浮灵',   hp: 80,  atk: 25,  def: 15, spd: 20, desc: '在半空飘着、发着微光的小逗号，偶尔调皮变成分号。' },
    R:   { name: 'Tense Weaver',     cn: '时态编织者', hp: 130, atk: 55,  def: 30, spd: 35, desc: '手里三根法杖分别代表过去、现在、将来。' },
    SR:  { name: 'Clause Serpent',   cn: '从句之蛇',   hp: 190, atk: 110, def: 45, spd: 50, desc: '由霓虹光束组成的长蛇，身体分别代表主句、定语从句、状语从句。' },
    SSR: { name: 'Grammar Lich',     cn: '语法巫妖',   hp: 350, atk: 320, def: 180,spd: 70, desc: '飘在空中的大骷髅，身边围着被撕碎的《牛津高阶词典》残页。' },
    UR:  { name: 'Syntactic God',    cn: '句法天神',   hp: 1000,atk: 950, def: 500,spd: 250,desc: '巨大赛博天平，两端挂着"主语"和"宾语"，掌握语序终极法则。' },
  },
  // 🟢 语感系 (Sprachgefühl) - 克制词根系
  sprachgefuehl: {
    label: '语感系',
    color: '#2ecc71',
    emoji: '🧚',
    beats: 'etymo',
    N:   { name: 'Phonic Bubble',    cn: '发音泡泡',   hp: 90,  atk: 15,  def: 12, spd: 25, desc: '不断变色的小水泡，里面有一堆国际音标在疯狂震动。' },
    R:   { name: 'Intonation Bird',  cn: '语调之鸟',   hp: 140, atk: 35,  def: 20, spd: 45, desc: '翅膀是升降调符号，飞过去时空中留下声调波浪线。' },
    SR:  { name: 'Fluency Nymph',    cn: '流利宁芙',   hp: 200, atk: 70,  def: 35, spd: 65, desc: '由流动的水和霓虹光拼成的人鱼仙子，身边环绕常用口语短语。' },
    SSR: { name: 'Context Weaver',   cn: '语境织梦者', hp: 380, atk: 200, def: 120,spd: 80, desc: '一团神秘光影，能像全息投影变出机场、餐厅、面试现场等场景。' },
    UR:  { name: 'The Oracle',       cn: '先知·词圣', hp: 1100,atk: 600, def: 350,spd: 350,desc: '脑后悬浮巨大光环，能看穿所有语境和语义。' },
  }
};

// 技能数据库
const SKILLS = {
  // UR级
  ZERO_MISTAKE:   { name: '零失误领域', rarity: 'UR', type: 'attack',  rate: 0.015, atkMul: 8,   defMul: 1, spdMul: 1, hpAdd: 0, defAdd: 0, spdAdd: 0, chance: 0.25, desc: '25%几率直接秒杀！不触发时攻击力翻8倍。' },
  CONTEXT_KING:   { name: '语境之王',   rarity: 'UR', type: 'buff',    rate: 0.015, atkMul: 3,   defMul: 3, spdMul: 3, hpAdd: 0, defAdd: 0, spdAdd: 0, chance: 0,   desc: '所有属性(HP/ATK/DEF/SPD)瞬间翻3倍！' },
  NATIVE_SPEAKER: { name: '母语者降临', rarity: 'UR', type: 'attack',  rate: 0.015, atkMul: 10,  defMul: 1, spdMul: 1, spdAdd: 500, hpAdd: 0, defAdd: 0, chance: 0,   desc: '本回合伤害10倍且必中，速度额外+500。' },
  GRAMMAR_SHIELD: { name: '语法圣盾',   rarity: 'UR', type: 'defense', rate: 0.015, atkMul: 1,   defMul: 1, spdMul: 1, hpAdd: 0, defAdd: 999,spdAdd: 0, invincible: 3, chance: 0, desc: '锁血无敌3回合，额外加999点防御。' },
  // SSR级
  VOCAB_TORRENT:  { name: '词汇洪流',   rarity: 'SSR', type: 'attack', rate: 0.065, atkAdd: 300, defAdd: 0, spdAdd: 0, desc: '纯暴力输出！攻击力固定增加300点。' },
  SILENT_SILENCE: { name: '沉默术',     rarity: 'SSR', type: 'control', rate: 0.065, atkAdd: 0,   defAdd: 0, spdAdd: 200, silence: 2, desc: '速度+200，封印对方技能2回合。' },
  CRITICAL_READING:{ name: '暴击阅读',  rarity: 'SSR', type: 'attack', rate: 0.065, atkAdd: 150, critCount: 3, critMul: 3, desc: 'ATK+150，下3次攻击必暴击打出3倍伤害。' },
  // SR级
  QUICK_TAP:      { name: '神速快手',   rarity: 'SR', type: 'buff',    rate: 0.18, spdAdd: 100, desc: '速度增加100点。抢先手专用。' },
  LOGIC_PIERCE:   { name: '逻辑贯穿',   rarity: 'SR', type: 'attack', rate: 0.18, atkAdd: 120, pierce: 0.5, desc: 'ATK+120，无视50%防御。' },
  LITTLE_NOTE:    { name: '应急字条',   rarity: 'SR', type: 'defense', rate: 0.18, defAdd: 80, antiOneShot: true, desc: '防御+80，可抵挡一次秒杀。' },
  // R级
  R_PREFIX:       { name: '前缀冲击',   rarity: 'R',  type: 'attack', rate: 0.22, atkAdd: 25, desc: '基础攻击力直接加25点。' },
  R_SUFFIX:       { name: '后缀加固',   rarity: 'R',  type: 'defense', rate: 0.22, defAdd: 25, desc: '基础防御力直接加25点。' },
  R_REVIEW:       { name: '每日复习',   rarity: 'R',  type: 'heal',    rate: 0.22, hpAdd: 30, desc: '续航神卡。每次轮到时回血30点。' },
  R_DICT:         { name: '掌上词典',   rarity: 'R',  type: 'attack', rate: 0.22, atkAdd: 15, desc: '随身带小抄，ATK偷偷+15。' },
  // N级
  CHINGLISH:      { name: '中式英语',   rarity: 'N',  type: 'attack', rate: 0.30, atkAdd: 100, selfDmg: 20, desc: '伤敌一千自损八百。ATK+100但自伤20HP。' },
  SLEEPY:         { name: '英语课困倦', rarity: 'N',  type: 'debuff',  rate: 0.30, sleepChance: 0.5, desc: '毫无作用。50%几率第一回合睡死过去无法行动。' },
};

// 技能评分 (用于CP计算)
const SKILL_SCORES = { UR: 2000, SSR: 600, SR: 200, R: 50, N: 10 };

// 稀有度颜色
const RARITY_COLORS = { N: '#aaa', R: '#3498db', SR: '#9b59b6', SSR: '#f39c12', UR: '#e74c3c' };
const RARITY_LABELS = { N: '普通', R: '稀有', SR: '精锐', SSR: '史诗', UR: '传说' };

// 属性克制检查
function beats(attackerElement, defenderElement) {
  return SPECIES[attackerElement]?.beats === defenderElement;
}

// 抽卡
// 抽卡概率（按稀有度）
const RARITY_PROB = { N: 0.5, R: 0.3, SR: 0.15, SSR: 0.035, UR: 0.015 };

// 保底计数（存在内存中，生产环境应存数据库）
const pityCounters = {};

function gacha(studentId, inventory = []) {
  // 初始化保底计数
  if (!pityCounters[studentId]) {
    pityCounters[studentId] = { sinceSR: 0, sinceSSR: 0, sinceUR: 0 };
  }
  const pity = pityCounters[studentId];
  
  // 检查保底
  let forcedRarity = null;
  if (pity.sinceUR >= 80) forcedRarity = 'UR';
  else if (pity.sinceSSR >= 30) forcedRarity = 'SSR';
  else if (pity.sinceSR >= 10) forcedRarity = 'SR';
  
  let rarity;
  if (forcedRarity) {
    rarity = forcedRarity;
  } else {
    // 按概率抽取稀有度
    const roll = Math.random();
    let cum = 0;
    for (const [r, prob] of Object.entries(RARITY_PROB)) {
      cum += prob;
      if (roll <= cum) { rarity = r; break; }
    }
    if (!rarity) rarity = 'N'; // fallback
  }
  
  // 从指定稀有度中随机选一个技能（保底时不重复）
  const candidates = Object.entries(SKILLS).filter(([code, s]) => s.rarity === rarity);
  let selected;
  if (forcedRarity) {
    // 保底：过滤掉已拥有的技能
    const unowned = candidates.filter(([code]) => !inventory.includes(code));
    selected = unowned.length > 0 ? unowned[Math.floor(Math.random() * unowned.length)] : candidates[Math.floor(Math.random() * candidates.length)];
  } else {
    selected = candidates[Math.floor(Math.random() * candidates.length)];
  }
  
  // 更新保底计数
  pity.sinceSR++;
  pity.sinceSSR++;
  pity.sinceUR++;
  if (rarity === 'SR' || rarity === 'SSR' || rarity === 'UR') pity.sinceSR = 0;
  if (rarity === 'SSR' || rarity === 'UR') pity.sinceSSR = 0;
  if (rarity === 'UR') pity.sinceUR = 0;
  
  return selected[0]; // return skill code
}

// 随机属性
function randomElement() {
  const els = Object.keys(SPECIES);
  return els[Math.floor(Math.random() * els.length)];
}

// 计算成长后属性
function calcStats(baseHp, baseAtk, baseDef, baseSpd, level) {
  const mul = 1 + (level - 1) * 0.1;
  return {
    hp: Math.floor(baseHp * mul),
    atk: Math.floor(baseAtk * mul),
    def: Math.floor(baseDef * mul),
    spd: Math.floor(baseSpd * mul),
  };
}

// 计算CP
function calcCP(pet, equippedSkills) {
  const stats = calcStats(pet.hp_base, pet.atk_base, pet.def_base, pet.spd_base, pet.level);
  const baseCP = stats.hp + stats.atk + stats.def + stats.spd;
  const skillScore = equippedSkills.reduce((sum, code) => {
    const skill = SKILLS[code];
    return sum + (skill ? SKILL_SCORES[skill.rarity] : 0);
  }, 0);
  return Math.floor(baseCP * (1 + (pet.level - 1) * 0.1)) + skillScore;
}

// 进化条件
const EVOLUTION = {
  N:   { next: 'R',   level: 10, cost: 50  },
  R:   { next: 'SR',  level: 20, cost: 100 },
  SR:  { next: 'SSR', level: 30, cost: 150 },
  SSR: { next: 'UR',  level: 40, cost: 200 },
};

module.exports = { SPECIES, SKILLS, SKILL_SCORES, RARITY_COLORS, RARITY_LABELS, beats, gacha, randomElement, calcStats, calcCP, EVOLUTION };