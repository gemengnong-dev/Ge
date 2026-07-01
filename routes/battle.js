const express = require('express');
const { run, get, all } = require('../db');
const { SPECIES, SKILLS, calcStats, beats } = require('../game-data');

const router = express.Router();

// ========== 战斗每日限制检查 ==========
function checkBattleLimit(userId) {
  const today = new Date().toISOString().slice(0, 10);
  let limit = get('SELECT * FROM battle_daily_limit WHERE student_id = ? AND date = ?', [userId, today]);
  if (!limit) {
    run('INSERT INTO battle_daily_limit (student_id, date, free_battles) VALUES (?, ?, 3)', [userId, today]);
    limit = { free_battles: 3, paid_battles: 0 };
  }
  const pet = get('SELECT diligence_points FROM pets WHERE student_id = ?', [userId]);
  const canPay = pet && pet.diligence_points >= 1;
  return { limit, canPay };
}

// 获取班级内可挑战的学生列表
router.get('/opponents/:classId', (req, res) => {
  const members = all(`
    SELECT u.id, u.username, p.species, p.element, p.rarity, p.level
    FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    LEFT JOIN pets p ON p.student_id = u.id
    WHERE cm.class_id = ? AND u.id != ? AND p.is_hatched = 1
  `, [req.params.classId, req.user.id]);

  const opponents = members.map(m => {
    const stats = calcStats(m.hp_base || 100, m.atk_base || 20, m.def_base || 10, m.spd_base || 15, m.level || 1);
    return { ...m, stats, elementInfo: SPECIES[m.element] };
  });

  res.json(opponents);
});

// 发起战斗 (异步) - 随机技能释放
// 获取今日战斗状态
router.get('/daily-status', (req, res) => {
  const { limit, canPay } = checkBattleLimit(req.user.id);
  res.json({
    freeBattles: limit.free_battles,
    paidBattles: limit.paid_battles,
    canPlay: limit.free_battles + limit.paid_battles > 0,
    canPay,
    costToPay: 1
  });
});

router.post('/fight', (req, res) => {
  const { defenderId, classId, usePaid } = req.body;
  if (!defenderId) return res.status(400).json({ error: '请选择对手' });

  // 检查每日限制
  const { limit, canPay } = checkBattleLimit(req.user.id);
  const today = new Date().toISOString().slice(0, 10);
  if (usePaid) {
    if (!canPay) return res.status(400).json({ error: '勤学点不足1点' });
    run('UPDATE pets SET diligence_points = diligence_points - 1 WHERE student_id = ?', [req.user.id]);
    run('UPDATE battle_daily_limit SET paid_battles = paid_battles + 1, last_battle_at = CURRENT_TIMESTAMP WHERE student_id = ? AND date = ?', [req.user.id, today]);
  } else {
    if (limit.free_battles <= 0) return res.status(400).json({ error: '今日免费战斗次数已用完，可用1勤学点继续' });
    run('UPDATE battle_daily_limit SET free_battles = free_battles - 1, last_battle_at = CURRENT_TIMESTAMP WHERE student_id = ? AND date = ?', [req.user.id, today]);
  }

  const attackerPet = get('SELECT * FROM pets WHERE student_id=? AND is_hatched=1', [req.user.id]);
  if (!attackerPet) return res.status(400).json({ error: '请先孵化宠物' });

  const defenderPet = get('SELECT * FROM pets WHERE student_id=? AND is_hatched=1', [defenderId]);
  if (!defenderPet) return res.status(400).json({ error: '对手没有可战斗的宠物' });

  // 获取已拥有的所有技能（无需装配，随机释放）
  const getOwnedSkills = (studentId) => {
    const rows = all('SELECT skill_code FROM skill_inventory WHERE student_id=?', [studentId]);
    return rows.map(r => SKILLS[r.skill_code]).filter(Boolean);
  };

  // 构建战斗单位
  const buildUnit = (pet, studentId) => {
    const stats = calcStats(pet.hp_base, pet.atk_base, pet.def_base, pet.spd_base, pet.level);
    const skills = getOwnedSkills(studentId); // 随机释放所有已拥有技能
    return {
      ...pet, stats, skills,
      studentId,
      currentHp: stats.hp,
      maxHp: stats.hp,
      bonusAtk: 0, bonusDef: 0, bonusSpd: 0,
      silenceTurns: 0, invincibleTurns: 0, sleepCheck: false,
      critCount: 0, usedSkills: [],
    };
  };

  const attacker = buildUnit(attackerPet, req.user.id);
  const defender = buildUnit(defenderPet, defenderId);
  const log = [];
  const maxRounds = 20;

  // 先手判定
  const elementBoost = beats(attacker.element, defender.element);
  log.push(`⚔️ 战斗开始！${attackerPet.species} (${SPECIES[attacker.element].label}) VS ${defenderPet.species} (${SPECIES[defender.element].label})${elementBoost ? ' [属性克制×1.5！]' : ''}`);

  // 睡觉检查
  for (const unit of [attacker, defender]) {
    const sleepSkill = unit.skills.find(s => s.sleepChance);
    if (sleepSkill && Math.random() < sleepSkill.sleepChance) {
      unit.sleepCheck = true;
      log.push(`💤 ${unit.species} 的【${sleepSkill.name}】触发了！${unit === attacker ? '攻击方' : '防守方'}第一回合睡死过去！`);
    }
  }

  for (let round = 1; round <= maxRounds; round++) {
    if (attacker.currentHp <= 0 || defender.currentHp <= 0) break;

    // 决定行动顺序
    let first, second;
    const aSpd = attacker.stats.spd + attacker.bonusSpd;
    const dSpd = defender.stats.spd + defender.bonusSpd;
    if (aSpd >= dSpd) { first = attacker; second = defender; }
    else { first = defender; second = attacker; }

    log.push(`\n--- 第 ${round} 回合 ---`);

    // 先手行动
    if (first.currentHp > 0) executeTurn(first, second, round, log, elementBoost && first === attacker);
    if (second.currentHp > 0) executeTurn(second, first, round, log, elementBoost && second === defender);

    // 回合结束处理
    for (const unit of [attacker, defender]) {
      if (unit.invincibleTurns > 0) unit.invincibleTurns--;
      if (unit.silenceTurns > 0) unit.silenceTurns--;
    }
  }

  // 判定结果
  let winnerId;
  if (attacker.currentHp > defender.currentHp) {
    winnerId = req.user.id;
    log.push(`\n🏆 ${attackerPet.species} 获胜！`);
  } else if (defender.currentHp > attacker.currentHp) {
    winnerId = defenderId;
    log.push(`\n🏆 ${defenderPet.species} 获胜！`);
  } else {
    log.push(`\n🤝 平局！`);
  }

  // 给获胜者加EXP
  if (winnerId) {
    const expGain = 2;
    const winnerPet = winnerId === req.user.id ? attackerPet : defenderPet;
    let newExp = (winnerPet.exp || 0) + expGain;
    let newLevel = winnerPet.level;
    const msgs = [];
    while (newExp >= 100) {
      newExp -= 100;
      newLevel++;
      const evo = require('./pet.js').EVOLUTION; // 检查进化
      msgs.push(` 升级到 Lv.${newLevel}！`);
    }
    run(`UPDATE pets SET exp=?, level=? WHERE student_id=?`, [newExp, newLevel, winnerId]);
    run(`INSERT INTO exp_logs (user_id, exp_change, source, source_id, description) VALUES (?,?,?,?,?)`,
      [winnerId, expGain, 'battle', defenderId, '学魂对战胜利，获得' + expGain + '经验']);
    log.push(`\n✨ ${winnerPet.species} 获得 ${expGain} EXP！${msgs.join('')}`);
  }

  // 保存战斗记录
  run(`INSERT INTO battles (attacker_student_id, defender_student_id, winner_id, battle_log) VALUES (?, ?, ?, ?)`,
    [req.user.id, defenderId, winnerId || null, log.join('\n')]);

  res.json({
    log,
    winner: winnerId === req.user.id ? 'attacker' : winnerId === defenderId ? 'defender' : 'draw',
    attackerHp: Math.max(0, attacker.currentHp),
    defenderHp: Math.max(0, defender.currentHp),
  });
});

function executeTurn(actor, target, round, log, hasElementBoost) {
  // 睡觉检查（仅第一回合）
  if (actor.sleepCheck && round === 1) {
    log.push(`💤 ${actor.species} 正在睡觉，无法行动！`);
    return;
  }

  let atk = actor.stats.atk + actor.bonusAtk;
  let def = target.stats.def + target.bonusDef;
  let damage;
  let skillUsed = null;

  // 尝试使用技能（随机从已拥有技能中选择）
  if (actor.silenceTurns <= 0 && actor.skills.length > 0) {
    // 随机选择一个已拥有的技能
    const skill = actor.skills[Math.floor(Math.random() * actor.skills.length)];
    skillUsed = skill;

    // 应用技能效果
    let hitDamage = true;
    switch (skill.type) {
      case 'attack': {
        atk += (skill.atkAdd || 0);
        let pierce = skill.pierce || 0;
        let effDef = def * (1 - pierce);
        damage = Math.max(1, Math.floor(atk - effDef * 0.4));
        // 暴击
        if (skill.critCount && actor.critCount > 0) {
          damage = Math.floor(damage * (skill.critMul || 3));
          actor.critCount--;
          log.push(`💥 暴击！`);
        }
        if (skill.chance && Math.random() < skill.chance) {
          damage = target.currentHp; // 秒杀
          log.push(`⚡【${skill.name}】秒杀触发！`);
        }
        if (skill.atkMul && skill.atkMul > 1) {
          damage = Math.floor(damage * skill.atkMul);
        }
        if (skill.selfDmg) {
          actor.currentHp -= skill.selfDmg;
        }
        skillUsed = skill;
        break;
      }
      case 'buff': {
        actor.bonusAtk += (skill.atkAdd || 0);
        actor.bonusDef += (skill.defAdd || 0);
        actor.bonusSpd += (skill.spdAdd || 0);
        if (skill.atkMul > 1) {
          actor.bonusAtk += Math.floor(actor.stats.atk * skill.atkMul);
          actor.bonusDef += Math.floor(actor.stats.def * (skill.atkMul - 1));
        }
        log.push(`✨【${skill.name}】属性提升！`);
        hitDamage = false;
        skillUsed = skill;
        break;
      }
      case 'defense': {
        actor.bonusDef += (skill.defAdd || 0);
        if (skill.invincible) actor.invincibleTurns += skill.invincible;
        log.push(`🛡️【${skill.name}】防御强化！${skill.invincible ? `无敌${skill.invincible}回合！` : ''}`);
        hitDamage = false;
        skillUsed = skill;
        break;
      }
      case 'control': {
        actor.bonusSpd += (skill.spdAdd || 0);
        if (skill.silence) target.silenceTurns += skill.silence;
        log.push(`🔇【${skill.name}】速度提升！封印对方技能${skill.silence}回合！`);
        hitDamage = false;
        skillUsed = skill;
        break;
      }
      case 'heal': {
        actor.currentHp = Math.min(actor.maxHp, actor.currentHp + (skill.hpAdd || 0));
        log.push(`💚【${skill.name}】恢复${skill.hpAdd}HP！`);
        hitDamage = false;
        skillUsed = skill;
        break;
      }
      case 'debuff': {
        hitDamage = false;
        skillUsed = skill;
        break;
      }
    }

    if (hitDamage && !damage) {
      // 默认普攻
      damage = Math.max(1, Math.floor(atk - def * 0.4));
    }
  } else {
    // 沉默状态或无技能 - 普攻
    damage = Math.max(1, Math.floor(atk - def * 0.4));
    if (actor.silenceTurns > 0) log.push(`🔇 ${actor.species} 被沉默！只能普攻！`);
  }

  if (damage && damage > 0) {
    // 属性克制
    if (hasElementBoost) damage = Math.floor(damage * 1.5);

    // 无敌判定
    if (target.invincibleTurns > 0) {
      damage = 0;
      log.push(`🛡️ ${target.species} 处于无敌状态，伤害归零！`);
    }

    target.currentHp -= damage;
    target.currentHp = Math.max(0, target.currentHp);

    const actorLabel = actor === target._opponent ? '防守方' : '攻击方'; // simplified
    log.push(`⚔️ ${actor.species} → ${target.species}：${damage} 伤害 (HP: ${target.currentHp}/${target.maxHp})${skillUsed ? ` 【${skillUsed.name}】` : ' [普攻]'}`);
  }
}

module.exports = router;