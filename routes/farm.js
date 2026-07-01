/**
 * routes/farm.js — 种田系统 REST API 路由
 * 前缀：/api/farm
 * 权限：仅限已登录学生
 * 道具系统：化肥 / 破坏道具 / 护符
 */

const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

// ── 中间件：学生身份（兼容 Session 和 JWT）───────────────
function studentOnly(req, res, next) {
  if (req.user && req.user.id) {
    req.studentId = req.user.id;
    return next();
  }
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: '未登录' });
  }
  if (req.session.role !== 'student') {
    return res.status(403).json({ error: '仅限学生角色' });
  }
  req.studentId = req.session.userId;
  next();
}

// ── 初始化表（延迟执行，路由首次调用时）────────────────
let tablesInitialized = false;
function ensureTables() {
  if (tablesInitialized) return;
  tablesInitialized = true;
  try {
    run(`CREATE TABLE IF NOT EXISTS farm_plots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER UNIQUE NOT NULL,
      plot_data TEXT DEFAULT '[]',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);
    // 迁移：移除旧版残留的 maturation_time 列（会导致 INSERT 报 NOT NULL）
    try {
      const fpCols = all(`PRAGMA table_info(farm_plots)`);
      if (fpCols && fpCols.some(c => c.name === 'maturation_time')) {
        console.log('[farm] 检测到旧版 maturation_time 列，开始迁移 farm_plots...');
        const fpRows = all(`SELECT student_id, plot_data FROM farm_plots`);
        run(`DROP TABLE IF EXISTS farm_plots`);
        run(`CREATE TABLE farm_plots (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id INTEGER UNIQUE NOT NULL,
          plot_data TEXT DEFAULT '[]',
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (student_id) REFERENCES users(id)
        )`);
        for (const r of (fpRows || [])) {
          run(`INSERT INTO farm_plots (student_id, plot_data) VALUES (?, ?)`, [r.student_id, r.plot_data]);
        }
        console.log(`[farm] farm_plots 迁移完成，已清理 maturation_time 列，保留 ${(fpRows||[]).length} 行`);
      }
    } catch(e) { console.error('[farm] farm_plots migration error:', e.message); }
    run(`CREATE TABLE IF NOT EXISTS farm_spirits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      spirit_id TEXT NOT NULL,
      variant TEXT DEFAULT 'normal',
      rarity TEXT,
      species TEXT,
      name TEXT,
      hp_base INTEGER DEFAULT 100,
      atk_base INTEGER DEFAULT 20,
      def_base INTEGER DEFAULT 10,
      spd_base INTEGER DEFAULT 15,
      caught_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, spirit_id, variant),
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);
    run(`CREATE TABLE IF NOT EXISTS farm_stats (
      student_id INTEGER PRIMARY KEY,
      coins INTEGER DEFAULT 0,
      total_earned INTEGER DEFAULT 0,
      total_harvested INTEGER DEFAULT 0,
      streak INTEGER DEFAULT 0,
      shiny_bonus REAL DEFAULT 0,
      player_level INTEGER DEFAULT 1,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);
    try { run(`ALTER TABLE farm_stats ADD COLUMN player_level INTEGER DEFAULT 1`); } catch(e) {}
    // 道具永久加成字段（兼容旧库）
    try { run(`ALTER TABLE farm_stats ADD COLUMN shiny_charm REAL DEFAULT 0`); } catch(e) {}
    try { run(`ALTER TABLE farm_stats ADD COLUMN lucky_charm REAL DEFAULT 0`); } catch(e) {}
    try { run(`ALTER TABLE farm_stats ADD COLUMN fertilize_count INTEGER DEFAULT 0`); } catch(e) {}
    run(`CREATE TABLE IF NOT EXISTS farm_seed_inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      seed_id TEXT NOT NULL,
      quantity INTEGER DEFAULT 0,
      UNIQUE(student_id, seed_id),
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);
    run(`CREATE TABLE IF NOT EXISTS farm_diligence_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      points INTEGER,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);
    // ── 道具背包表（化肥 / 破坏道具）────────────────
    run(`CREATE TABLE IF NOT EXISTS farm_player_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      item_id TEXT NOT NULL,
      quantity INTEGER DEFAULT 0,
      UNIQUE(student_id, item_id),
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);
    // ── 地块破坏效果表（虫害 / 杂草）────────────────
    run(`CREATE TABLE IF NOT EXISTS farm_plot_effects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      plot_index INTEGER NOT NULL,
      effect_type TEXT NOT NULL,
      value REAL DEFAULT 0,
      applied_by INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      expires_at DATETIME,
      FOREIGN KEY (student_id) REFERENCES users(id)
    )`);

    // 已捕获学魂表（收种子暗雷遇宠）
    run(`CREATE TABLE IF NOT EXISTS captured_spirits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      spirit_id TEXT NOT NULL,
      species TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_cn TEXT NOT NULL,
      rarity TEXT NOT NULL,
      variant TEXT DEFAULT 'normal',
      count INTEGER DEFAULT 1,
      captured_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    // V24.4: 移除 UNIQUE(student_id,spirit_id) — 允许重复捕获同种宝可梦
    try {
      const schema = get(`SELECT sql FROM sqlite_master WHERE type='table' AND name='captured_spirits'`);
      if (schema && schema.sql && /UNIQUE.*student_id.*spirit_id/i.test(schema.sql)) {
        const rows = all(`SELECT student_id,spirit_id,species,name_en,name_cn,rarity,variant FROM captured_spirits`);
        run(`DROP TABLE IF EXISTS captured_spirits`);
        run(`CREATE TABLE captured_spirits (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          student_id INTEGER NOT NULL,
          spirit_id TEXT NOT NULL,
          species TEXT NOT NULL,
          name_en TEXT NOT NULL,
          name_cn TEXT NOT NULL,
          rarity TEXT NOT NULL,
          variant TEXT DEFAULT 'normal',
          count INTEGER DEFAULT 1,
          captured_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);
        for (const r of (rows||[])) {
          run(`INSERT INTO captured_spirits (student_id,spirit_id,species,name_en,name_cn,rarity,variant) VALUES (?,?,?,?,?,?,?)`,
            [r.student_id, r.spirit_id, r.species, r.name_en, r.name_cn, r.rarity, r.variant]);
        }
      }
    } catch(e) {}
  } catch(e) { console.error('[farm] ensureTables error:', e.message); }
    run(`CREATE TABLE IF NOT EXISTS trade_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_student_id INTEGER NOT NULL,
      to_student_id INTEGER NOT NULL,
      from_spirit_id TEXT NOT NULL,
      to_spirit_id TEXT NOT NULL,
      from_spirit_name TEXT,
      to_spirit_name TEXT,
      status TEXT DEFAULT "pending",
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      responded_at DATETIME,
      FOREIGN KEY (from_student_id) REFERENCES users(id),
      FOREIGN KEY (to_student_id) REFERENCES users(id)
    )`);
    run(`CREATE TABLE IF NOT EXISTS battle_teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 6),
      source TEXT NOT NULL DEFAULT 'spirit',
      spirit_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(student_id, slot)
    )`);

}

// ────────────────────────────────────────────────────
//  GET /api/farm/status
// ────────────────────────────────────────────────────
router.get('/status', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;

  let stats = { coins: 0, totalEarned: 0, harvested: 0, streak: 0, shinyBonus: 0, diligencePoints: 0, playerLevel: 1 };
  const sr = get(`SELECT coins,total_earned,total_harvested,streak,shiny_bonus,shiny_charm,lucky_charm,speed_charm FROM farm_stats WHERE student_id=?`, [sid]);
  if (sr) {
    stats = {
      coins: sr.coins||0, totalEarned: sr.total_earned||0, harvested: sr.total_harvested||0,
      streak: sr.streak||0, shinyBonus: sr.shiny_bonus||0,
      shiny_charm: sr.shiny_charm||0, lucky_charm: sr.lucky_charm||0, speed_charm: sr.speed_charm||0
    };
  } else {
    try { run(`INSERT OR IGNORE INTO farm_stats (student_id) VALUES (?)`, [sid]); } catch(e) {}
  }

  // 等级 = 宠物（学魂）等级，若无宠物则默认1
  let petLevel = 1;
  try {
    const pr = get(`SELECT level FROM pets WHERE student_id=?`, [sid]);
    if (pr) petLevel = pr.level || 1;
  } catch(e) {}
  stats.playerLevel = petLevel;
  // 土地解锁：随宠物等级扩展
  // Lv1-2→9格(3x3) Lv3-4→16格(4x4) Lv5-6→25格(5x5) Lv7-9→36格(6x6) Lv10-14→49格(7x7) Lv15+→64格(8x8)
  let maxPlots = 9;
  if (petLevel >= 15) maxPlots = 64;
  else if (petLevel >= 10) maxPlots = 49;
  else if (petLevel >= 7) maxPlots = 36;
  else if (petLevel >= 5) maxPlots = 25;
  else if (petLevel >= 3) maxPlots = 16;

  let diligencePoints = 0;
  try {
    const dp = get(`SELECT diligence_points FROM pets WHERE student_id=?`, [sid]);
    diligencePoints = dp ? (dp.diligence_points || 0) : 0;
  } catch(e) {}
  stats.diligencePoints = diligencePoints;

  let plots = Array(64).fill(null);
  const pr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [sid]);
  if (pr && pr.plot_data) {
    try { plots = JSON.parse(pr.plot_data); } catch(e) {}
  }
  // ★ V18: 重算阶段
  try { const r = recalcPlotStages(plots, sid); plots = r.plots; } catch(e) {}

  // 读取地块破坏效果
  const activeEffects = [];
  try {
    const efs = all(`SELECT plot_index, effect_type, value, expires_at FROM farm_plot_effects
       WHERE student_id=? AND (expires_at IS NULL OR expires_at > datetime('now'))`, [sid]);
    efs.forEach(ef => {
      const item = FARM_ITEMS_DATA.find(i => i.type === ef.effect_type);
      activeEffects.push({
        plotIndex: ef.plot_index, type: ef.effect_type, value: ef.value,
        icon: item ? item.icon : '❓', name: item ? item.name : ef.effect_type
      });
    });
  } catch(e) {}

  // V25.1: 合并 farm_spirits + captured_spirits，过滤非 poke 格式旧条目
  let spirits = [];
  const seenSpirits = new Set();
  // 1) 读取旧表 farm_spirits（仅保留 poke_xxx 格式）
  const spir = all(`SELECT spirit_id,variant,rarity,species,name,hp_base,atk_base,def_base,spd_base FROM farm_spirits WHERE student_id=?`, [sid]);
  for (const row of (spir||[])) {
    if (!row.spirit_id || !/^poke_\d+/.test(row.spirit_id)) continue;
    const key = row.spirit_id + '_' + (row.variant||'normal');
    seenSpirits.add(key);
    spirits.push({
      id: row.spirit_id, variant: row.variant, rarity: row.rarity,
      species: row.species, name: row.name,
      hp: row.hp_base||0, atk: row.atk_base||0, def: row.def_base||0, spd: row.spd_base||0,
      count: 1,
    });
  }
  // 2) 读取新表 captured_spirits（收割暗雷捕获）
  const cap = all(`SELECT spirit_id,variant,rarity,species,name_cn as name,count FROM captured_spirits WHERE student_id=?`, [sid]);
  for (const row of (cap||[])) {
    const key = row.spirit_id + '_' + (row.variant||'normal');
    if (seenSpirits.has(key)) continue;
    seenSpirits.add(key);
    spirits.push({
      id: row.spirit_id, variant: row.variant, rarity: row.rarity,
      species: row.species, name: row.name,
      hp: 0, atk: 0, def: 0, spd: 0,
      count: row.count || 1,
    });
  }

  res.json({ ok: true, stats, plots, spirits, activeEffects, maxPlots });
});

// ────────────────────────────────────────────────────
//  POST /api/farm/save
// ────────────────────────────────────────────────────
router.post('/save', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { coins, plots, spirits, stats, shinyBonus } = req.body;

  const pj = JSON.stringify(plots || Array(64).fill(null));
  try {
    run(`INSERT OR REPLACE INTO farm_plots (student_id, plot_data, updated_at)
         VALUES (?, ?, datetime('now'))`, [sid, pj]);
  } catch(e) { return res.status(500).json({ error: e.message }); }

  const s = stats || {};
  try {
    run(`INSERT OR REPLACE INTO farm_stats
         (student_id,coins,total_earned,total_harvested,streak,shiny_bonus,updated_at)
         VALUES (?,?,?,?,?,?,datetime('now'))`,
        [sid, coins||0, s.totalEarned||0, s.harvested||0, s.streak||0, shinyBonus||0]);
  } catch(e) { return res.status(500).json({ error: e.message }); }

  if (Array.isArray(spirits)) {
    spirits.forEach(sp => {
      try {
        run(`INSERT OR IGNORE INTO farm_spirits
             (student_id,spirit_id,variant,rarity,species,name,hp_base,atk_base,def_base,spd_base)
             VALUES (?,?,?,?,?,?,?,?,?,?)`,
            [sid, sp.id||'', sp.variant||'normal', sp.rarity||'N',
             sp.species||'etymo', sp.name||'', sp.hp||100, sp.atk||20, sp.def||10, sp.spd||15]);
      } catch(e) {}
    });
  }
  res.json({ ok: true });
});

// ────────────────────────────────────────────────────
//  POST /api/farm/earn — 题库联动
// ────────────────────────────────────────────────────
router.post('/earn', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const pts = parseInt(req.body.points) || 0;
  const reason = (req.body.reason || '答题奖励').replace(/'/g, "''");

  console.log(`[farm/earn] userId=${sid}, points=${pts}, reason=${reason}`);

  if (pts > 0) {
    try { run(`UPDATE farm_stats SET coins=coins+?, total_earned=total_earned+? WHERE student_id=?`, [pts, pts, sid]); } catch(e) {}
    try { run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,?,?)`, [sid, pts, reason]); } catch(e) {}
    try { run(`UPDATE users SET diligence_points=diligence_points+? WHERE id=?`, [pts, sid]); } catch(e) {}
    try { run(`UPDATE pets SET diligence_points=diligence_points+? WHERE student_id=?`, [pts, sid]); } catch(e) {}
  }

  const r = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  const newCoins = r ? (r.coins || pts) : pts;
  let diligencePoints = 0;
  try {
    const p = get(`SELECT diligence_points FROM pets WHERE student_id=?`, [sid]);
    diligencePoints = p ? (p.diligence_points || 0) : 0;
  } catch(e) {}
  console.log(`[farm/earn] Success: userId=${sid}, coins=${newCoins}, diligence=${diligencePoints}`);
  res.json({ ok: true, newCoins, diligencePoints });
});

// ────────────────────────────────────────────────────
//  GET /api/farm/leaderboard
// ────────────────────────────────────────────────────
router.get('/leaderboard', (req, res) => {
  ensureTables();
  const rows = all(`SELECT u.real_name, u.id, fs.coins, fs.total_earned, fs.total_harvested
    FROM farm_stats fs JOIN users u ON u.id = fs.student_id ORDER BY fs.total_earned DESC LIMIT 30`);
  const data = [];
  if (rows.length) {
    rows.forEach((row, i) => {
      data.push({ rank: i+1, real_name: row.real_name||'匿名', userId: row.id,
        coins: row.coins||0, totalEarned: row.total_earned||0, harvested: row.total_harvested||0 });
    });
  }
  res.json({ ok: true, leaderboard: data });
});

// ────────────────────────────────────────────────────
//  GET /api/farm/classmates/:classId
// ────────────────────────────────────────────────────
router.get('/classmates/:classId', (req, res) => {
  ensureTables();
  const classId = parseInt(req.params.classId) || 0;
  if (!classId) return res.status(400).json({ error: '缺少班级ID' });
  const rows = all(`SELECT id, real_name FROM users WHERE role='student' ORDER BY real_name`);
  const data = (rows||[]).map(r => ({ id: r.id, real_name: r.real_name||'匿名', avatar: '' }));
  res.json({ ok: true, classmates: data });
});

// ────────────────────────────────────────────────────
//  GET /api/farm/classmate/:studentId
// ────────────────────────────────────────────────────
router.get('/classmate/:studentId', (req, res) => {
  ensureTables();
  const targetId = parseInt(req.params.studentId);
  if (!targetId) return res.status(400).json({ error: '缺少学生ID' });
  const user = get(`SELECT real_name FROM users WHERE id=? AND role='student'`, [targetId]);
  if (!user) return res.status(404).json({ error: '学生不存在' });
  let plots = Array(64).fill(null);
  const pr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [targetId]);
  if (pr && pr.plot_data) { try { plots = JSON.parse(pr.plot_data); } catch(e) {} }
  // ★ V18: 重算阶段（离线作物也能显示成熟）
  const recalc = recalcPlotStages(plots, targetId);
  plots = recalc.plots;
  // V21: 合并 farm_spirits + captured_spirits（过滤非 poke_xxx 条目）
  const seenSpirits = new Set();
  const spirits = [];
  const spir = all(`SELECT spirit_id,variant,rarity,species,name FROM farm_spirits WHERE student_id=?`, [targetId]);
  spir.forEach(row => {
    if (!row.spirit_id || !/^poke_\d+/.test(row.spirit_id)) return;
    seenSpirits.add(row.spirit_id);
    spirits.push({ id:row.spirit_id, variant:row.variant, rarity:row.rarity, species:row.species, name:row.name, count:1 });
  });
  // V21: 合并 captured_spirits（收割暗雷捕获的宝可梦）
  const capSpir = all(`SELECT spirit_id,variant,rarity,species,name_cn as name,count FROM captured_spirits WHERE student_id=?`, [targetId]);
  capSpir.forEach(row => {
    if (!seenSpirits.has(row.spirit_id)) spirits.push({ id:row.spirit_id, variant:row.variant, rarity:row.rarity, species:row.species, name:row.name, count:row.count||1 });
  });
  let stats = { coins:0,totalEarned:0,harvested:0 };
  const sr = get(`SELECT coins,total_earned,total_harvested FROM farm_stats WHERE student_id=?`, [targetId]);
  if (sr) stats = { coins:sr.coins||0, totalEarned:sr.total_earned||0, harvested:sr.total_harvested||0 };
  // ★ V18: 返回活跃效果（虫子/杂草可视化）
  const activeEffects = [];
  try {
    const efs = all(`SELECT plot_index,effect_type,value,expires_at FROM farm_plot_effects
       WHERE student_id=? AND (expires_at IS NULL OR expires_at > datetime('now'))`, [targetId]);
    efs.forEach(ef => {
      const item = FARM_ITEMS_DATA.find(i => i.type === ef.effect_type);
      activeEffects.push({ plotIndex:ef.plot_index, type:ef.effect_type, value:ef.value,
        icon:item?item.icon:'❓', name:item?item.name:ef.effect_type });
    });
  } catch(e) {}
  res.json({ ok: true, classmate:{ id:targetId, real_name:user.real_name||'匿名' }, plots, spirits, stats, activeEffects });
});

// ────────────────────────────────────────────────────

// ────────────────────────────────────────────────────
//  ★ V34: 战斗队伍管理 API
// ────────────────────────────────────────────────────

// GET /api/battle/team — 获取我的战斗队伍
router.get('/battle/team', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const team = getBattleTeam(sid);
  // 获取上阵槽位（用于前端高亮）
  const deployed = all(`SELECT slot, spirit_id FROM battle_teams WHERE student_id=? AND source='spirit' AND spirit_id IS NOT NULL ORDER BY slot`, [sid]);
  res.json({ ok: true, team, deployed: deployed.map(d => d.spirit_id) });
});

// POST /api/battle/team — 上阵/下阵精灵
router.post('/battle/team', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { action, spirit_id } = req.body; // action: 'add' | 'remove'
  if (!spirit_id || !action) return res.status(400).json({ error: '缺少参数' });

  if (action === 'add') {
    // 检查拥有该精灵
    const sp = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [sid, spirit_id]);
    if (!sp) return res.status(400).json({ error: '你没有这只宝可梦' });
    // 检查是否已上阵
    const exist = get(`SELECT id FROM battle_teams WHERE student_id=? AND spirit_id=?`, [sid, spirit_id]);
    if (exist) return res.status(400).json({ error: '已上阵' });
    // 找空槽位 (slot 2-6)
    const count = get(`SELECT COUNT(*) as cnt FROM battle_teams WHERE student_id=? AND source='spirit'`, [sid]);
    if (count && count.cnt >= 5) return res.status(400).json({ error: '最多上阵5只宝可梦' });
    const slot = 2 + (count?.cnt || 0);
    run(`INSERT OR REPLACE INTO battle_teams (student_id, slot, source, spirit_id, updated_at) VALUES (?,?,?,?,datetime('now'))`,
      [sid, slot, 'spirit', spirit_id]);
    console.log(`[battle/team] ${sid} deployed ${spirit_id} at slot ${slot}`);
    res.json({ ok: true, message: '已上阵', slot });
  } else if (action === 'remove') {
    run(`DELETE FROM battle_teams WHERE student_id=? AND spirit_id=? AND source='spirit'`, [sid, spirit_id]);
    // 重整槽位
    const remaining = all(`SELECT id FROM battle_teams WHERE student_id=? AND source='spirit' ORDER BY slot`, [sid]);
    remaining.forEach((r, i) => {
      run(`UPDATE battle_teams SET slot=? WHERE id=?`, [2 + i, r.id]);
    });
    console.log(`[battle/team] ${sid} removed ${spirit_id}`);
    res.json({ ok: true, message: '已下阵' });
  } else {
    res.status(400).json({ error: '无效操作' });
  }
});

// ────────────────────────────────────────────────────
//  POST /api/farm/steal  (V34: 集成战斗系统)
// ────────────────────────────────────────────────────
router.post('/steal', studentOnly, (req, res) => {
  try {
    ensureTables();
    console.log('[farm/steal] from', req.studentId, 'body:', JSON.stringify(req.body).slice(0,100));
    const sid = req.studentId;
  const targetId = parseInt(req.body.targetId);
  const plotIndex = parseInt(req.body.plotIndex);
  if (!targetId || plotIndex<0 || plotIndex>63) return res.status(400).json({ error: '参数错误' });
  if (targetId === sid) return res.status(400).json({ error: '不能偷自己的菜' });
  const pr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [targetId]);
  if (!pr || !pr.plot_data) return res.status(404).json({ error: '目标农场不存在' });
  let plots = [];
  try { plots = JSON.parse(pr.plot_data); } catch(e) { return res.status(500).json({ error: '数据解析失败' }); }

  // ★ V18: 先重算阶段（可能离线已成熟）
  const result = recalcPlotStages(plots, targetId);
  plots = result.plots;

  const plot = plots[plotIndex];
  if (!plot || plot.stage !== 'grown') return res.status(400).json({ error: '该格子没有成熟作物' });

  // ★ V34: 战斗检测 — 防守方有上阵队伍则必须战斗
  let battleResult = null;
  let battleScript = null, attSp = {}, defSp = {}, attackerName = '你的学魂', defenderName = '守卫学魂', attImgName = 'pet', defImgName = 'pet', attackerTeam = null;
  const defenderTeam = getBattleTeam(targetId);
  if (defenderTeam && (defenderTeam.spirits.length > 0 || defenderTeam.pet)) {
    attackerTeam = getBattleTeam(sid);
    if (!attackerTeam || (attackerTeam.spirits.length === 0 && !attackerTeam.pet)) {
      return res.status(400).json({ error: '对方有守卫！你的学魂会自动出战，但建议上阵更多宝可梦增强战力' });
    }
    battleResult = resolveBattle(sid, targetId, attackerTeam, defenderTeam);
    // ★ V37: 生成PvP战斗动画剧本
    battleScript = generatePvPBattleScript(attackerTeam, defenderTeam, battleResult.winnerId === sid);
    attSp = attackerTeam.spirits?.[0] || attackerTeam.pet || {};
    defSp = defenderTeam.spirits?.[0] || defenderTeam.pet || {};
    attackerName = attSp.name || attSp.spirit_id || '你的学魂';
    defenderName = defSp.name || defSp.spirit_id || '守卫学魂';
    attImgName = attackerName.toLowerCase().replace(/[^a-z0-9-]/g,'') || 'pet';
    defImgName = defenderName.toLowerCase().replace(/[^a-z0-9-]/g,'') || 'pet';
    // 记录战斗
    const targetName2 = get(`SELECT real_name FROM users WHERE id=?`, [targetId]);
    const winnerName2 = battleResult.winnerId === sid ? '你' : (targetName2?.real_name || '对方');
    run(`INSERT INTO battles (attacker_student_id, defender_student_id, winner_id, battle_log) VALUES (?,?,?,?)`,
      [sid, targetId, battleResult.winnerId, JSON.stringify({
        attackerPower: battleResult.attackerPower,
        defenderPower: battleResult.defenderPower,
        attackerTeam: attackerTeam.spirits.map(s => s.spirit_id),
        defenderTeam: defenderTeam.spirits.map(s => s.spirit_id),
        randomFactor: battleResult.randomFactor,
        timestamp: new Date().toISOString()
      })]);
    // 奖励
    if (battleResult.winnerId === sid) {
      // 偷菜方获胜：正常偷菜 + 额外奖励
      try {
        const pet = get(`SELECT * FROM pets WHERE student_id=?`, [sid]);
        if (pet) {
          const newExp = (pet.exp||0) + 2;
          const newLevel = Math.floor(newExp / 100) + 1;
          run(`UPDATE pets SET exp=?, level=? WHERE student_id=?`, [newExp, newLevel, sid]);
          run(`INSERT INTO exp_logs (user_id, exp_change, source, source_id, description) VALUES (?,?,?,?,?)`,
            [sid, 2, 'steal', targetId, '偷菜战斗胜利，获得2经验']);
        }
        run(`UPDATE farm_stats SET coins=coins+20 WHERE student_id=?`, [sid]);
      } catch(e) {}
    } else {
      // 防守方获胜：偷菜失败
      return res.json({
        ok: false,
        battle: true,
        battleResult: battleResult,
        battleScript: {
          won: false,
          attackerPower: battleResult.attackerPower,
          defenderPower: battleResult.defenderPower,
          attackerData: { name: attackerName, img: 'assets/farm/pokemon/' + attImgName + '.png', hpPct: 100, maxHp: attackerTeam.totalHp || 100, skills: (attSp.types && attSp.types.length) ? getSkills(attSp.types, attSp.rarity||'N') : ['Tackle'], level: attackerTeam.pet?.level || 1 },
          defenderData: { name: defenderName, img: 'assets/farm/pokemon/' + defImgName + '.png', hpPct: 100, maxHp: defenderTeam.totalHp || 100, skills: (defSp.types && defSp.types.length) ? getSkills(defSp.types, defSp.rarity||'N') : ['Tackle'], level: defenderTeam.pet?.level || 1 },
          log: battleScript.rounds
        },
        error: '⚔️ 战斗失败！' + (targetName2?.real_name || '对方') + '的守卫击败了你！',
        message: '对方战力' + battleResult.defenderPower + ' > 你的战力' + battleResult.attackerPower
      });
    }
  }

  // V18: 偷1单位，不全部拿走
  // V34-FIX: 金币按种子等级计算 (tier*2)，而非 reward/yield_base
  const seedTier = parseInt((plot.plant || 'seed_xxx_001').split('_').pop()) || 1;
  const coinReward = seedTier * 2;
  const stolen = Math.min(1, plot.yield_base || 1);
  plot.yield_base = Math.max(0, (plot.yield_base || 1) - stolen);
  plot.reward = Math.round((plot.reward || 0) * (plot.yield_base / ((plot.yield_base || 1) + stolen)));

  // 产量归零则清除地块
  if (plot.yield_base <= 0) {
    plots[plotIndex] = null;
  } else {
    plots[plotIndex] = plot;
  }

  try {
    run(`UPDATE farm_plots SET plot_data=?, updated_at=datetime('now') WHERE student_id=?`, [JSON.stringify(plots), targetId]);
    run(`UPDATE farm_stats SET coins=coins+? WHERE student_id=?`, [coinReward, sid]);
    const targetName = get(`SELECT real_name FROM users WHERE id=?`, [targetId]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,?,?)`,
      [sid, coinReward, `偷取了${targetName?.real_name||'同学'}的${plot.plant}x${stolen}（+${coinReward}金币）`]);
  } catch(e) { return res.status(500).json({ error: e.message }); }

    const stealResult = {
      ok: true, reward: coinReward, plant: plot.plant, remaining: plot.yield_base > 0 ? plot.yield_base : 0,
      battle: battleResult ? true : false, hasBattle: !!battleResult, battleResult: battleResult || undefined,
      battleMessage: battleResult ? ('⚔️ 击败守卫！额外获得20金币+2宠物经验') : undefined,
      battleScript: battleResult ? {
        won: true,
        attackerPower: battleResult.attackerPower,
        defenderPower: battleResult.defenderPower,
        attackerData: { name: attackerName, img: 'assets/farm/pokemon/' + attImgName + '.png', hpPct: 100, maxHp: attackerTeam.totalHp || 100, skills: (attSp.types && attSp.types.length) ? getSkills(attSp.types, attSp.rarity||'N') : ['Tackle'], level: attackerTeam.pet?.level || 1 },
        defenderData: { name: defenderName, img: 'assets/farm/pokemon/' + defImgName + '.png', hpPct: 100, maxHp: defenderTeam.totalHp || 100, skills: (defSp.types && defSp.types.length) ? getSkills(defSp.types, defSp.rarity||'N') : ['Tackle'], level: defenderTeam.pet?.level || 1 },
        log: battleScript.rounds
      } : undefined
    };
    res.json(stealResult);
  } catch(e) {
    console.error('[farm/steal] CRASH:', e.message, (e.stack||'').split('\n').slice(0,4).join(' | '));
    return res.status(500).json({ error: e.message });
  }
});

// ────────────────────────────────────────────────────
//  ★ V34: 战斗系统辅助函数
// ────────────────────────────────────────────────────

// 获取学生的战斗队伍（宠物 + 已上阵精灵）
function getBattleTeam(studentId) {
  const team = {
    pet: null,
    spirits: [],
    totalHp: 0, totalAtk: 0, totalDef: 0, totalSpd: 0
  };
  // 学魂 (宠物)
  const pet = get(`SELECT * FROM pets WHERE student_id=? AND is_hatched=1`, [studentId]);
  if (pet && pet.species) {
    const mul = 1 + ((pet.level||1) - 1) * 0.05;
    const hp = Math.floor((pet.hp_base||100) * mul);
    const atk = Math.floor((pet.atk_base||20) * mul);
    const def = Math.floor((pet.def_base||10) * mul);
    const spd = Math.floor((pet.spd_base||15) * mul);
    team.pet = { id: 'pet', name: pet.species, level: pet.level, hp, atk, def, spd, rarity: pet.rarity };
    team.totalHp += hp; team.totalAtk += atk; team.totalDef += def; team.totalSpd += spd;
  }
  // 上阵精灵
  const slots = all(`SELECT * FROM battle_teams WHERE student_id=? AND source='spirit' AND spirit_id IS NOT NULL AND spirit_id != '' ORDER BY slot`, [studentId]);
  for (const slot of slots) {
    // 从 farm_spirits 获取精灵属性
    const sp = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [studentId, slot.spirit_id]);
    if (sp) {
      const hp = sp.hp_base || 100;
      const atk = sp.atk_base || 20;
      const def = sp.def_base || 10;
      const spd = sp.spd_base || 15;
      team.spirits.push({ spirit_id: sp.spirit_id, name: sp.name||sp.spirit_id, hp, atk, def, spd, rarity: sp.rarity, variant: sp.variant });
      team.totalHp += hp; team.totalAtk += atk; team.totalDef += def; team.totalSpd += spd;
    }
  }
  return team;
}

// 战斗结算（自动战斗）
function resolveBattle(attackerId, defenderId, attackerTeam, defenderTeam) {
  // 计算总战力：HP*0.3 + ATK*0.3 + DEF*0.2 + SPD*0.2
  const calcPower = (t) => Math.round(t.totalHp * 0.3 + t.totalAtk * 0.3 + t.totalDef * 0.2 + t.totalSpd * 0.2);
  const attackerPower = calcPower(attackerTeam);
  const defenderPower = calcPower(defenderTeam);
  // 随机浮动 ±15%
  const randomFactor = 0.85 + Math.random() * 0.30; // 0.85 ~ 1.15
  const attackerFinal = Math.round(attackerPower * randomFactor);
  const defenderFinal = Math.round(defenderPower * randomFactor);
  const winnerId = attackerFinal >= defenderFinal ? attackerId : defenderId;
  return {
    winnerId,
    attackerPower: attackerFinal,
    defenderPower: defenderFinal,
    attackerBasePower: attackerPower,
    defenderBasePower: defenderPower,
    randomFactor: Math.round(randomFactor * 100) / 100
  };
}
// ★ V36: 生成野生宝可梦战斗队伍（含types类型）

// ★ V37: 生成PvP战斗剧本 (攻击方 vs 防守方)
function generatePvPBattleScript(attackerTeam, defenderTeam, attackerWins) {
  const rounds = [];
  const attMaxHp = Math.max(1, attackerTeam.totalHp);
  const defMaxHp = Math.max(1, defenderTeam.totalHp);
  let attHp = attMaxHp;
  let defHp = defMaxHp;

  const attSp = attackerTeam.spirits?.[0] || attackerTeam.pet || {};
  const defSp = defenderTeam.spirits?.[0] || defenderTeam.pet || {};
  const attSkills = (attSp.types && attSp.types.length) ? getSkills(attSp.types, attSp.rarity||'N') : ['Tackle'];
  const defSkills = (defSp.types && defSp.types.length) ? getSkills(defSp.types, defSp.rarity||'N') : ['Tackle'];

  const attImgName = (attSp.name||attSp.spirit_id||'pet').toLowerCase().replace(/[^a-z0-9-]/g,'');
  const defImgName = (defSp.name||defSp.spirit_id||'pet').toLowerCase().replace(/[^a-z0-9-]/g,'');

  const totalRounds = 3 + Math.floor(Math.random() * 3); // 3-5
  for (let i = 0; i < totalRounds; i++) {
    const isAttTurn = i % 2 === 0;
    let damage, skillName;

    if (isAttTurn) {
      skillName = attSkills[Math.floor(Math.random() * attSkills.length)];
      const baseDmg = Math.floor(defHp * (0.18 + Math.random() * 0.28));
      damage = Math.min(baseDmg, defHp);
      defHp = Math.max(0, defHp - damage);
    } else {
      skillName = defSkills[Math.floor(Math.random() * defSkills.length)];
      const baseDmg = Math.floor(attHp * (0.14 + Math.random() * 0.22));
      damage = Math.min(baseDmg, attHp);
      attHp = Math.max(0, attHp - damage);
    }

    rounds.push({
      round: i + 1,
      attacker: isAttTurn ? 'attacker' : 'defender',
      attackerName: isAttTurn ? (attSp.name||'你的宝可梦') : (defSp.name||'守卫宝可梦'),
      attackerImg: isAttTurn ? ('assets/farm/pokemon/' + attImgName + '.png') : ('assets/farm/pokemon/' + defImgName + '.png'),
      receiverName: isAttTurn ? (defSp.name||'守卫宝可梦') : (attSp.name||'你的宝可梦'),
      skillName: skillName,
      damage: damage,
      attHpPct: Math.round(attHp / attMaxHp * 100),
      defHpPct: Math.round(defHp / defMaxHp * 100),
    });

    if (attHp <= 0 || defHp <= 0) break;
  }

  // 确保赢家HP>0, 输家HP=0
  if (attackerWins && defHp > 0) {
    defHp = 0;
    rounds.push({ round: rounds.length+1, attacker:'attacker', attackerName:(attSp.name||'你的宝可梦'), attackerImg:('assets/farm/pokemon/'+attImgName+'.png'), receiverName:(defSp.name||'守卫宝可梦'), skillName:attSkills[attSkills.length-1]||'Tackle', damage:defHp, attHpPct:Math.round(attHp/attMaxHp*100), defHpPct:0, final:true });
  } else if (!attackerWins && attHp > 0) {
    defHpAtEnd = defHp;
    attHp = 0;
    rounds.push({ round: rounds.length+1, attacker:'defender', attackerName:(defSp.name||'守卫宝可梦'), attackerImg:('assets/farm/pokemon/'+defImgName+'.png'), receiverName:(attSp.name||'你的宝可梦'), skillName:defSkills[defSkills.length-1]||'Tackle', damage:attHp, attHpPct:0, defHpPct:defHpAtEnd>0?Math.round(defHpAtEnd/defMaxHp*100):0, final:true });
  }

  return { rounds, finalAttHp: Math.max(0, attHp), finalDefHp: Math.max(0, defHp) };
}

function generateWildTeam(encounter) {
  const rarityMultipliers = { N: 0.8, R: 1.0, SR: 1.3, SSR: 1.6, UR: 2.0 };
  const mul = (rarityMultipliers[encounter.rarity] || 1.0) * (encounter.variant === 'shiny' ? 1.25 : 1.0);
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1) + min);
  const hp = Math.floor(rand(40, 60) * mul);
  const atk = Math.floor(rand(25, 40) * mul);
  const def = Math.floor(rand(20, 30) * mul);
  const spd = Math.floor(rand(25, 40) * mul);
  const types = Array.isArray(encounter.types) ? encounter.types : (encounter.species ? encounter.species.split(',') : ['normal']);
  return {
    pet: null,
    spirits: [{ spirit_id: encounter.uniqueId, name: encounter.name, name_en: encounter.name_en||encounter.name, hp, atk, def, spd, rarity: encounter.rarity, variant: encounter.variant, types }],
    totalHp: hp, totalAtk: atk, totalDef: def, totalSpd: spd
  };
}


// ★ V36: 属性→技能映射
const TYPE_SKILLS = {
  normal:  ['Tackle','Quick Attack','Body Slam','Double-Edge'],
  fire:    ['Ember','Fire Spin','Flamethrower','Fire Blast'],
  water:   ['Water Gun','Bubble Beam','Surf','Hydro Pump'],
  grass:   ['Vine Whip','Razor Leaf','Leaf Blade','Solar Beam'],
  electric:['Thunder Shock','Spark','Thunderbolt','Thunder'],
  ice:     ['Powder Snow','Ice Punch','Ice Beam','Blizzard'],
  fighting:['Low Kick','Karate Chop','Brick Break','Close Combat'],
  poison:  ['Poison Sting','Acid','Sludge Bomb','Gunk Shot'],
  ground:  ['Mud Slap','Dig','Earthquake','Fissure'],
  flying:  ['Gust','Wing Attack','Air Slash','Brave Bird'],
  psychic: ['Confusion','Psybeam','Psychic','Future Sight'],
  bug:     ['String Shot','Bug Bite','X-Scissor','Megahorn'],
  rock:    ['Rock Throw','Rock Slide','Stone Edge','Rock Wrecker'],
  ghost:   ['Lick','Shadow Punch','Shadow Ball','Phantom Force'],
  dragon:  ['Dragon Breath','Dragon Claw','Dragon Pulse','Draco Meteor'],
  dark:    ['Bite','Feint Attack','Dark Pulse','Night Daze'],
  steel:   ['Metal Claw','Iron Tail','Flash Cannon','Meteor Mash'],
  fairy:   ['Fairy Wind','Draining Kiss','Moonblast','Light of Ruin'],
};

// 稀有度→技能数量
const SKILL_COUNT = { N:1, R:2, SR:3, SSR:4, UR:4 };

// 获取宝可梦技能列表
function getSkills(types, rarity) {
  const count = SKILL_COUNT[rarity] || 1;
  const pool = [];
  for (const t of (types||[])) {
    const sk = TYPE_SKILLS[t.toLowerCase()] || TYPE_SKILLS['normal'];
    for (let i=0; i<count&&i<sk.length; i++) // ★ 写死 i<sk.length
      if (pool.indexOf(sk[i]) < 0) pool.push(sk[i]);
  }
  if (pool.length === 0) pool.push('Struggle');
  return pool.slice(0, count);
}

// ★ V36: 生成GSAP战斗剧本 (完整回合数据)
function generateBattleScript(playerTeam, wildTeam, attackerWins) {
  const rounds = [];
  const playerMaxHp = Math.max(1, playerTeam.totalHp);
  const wildMaxHp = Math.max(1, wildTeam.totalHp);
  let playerHp = playerMaxHp;
  let wildHp = wildMaxHp;

  // 玩家精灵(取第一只的name/type)
  const playerSp = playerTeam.spirits?.[0] || playerTeam.pet || {};
  const playerSkills = playerSp.types ? getSkills(playerSp.types, playerSp.rarity||'N') : ['Tackle'];
  const wildSkills = (wildTeam.spirits?.[0]?.types) ? getSkills(wildTeam.spirits[0].types, wildTeam.spirits[0].rarity||'N') : ['Tackle'];

  // 双方图片名
  const playerImgName = (playerSp.name||playerSp.spirit_id||'pet').toLowerCase().replace(/[^a-z0-9-]/g,'');
  const wildImgName = (wildTeam.spirits?.[0]?.name||'wild').toLowerCase().replace(/[^a-z0-9-]/g,'');

  const totalRounds = 3 + Math.floor(Math.random() * 3); // 3-5
  for (let i = 0; i < totalRounds; i++) {
    const isPlayerTurn = i % 2 === 0;  // 玩家奇数回合, 野怪偶数回合
    let damage, skillName;

    if (isPlayerTurn) {
      skillName = playerSkills[Math.floor(Math.random() * playerSkills.length)];
      const baseDmg = Math.floor(wildHp * (0.18 + Math.random() * 0.28));
      damage = Math.min(baseDmg, wildHp);
      wildHp = Math.max(0, wildHp - damage);
    } else {
      skillName = wildSkills[Math.floor(Math.random() * wildSkills.length)];
      const baseDmg = Math.floor(playerHp * (0.14 + Math.random() * 0.22));
      damage = Math.min(baseDmg, playerHp);
      playerHp = Math.max(0, playerHp - damage);
    }

    rounds.push({
      round: i + 1,
      attacker: isPlayerTurn ? 'player' : 'wild',
      attackerName: isPlayerTurn ? (playerSp.name||'你的宝可梦') : (wildTeam.spirits?.[0]?.name||'野生宝可梦'),
      attackerImg: isPlayerTurn ? ('assets/farm/pokemon/' + playerImgName + '.png') : ('assets/farm/pokemon/' + wildImgName + '.png'),
      receiverName: isPlayerTurn ? (wildTeam.spirits?.[0]?.name||'野生宝可梦') : (playerSp.name||'你的宝可梦'),
      skillName: skillName,
      damage: damage,
      playerHpPct: Math.round(playerHp / playerMaxHp * 100),
      wildHpPct: Math.round(wildHp / wildMaxHp * 100),
    });

    if (playerHp <= 0 || wildHp <= 0) break;
  }

  // 确保赢家HP>0, 输家HP=0
  if (attackerWins && wildHp > 0) {
    wildHp = 0;
    rounds.push({ round: rounds.length+1, attacker:'player', attackerName:(playerSp.name||'你的宝可梦'), attackerImg:('assets/farm/pokemon/'+playerImgName+'.png'), receiverName:(wildTeam.spirits?.[0]?.name||'野生宝可梦'), skillName:playerSkills[playerSkills.length-1]||'Tackle', damage:wildHp, playerHpPct:Math.round(playerHp/playerMaxHp*100), wildHpPct:0, final:true });
  } else if (!attackerWins && playerHp > 0) {
    playerHp = 0;
    rounds.push({ round: rounds.length+1, attacker:'wild', attackerName:(wildTeam.spirits?.[0]?.name||'野生宝可梦'), attackerImg:('assets/farm/pokemon/'+wildImgName+'.png'), receiverName:(playerSp.name||'你的宝可梦'), skillName:wildSkills[wildSkills.length-1]||'Tackle', damage:playerHp, playerHpPct:0, wildHpPct:Math.round(wildHp/wildMaxHp*100), final:true });
  }

  return { rounds, finalPlayerHp: Math.max(0, playerHp), finalWildHp: Math.max(0, wildHp) };
}



// ────────────────────────────────────────────────────
// POST /api/farm/trade-request
// Sends an exchange request (does not execute immediately)
router.post('/trade-request', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const targetId = parseInt(req.body.targetId);
  const mySpiritId = req.body.mySpiritId;
  const theirSpiritId = req.body.theirSpiritId;
  if (!targetId || !mySpiritId || !theirSpiritId) return res.status(400).json({ error: 'Missing params' });
  if (targetId === sid) return res.status(400).json({ error: 'Cannot trade with yourself' });
  
  // V21: 从两张表查找精灵
  const mySpirit = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [sid, mySpiritId])
    || get(`SELECT * FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [sid, mySpiritId]);
  if (!mySpirit) return res.status(400).json({ error: 'You do not own this spirit' });
  const theirSpirit = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [targetId, theirSpiritId])
    || get(`SELECT * FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [targetId, theirSpiritId]);
  if (!theirSpirit) return res.status(400).json({ error: 'Target does not own this spirit' });

  const myName = mySpirit.name_cn || mySpirit.name || mySpiritId;
  const theirName = theirSpirit.name_cn || theirSpirit.name || theirSpiritId;

  // Check for existing pending request between these two for same spirits
  const existing = get(`SELECT id FROM trade_requests WHERE from_student_id=? AND to_student_id=? AND from_spirit_id=? AND to_spirit_id=? AND status='pending'`, [sid, targetId, mySpiritId, theirSpiritId]);
  if (existing) return res.status(400).json({ error: 'Already sent this request' });

  run(`INSERT INTO trade_requests (from_student_id,to_student_id,from_spirit_id,to_spirit_id,from_spirit_name,to_spirit_name) VALUES (?,?,?,?,?,?)`,
    [sid, targetId, mySpiritId, theirSpiritId, myName, theirName]);
  console.log(`[farm/trade-request] ${sid} -> ${targetId}: ${mySpiritId} for ${theirSpiritId}`);
  res.json({ ok: true, message: 'Request sent' });
});

// POST /api/farm/trade
// V21: 修复 - 正确转发到 trade-request 逻辑（之前 return router.post() 从未发送响应）
router.post('/trade', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const targetId = parseInt(req.body.targetId);
  const mySpiritId = req.body.mySpiritId;
  const theirSpiritId = req.body.theirSpiritId;
  if (!targetId || !mySpiritId || !theirSpiritId) return res.status(400).json({ error: 'Missing params' });
  if (targetId === sid) return res.status(400).json({ error: 'Cannot trade with yourself' });

  // V21: 从两张表查找精灵
  const mySpirit = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [sid, mySpiritId])
    || get(`SELECT * FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [sid, mySpiritId]);
  if (!mySpirit) return res.status(400).json({ error: 'You do not own this spirit' });
  const theirSpirit = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [targetId, theirSpiritId])
    || get(`SELECT * FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [targetId, theirSpiritId]);
  if (!theirSpirit) return res.status(400).json({ error: 'Target does not own this spirit' });

  const myName = mySpirit.name_cn || mySpirit.name || mySpiritId;
  const theirName = theirSpirit.name_cn || theirSpirit.name || theirSpiritId;

  const existing = get(`SELECT id FROM trade_requests WHERE from_student_id=? AND to_student_id=? AND from_spirit_id=? AND to_spirit_id=? AND status='pending'`, [sid, targetId, mySpiritId, theirSpiritId]);
  if (existing) return res.status(400).json({ error: 'Already sent this request' });

  run(`INSERT INTO trade_requests (from_student_id,to_student_id,from_spirit_id,to_spirit_id,from_spirit_name,to_spirit_name) VALUES (?,?,?,?,?,?)`,
    [sid, targetId, mySpiritId, theirSpiritId, myName, theirName]);
  console.log(`[farm/trade] ${sid} -> ${targetId}: ${mySpiritId} for ${theirSpiritId}`);
  res.json({ ok: true, message: 'Request sent' });
});

// GET /api/farm/trade-requests
// Lists pending trade requests (incoming for current user)
router.get('/trade-requests', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const rows = all(`SELECT tr.*, u.real_name as fromName 
    FROM trade_requests tr 
    LEFT JOIN users u ON tr.from_student_id = u.id 
    WHERE tr.to_student_id = ? AND tr.status = 'pending' 
    ORDER BY tr.created_at DESC`, [sid]);
  const mapped = (rows||[]).map(r => ({
    id: r.id, fromId: r.from_student_id, fromName: r.fromName||('Student#'+r.from_student_id),
    mySpiritName: r.to_spirit_name||r.to_spirit_id, theirSpiritName: r.from_spirit_name||r.from_spirit_id,
    mySpiritId: r.to_spirit_id, theirSpiritId: r.from_spirit_id, createdAt: r.created_at
  }));
  res.json({ ok: true, requests: mapped });
});

// POST /api/farm/trade-respond
// Accept or reject a pending trade request
router.post('/trade-respond', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const requestId = parseInt(req.body.requestId);
  const action = req.body.action; // 'accept' | 'reject'
  if (!requestId || !['accept','reject'].includes(action)) return res.status(400).json({ error: 'Invalid params' });

  const tr = get(`SELECT * FROM trade_requests WHERE id=? AND to_student_id=? AND status='pending'`, [requestId, sid]);
  if (!tr) return res.status(400).json({ error: 'Request not found or already handled' });

  if (action === 'reject') {
    run(`UPDATE trade_requests SET status='rejected', responded_at=CURRENT_TIMESTAMP WHERE id=?`, [requestId]);
    console.log(`[farm/trade-respond] ${sid} rejected request ${requestId}`);
    return res.json({ ok: true, action: 'rejected' });
  }

  // Accept: execute the swap - V21: handle both farm_spirits and captured_spirits
  let fromSpirit = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [tr.from_student_id, tr.from_spirit_id]);
  let fromTable = 'farm_spirits';
  if (!fromSpirit) { fromSpirit = get(`SELECT * FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [tr.from_student_id, tr.from_spirit_id]); fromTable = 'captured_spirits'; }
  let toSpirit = get(`SELECT * FROM farm_spirits WHERE student_id=? AND spirit_id=?`, [sid, tr.to_spirit_id]);
  let toTable = 'farm_spirits';
  if (!toSpirit) { toSpirit = get(`SELECT * FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [sid, tr.to_spirit_id]); toTable = 'captured_spirits'; }

  if (!fromSpirit) {
    run(`UPDATE trade_requests SET status='failed', responded_at=CURRENT_TIMESTAMP WHERE id=?`, [requestId]);
    return res.status(400).json({ error: 'Sender no longer owns this spirit' });
  }
  if (!toSpirit) {
    run(`UPDATE trade_requests SET status='failed', responded_at=CURRENT_TIMESTAMP WHERE id=?`, [requestId]);
    return res.status(400).json({ error: 'You no longer own this spirit' });
  }

  // V24.4: 处理 count 字段 — count>1 则减1，count=1 则删行
  const transferSpirit = (table, studentId, spiritId) => {
    // V27.1: name_en/name_cn only in captured_spirits; farm_spirits uses 'name'
    const row = get(`SELECT id, count, spirit_id, species, rarity, variant FROM ` + table + ` WHERE student_id=? AND spirit_id=?`, [studentId, spiritId]);
    let nameEn = '', nameCn = '';
    if (row) {
      const nameRow = get(`SELECT ` + (table === 'captured_spirits' ? 'name_en, name_cn' : 'name as name_en, name as name_cn') + ` FROM ` + table + ` WHERE id=?`, [row.id]);
      if (nameRow) { nameEn = nameRow.name_en || ''; nameCn = nameRow.name_cn || ''; }
    }
    if (!row) return null;
    // V27.1: Save data BEFORE deleting (count>1: decrement; count=1: delete)
    const savedData = {
      spirit_id: row.spirit_id || spiritId,
      species: row.species || '',
      name_en: nameEn,
      name_cn: nameCn,
      rarity: row.rarity || 'N',
      variant: row.variant || 'normal'
    };
    const rowCount = row.count || 1;
    if (rowCount > 1) {
      run(`UPDATE ` + table + ` SET count=count-1 WHERE id=?`, [row.id]);
    } else {
      run(`DELETE FROM ` + table + ` WHERE id=?`, [row.id]);
    }
    // V27.1: 清理另一表中可能残留的同一精灵（双表重复bug）
    const otherTable = table === 'farm_spirits' ? 'captured_spirits' : 'farm_spirits';
    const dup = get(`SELECT id, count FROM ` + otherTable + ` WHERE student_id=? AND spirit_id=?`, [studentId, spiritId]);
    if (dup) {
      if ((dup.count || 1) <= 1) run(`DELETE FROM ` + otherTable + ` WHERE id=?`, [dup.id]);
      else run(`UPDATE ` + otherTable + ` SET count=count-1 WHERE id=?`, [dup.id]);
    }
    return savedData;
  };

  try {
    const fromSpiritData = transferSpirit(fromTable, tr.from_student_id, tr.from_spirit_id);
    const toSpiritData = transferSpirit(toTable, sid, tr.to_spirit_id);
    // 交换后都写入 farm_spirits（统一格式）
    const swapNameFrom = toSpirit.name_cn || toSpirit.name || toSpirit.spirit_id;
    const swapNameTo = fromSpirit.name_cn || fromSpirit.name || fromSpirit.spirit_id;
    run(`INSERT INTO farm_spirits (student_id,spirit_id,variant,rarity,species,name,hp_base,atk_base,def_base,spd_base) VALUES (?,?,?,?,?,?,?,?,?,?)`,
       [tr.from_student_id, toSpirit.spirit_id, toSpirit.variant, toSpirit.rarity, toSpirit.species||'', swapNameFrom,
        toSpirit.hp_base||100, toSpirit.atk_base||20, toSpirit.def_base||10, toSpirit.spd_base||15]);
    run(`INSERT INTO farm_spirits (student_id,spirit_id,variant,rarity,species,name,hp_base,atk_base,def_base,spd_base) VALUES (?,?,?,?,?,?,?,?,?,?)`,
       [sid, fromSpirit.spirit_id, fromSpirit.variant, fromSpirit.rarity, fromSpirit.species||'', swapNameTo,
        fromSpirit.hp_base||100, fromSpirit.atk_base||20, fromSpirit.def_base||10, fromSpirit.spd_base||15]);
    run(`UPDATE trade_requests SET status='accepted', responded_at=CURRENT_TIMESTAMP WHERE id=?`, [requestId]);
    
    const fromName = get(`SELECT real_name FROM users WHERE id=?`, [tr.from_student_id]);
    const toName = get(`SELECT real_name FROM users WHERE id=?`, [sid]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,0,?)`, [tr.from_student_id, `${toName?.real_name||'Classmate'} accepted exchange`]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,0,?)`, [sid, `${fromName?.real_name||'Classmate'} accepted exchange`]);
    console.log(`[farm/trade-respond] ${sid} accepted request ${requestId}`);
    res.json({ ok: true, action: 'accepted' });
  } catch(e) { return res.status(500).json({ error: e.message }); }
});


// ════════════════════════════════════════════════════════════════
//  种子商店数据
// ════════════════════════════════════════════════════════════════
const SEEDS_DATA = [
  { id:'seed_fire_001',  name:'火苗种子',   type:'fire',  tier:1, cost:5,   maturation_hours:4,    yield_base:8,   exp_reward:10, icon:'🔥', rarity:'common' },
  { id:'seed_fire_002',  name:'火焰种子',   type:'fire',  tier:2, cost:12,  maturation_hours:8,    yield_base:20,  exp_reward:22, icon:'🎆', rarity:'uncommon' },
  { id:'seed_fire_003',  name:'熔岩种子',   type:'fire',  tier:3, cost:25,  maturation_hours:12,   yield_base:45,  exp_reward:38, icon:'🌋', rarity:'rare' },
  { id:'seed_fire_004',  name:'太阳种子',   type:'fire',  tier:4, cost:60,  maturation_hours:24,   yield_base:120, exp_reward:65, icon:'☀️', rarity:'epic' },
  { id:'seed_water_001', name:'水珠种子',   type:'water', tier:1, cost:5,   maturation_hours:4,    yield_base:10,  exp_reward:10, icon:'💧', rarity:'common' },
  { id:'seed_water_002', name:'波浪种子',   type:'water', tier:2, cost:12,  maturation_hours:8,    yield_base:24,  exp_reward:22, icon:'🌊', rarity:'uncommon' },
  { id:'seed_water_003', name:'海洋种子',   type:'water', tier:3, cost:25,  maturation_hours:12,   yield_base:50,  exp_reward:38, icon:'🌊', rarity:'rare' },
  { id:'seed_water_004', name:'海王种子',   type:'water', tier:4, cost:60,  maturation_hours:24,   yield_base:140, exp_reward:65, icon:'🔱', rarity:'epic' },
  { id:'seed_earth_001', name:'泥土种子',   type:'earth', tier:1, cost:5,   maturation_hours:4,    yield_base:9,   exp_reward:10, icon:'🟤', rarity:'common' },
  { id:'seed_earth_002', name:'岩石种子',   type:'earth', tier:2, cost:12,  maturation_hours:8,    yield_base:22,  exp_reward:22, icon:'🪨', rarity:'uncommon' },
  { id:'seed_earth_003', name:'大地种子',   type:'earth', tier:3, cost:25,  maturation_hours:12,   yield_base:48,  exp_reward:38, icon:'🌍', rarity:'rare' },
  { id:'seed_earth_004', name:'地震种子',   type:'earth', tier:4, cost:60,  maturation_hours:24,   yield_base:130, exp_reward:65, icon:'💥', rarity:'epic' },
  { id:'seed_wind_001',  name:'微风种子',   type:'wind',  tier:1, cost:5,   maturation_hours:3.2,  yield_base:7,   exp_reward:10, icon:'🍃', rarity:'common' },
  { id:'seed_wind_002',  name:'狂风种子',   type:'wind',  tier:2, cost:12,  maturation_hours:6.4,  yield_base:16,  exp_reward:22, icon:'🌪️', rarity:'uncommon' },
  { id:'seed_wind_003',  name:'龙卷种子',   type:'wind',  tier:3, cost:25,  maturation_hours:9.6,  yield_base:35,  exp_reward:38, icon:'🌪️', rarity:'rare' },
  { id:'seed_wind_004',  name:'飓风种子',   type:'wind',  tier:4, cost:60,  maturation_hours:19.2, yield_base:90,  exp_reward:65, icon:'🌀', rarity:'epic' },
  { id:'seed_light_001', name:'星光种子',   type:'light', tier:1, cost:8,   maturation_hours:4,    yield_base:12,  exp_reward:15, icon:'⭐', rarity:'rare' },
  { id:'seed_light_002', name:'月光种子',   type:'light', tier:2, cost:18,  maturation_hours:8,    yield_base:30,  exp_reward:30, icon:'🌙', rarity:'epic' },
  { id:'seed_light_003', name:'日光种子',   type:'light', tier:3, cost:40,  maturation_hours:12,   yield_base:70,  exp_reward:50, icon:'☀️', rarity:'legendary' },
  { id:'seed_light_004', name:'宇宙种子',   type:'light', tier:4, cost:100, maturation_hours:24,   yield_base:200, exp_reward:100,icon:'🌌', rarity:'legendary' },
];
const LEVEL_UNLOCK = { 1:1, 2:3, 3:6, 4:10 };

// ════════════════════════════════════════════════════════════════
//  道具数据（化肥 / 破坏 / 护符）
// type: fertilizer(化肥) | pest(虫害) | weed(杂草) | charm(永久护符)
// permanent: true → 写入 farm_stats 永久生效
// target: self(自用) | other(可对他人使用)
// effect_value: 正数=加成, 负数=减益（百分比）
// ════════════════════════════════════════════════════════════════
const FARM_ITEMS_DATA = [
  // 化肥（种植时消耗，加速成熟）
  { id:'fert_basic',   name:'普通化肥',   type:'fertilizer', cost:8,   icon:'💩', desc:'成熟时间 -20%',   effect_value:0.20, duration_hours:0,  target:'self',   rarity:'common' },
  { id:'fert_advanced',name:'高级化肥',   type:'fertilizer', cost:20,  icon:'🧪', desc:'成熟时间 -40%',   effect_value:0.40, duration_hours:0,  target:'self',   rarity:'uncommon' },
  { id:'fert_super',   name:'超级化肥',   type:'fertilizer', cost:50,  icon:'⚗️',  desc:'成熟时间 -60%',   effect_value:0.60, duration_hours:0,  target:'self',   rarity:'rare' },
  // 破坏道具（对同学地块使用）
  { id:'pest_bug',     name:'小虫子',     type:'pest',       cost:10,  icon:'🐛', desc:'该格产量 -20%',   effect_value:0.20, duration_hours:12, target:'other',  rarity:'common' },
  { id:'pest_worm',    name:'大青虫',     type:'pest',       cost:25,  icon:'🦗', desc:'该格产量 -40%',   effect_value:0.40, duration_hours:24, target:'other',  rarity:'uncommon' },
  { id:'weed_grass',   name:'杂草种子',   type:'weed',       cost:8,   icon:'🌿', desc:'成熟时间 +50%',   effect_value:0.50, duration_hours:8,  target:'other',  rarity:'common' },
  { id:'weed_thistle', name:'蓟草',       type:'weed',       cost:20,  icon:'🌾', desc:'成熟时间 +100%',  effect_value:1.00, duration_hours:24, target:'other',  rarity:'uncommon' },
  // 护符（购买后永久生效）
  { id:'charm_shiny',  name:'闪符',       type:'charm',      cost:200, icon:'✨', desc:'异色出现率 +20%', effect_value:0.20, duration_hours:0,  target:'self',   rarity:'epic',      permanent:true },
  { id:'charm_lucky',  name:'幸运符',     type:'charm',      cost:150, icon:'🍀', desc:'收获金币 +15%',   effect_value:0.15, duration_hours:0,  target:'self',   rarity:'rare',      permanent:true },
  { id:'charm_speed',  name:'催熟符',     type:'charm',      cost:80,  icon:'⏳', desc:'常驻 -10% 成熟时间',effect_value:0.10, duration_hours:0, target:'self',   rarity:'uncommon', permanent:true },
  { id:'charm_legend', name:'传说护符',   type:'charm',      cost:500, icon:'👑', desc:'全部加成 +10%',   effect_value:0.10, duration_hours:0, target:'self',   rarity:'legendary', permanent:true },
];
function findItem(id) { return FARM_ITEMS_DATA.find(i => i.id === id); }

// ── 通用加成计算 ──────────────────────────────────────
function calcAttrBonus(plantType) {
  if (plantType === 'light') return 1.3;
  return 1.0;
}

// 最终收获量：含虫害减益 + 幸运护符 + 传说护符
function calcFinalReward(baseReward, sid, pestPenalty) {
  let mult = 1 - Math.min(pestPenalty, 0.9);
  try {
    const sr = get(`SELECT lucky_charm, shiny_charm FROM farm_stats WHERE student_id=?`, [sid]);
    if (sr) {
      if (sr.lucky_charm) mult *= (1 + sr.lucky_charm);     // 幸运符
      if (sr.shiny_charm)  mult *= (1 + sr.shiny_charm * 0.5); // 传说护符
    }
  } catch(e) {}
  return Math.max(1, Math.round(baseReward * mult));
}

// 闪符异色判定
function checkShinyRoll(sid) {
  try {
    const sr = get(`SELECT shiny_charm FROM farm_stats WHERE student_id=?`, [sid]);
    if (sr?.shiny_charm) {
      const rate = Math.min(sr.shiny_charm * 0.20, 0.9);
      return Math.random() < rate;
    }
  } catch(e) {}
  return false;
}

// ════════════════════════════════════════════════════════════════
//  GET /api/farm/seeds
// ════════════════════════════════════════════════════════════════
router.get('/seeds', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { type, tier } = req.query;
  let seeds = SEEDS_DATA;
  if (type) seeds = seeds.filter(s => s.type === type);
  if (tier) seeds = seeds.filter(s => s.tier === parseInt(tier));
  let playerLevel = 1;
  try { const pr = get(`SELECT level FROM pets WHERE student_id=?`, [sid]); if (pr) playerLevel = pr.level||1; } catch(e) {}
  const unlockedTiers = Object.entries(LEVEL_UNLOCK).filter(([,lvl]) => playerLevel>=lvl).map(([t]) => parseInt(t));
  const inv = all(`SELECT seed_id, quantity FROM farm_seed_inventory WHERE student_id=?`, [sid]);
  const owned = {}; inv.forEach(r => { owned[r.seed_id] = r.quantity||0; });
  res.json({ ok: true, seeds, player_level: playerLevel, unlocked: unlockedTiers, owned });
});

// ════════════════════════════════════════════════════════════════
//  GET /api/farm/items — 道具列表 + 玩家背包 + 护符状态
// ════════════════════════════════════════════════════════════════
router.get('/items', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  let charms = {};
  try {
    const sr = get(`SELECT shiny_charm, lucky_charm, speed_charm FROM farm_stats WHERE student_id=?`, [sid]);
    if (sr) charms = { shiny: sr.shiny_charm||0, lucky: sr.lucky_charm||0, speed: sr.speed_charm||0 };
  } catch(e) {}
  const inv = all(`SELECT item_id, quantity FROM farm_player_items WHERE student_id=? AND quantity>0`, [sid]);
  const owned = {}; inv.forEach(r => { owned[r.item_id] = r.quantity||0; });
  res.json({ ok: true, items: FARM_ITEMS_DATA, owned, charms });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/buy-seed
// ════════════════════════════════════════════════════════════════
router.post('/buy-seed', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const seedId = req.body.seedId;
  const quantity = Math.max(1, parseInt(req.body.quantity)||1);
  if (!seedId) return res.status(400).json({ error: '缺少 seedId' });
  const seed = SEEDS_DATA.find(s => s.id === seedId);
  if (!seed) return res.status(404).json({ error: '种子不存在' });
  const minLvl = LEVEL_UNLOCK[seed.tier]||1;
  let playerLevel = 1;
  try { const pr = get(`SELECT level FROM pets WHERE student_id=?`, [sid]); if (pr) playerLevel = pr.level||1; } catch(e) {}
  let coins = 0;
  const sr = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  if (sr) coins = sr.coins||0;
  if (playerLevel < minLvl) return res.status(403).json({ error: `需要宠物等级 ${minLvl}（当前 ${playerLevel}）` });
  const totalCost = seed.cost * quantity;
  if (coins < totalCost) return res.status(400).json({ error: `金币不足，需要 ${totalCost}（持有 ${coins}）` });
  run(`UPDATE farm_stats SET coins=coins-? WHERE student_id=?`, [totalCost, sid]);
  run(`INSERT INTO farm_seed_inventory (student_id,seed_id,quantity) VALUES (?,?,?) ON CONFLICT(student_id,seed_id) DO UPDATE SET quantity=quantity+?`, [sid, seedId, quantity, quantity]);
  const sr2 = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  const inv2 = all(`SELECT seed_id, quantity FROM farm_seed_inventory WHERE student_id=?`, [sid]);
  const owned = {}; inv2.forEach(r => { owned[r.seed_id] = r.quantity||0; });
  console.log(`[farm/buy-seed] userId=${sid} bought ${quantity}x ${seedId}, cost=${totalCost}`);
  res.json({ ok: true, newCoins: sr2?.coins||0, owned });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/buy-item
//  购买道具（化肥 / 破坏道具 / 护符）
// ════════════════════════════════════════════════════════════════
router.post('/buy-item', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { itemId, quantity } = req.body;
  const qty = Math.max(1, parseInt(quantity)||1);
  if (!itemId) return res.status(400).json({ error: '缺少 itemId' });
  const item = findItem(itemId);
  if (!item) return res.status(404).json({ error: '道具不存在' });
  const totalCost = item.cost * qty;
  const sr = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  if ((sr?.coins||0) < totalCost) return res.status(400).json({ error: `金币不足，需要 ${totalCost}（持有 ${sr?.coins||0}）` });
  run(`UPDATE farm_stats SET coins=coins-? WHERE student_id=?`, [totalCost, sid]);
  // 护符：永久生效
  if (item.permanent) {
    let field, valueKey;
    if (item.id==='charm_shiny'||item.id==='charm_legend') { field='shiny_charm'; valueKey='shiny'; }
    else if (item.id==='charm_speed') { field='speed_charm'; valueKey='speed'; }
    else { field='lucky_charm'; valueKey='lucky'; }
    run(`UPDATE farm_stats SET ${field}=${field}+${item.effect_value} WHERE student_id=?`, [sid]);
    const sr2 = get(`SELECT coins, shiny_charm, lucky_charm, speed_charm FROM farm_stats WHERE student_id=?`, [sid]);
    console.log(`[farm/buy-item] permanent ${itemId}, field=${field}`);
    return res.json({ ok: true, newCoins: sr2?.coins||0, [valueKey+'Charm']: sr2?.[field]||0 });
  }
  // 消耗品：写入背包
  run(`INSERT INTO farm_player_items (student_id,item_id,quantity) VALUES (?,?,?) ON CONFLICT(student_id,item_id) DO UPDATE SET quantity=quantity+?`, [sid, itemId, qty, qty]);
  const sr2 = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  const finit = get(`SELECT quantity FROM farm_player_items WHERE student_id=? AND item_id=?`, [sid, itemId]);
  console.log(`[farm/buy-item] ${qty}x ${itemId}`);
  res.json({ ok: true, newCoins: sr2?.coins||0, owned: { [itemId]: finit?.quantity||qty } });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/plant
//  种植（支持化肥参数 fertilizerId）
// ════════════════════════════════════════════════════════════════
router.post('/plant', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { seedId, plotIndex, fertilizerId } = req.body;
  const idx = parseInt(plotIndex);

  if (!seedId || isNaN(idx)) return res.status(400).json({ error: '缺少 seedId 或 plotIndex' });
  if (idx<0 || idx>63) return res.status(400).json({ error: 'plotIndex 超出范围（0-63）' });

  // 土地解锁检查：基于宠物等级
  let petLevel = 1;
  try { const pr = get(`SELECT level FROM pets WHERE student_id=?`, [sid]); if (pr) petLevel = pr.level||1; } catch(e) {}
  let maxPlots = 9;
  if (petLevel >= 15) maxPlots = 64;
  else if (petLevel >= 10) maxPlots = 49;
  else if (petLevel >= 7) maxPlots = 36;
  else if (petLevel >= 5) maxPlots = 25;
  else if (petLevel >= 3) maxPlots = 16;
  if (idx >= maxPlots) return res.status(403).json({ error: `地块未解锁！宠物等级 ${petLevel}，已解锁 ${maxPlots} 格` });

  const seed = SEEDS_DATA.find(s => s.id === seedId);
  if (!seed) return res.status(404).json({ error: '种子不存在' });

  const inv = get(`SELECT quantity FROM farm_seed_inventory WHERE student_id=? AND seed_id=?`, [sid, seedId]);
  if (!inv || (inv.quantity||0)<1) return res.status(400).json({ error: '种子库存不足' });

  // 化肥处理（可选）
  let fertIcon = '';
  let timeReduction = 0;
  if (fertilizerId) {
    const fert = findItem(fertilizerId);
    if (!fert || fert.type!=='fertilizer') return res.status(400).json({ error: '无效的化肥' });
    const finit = get(`SELECT quantity FROM farm_player_items WHERE student_id=? AND item_id=?`, [sid, fertilizerId]);
    if (!finit || finit.quantity<1) return res.status(400).json({ error: '化肥不足' });
    run(`UPDATE farm_player_items SET quantity=quantity-1 WHERE student_id=? AND item_id=?`, [sid, fertilizerId]);
    run(`DELETE FROM farm_player_items WHERE student_id=? AND item_id=? AND quantity<=0`, [sid, fertilizerId]);
    run(`UPDATE farm_stats SET fertilize_count=fertilize_count+1 WHERE student_id=?`, [sid]);
    fertIcon = fert.icon;
    timeReduction = fert.effect_value;
    console.log(`[farm/plant] fertilizer ${fert.name} (-${timeReduction*100}% time)`);
  }

  // 常驻催熟符加成（speed_charm 复用 lucky_charm 字段）
  try {
    const sr = get(`SELECT speed_charm, lucky_charm FROM farm_stats WHERE student_id=?`, [sid]);
    if (sr?.speed_charm) timeReduction += sr.speed_charm;
  } catch(e) {}
  timeReduction = Math.min(timeReduction, 0.9);

  let plots = Array(64).fill(null);
  const pr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [sid]);
  if (pr && pr.plot_data) { try { plots = JSON.parse(pr.plot_data); } catch(e) {} }
  if (plots[idx] && plots[idx]!==null) return res.status(400).json({ error: `格子 ${idx} 已有作物` });

  // 扣除1颗种子
  run(`UPDATE farm_seed_inventory SET quantity=quantity-1 WHERE student_id=? AND seed_id=?`, [sid, seedId]);
  const del = get(`SELECT quantity FROM farm_seed_inventory WHERE student_id=? AND seed_id=?`, [sid, seedId]);
  if (del && del.quantity===0) run(`DELETE FROM farm_seed_inventory WHERE student_id=? AND seed_id=?`, [sid, seedId]);

  const now = Date.now();
  const baseHours = seed.maturation_hours;
  const finalHours = baseHours * (1 - timeReduction);
  const maturationMs = Math.round(finalHours * 3600000);

  const plotData = {
    plant: seed.name, seedId: seed.id, type: seed.type,
    stage: 'planting', plantTime: now, maturationMs,
    baseMaturationMs: Math.round(seed.maturation_hours * 3600000), // 原始总成熟时间，化肥叠加用
    matureAt: now + maturationMs,
    icon: seed.icon, rarity: seed.rarity,
    yield_base: seed.yield_base, exp_reward: seed.exp_reward,
    reward: seed.yield_base,
    fertilizer: fertIcon || null,
  };
  plots[idx] = plotData;

  try {
    run(`INSERT OR REPLACE INTO farm_plots (student_id,plot_data,updated_at) VALUES (?,?,datetime('now'))`, [sid, JSON.stringify(plots)]);
  } catch(e) { return res.status(500).json({ error: e.message }); }

  console.log(`[farm/plant] ${sid} planted ${seed.name} at ${idx} (fert=${fertIcon||'none'}, ${baseHours}h→${finalHours.toFixed(2)}h)`);
  res.json({ ok: true, plot: plotData });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/water
//  浇水（15%时间缩减，同步后端数据库）
// ════════════════════════════════════════════════════════════════
router.post('/water', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const idx = parseInt(req.body.plotIndex);
  if (isNaN(idx)||idx<0||idx>63) return res.status(400).json({ error: 'plotIndex 超出范围（0-63）' });

  let plots = Array(64).fill(null);
  const pr = get('SELECT plot_data FROM farm_plots WHERE student_id=?', [sid]);
  if (pr && pr.plot_data) { try { plots = JSON.parse(pr.plot_data); } catch(e) {} }

  const plot = plots[idx];
  if (!plot) return res.status(400).json({ error: '该格子为空' });
  if (plot.stage === 'grown') return res.status(400).json({ error: '已成熟，无需浇水' });
  // 每日浇水限制：检查 wateredDate 是否为今天
  const today = new Date().toISOString().slice(0, 10);
  if (plot.wateredDate === today) return res.status(400).json({ error: '该地块今日已浇过水，明天再来吧～' });

  const maturationMsLocal = plot.maturationMs || 4 * 3600000;
  const reduceMs = Math.round(maturationMsLocal * 0.15);
  plot.matureAt = (plot.matureAt || (plot.plantTime + maturationMsLocal)) - reduceMs;
  plot.watered = true;
  plot.wateredDate = today;
  plot.waterReduceMs = reduceMs;

  try {
    run('INSERT OR REPLACE INTO farm_plots (student_id,plot_data,updated_at) VALUES (?,?,datetime(\'now\'))', [sid, JSON.stringify(plots)]);
  } catch(e) { return res.status(500).json({ error: e.message }); }

  console.log('[farm/water] student', sid, 'watered plot', idx, '(-' + reduceMs + 'ms)');
  res.json({ ok: true, matureAt: plot.matureAt, plotIndex: idx, watered: true });
});

// ════════════════════════════════════════════════════════════════
//  GET /api/farm/check-maturation
//  含杂草效果计算
// ════════════════════════════════════════════════════════════════
router.get('/check-maturation', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;

  let plots = Array(64).fill(null);
  const pr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [sid]);
  if (pr && pr.plot_data) { try { plots = JSON.parse(pr.plot_data); } catch(e) {} }

  // 读取杂草效果
  const weedEffects = {};
  try {
    const weffs = all(`SELECT plot_index, value FROM farm_plot_effects
       WHERE student_id=? AND effect_type='weed' AND (expires_at IS NULL OR expires_at > datetime('now'))`, [sid]);
    weffs.forEach(e => { weedEffects[e.plot_index] = e.value||0; });
  } catch(e) {}

  const now = Date.now();
  let updated = 0;

  for (let i=0; i<plots.length; i++) {
    const p = plots[i];
    if (!p || p.stage==='grown') continue;
    let elapsed = now - (p.plantTime||0);
    let matMs = p.maturationMs || p.maturityMs || 0;
    // 杂草延长成熟时间
    if (weedEffects[i]) matMs = Math.round(matMs * (1 + weedEffects[i]));
    if (elapsed >= matMs) {
      p.stage = 'grown';
      p.reward = Math.round((p.yield_base||0) * calcAttrBonus(p.type));
      updated++;
    } else if (elapsed >= matMs * 0.5) {
      p.stage = 'growing';
    }
  }

  if (updated>0) {
    try { run(`INSERT OR REPLACE INTO farm_plots (student_id,plot_data,updated_at) VALUES (?,?,datetime('now'))`, [sid, JSON.stringify(plots)]); }
    catch(e) { return res.status(500).json({ error: e.message }); }
  }
  try { run(`DELETE FROM farm_plot_effects WHERE expires_at < datetime('now')`); } catch(e) {}
  res.json({ ok: true, updated, plots });
});


// ═══════ 阶段重算：基于时间重新计算所有地块的生长阶段（含杂草影响）═══════
function recalcPlotStages(plots, studentId) {
  const now = Date.now();
  const weedEffects = {};
  try {
    const weffs = all(`SELECT plot_index, value FROM farm_plot_effects
       WHERE student_id=? AND effect_type='weed' AND (expires_at IS NULL OR expires_at > datetime('now'))`, [studentId]);
    weffs.forEach(e => { weedEffects[e.plot_index] = e.value||0; });
  } catch(e) {}
  let updated = 0;
  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    if (!p || p.stage === 'grown') continue;
    // V24.3: 双重判断 — matureAt优先(施肥后仍准确)，maturationMs兜底
    let isMature = false;
    if (p.matureAt && now >= p.matureAt) {
      isMature = true;
    } else {
      let matMs = p.maturationMs || p.maturityMs || 0;
      if (p.watered && p.waterReduceMs) matMs = Math.max(0, matMs - p.waterReduceMs);
      if (weedEffects[i]) matMs = Math.round(matMs * (1 + weedEffects[i]));
      const elapsed = now - (p.plantTime || 0);
      if (elapsed >= matMs) isMature = true;
    }
    if (isMature) {
      p.stage = 'grown';
      p.reward = Math.round((p.yield_base || 0) * calcAttrBonus(p.type || ''));
      updated++;
    }
  }
  if (updated > 0) {
    try {
      run(`INSERT OR REPLACE INTO farm_plots (student_id,plot_data,updated_at) VALUES (?,?,datetime('now'))`,
          [studentId, JSON.stringify(plots)]);
    } catch(e) {}
  }
  return { plots, updated };
}
// ════════════════════════════════════════════════════════════════
//  POST /api/farm/harvest
//  含虫害减益 + 幸运护符加成 + 闪符
// ════════════════════════════════════════════════════════════════
router.post('/harvest', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const idx = parseInt(req.body.plotIndex);
  if (isNaN(idx)||idx<0||idx>63) return res.status(400).json({ error: 'plotIndex 超出范围（0-63）' });

  let plots = Array(64).fill(null);
  const pr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [sid]);
  if (pr && pr.plot_data) { try { plots = JSON.parse(pr.plot_data); } catch(e) {} }

  const plot = plots[idx];
  if (!plot) return res.status(400).json({ error: `格子 ${idx} 为空` });

  // V24.3: 成熟度检查 — matureAt优先，maturationMs兜底
  const now = Date.now();
  if (plot.stage !== 'grown') {
    let isMature = (plot.matureAt && now >= plot.matureAt);
    if (!isMature) {
      const weedEffects = {};
      try {
        const weffs = all(`SELECT plot_index, value FROM farm_plot_effects WHERE student_id=? AND effect_type='weed' AND (expires_at IS NULL OR expires_at > datetime('now'))`, [sid]);
        weffs.forEach(e => { weedEffects[e.plot_index] = e.value||0; });
      } catch(e) {}
      let matMs = plot.maturationMs || plot.maturityMs || 0;
      if (plot.watered && plot.waterReduceMs) matMs = Math.max(0, matMs - plot.waterReduceMs);
      if (weedEffects[idx]) matMs = Math.round(matMs * (1 + weedEffects[idx]));
      const elapsed = now - (plot.plantTime||0);
      if (elapsed >= matMs) isMature = true;
    }
    if (isMature) {
      plot.stage = 'grown';
      plot.reward = Math.round((plot.yield_base||0) * calcAttrBonus(plot.type));
    }
  }

  if (plot.stage !== 'grown') return res.status(400).json({ error: '作物未成熟，还需等待' });

  // 虫害减益（虫子只生效一次）
  let pestPenalty = 0;
  try {
    const pe = get(`SELECT value FROM farm_plot_effects WHERE student_id=? AND plot_index=? AND effect_type='pest'`, [sid, idx]);
    if (pe) pestPenalty = pe.value||0;
    run(`DELETE FROM farm_plot_effects WHERE student_id=? AND plot_index=? AND effect_type='pest'`, [sid, idx]);
  } catch(e) {}

  const baseReward = plot.reward||0;
  const reward = calcFinalReward(baseReward, sid, pestPenalty);
  // 暗雷遇宠系统：收种子时概率触发
  let encounter = null;
  if (Math.random() < 0.20) { // 20% 基础遇宠概率
    try {
      const raw = rollWildEncounter(sid);
      if (raw && raw.pokemonId && raw.name && raw.image) {
        encounter = raw;
      } else {
        console.warn('[farm/harvest] rollWildEncounter 返回数据不完整，pokemonId=' + (raw?.pokemonId) + ' name=' + (raw?.name) + ' image=' + (raw?.image));
      }
    } catch(e) {
      console.error('[farm/harvest] rollWildEncounter 异常:', e.message);
    }
  }

  plots[idx] = null;

  try {
    run(`INSERT OR REPLACE INTO farm_plots (student_id,plot_data,updated_at) VALUES (?,?,datetime('now'))`, [sid, JSON.stringify(plots)]);
    run(`UPDATE farm_stats SET coins=coins+?, total_earned=total_earned+?, total_harvested=total_harvested+1, updated_at=datetime('now') WHERE student_id=?`, [reward, reward, sid]);
    run(`UPDATE users SET exp=exp+? WHERE id=?`, [plot.exp_reward||0, sid]);
    if ((plot.exp_reward||0) > 0) {
      run(`INSERT INTO exp_logs (user_id, exp_change, source, source_id, description) VALUES (?,?,?,?,?)`,
        [sid, plot.exp_reward, 'harvest', idx, '收获作物，获得' + (plot.exp_reward||0) + '经验']);
    }
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,?,?)`, [sid, reward, `收获 ${plot.plant}（+${reward}金币）`]);
  } catch(e) { return res.status(500).json({ error: e.message }); }

  const sr = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  console.log(`[farm/harvest] ${sid} plot=${idx} reward=${reward} pest=${-(pestPenalty*100).toFixed(0)}% encounter=${!!encounter}`);
  res.json({ ok: true, reward, coins: sr?.coins||0, encounter });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/apply-fertilizer
//  对已种植地块施用化肥（加速成熟）
// ════════════════════════════════════════════════════════════════
router.post('/apply-fertilizer', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { plotIndex, fertilizerId } = req.body;
  const idx = parseInt(plotIndex);
  if (!fertilizerId) return res.status(400).json({ error: '缺少 fertilizerId' });
  if (isNaN(idx)||idx<0||idx>63) return res.status(400).json({ error: 'plotIndex 超出范围（0-63）' });
  const fert = findItem(fertilizerId);
  if (!fert) return res.status(404).json({ error: '化肥不存在' });
  if (fert.type !== 'fertilizer') return res.status(400).json({ error: '该道具不是化肥' });

  // 检查库存
  const finit = get(`SELECT quantity FROM farm_player_items WHERE student_id=? AND item_id=?`, [sid, fertilizerId]);
  if (!finit || finit.quantity < 1) return res.status(400).json({ error: `没有 ${fert.name}` });

  // 读取地块数据
  const rp = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [sid]);
  if (!rp || !rp.plot_data) return res.status(404).json({ error: '农场不存在' });
  let plots;
  try { plots = JSON.parse(rp.plot_data); } catch(e) { return res.status(500).json({ error: '数据错误' }); }
  const plot = plots[idx];
  if (!plot) return res.status(400).json({ error: '该格子没有植物' });
  if (plot.stage === 'grown') return res.status(400).json({ error: '植物已成熟，无需施肥' });

  // 计算基础成熟时间并应用加速（化肥固定%基础时间，非剩余时间）
  const now = Date.now();
  const matureAt = plot.matureAt || (plot.plantTime + (plot.baseMaturationMs || plot.maturationMs || plot.maturityMs || 14400000));
  const baseMaturation = plot.baseMaturationMs || plot.maturationMs || plot.maturityMs || (matureAt - (plot.plantTime || 0)) || 14400000;
  const reduction = Math.floor(baseMaturation * fert.effect_value);
  const newMatureAt = Math.max(now + 1000, matureAt - reduction);
  const newRemaining = Math.max(1000, newMatureAt - now);

  // 更新地块数据
  plot.matureAt = newMatureAt;
  plot.maturationMs = newRemaining;
  plot.fertilized = true;
  plots[idx] = plot;
  try { run(`UPDATE farm_plots SET plot_data=? WHERE student_id=?`, [JSON.stringify(plots), sid]); } catch(e) { return res.status(500).json({ error: e.message }); }

  // 消耗化肥
  run(`UPDATE farm_player_items SET quantity=quantity-1 WHERE student_id=? AND item_id=?`, [sid, fertilizerId]);
  run(`DELETE FROM farm_player_items WHERE student_id=? AND item_id=? AND quantity<=0`, [sid, fertilizerId]);

  console.log(`[farm/apply-fertilizer] ${sid} used ${fert.name} on plot ${idx}, reduced ${(reduction/1000).toFixed(0)}s`);

  res.json({
    ok: true,
    fertilizer: fert.name,
    plot: plot,
    reduction: reduction,
    newMaturationMs: newRemaining,
    newMatureAt: newMatureAt
  });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/apply-effect
//  对同学地块使用破坏道具（虫害/杂草）
// ════════════════════════════════════════════════════════════════
router.post('/apply-effect', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { itemId, targetStudentId, plotIndex } = req.body;
  const idx = parseInt(plotIndex);
  if (!itemId) return res.status(400).json({ error: '缺少 itemId' });
  if (isNaN(idx)||idx<0||idx>63) return res.status(400).json({ error: 'plotIndex 超出范围（0-63）' });
  const item = findItem(itemId);
  if (!item) return res.status(404).json({ error: '道具不存在' });
  if (item.target !== 'other' && item.type !== 'fertilizer') return res.status(400).json({ error: '该道具不能对他人使用' });
  const targetId = parseInt(targetStudentId);
  if (!targetId || targetId===sid) return res.status(400).json({ error: '目标无效' });
  const tpr = get(`SELECT plot_data FROM farm_plots WHERE student_id=?`, [targetId]);
  if (!tpr || !tpr.plot_data) return res.status(404).json({ error: '目标农场不存在' });
  let tplots;
  try { tplots = JSON.parse(tpr.plot_data); } catch(e) { return res.status(500).json({ error: '数据错误' }); }
  if (!tplots[idx]) return res.status(400).json({ error: '目标格子为空' });
  const finit = get(`SELECT quantity FROM farm_player_items WHERE student_id=? AND item_id=?`, [sid, itemId]);
  if (!finit || finit.quantity<1) return res.status(400).json({ error: `没有 ${item.name}` });
  run(`UPDATE farm_player_items SET quantity=quantity-1 WHERE student_id=? AND item_id=?`, [sid, itemId]);
  run(`DELETE FROM farm_player_items WHERE student_id=? AND item_id=? AND quantity<=0`, [sid, itemId]);
  let expiresAt = null;
  if (item.duration_hours>0) {
    expiresAt = new Date(Date.now() + item.duration_hours*3600000).toISOString().replace('T',' ').slice(0,19);
  }
  // 化肥效果：直接减少目标地块的种植时间（加速成熟）
  if (item.type === 'fertilizer') {
    const oldPlantTime = new Date(tplots[idx].plant_time || tplots[idx].plantTime);
    const elapsed = Date.now() - oldPlantTime.getTime();
    const speedUp = elapsed * item.effect_value; // 反向加速
    const newPlantTime = new Date(oldPlantTime.getTime() - speedUp);
    tplots[idx].plant_time = newPlantTime.toISOString();
    run(`UPDATE farm_plots SET plot_data=? WHERE student_id=?`, [JSON.stringify(tplots), targetId]);
    run(`UPDATE farm_player_items SET quantity=quantity-1 WHERE student_id=? AND item_id=?`, [sid, itemId]);
    run(`DELETE FROM farm_player_items WHERE student_id=? AND item_id=? AND quantity<=0`, [sid, itemId]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,0,?)`, [sid, `帮助${targetName?.real_name||'同学'}的格子${idx}施肥(${item.name})`]);
    console.log(`[farm/apply-effect] ${sid} helped fertilize ${targetName?.real_name} plot ${idx}`);
    return res.json({ ok: true, effect: 'fertilizer', value: item.effect_value, message: `已帮同学施肥，加速成熟 ${Math.round(item.effect_value*100)}%` });
  }
  try {
    run(`INSERT INTO farm_plot_effects (student_id,plot_index,effect_type,value,applied_by,expires_at) VALUES (?,?,?,?,?,?)`,
       [targetId, idx, item.type, item.effect_value, sid, expiresAt]);
  } catch(e) { return res.status(500).json({ error: e.message }); }
  const targetName = get(`SELECT real_name FROM users WHERE id=?`, [targetId]);
  run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,0,?)`, [sid, `对${targetName?.real_name||'同学'}的格子${idx}使用了${item.name}`]);
  console.log(`[farm/apply-effect] ${sid} used ${item.name}(${item.type}) on ${targetName?.real_name} plot ${idx}`);
  res.json({ ok: true, effect: item.type, value: item.effect_value });
});

// ════════════════════════════════════════════════════════════════
//  GET /api/farm/my-effects
//  查看自己地块上的所有破坏效果
// ════════════════════════════════════════════════════════════════
router.get('/my-effects', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const effects = all(`SELECT plot_index,effect_type,value,applied_by,expires_at,created_at
       FROM farm_plot_effects WHERE student_id=? AND (expires_at IS NULL OR expires_at > datetime('now')) ORDER BY created_at DESC`, [sid]);
  const enriched = effects.map(e => {
    const applier = get(`SELECT real_name FROM users WHERE id=?`, [e.applied_by]);
    const item = FARM_ITEMS_DATA.find(i => i.type===e.effect_type);
    return { plotIndex:e.plot_index, effectType:e.effect_type, value:e.value,
             icon: item?item.icon:'❓', name: item?item.name:e.effect_type, desc: item?item.desc:'',
             appliedBy: applier?.real_name||'未知', expiresAt: e.expires_at };
  });
  res.json({ ok: true, effects: enriched });
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/exchange
// ════════════════════════════════════════════════════════════════
const EXCHANGE_RATE = 20;
router.post('/exchange', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { direction, amount } = req.body;
  if (!direction || !['d2c','c2d'].includes(direction)) return res.status(400).json({ error: 'direction 必须是 d2c 或 c2d' });
  const num = parseInt(amount);
  if (isNaN(num)||num<=0) return res.status(400).json({ error: 'amount 必须是正整数' });

  let dilPoints=0, coins=0;
  const dp = get(`SELECT diligence_points FROM pets WHERE student_id=?`, [sid]);
  if (dp) dilPoints = dp.diligence_points||0;
  const sr = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
  if (sr) coins = sr.coins||0;

  if (direction==='d2c') {
    if (dilPoints<num) return res.status(400).json({ error: `勤学点不足，需要 ${num}（持有 ${dilPoints}）` });
    const exchanged = num * EXCHANGE_RATE;
    run(`UPDATE pets SET diligence_points=? WHERE student_id=?`, [dilPoints-num, sid]);
    run(`UPDATE farm_stats SET coins=? WHERE student_id=?`, [coins+exchanged, sid]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,?,?)`, [sid, -exchanged, `兑换勤学点→学魂币（-${num}勤学点）`]);
    console.log(`[farm/exchange] d2c: ${sid} -${num}dil +${exchanged}coins`);
    return res.json({ ok:true, coins:coins+exchanged, diligencePoints:dilPoints-num, exchanged });
  } else {
    const needCoins = num * EXCHANGE_RATE;
    if (coins<needCoins) return res.status(400).json({ error: `学魂币不足，需要 ${needCoins}（持有 ${coins}）` });
    run(`UPDATE pets SET diligence_points=? WHERE student_id=?`, [dilPoints+num, sid]);
    run(`UPDATE farm_stats SET coins=? WHERE student_id=?`, [coins-needCoins, sid]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,?,?)`, [sid, num, `兑换学魂币→勤学点（+${num}勤学点）`]);
    console.log(`[farm/exchange] c2d: ${sid} -${needCoins}coins +${num}dil`);
    return res.json({ ok:true, coins:coins-needCoins, diligencePoints:dilPoints+num, exchanged:num });
  }
});
router.get('/exchange-rate', (req, res) => {
  res.json({ ok:true, rate:EXCHANGE_RATE, desc:`1 勤学点 = ${EXCHANGE_RATE} 学魂币, ${EXCHANGE_RATE} 学魂币 = 1 勤学点` });
});

// ════════════════════════════════════════════════════════════════
//  暗雷遇宠系统：收种子时触发
//  稀有度分布: N=50%, R=25%, SR=15%, SSR=7.5%, UR=2.5%
//  异色概率: 2%
// ════════════════════════════════════════════════════════════════
// Pokemon encounter registry (auto-generated from POKEMON_DATA_400)
const POKEMON_REGISTRY = [
{"pid":1,"n":"bulbasaur","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png"},
{"pid":2,"n":"ivysaur","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/2.png"},
{"pid":3,"n":"venusaur","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/3.png"},
{"pid":4,"n":"charmander","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/4.png"},
{"pid":5,"n":"charmeleon","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/5.png"},
{"pid":6,"n":"charizard","r":"N","t":["fire","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/6.png"},
{"pid":7,"n":"squirtle","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/7.png"},
{"pid":8,"n":"wartortle","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/8.png"},
{"pid":9,"n":"blastoise","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/9.png"},
{"pid":10,"n":"caterpie","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10.png"},
{"pid":11,"n":"metapod","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/11.png"},
{"pid":12,"n":"butterfree","r":"N","t":["bug","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/12.png"},
{"pid":13,"n":"weedle","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/13.png"},
{"pid":14,"n":"kakuna","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/14.png"},
{"pid":15,"n":"beedrill","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/15.png"},
{"pid":16,"n":"pidgey","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/16.png"},
{"pid":17,"n":"pidgeotto","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/17.png"},
{"pid":18,"n":"pidgeot","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/18.png"},
{"pid":19,"n":"rattata","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/19.png"},
{"pid":20,"n":"raticate","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/20.png"},
{"pid":21,"n":"spearow","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/21.png"},
{"pid":22,"n":"fearow","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/22.png"},
{"pid":23,"n":"ekans","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/23.png"},
{"pid":24,"n":"arbok","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/24.png"},
{"pid":25,"n":"pikachu","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/25.png"},
{"pid":26,"n":"raichu","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/26.png"},
{"pid":27,"n":"sandshrew","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/27.png"},
{"pid":28,"n":"sandslash","r":"R","t":["ground"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/28.png"},
{"pid":29,"n":"nidoran-f","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/29.png"},
{"pid":30,"n":"nidorina","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/30.png"},
{"pid":31,"n":"nidoqueen","r":"N","t":["poison","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/31.png"},
{"pid":32,"n":"nidoran-m","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/32.png"},
{"pid":33,"n":"nidorino","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/33.png"},
{"pid":34,"n":"nidoking","r":"N","t":["poison","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/34.png"},
{"pid":35,"n":"clefairy","r":"N","t":["fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/35.png"},
{"pid":36,"n":"clefable","r":"N","t":["fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/36.png"},
{"pid":37,"n":"vulpix","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/37.png"},
{"pid":38,"n":"ninetales","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/38.png"},
{"pid":39,"n":"jigglypuff","r":"N","t":["normal","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/39.png"},
{"pid":40,"n":"wigglytuff","r":"N","t":["normal","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/40.png"},
{"pid":41,"n":"zubat","r":"N","t":["poison","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/41.png"},
{"pid":42,"n":"golbat","r":"N","t":["poison","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/42.png"},
{"pid":43,"n":"oddish","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/43.png"},
{"pid":44,"n":"gloom","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/44.png"},
{"pid":45,"n":"vileplume","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/45.png"},
{"pid":46,"n":"paras","r":"N","t":["bug","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/46.png"},
{"pid":47,"n":"parasect","r":"N","t":["bug","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/47.png"},
{"pid":48,"n":"venonat","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/48.png"},
{"pid":49,"n":"venomoth","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/49.png"},
{"pid":50,"n":"diglett","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/50.png"},
{"pid":51,"n":"dugtrio","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/51.png"},
{"pid":52,"n":"meowth","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/52.png"},
{"pid":53,"n":"persian","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/53.png"},
{"pid":54,"n":"psyduck","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/54.png"},
{"pid":55,"n":"golduck","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/55.png"},
{"pid":56,"n":"mankey","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/56.png"},
{"pid":57,"n":"primeape","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/57.png"},
{"pid":58,"n":"growlithe","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/58.png"},
{"pid":59,"n":"arcanine","r":"R","t":["fire"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/59.png"},
{"pid":60,"n":"poliwag","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/60.png"},
{"pid":61,"n":"poliwhirl","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/61.png"},
{"pid":62,"n":"poliwrath","r":"R","t":["water","fighting"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/62.png"},
{"pid":63,"n":"abra","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/63.png"},
{"pid":64,"n":"kadabra","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/64.png"},
{"pid":65,"n":"alakazam","r":"R","t":["psychic"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/65.png"},
{"pid":66,"n":"machop","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/66.png"},
{"pid":67,"n":"machoke","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/67.png"},
{"pid":68,"n":"machamp","r":"R","t":["fighting"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/68.png"},
{"pid":69,"n":"bellsprout","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/69.png"},
{"pid":70,"n":"weepinbell","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/70.png"},
{"pid":71,"n":"victreebel","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/71.png"},
{"pid":72,"n":"tentacool","r":"N","t":["water","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/72.png"},
{"pid":73,"n":"tentacruel","r":"N","t":["water","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/73.png"},
{"pid":74,"n":"geodude","r":"N","t":["rock","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/74.png"},
{"pid":75,"n":"graveler","r":"N","t":["rock","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/75.png"},
{"pid":76,"n":"golem","r":"R","t":["rock","ground"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/76.png"},
{"pid":77,"n":"ponyta","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/77.png"},
{"pid":78,"n":"rapidash","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/78.png"},
{"pid":79,"n":"slowpoke","r":"N","t":["water","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/79.png"},
{"pid":80,"n":"slowbro","r":"N","t":["water","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/80.png"},
{"pid":81,"n":"magnemite","r":"N","t":["electric","steel"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/81.png"},
{"pid":82,"n":"magneton","r":"N","t":["electric","steel"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/82.png"},
{"pid":83,"n":"farfetchd","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/83.png"},
{"pid":84,"n":"doduo","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/84.png"},
{"pid":85,"n":"dodrio","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/85.png"},
{"pid":86,"n":"seel","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/86.png"},
{"pid":87,"n":"dewgong","r":"N","t":["water","ice"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/87.png"},
{"pid":88,"n":"grimer","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/88.png"},
{"pid":89,"n":"muk","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/89.png"},
{"pid":90,"n":"shellder","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/90.png"},
{"pid":91,"n":"cloyster","r":"R","t":["water","ice"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/91.png"},
{"pid":92,"n":"gastly","r":"N","t":["ghost","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/92.png"},
{"pid":93,"n":"haunter","r":"N","t":["ghost","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/93.png"},
{"pid":94,"n":"gengar","r":"R","t":["ghost","poison"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/94.png"},
{"pid":95,"n":"onix","r":"N","t":["rock","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/95.png"},
{"pid":96,"n":"drowzee","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/96.png"},
{"pid":97,"n":"hypno","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/97.png"},
{"pid":98,"n":"krabby","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/98.png"},
{"pid":99,"n":"kingler","r":"R","t":["water"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/99.png"},
{"pid":100,"n":"voltorb","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/100.png"},
{"pid":101,"n":"electrode","r":"R","t":["electric"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/101.png"},
{"pid":102,"n":"exeggcute","r":"N","t":["grass","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/102.png"},
{"pid":103,"n":"exeggutor","r":"R","t":["grass","psychic"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/103.png"},
{"pid":104,"n":"cubone","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/104.png"},
{"pid":105,"n":"marowak","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/105.png"},
{"pid":106,"n":"hitmonlee","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/106.png"},
{"pid":107,"n":"hitmonchan","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/107.png"},
{"pid":108,"n":"lickitung","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/108.png"},
{"pid":109,"n":"koffing","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/109.png"},
{"pid":110,"n":"weezing","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/110.png"},
{"pid":111,"n":"rhyhorn","r":"N","t":["ground","rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/111.png"},
{"pid":112,"n":"rhydon","r":"R","t":["ground","rock"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/112.png"},
{"pid":113,"n":"chansey","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/113.png"},
{"pid":114,"n":"tangela","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/114.png"},
{"pid":115,"n":"kangaskhan","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/115.png"},
{"pid":116,"n":"horsea","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/116.png"},
{"pid":117,"n":"seadra","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/117.png"},
{"pid":118,"n":"goldeen","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/118.png"},
{"pid":119,"n":"seaking","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/119.png"},
{"pid":120,"n":"staryu","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/120.png"},
{"pid":121,"n":"starmie","r":"N","t":["water","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/121.png"},
{"pid":122,"n":"mr-mime","r":"N","t":["psychic","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/122.png"},
{"pid":123,"n":"scyther","r":"R","t":["bug","flying"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/123.png"},
{"pid":124,"n":"jynx","r":"R","t":["ice","psychic"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/124.png"},
{"pid":125,"n":"electabuzz","r":"R","t":["electric"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/125.png"},
{"pid":126,"n":"magmar","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/126.png"},
{"pid":127,"n":"pinsir","r":"R","t":["bug"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/127.png"},
{"pid":128,"n":"tauros","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/128.png"},
{"pid":129,"n":"magikarp","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/129.png"},
{"pid":130,"n":"gyarados","r":"R","t":["water","flying"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/130.png"},
{"pid":131,"n":"lapras","r":"R","t":["water","ice"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/131.png"},
{"pid":132,"n":"ditto","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/132.png"},
{"pid":133,"n":"eevee","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/133.png"},
{"pid":134,"n":"vaporeon","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/134.png"},
{"pid":135,"n":"jolteon","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/135.png"},
{"pid":136,"n":"flareon","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/136.png"},
{"pid":137,"n":"porygon","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/137.png"},
{"pid":138,"n":"omanyte","r":"N","t":["rock","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/138.png"},
{"pid":139,"n":"omastar","r":"N","t":["rock","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/139.png"},
{"pid":140,"n":"kabuto","r":"N","t":["rock","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/140.png"},
{"pid":141,"n":"kabutops","r":"R","t":["rock","water"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/141.png"},
{"pid":142,"n":"aerodactyl","r":"R","t":["rock","flying"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/142.png"},
{"pid":143,"n":"snorlax","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/143.png"},
{"pid":144,"n":"articuno","r":"UR","t":["ice","flying"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/144.png"},
{"pid":145,"n":"zapdos","r":"UR","t":["electric","flying"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/145.png"},
{"pid":146,"n":"moltres","r":"UR","t":["fire","flying"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/146.png"},
{"pid":147,"n":"dratini","r":"N","t":["dragon"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/147.png"},
{"pid":148,"n":"dragonair","r":"N","t":["dragon"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/148.png"},
{"pid":149,"n":"dragonite","r":"SSR","t":["dragon","flying"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/149.png"},
{"pid":150,"n":"mewtwo","r":"UR","t":["psychic"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/150.png"},
{"pid":151,"n":"mew","r":"UR","t":["psychic"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/151.png"},
{"pid":152,"n":"chikorita","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/152.png"},
{"pid":153,"n":"bayleef","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/153.png"},
{"pid":154,"n":"meganium","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/154.png"},
{"pid":155,"n":"cyndaquil","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/155.png"},
{"pid":156,"n":"quilava","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/156.png"},
{"pid":157,"n":"typhlosion","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/157.png"},
{"pid":158,"n":"totodile","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/158.png"},
{"pid":159,"n":"croconaw","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/159.png"},
{"pid":160,"n":"feraligatr","r":"R","t":["water"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/160.png"},
{"pid":161,"n":"sentret","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/161.png"},
{"pid":162,"n":"furret","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/162.png"},
{"pid":163,"n":"hoothoot","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/163.png"},
{"pid":164,"n":"noctowl","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/164.png"},
{"pid":165,"n":"ledyba","r":"N","t":["bug","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/165.png"},
{"pid":166,"n":"ledian","r":"N","t":["bug","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/166.png"},
{"pid":167,"n":"spinarak","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/167.png"},
{"pid":168,"n":"ariados","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/168.png"},
{"pid":169,"n":"crobat","r":"R","t":["poison","flying"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/169.png"},
{"pid":170,"n":"chinchou","r":"N","t":["water","electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/170.png"},
{"pid":171,"n":"lanturn","r":"N","t":["water","electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/171.png"},
{"pid":172,"n":"pichu","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/172.png"},
{"pid":173,"n":"cleffa","r":"N","t":["fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/173.png"},
{"pid":174,"n":"igglybuff","r":"N","t":["normal","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/174.png"},
{"pid":175,"n":"togepi","r":"N","t":["fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/175.png"},
{"pid":176,"n":"togetic","r":"N","t":["fairy","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/176.png"},
{"pid":177,"n":"natu","r":"N","t":["psychic","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/177.png"},
{"pid":178,"n":"xatu","r":"N","t":["psychic","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/178.png"},
{"pid":179,"n":"mareep","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/179.png"},
{"pid":180,"n":"flaaffy","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/180.png"},
{"pid":181,"n":"ampharos","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/181.png"},
{"pid":182,"n":"bellossom","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/182.png"},
{"pid":183,"n":"marill","r":"N","t":["water","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/183.png"},
{"pid":184,"n":"azumarill","r":"N","t":["water","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/184.png"},
{"pid":185,"n":"sudowoodo","r":"N","t":["rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/185.png"},
{"pid":186,"n":"politoed","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/186.png"},
{"pid":187,"n":"hoppip","r":"N","t":["grass","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/187.png"},
{"pid":188,"n":"skiploom","r":"N","t":["grass","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/188.png"},
{"pid":189,"n":"jumpluff","r":"N","t":["grass","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/189.png"},
{"pid":190,"n":"aipom","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/190.png"},
{"pid":191,"n":"sunkern","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/191.png"},
{"pid":192,"n":"sunflora","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/192.png"},
{"pid":193,"n":"yanma","r":"N","t":["bug","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/193.png"},
{"pid":194,"n":"wooper","r":"N","t":["water","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/194.png"},
{"pid":195,"n":"quagsire","r":"N","t":["water","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/195.png"},
{"pid":196,"n":"espeon","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/196.png"},
{"pid":197,"n":"umbreon","r":"N","t":["dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/197.png"},
{"pid":198,"n":"murkrow","r":"N","t":["dark","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/198.png"},
{"pid":199,"n":"slowking","r":"N","t":["water","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/199.png"},
{"pid":200,"n":"misdreavus","r":"N","t":["ghost"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/200.png"},
{"pid":201,"n":"unown","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/201.png"},
{"pid":202,"n":"wobbuffet","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/202.png"},
{"pid":203,"n":"girafarig","r":"N","t":["normal","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/203.png"},
{"pid":204,"n":"pineco","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/204.png"},
{"pid":205,"n":"forretress","r":"N","t":["bug","steel"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/205.png"},
{"pid":206,"n":"dunsparce","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/206.png"},
{"pid":207,"n":"gligar","r":"N","t":["ground","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/207.png"},
{"pid":208,"n":"steelix","r":"R","t":["steel","ground"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/208.png"},
{"pid":209,"n":"snubbull","r":"N","t":["fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/209.png"},
{"pid":210,"n":"granbull","r":"N","t":["fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/210.png"},
{"pid":211,"n":"qwilfish","r":"N","t":["water","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/211.png"},
{"pid":212,"n":"scizor","r":"R","t":["bug","steel"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/212.png"},
{"pid":213,"n":"shuckle","r":"N","t":["bug","rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/213.png"},
{"pid":214,"n":"heracross","r":"R","t":["bug","fighting"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/214.png"},
{"pid":215,"n":"sneasel","r":"N","t":["dark","ice"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/215.png"},
{"pid":216,"n":"teddiursa","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/216.png"},
{"pid":217,"n":"ursaring","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/217.png"},
{"pid":218,"n":"slugma","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/218.png"},
{"pid":219,"n":"magcargo","r":"N","t":["fire","rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/219.png"},
{"pid":220,"n":"swinub","r":"N","t":["ice","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/220.png"},
{"pid":221,"n":"piloswine","r":"N","t":["ice","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/221.png"},
{"pid":222,"n":"corsola","r":"N","t":["water","rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/222.png"},
{"pid":223,"n":"remoraid","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/223.png"},
{"pid":224,"n":"octillery","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/224.png"},
{"pid":225,"n":"delibird","r":"N","t":["ice","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/225.png"},
{"pid":226,"n":"mantine","r":"N","t":["water","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/226.png"},
{"pid":227,"n":"skarmory","r":"R","t":["steel","flying"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/227.png"},
{"pid":228,"n":"houndour","r":"N","t":["dark","fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/228.png"},
{"pid":229,"n":"houndoom","r":"R","t":["dark","fire"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/229.png"},
{"pid":230,"n":"kingdra","r":"R","t":["water","dragon"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/230.png"},
{"pid":231,"n":"phanpy","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/231.png"},
{"pid":232,"n":"donphan","r":"R","t":["ground"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/232.png"},
{"pid":233,"n":"porygon2","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/233.png"},
{"pid":234,"n":"stantler","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/234.png"},
{"pid":235,"n":"smeargle","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/235.png"},
{"pid":236,"n":"tyrogue","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/236.png"},
{"pid":237,"n":"hitmontop","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/237.png"},
{"pid":238,"n":"smoochum","r":"N","t":["ice","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/238.png"},
{"pid":239,"n":"elekid","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/239.png"},
{"pid":240,"n":"magby","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/240.png"},
{"pid":241,"n":"miltank","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/241.png"},
{"pid":242,"n":"blissey","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/242.png"},
{"pid":243,"n":"raikou","r":"UR","t":["electric"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/243.png"},
{"pid":244,"n":"entei","r":"UR","t":["fire"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/244.png"},
{"pid":245,"n":"suicune","r":"UR","t":["water"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/245.png"},
{"pid":246,"n":"larvitar","r":"N","t":["rock","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/246.png"},
{"pid":247,"n":"pupitar","r":"N","t":["rock","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/247.png"},
{"pid":248,"n":"tyranitar","r":"SSR","t":["rock","dark"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/248.png"},
{"pid":249,"n":"lugia","r":"UR","t":["psychic","flying"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/249.png"},
{"pid":250,"n":"ho-oh","r":"UR","t":["fire","flying"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/250.png"},
{"pid":251,"n":"celebi","r":"UR","t":["psychic","grass"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/251.png"},
{"pid":252,"n":"treecko","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/252.png"},
{"pid":253,"n":"grovyle","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/253.png"},
{"pid":254,"n":"sceptile","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/254.png"},
{"pid":255,"n":"torchic","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/255.png"},
{"pid":256,"n":"combusken","r":"N","t":["fire","fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/256.png"},
{"pid":257,"n":"blaziken","r":"R","t":["fire","fighting"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/257.png"},
{"pid":258,"n":"mudkip","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/258.png"},
{"pid":259,"n":"marshtomp","r":"N","t":["water","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/259.png"},
{"pid":260,"n":"swampert","r":"R","t":["water","ground"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/260.png"},
{"pid":261,"n":"poochyena","r":"N","t":["dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/261.png"},
{"pid":262,"n":"mightyena","r":"N","t":["dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/262.png"},
{"pid":263,"n":"zigzagoon","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/263.png"},
{"pid":264,"n":"linoone","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/264.png"},
{"pid":265,"n":"wurmple","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/265.png"},
{"pid":266,"n":"silcoon","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/266.png"},
{"pid":267,"n":"beautifly","r":"N","t":["bug","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/267.png"},
{"pid":268,"n":"cascoon","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/268.png"},
{"pid":269,"n":"dustox","r":"N","t":["bug","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/269.png"},
{"pid":270,"n":"lotad","r":"N","t":["water","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/270.png"},
{"pid":271,"n":"lombre","r":"N","t":["water","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/271.png"},
{"pid":272,"n":"ludicolo","r":"N","t":["water","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/272.png"},
{"pid":273,"n":"seedot","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/273.png"},
{"pid":274,"n":"nuzleaf","r":"N","t":["grass","dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/274.png"},
{"pid":275,"n":"shiftry","r":"N","t":["grass","dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/275.png"},
{"pid":276,"n":"taillow","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/276.png"},
{"pid":277,"n":"swellow","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/277.png"},
{"pid":278,"n":"wingull","r":"N","t":["water","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/278.png"},
{"pid":279,"n":"pelipper","r":"N","t":["water","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/279.png"},
{"pid":280,"n":"ralts","r":"N","t":["psychic","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/280.png"},
{"pid":281,"n":"kirlia","r":"N","t":["psychic","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/281.png"},
{"pid":282,"n":"gardevoir","r":"N","t":["psychic","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/282.png"},
{"pid":283,"n":"surskit","r":"N","t":["bug","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/283.png"},
{"pid":284,"n":"masquerain","r":"N","t":["bug","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/284.png"},
{"pid":285,"n":"shroomish","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/285.png"},
{"pid":286,"n":"breloom","r":"N","t":["grass","fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/286.png"},
{"pid":287,"n":"slakoth","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/287.png"},
{"pid":288,"n":"vigoroth","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/288.png"},
{"pid":289,"n":"slaking","r":"SR","t":["normal"],"w":15,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/289.png"},
{"pid":290,"n":"nincada","r":"N","t":["bug","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/290.png"},
{"pid":291,"n":"ninjask","r":"R","t":["bug","flying"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/291.png"},
{"pid":292,"n":"shedinja","r":"N","t":["bug","ghost"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/292.png"},
{"pid":293,"n":"whismur","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/293.png"},
{"pid":294,"n":"loudred","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/294.png"},
{"pid":295,"n":"exploud","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/295.png"},
{"pid":296,"n":"makuhita","r":"N","t":["fighting"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/296.png"},
{"pid":297,"n":"hariyama","r":"R","t":["fighting"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/297.png"},
{"pid":298,"n":"azurill","r":"N","t":["normal","fairy"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/298.png"},
{"pid":299,"n":"nosepass","r":"N","t":["rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/299.png"},
{"pid":300,"n":"skitty","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/300.png"},
{"pid":301,"n":"delcatty","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/301.png"},
{"pid":302,"n":"sableye","r":"SSR","t":["dark","ghost"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/302.png"},
{"pid":303,"n":"mawile","r":"SSR","t":["steel","fairy"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/303.png"},
{"pid":304,"n":"aron","r":"N","t":["steel","rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/304.png"},
{"pid":305,"n":"lairon","r":"N","t":["steel","rock"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/305.png"},
{"pid":306,"n":"aggron","r":"SSR","t":["steel","rock"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/306.png"},
{"pid":307,"n":"meditite","r":"N","t":["fighting","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/307.png"},
{"pid":308,"n":"medicham","r":"N","t":["fighting","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/308.png"},
{"pid":309,"n":"electrike","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/309.png"},
{"pid":310,"n":"manectric","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/310.png"},
{"pid":311,"n":"plusle","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/311.png"},
{"pid":312,"n":"minun","r":"N","t":["electric"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/312.png"},
{"pid":313,"n":"volbeat","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/313.png"},
{"pid":314,"n":"illumise","r":"N","t":["bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/314.png"},
{"pid":315,"n":"roselia","r":"N","t":["grass","poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/315.png"},
{"pid":316,"n":"gulpin","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/316.png"},
{"pid":317,"n":"swalot","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/317.png"},
{"pid":318,"n":"carvanha","r":"N","t":["water","dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/318.png"},
{"pid":319,"n":"sharpedo","r":"N","t":["water","dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/319.png"},
{"pid":320,"n":"wailmer","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/320.png"},
{"pid":321,"n":"wailord","r":"R","t":["water"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/321.png"},
{"pid":322,"n":"numel","r":"N","t":["fire","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/322.png"},
{"pid":323,"n":"camerupt","r":"N","t":["fire","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/323.png"},
{"pid":324,"n":"torkoal","r":"N","t":["fire"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/324.png"},
{"pid":325,"n":"spoink","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/325.png"},
{"pid":326,"n":"grumpig","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/326.png"},
{"pid":327,"n":"spinda","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/327.png"},
{"pid":328,"n":"trapinch","r":"N","t":["ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/328.png"},
{"pid":329,"n":"vibrava","r":"SSR","t":["ground","dragon"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/329.png"},
{"pid":330,"n":"flygon","r":"SSR","t":["ground","dragon"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/330.png"},
{"pid":331,"n":"cacnea","r":"N","t":["grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/331.png"},
{"pid":332,"n":"cacturne","r":"N","t":["grass","dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/332.png"},
{"pid":333,"n":"swablu","r":"N","t":["normal","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/333.png"},
{"pid":334,"n":"altaria","r":"N","t":["dragon","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/334.png"},
{"pid":335,"n":"zangoose","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/335.png"},
{"pid":336,"n":"seviper","r":"N","t":["poison"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/336.png"},
{"pid":337,"n":"lunatone","r":"N","t":["rock","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/337.png"},
{"pid":338,"n":"solrock","r":"N","t":["rock","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/338.png"},
{"pid":339,"n":"barboach","r":"N","t":["water","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/339.png"},
{"pid":340,"n":"whiscash","r":"N","t":["water","ground"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/340.png"},
{"pid":341,"n":"corphish","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/341.png"},
{"pid":342,"n":"crawdaunt","r":"N","t":["water","dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/342.png"},
{"pid":343,"n":"baltoy","r":"N","t":["ground","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/343.png"},
{"pid":344,"n":"claydol","r":"N","t":["ground","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/344.png"},
{"pid":345,"n":"lileep","r":"N","t":["rock","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/345.png"},
{"pid":346,"n":"cradily","r":"N","t":["rock","grass"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/346.png"},
{"pid":347,"n":"anorith","r":"N","t":["rock","bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/347.png"},
{"pid":348,"n":"armaldo","r":"N","t":["rock","bug"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/348.png"},
{"pid":349,"n":"feebas","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/349.png"},
{"pid":350,"n":"milotic","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/350.png"},
{"pid":351,"n":"castform","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/351.png"},
{"pid":352,"n":"kecleon","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/352.png"},
{"pid":353,"n":"shuppet","r":"N","t":["ghost"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/353.png"},
{"pid":354,"n":"banette","r":"N","t":["ghost"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/354.png"},
{"pid":355,"n":"duskull","r":"N","t":["ghost"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/355.png"},
{"pid":356,"n":"dusclops","r":"N","t":["ghost"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/356.png"},
{"pid":357,"n":"tropius","r":"N","t":["grass","flying"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/357.png"},
{"pid":358,"n":"chimecho","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/358.png"},
{"pid":359,"n":"absol","r":"N","t":["dark"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/359.png"},
{"pid":360,"n":"wynaut","r":"N","t":["psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/360.png"},
{"pid":361,"n":"snorunt","r":"N","t":["ice"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/361.png"},
{"pid":362,"n":"glalie","r":"N","t":["ice"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/362.png"},
{"pid":363,"n":"spheal","r":"N","t":["ice","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/363.png"},
{"pid":364,"n":"sealeo","r":"N","t":["ice","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/364.png"},
{"pid":365,"n":"walrein","r":"N","t":["ice","water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/365.png"},
{"pid":366,"n":"clamperl","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/366.png"},
{"pid":367,"n":"huntail","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/367.png"},
{"pid":368,"n":"gorebyss","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/368.png"},
{"pid":369,"n":"relicanth","r":"R","t":["water","rock"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/369.png"},
{"pid":370,"n":"luvdisc","r":"N","t":["water"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/370.png"},
{"pid":371,"n":"bagon","r":"N","t":["dragon"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/371.png"},
{"pid":372,"n":"shelgon","r":"N","t":["dragon"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/372.png"},
{"pid":373,"n":"salamence","r":"SSR","t":["dragon","flying"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/373.png"},
{"pid":374,"n":"beldum","r":"N","t":["steel","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/374.png"},
{"pid":375,"n":"metang","r":"N","t":["steel","psychic"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/375.png"},
{"pid":376,"n":"metagross","r":"SSR","t":["steel","psychic"],"w":7.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/376.png"},
{"pid":377,"n":"regirock","r":"UR","t":["rock"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/377.png"},
{"pid":378,"n":"regice","r":"UR","t":["ice"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/378.png"},
{"pid":379,"n":"registeel","r":"UR","t":["steel"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/379.png"},
{"pid":380,"n":"latias","r":"UR","t":["dragon","psychic"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/380.png"},
{"pid":381,"n":"latios","r":"UR","t":["dragon","psychic"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/381.png"},
{"pid":382,"n":"kyogre","r":"UR","t":["water"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/382.png"},
{"pid":383,"n":"groudon","r":"UR","t":["ground"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/383.png"},
{"pid":384,"n":"rayquaza","r":"UR","t":["dragon","flying"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/384.png"},
{"pid":385,"n":"jirachi","r":"UR","t":["steel","psychic"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/385.png"},
{"pid":386,"n":"deoxys","r":"UR","t":["psychic"],"w":2.5,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/386.png"},
{"pid":387,"n":"unknown387","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/387.png"},
{"pid":388,"n":"unknown388","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/388.png"},
{"pid":389,"n":"unknown389","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/389.png"},
{"pid":390,"n":"unknown390","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/390.png"},
{"pid":391,"n":"unknown391","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/391.png"},
{"pid":392,"n":"unknown392","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/392.png"},
{"pid":393,"n":"unknown393","r":"N","t":["normal"],"w":50,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/393.png"},
{"pid":394,"n":"unknown394","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/394.png"},
{"pid":395,"n":"unknown395","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/395.png"},
{"pid":396,"n":"unknown396","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/396.png"},
{"pid":397,"n":"unknown397","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/397.png"},
{"pid":398,"n":"unknown398","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/398.png"},
{"pid":399,"n":"unknown399","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/399.png"},
{"pid":400,"n":"unknown400","r":"R","t":["normal"],"w":25,"img":"https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/400.png"}
];

function rollWildEncounter(sid) {
  // 从400宝可梦池加权随机选择
  const totalWeight = POKEMON_REGISTRY.reduce((s, p) => s + p.w, 0);
  let roll = Math.random() * totalWeight;
  let chosen = POKEMON_REGISTRY[0];
  for (const p of POKEMON_REGISTRY) {
    roll -= p.w;
    if (roll <= 0) { chosen = p; break; }
  }
  // 异色判定: 2%
  const isShiny = Math.random() < 0.02;
  const variant = isShiny ? 'shiny' : 'normal';
  const spiritId = `poke_${chosen.pid}`;
  const species = chosen.t.join(',');
  return {
    pokemonId: chosen.pid,
    uniqueId: spiritId,
    name: chosen.n,
    name_en: chosen.n,
    name_cn: chosen.n,
    rarity: chosen.r,
    types: chosen.t,
    species: species,
    variant,
    image: `assets/farm/pokemon/${chosen.n}${isShiny ? '-shiny' : ''}.png`,
  };
}

// V18: 捕获学魂 API（适配400宝可梦池）

// ────────────────────────────────────────────────────
//  ★ V36: 野生战斗剧本 — 数据驱动动画
// ────────────────────────────────────────────────────
router.post('/battle-wild', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const encounter = req.body;

  // 获取玩家战斗队伍
  const playerTeam = getBattleTeam(sid);
  const hasSpirits = playerTeam && playerTeam.spirits && playerTeam.spirits.length > 0;

  // 生成野生战斗数据（含types）
  const wildTeam = generateWildTeam(encounter);

  // 计算战力
  const calcPower = (t) => Math.round(t.totalHp * 0.3 + t.totalAtk * 0.3 + t.totalDef * 0.2 + t.totalSpd * 0.2);

  let won;
  let battleAnims;
  let attackerPower, defenderPower;

  if (hasSpirits) {
    // 有上阵精灵：正常战斗 + 剧本
    const battleResult = resolveBattle(sid, 0, playerTeam, wildTeam);
    won = battleResult.winnerId === sid;
    attackerPower = battleResult.attackerPower;
    defenderPower = battleResult.defenderPower;
    battleAnims = generateBattleScript(playerTeam, wildTeam, won);
  } else {
    // 无上阵精灵：学魂单独战斗
    const weakPower = calcPower(playerTeam);
    const wildPower = calcPower(wildTeam);
    const randomFactor = 0.85 + Math.random() * 0.30;
    const playerFinal = Math.round(weakPower * randomFactor);
    const wildFinal = Math.round(wildPower * randomFactor);
    won = playerFinal >= wildFinal;
    attackerPower = playerFinal;
    defenderPower = wildFinal;
    battleAnims = generateBattleScript(playerTeam, wildTeam, won);
  }

  // 战斗失败扣学魂币
  let coinPenalty = 0;
  if (!won) {
    const rarityCost = { 'N':10, 'R':20, 'SR':30, 'SSR':50, 'UR':80 };
    coinPenalty = rarityCost[encounter.rarity] || 10;
    const curCoins = get(`SELECT coins FROM farm_stats WHERE student_id=?`, [sid]);
    const cur = curCoins?.coins || 0;
    const newCoins = Math.max(0, cur - coinPenalty);
    run(`UPDATE farm_stats SET coins=? WHERE student_id=?`, [newCoins, sid]);
    run(`INSERT INTO farm_diligence_log (student_id,points,reason) VALUES (?,?,?)`,
        [sid, -coinPenalty, `被野生${wildName}击败，扣除${coinPenalty}学魂币`]);
    console.log(`[battle-wild] ${sid} LOST → -${coinPenalty} coins (${cur}→${newCoins})`);
  }

  // 构建完整剧本
  const sp = playerTeam.spirits?.[0] || (playerTeam.pet || {});
  const wSp = wildTeam.spirits?.[0] || {};
  const playerName = sp.name || sp.species || '你的学魂';
  const wildName = wSp.name || wSp.name_en || encounter.name || '野生宝可梦';
  const playerImg = playerName.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'pet';
  const wildImg = wildName.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'wild';

  const script = {
    ok: true,
    won,
    captureChance: won ? 0.80 : 0.20,
    noTeam: !hasSpirits,
    attackerPower,
    defenderPower,
    playerData: {
      name: playerName,
      img: 'assets/farm/pokemon/' + playerImg + '.png',
      skills: hasSpirits ? getSkills(sp.types||['normal'], sp.rarity||'N') : ['Struggle'],
      hpPct: 100, maxHp: playerTeam.totalHp || 100,
      level: playerTeam.pet?.level || 1,
    },
    wildData: {
      name: wildName,
      img: 'assets/farm/pokemon/' + wildImg + '.png',
      skills: getSkills(wSp.types||['normal'], wSp.rarity||'N'),
      hpPct: 100, maxHp: wildTeam.totalHp || 100,
      rarity: encounter.rarity||'N',
      variant: encounter.variant||'normal',
    },
    coinPenalty,
    log: battleAnims.rounds,
  };

  res.json(script);
  console.log(`[battle-wild] student ${sid} vs wild ${wildName} → ${won?'WIN':'LOSE'} (${battleAnims.rounds.length} rounds)`);
});

router.post('/capture-spirit', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const { pokemonId, name, rarity, types, variant } = req.body;
  const spiritId = req.body.spiritId || `poke_${pokemonId || 0}`;
  if (!pokemonId && !spiritId) return res.status(400).json({ error: '缺少精灵数据' });
  const pokeName = name || req.body.name_en || '';
  const pokeRarity = rarity || req.body.rarity || 'N';
  const pokeVariant = variant || req.body.variant || 'normal';
  const species = Array.isArray(types) ? types.join(',') : (req.body.species || '');

  // V37: 概率捕获 — 如果前端传入 captureChance 则掷骰子判定
  const capChance = parseFloat(req.body.captureChance);
  if (!isNaN(capChance) && capChance < 1) {
    const roll = Math.random();
    const rollPct = Math.round(roll * 100);
    const chancePct = Math.round(capChance * 100);
    if (roll > capChance) {
      return res.json({
        ok: true, captured: false,
        message: `${pokeName} 挣脱了精灵球，逃跑了！`,
        roll: rollPct, chance: chancePct
      });
    }
  }

  try {
    // V24.4: 允许重复捕获 — 已存在则增加count，否则新增
    const existing = get(`SELECT id, count FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [sid, spiritId]);
    if (existing) {
      run(`UPDATE captured_spirits SET count=count+1, captured_at=CURRENT_TIMESTAMP WHERE id=?`, [existing.id]);
    } else {
      run(`INSERT INTO captured_spirits (student_id, spirit_id, species, name_en, name_cn, rarity, variant)
           VALUES (?,?,?,?,?,?,?)`, [sid, spiritId, species, pokeName, pokeName, pokeRarity, pokeVariant]);
    }
    const count = get(`SELECT COUNT(*) as cnt FROM captured_spirits WHERE student_id=?`, [sid]);
    res.json({ ok: true, total: count?.cnt||0, message: `🎉 捕获成功！${pokeName} 已加入学魂图鉴` });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

// ════════════════════════════════════════════════════════════════
//  POST /api/farm/capture-wild
//  战斗后捕获：按 captureChance 概率判定
// ════════════════════════════════════════════════════════════════
router.post('/capture-wild', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  const chance = parseFloat(req.body.captureChance) || 0.5;
  const roll = Math.random();

  if (roll > chance) {
    const encName = req.body.name_cn || req.body.name || '精灵';
    return res.json({
      ok: true, captured: false,
      message: `${encName} 挣脱了精灵球，逃跑了！`,
      roll: Math.round(roll * 100), chance: Math.round(chance * 100)
    });
  }

  // 捕获成功 — 复用 capture-spirit 的写入逻辑
  const { pokemonId, name, rarity, types, variant } = req.body;
  const spiritId = req.body.spiritId || req.body.uniqueId || `poke_${pokemonId || 0}`;
  const pokeName = name || req.body.name_en || '';
  const pokeRarity = rarity || req.body.rarity || 'N';
  const pokeVariant = variant || req.body.variant || 'normal';
  const species = Array.isArray(types) ? types.join(',') : (req.body.species || '');

  try {
    const existing = get(`SELECT id, count FROM captured_spirits WHERE student_id=? AND spirit_id=?`, [sid, spiritId]);
    if (existing) {
      run(`UPDATE captured_spirits SET count=count+1, captured_at=CURRENT_TIMESTAMP WHERE id=?`, [existing.id]);
    } else {
      run(`INSERT INTO captured_spirits (student_id, spirit_id, species, name_en, name_cn, rarity, variant)
           VALUES (?,?,?,?,?,?,?)`, [sid, spiritId, species, pokeName, pokeName, pokeRarity, pokeVariant]);
    }
    const count = get(`SELECT COUNT(*) as cnt FROM captured_spirits WHERE student_id=?`, [sid]);
    res.json({
      ok: true, captured: true,
      message: `🎉 捕获成功！${pokeName} 已加入学魂图鉴！`,
      total: count?.cnt || 0,
      roll: Math.round(roll * 100), chance: Math.round(chance * 100)
    });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

// 获取已捕获学魂列表
router.get('/spirits', studentOnly, (req, res) => {
  ensureTables();
  const sid = req.studentId;
  try {
    const spirits = all(`SELECT id, spirit_id, species, name_en, name_cn, rarity, variant, count, captured_at
                         FROM captured_spirits WHERE student_id=? ORDER BY captured_at DESC`, [sid]);
    res.json({ spirits: spirits || [] });
  } catch(e) {
    res.json({ spirits: [] });
  }
});

module.exports = router;
