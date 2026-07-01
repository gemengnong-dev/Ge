const express = require('express');
const { run, get, all } = require('../db');
const { SPECIES, SKILLS, gacha, randomElement, calcStats, calcCP, EVOLUTION, SKILL_SCORES } = require('../game-data');

const router = express.Router();

// ═══════════════════════════════════════════════════════
//  GET /api/pet/status — 学生大厅伴生宠状态
// ═══════════════════════════════════════════════════════
router.get('/status', (req, res) => {
  const sid = req.user?.id;
  if (!sid) return res.status(401).json({ error: '未登录' });

  let pet = get('SELECT id, student_id, species, element, rarity, level, exp, is_hatched, satiety, mood FROM pets WHERE student_id = ?', [sid]);

  if (!pet) {
    // 自动创建
    run('INSERT INTO pets (student_id, is_hatched, level, exp, satiety, mood) VALUES (?, 0, 0, 0, 80, 90)', [sid]);
    pet = get('SELECT id, student_id, species, element, rarity, level, exp, is_hatched, satiety, mood FROM pets WHERE student_id = ?', [sid]);
  }

  // 计算健康值
  const satiety = pet.satiety ?? 80;
  const mood = pet.mood ?? 90;
  const health = Math.round(satiety * 0.6 + mood * 0.4);

  // 形态映射
  const forms = ['egg','baby','baby','child','child','young','young','adult','adult','mature','mature'];
  const level = pet.level || 0;

  // 获取伴生宠名称（从 species 字段读取）
  let petName = '契约之魂';
  if (pet.species) {
    try {
      const speciesInfo = SPECIES[pet.element]?.[pet.rarity];
      if (speciesInfo) petName = speciesInfo.cn || speciesInfo.name || pet.species;
    } catch(e) {}
  }
  if (level === 0) petName = '契约之魂';

  res.json({
    ok: true,
    pet: {
      id: pet.id,
      level: level,
      form: forms[Math.min(level, 10)],
      name: petName,
      species: pet.species || null,
      element: pet.element || null,
      rarity: pet.rarity || null,
      isHatched: !!pet.is_hatched,
      satiety: satiety,
      mood: mood,
      health: health,
      exp: pet.exp || 0
    }
  });
});

// 获取/创建宠物蛋
router.get('/my-pet', (req, res) => {
  let pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet) {
    // 自动创建宠物蛋
    run('INSERT INTO pets (student_id, is_hatched, diligence_points) VALUES (?, 0, 0)', [req.user.id]);
    pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  }
  // 获取用户真实姓名
  const user = get('SELECT real_name FROM users WHERE id = ?', [req.user.id]);
  pet.real_name = user ? user.real_name : null;
  
  // 计算属性
  if (pet.is_hatched && pet.species) {
    const stats = calcStats(pet.hp_base, pet.atk_base, pet.def_base, pet.spd_base, pet.level);
    // 从技能背包获取所有已拥有技能（不再使用技能槽）
    const ownedSkills = all('SELECT skill_code FROM skill_inventory WHERE student_id=? AND count>0', [req.user.id]).map(r => r.skill_code);
    pet.currentStats = stats;
    pet.cp = calcCP(pet, ownedSkills);
    pet.skills = ownedSkills; // 返回背包中所有技能
    pet.speciesInfo = SPECIES[pet.element]?.[pet.rarity];
    pet.elementInfo = SPECIES[pet.element];
  }
  res.json(pet);
});

// 孵化宠物蛋 (消耗10勤学点)
router.post('/hatch', (req, res) => {
  let pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet) return res.status(404).json({ error: '宠物不存在' });
  if (pet.is_hatched) return res.status(400).json({ error: '宠物已经孵化了' });
  if (pet.diligence_points < 10) return res.status(400).json({ error: '需要至少10勤学点孵化' });

  // 随机属性和稀有度（95% N，5% R）
  const element = randomElement();
  const rarity = Math.random() < 0.95 ? 'N' : 'R';

  const species = SPECIES[element][rarity];

  run(`UPDATE pets SET is_hatched=1, species=?, element=?, rarity=?, level=1, exp=0,
    hp_base=?, atk_base=?, def_base=?, spd_base=?, diligence_points=diligence_points-10
    WHERE student_id=?`,
    [species.name, element, rarity, species.hp, species.atk, species.def, species.spd, req.user.id]);

  const updated = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  const stats = calcStats(updated.hp_base, updated.atk_base, updated.def_base, updated.spd_base, updated.level);
  res.json({ message: `🎉 孵化成功！你获得了 ${rarity}级 ${species.cn}！`, pet: updated, stats, speciesInfo: species, elementInfo: SPECIES[element] });
});

// 进化
router.post('/evolve', (req, res) => {
  const pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet || !pet.is_hatched) return res.status(404).json({ error: '没有可进化的宠物' });

  const evo = EVOLUTION[pet.rarity];
  if (!evo) return res.status(400).json({ error: '已经是最高等级了' });
  if (pet.level < evo.level) return res.status(400).json({ error: `需要达到 Lv.${evo.level}` });
  if (pet.diligence_points < evo.cost) return res.status(400).json({ error: `需要 ${evo.cost} 勤学点` });

  const newSpecies = SPECIES[pet.element][evo.next];
  run(`UPDATE pets SET rarity=?, hp_base=?, atk_base=?, def_base=?, spd_base=?, diligence_points=diligence_points-?
    WHERE student_id=?`,
    [evo.next, newSpecies.hp, newSpecies.atk, newSpecies.def, newSpecies.spd, evo.cost, req.user.id]);

  res.json({
    message: `⏫ 进化成功！${pet.rarity} → ${evo.next} ${newSpecies.cn}！`,
    newRarity: evo.next, speciesInfo: newSpecies
  });
});

// 抽卡 (消耗20勤学点)
router.post('/gacha', (req, res) => {
  const pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet) return res.status(404).json({ error: '宠物不存在' });
  if (pet.diligence_points < 20) return res.status(400).json({ error: '需要至少20勤学点抽卡' });

  // 获取背包技能列表（用于保底不重复）
  const inventory = all('SELECT skill_code FROM skill_inventory WHERE student_id=?', [req.user.id]).map(r => r.skill_code);

  const skillCode = gacha(req.user.id, inventory);
  const skill = SKILLS[skillCode];

  // 检查背包是否已有
  const existing = get('SELECT * FROM skill_inventory WHERE student_id=? AND skill_code=?', [req.user.id, skillCode]);
  if (existing) {
    run('UPDATE skill_inventory SET count=count+1 WHERE id=?', [existing.id]);
  } else {
    run('INSERT INTO skill_inventory (student_id, skill_code) VALUES (?, ?)', [req.user.id, skillCode]);
  }

  run('UPDATE pets SET diligence_points=diligence_points-20 WHERE student_id=?', [req.user.id]);

  res.json({ message: `🎴 抽到技能！`, skillCode, skill });
});

// 获取技能背包
router.get('/my-skills', (req, res) => {
  const inventory = all('SELECT * FROM skill_inventory WHERE student_id=?', [req.user.id]);
  const enriched = inventory.map(item => ({
    ...item,
    skill: SKILLS[item.skill_code]
  }));
  res.json(enriched);
});

// 装配技能
router.post('/equip-skill', (req, res) => {
  const { skillCode, slot } = req.body; // slot: 1-4
  if (!skillCode || slot < 1 || slot > 4) return res.status(400).json({ error: '参数无效' });

  const pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet || !pet.is_hatched) return res.status(400).json({ error: '请先孵化宠物' });

  // 检查背包
  const inv = get('SELECT * FROM skill_inventory WHERE student_id=? AND skill_code=? AND count>0', [req.user.id, skillCode]);
  if (!inv) return res.status(404).json({ error: '背包中没有该技能' });

  // 去重检查
  const currentSlots = [pet.skill_slot_1, pet.skill_slot_2, pet.skill_slot_3, pet.skill_slot_4];
  const targetSlot = `skill_slot_${slot}`;
  const sameSkillSlot = currentSlots.findIndex((s, i) => s === skillCode && i + 1 !== slot);
  if (sameSkillSlot >= 0) return res.status(400).json({ error: '相同技能不能重复装配' });

  // 归还旧技能
  const oldSkill = pet[targetSlot];
  if (oldSkill) {
    const oldInv = get('SELECT * FROM skill_inventory WHERE student_id=? AND skill_code=?', [req.user.id, oldSkill]);
    if (oldInv) run('UPDATE skill_inventory SET count=count+1 WHERE id=?', [oldInv.id]);
    else run('INSERT INTO skill_inventory (student_id, skill_code, count) VALUES (?,?,1)', [req.user.id, oldSkill]);
  }

  // 装备新技能
  run(`UPDATE pets SET ${targetSlot}=? WHERE student_id=?`, [skillCode, req.user.id]);
  run('UPDATE skill_inventory SET count=count-1 WHERE id=?', [inv.id]);

  // 清理count=0的
  run('DELETE FROM skill_inventory WHERE count<=0 AND student_id=?', [req.user.id]);

  res.json({ message: '技能装配成功！', skillCode, slot });
});

// 卸下技能
router.post('/unequip-skill', (req, res) => {
  const { slot } = req.body;
  if (!slot || slot < 1 || slot > 4) return res.status(400).json({ error: '参数无效' });

  const pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet) return res.status(400).json({ error: '宠物不存在' });

  const targetSlot = `skill_slot_${slot}`;
  const oldSkill = pet[targetSlot];
  if (!oldSkill) return res.status(400).json({ error: '该槽位没有技能' });

  run(`UPDATE pets SET ${targetSlot}=NULL WHERE student_id=?`, [req.user.id]);
  const inv = get('SELECT * FROM skill_inventory WHERE student_id=? AND skill_code=?', [req.user.id, oldSkill]);
  if (inv) run('UPDATE skill_inventory SET count=count+1 WHERE id=?', [inv.id]);
  else run('INSERT INTO skill_inventory (student_id, skill_code, count) VALUES (?,?,1)', [req.user.id, oldSkill]);

  res.json({ message: '技能已卸下' });
});

// 排行榜 (需要班级上下文) - 含勤学点统计
router.get('/leaderboard', (req, res) => {
  const classId = req.query.classId;
  if (!classId) return res.status(400).json({ error: '需要班级ID' });

  // 验证权限
  const cls = get('SELECT * FROM classes WHERE id=?', [classId]);
  if (!cls) return res.status(404).json({ error: '班级不存在' });

  const members = all(`
    SELECT u.id, u.username, u.real_name,
           COALESCE(p.diligence_points, 0) as pet_dp,
           COALESCE(p.level, 0) as level,
           COALESCE(p.exp, 0) as exp,
           COALESCE(p.is_hatched, 0) as is_hatched,
           p.species, p.element, p.rarity,
           p.skill_slot_1, p.skill_slot_2, p.skill_slot_3, p.skill_slot_4,
           (SELECT COALESCE(SUM(dl.points), 0) FROM diligence_log dl WHERE dl.student_id = u.id AND dl.points > 0) as total_dp_earned,
           (SELECT COUNT(*) FROM diligence_log dl WHERE dl.student_id = u.id AND dl.points > 0) as dp_award_count
    FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    LEFT JOIN pets p ON p.student_id = u.id
    WHERE cm.class_id = ?
  `, [classId]);

  const leaderboard = members.map(m => {
    if (!m.species) {
      return { 
        id: m.id, username: m.username, real_name: m.real_name, 
        cp: 0, hatched: false, rarity: null,
        totalDp: m.total_dp_earned || 0, dpAwardCount: m.dp_award_count || 0
      };
    }
    const skills = [m.skill_slot_1, m.skill_slot_2, m.skill_slot_3, m.skill_slot_4].filter(Boolean);
    const cp = calcCP(m, skills);
    return { 
      id: m.id, username: m.username, real_name: m.real_name,
      cp, hatched: true, rarity: m.rarity, element: m.element, level: m.level, species: m.species,
      petDp: m.pet_dp || 0,
      totalDp: m.total_dp_earned || 0, dpAwardCount: m.dp_award_count || 0
    };
  }).sort((a, b) => b.cp - a.cp);

  res.json(leaderboard);
});

// 百科全书 - 获取所有物种
router.get('/wiki/species', (req, res) => {
  const data = {};
  for (const [element, info] of Object.entries(SPECIES)) {
    data[element] = {
      label: info.label,
      color: info.color,
      emoji: info.emoji,
      beats: info.beats,
      rarities: {}
    };
    for (const [rarity, species] of Object.entries(info)) {
      if (['label','color','emoji','beats'].includes(rarity)) continue;
      const stats = calcStats(species.hp, species.atk, species.def, species.spd, 1);
      data[element].rarities[rarity] = { ...species, statsAt1: stats };
    }
  }
  res.json(data);
});

// 教师查看自己的资源发放记录
router.get('/teacher/distribution-log', (req, res) => {
  const log = all(`
    SELECT dl.*, u.username as student_name
    FROM diligence_log dl
    JOIN users u ON u.id = dl.student_id
    WHERE dl.teacher_id = ?
    ORDER BY dl.created_at DESC
  `, [req.user.id]);
  res.json(log);
});

// 获取我的勤学点获得记录
router.get('/my-diligence-log', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可查看' });
  
  const log = all(`
    SELECT dl.*, u.username as teacher_name
    FROM diligence_log dl
    JOIN users u ON u.id = dl.teacher_id
    WHERE dl.student_id = ?
    ORDER BY dl.created_at DESC
  `, [req.user.id]);
  
  res.json(log);
});

// 获取我的战斗记录
router.get('/my-battles', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可查看' });
  
  const battles = all(`
    SELECT b.*, 
      u1.username as attacker_name,
      u2.username as defender_name,
      p1.species as attacker_species,
      p2.species as defender_species
    FROM battles b
    JOIN users u1 ON u1.id = b.attacker_student_id
    JOIN users u2 ON u2.id = b.defender_student_id
    LEFT JOIN pets p1 ON p1.student_id = b.attacker_student_id
    LEFT JOIN pets p2 ON p2.student_id = b.defender_student_id
    WHERE b.attacker_student_id = ? OR b.defender_student_id = ?
    ORDER BY b.created_at DESC
    LIMIT 50
  `, [req.user.id, req.user.id]);
  
  res.json(battles || []);
});

// 百科全书 - 获取所有技能
router.get('/wiki/skills', (req, res) => {
  const data = Object.entries(SKILLS).map(([code, skill]) => ({ code, ...skill }));
  res.json(data);
});

// 添加经验值（连连看等游戏调用）
// 每级所需经验 = level * 100（Lv.1→100, Lv.2→200, ...）
router.post('/add-exp', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可用' });
  const { exp } = req.body;
  if (!exp || exp <= 0 || exp > 1000) return res.status(400).json({ error: '经验值无效' });

  const pet = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
  if (!pet || !pet.is_hatched) return res.status(400).json({ error: '请先孵化宠物' });

  var oldLevel = pet.level;
  var newExp = (pet.exp || 0) + exp;
  var newLevel = oldLevel;
  var levelUp = false;

  // 升级循环：每级需要 level * 100 经验
  while (true) {
    var needed = newLevel * 100;
    if (newExp >= needed) {
      newExp -= needed;
      newLevel++;
      levelUp = true;
    } else {
      break;
    }
  }

  run('UPDATE pets SET exp=?, level=? WHERE student_id=?', [newExp, newLevel, req.user.id]);
  run(`INSERT INTO exp_logs (user_id, exp_change, source, description) VALUES (?,?,?,?)`,
    [req.user.id, exp, 'feed', '宠物互动/喂食，获得' + exp + '经验']);

  // 如果升级了，重新计算属性
  var stats = null;
  if (levelUp) {
    const updated = get('SELECT * FROM pets WHERE student_id = ?', [req.user.id]);
    stats = calcStats(updated.hp_base, updated.atk_base, updated.def_base, updated.spd_base, updated.level);
  }

  res.json({
    message: '+' + exp + ' 经验值' + (levelUp ? '，升级！' : ''),
    expAdded: exp,
    totalExp: newExp,
    level: newLevel,
    oldLevel: oldLevel,
    newLevel: newLevel,
    levelUp: levelUp,
    newStats: stats
  });
});

// ═══════════════════════════════════════════════════════
//  GET /api/pet/training-status — 每日修炼状态
// ═══════════════════════════════════════════════════════
router.get('/training-status', (req, res) => {
  const sid = req.user?.id;
  if (!sid) return res.status(401).json({ error: '未登录' });

  let pet = get('SELECT daily_train_count, last_train_date FROM pets WHERE student_id = ?', [sid]);
  if (!pet) {
    return res.json({ ok: true, trainCount: 0, maxCount: 3, canTrain: true });
  }

  const today = new Date().toISOString().slice(0, 10);
  const lastDate = pet.last_train_date || '';
  const sameDay = lastDate === today;
  const trainCount = sameDay ? (pet.daily_train_count || 0) : 0;

  if (!sameDay && (pet.daily_train_count || 0) > 0) {
    run('UPDATE pets SET daily_train_count=0, last_train_date=? WHERE student_id=?', [today, sid]);
  }

  res.json({ ok: true, trainCount, maxCount: 3, canTrain: trainCount < 3, date: today });
});

// ═══════════════════════════════════════════════════════
//  POST /api/pet/training-record — 记录一次修炼完成
// ═══════════════════════════════════════════════════════
router.post('/training-record', (req, res) => {
  const sid = req.user?.id;
  if (!sid) return res.status(401).json({ error: '未登录' });

  const today = new Date().toISOString().slice(0, 10);
  let pet = get('SELECT daily_train_count, last_train_date, satiety, mood FROM pets WHERE student_id = ?', [sid]);
  if (!pet) return res.status(400).json({ error: '请先进入学生大厅创建宠物' });

  const lastDate = pet.last_train_date || '';
  const sameDay = lastDate === today;
  const trainCount = sameDay ? (pet.daily_train_count || 0) : 0;

  if (trainCount >= 3) {
    return res.json({ ok: true, trainCount, maxCount: 3, moodBoost: 0, message: '今日修炼已达上限，文翁赞你勤勉！' });
  }

  const newCount = trainCount + 1;
  const moodBoost = 10;
  const newMood = Math.min(100, (pet.mood || 90) + moodBoost);

  run('UPDATE pets SET daily_train_count=?, last_train_date=?, mood=? WHERE student_id=?',
    [newCount, today, newMood, sid]);

  const message = newCount >= 3
    ? `第${newCount}次修炼完成！今日修炼已满，宠物心情大悦～`
    : `第${newCount}次修炼完成！宠物心情 +${moodBoost}`;

  res.json({ ok: true, trainCount: newCount, maxCount: 3, moodBoost, mood: newMood, message });
});

module.exports = router;