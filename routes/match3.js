const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

// ========== 单词库管理 ==========

// 获取单词库
router.get('/words', (req, res) => {
  try {
    const words = all('SELECT * FROM match3_words ORDER BY difficulty, word');
    res.json(words);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 添加单词（支持批量）
router.post('/words', (req, res) => {
  const userId = req.user.id;
  const { words } = req.body;
  if (!Array.isArray(words) || words.length === 0) {
    return res.status(400).json({ error: '请提供单词列表' });
  }
  const results = [];
  for (const w of words) {
    try {
      run('INSERT OR IGNORE INTO match3_words (word, translation, difficulty, created_by) VALUES (?, ?, ?, ?)',
        [w.word, w.translation || '', w.difficulty || 1, userId]);
      results.push({ word: w.word, success: true });
    } catch (e) {
      results.push({ word: w.word, success: false, error: e.message });
    }
  }
  res.json({ success: true, results });
});

// 图片识别上传
router.post('/words/ocr', (req, res) => {
  const userId = req.user.id;
  const { recognizedText } = req.body;
  if (!recognizedText) {
    return res.status(400).json({ error: '未提供识别文本' });
  }
  const words = recognizedText.split('\n').map(line => line.trim()).filter(line => /^[a-zA-Z]+$/.test(line)).slice(0, 20);
  if (words.length === 0) {
    return res.status(400).json({ error: '未识别到有效单词' });
  }
  for (const word of words) {
    run('INSERT OR IGNORE INTO match3_words (word, created_by) VALUES (?, ?)', [word, userId]);
  }
  res.json({ success: true, words });
});

// ========== PK对战 ==========

router.post('/pk/start', (req, res) => {
  const player1Id = req.user.id;
  const { opponentId, duration } = req.body;
  if (!opponentId) return res.status(400).json({ error: '请选择对手' });
  const r = run('INSERT INTO match3_games (player1_id, player2_id, game_mode, duration) VALUES (?, ?, "pk", ?)', [player1Id, opponentId, duration || 60]);
  res.json({ success: true, gameId: r.lastInsertRowid, message: 'PK已发起，等待对手接受...' });
});

router.post('/pk/:gameId/accept', (req, res) => {
  const { gameId } = req.params;
  const userId = req.user.id;
  const game = get('SELECT * FROM match3_games WHERE id = ? AND player2_id = ? AND winner_id IS NULL', [gameId, userId]);
  if (!game) return res.status(404).json({ error: '对局不存在或已结束' });
  res.json({ success: true, gameId: game.id, duration: game.duration, message: 'PK开始！' });
});

router.post('/pk/:gameId/submit', (req, res) => {
  const { gameId } = req.params;
  const userId = req.user.id;
  const { score } = req.body;
  const game = get('SELECT * FROM match3_games WHERE id = ?', [gameId]);
  if (!game) return res.status(404).json({ error: '对局不存在' });

  if (game.player1_id === userId) {
    run('UPDATE match3_games SET player1_score = ? WHERE id = ?', [score, gameId]);
  } else if (game.player2_id === userId) {
    run('UPDATE match3_games SET player2_score = ? WHERE id = ?', [score, gameId]);
  } else {
    return res.status(403).json({ error: '你不是该对局的玩家' });
  }

  const updated = get('SELECT * FROM match3_games WHERE id = ?', [gameId]);
  if (updated.player1_score !== 0 && updated.player2_score !== 0) {
    let winnerId = null, expReward = 0;
    if (updated.player1_score > updated.player2_score) {
      winnerId = updated.player1_id;
      expReward = Math.floor(updated.player1_score / 10);
    } else if (updated.player2_score > updated.player1_score) {
      winnerId = updated.player2_id;
      expReward = Math.floor(updated.player2_score / 10);
    }
    if (winnerId) {
      run('UPDATE match3_games SET winner_id = ? WHERE id = ?', [winnerId, gameId]);
      run('UPDATE pets SET exp = exp + ? WHERE student_id = ?', [expReward, winnerId]);
      return res.json({ success: true, winner: winnerId, expReward, message: '恭喜获胜！获得 ' + expReward + ' 经验值！' });
    }
    return res.json({ success: true, winner: null, message: '平局！下次再战！' });
  }
  res.json({ success: true, message: '分数已提交，等待对手...' });
});

router.get('/classmates', (req, res) => {
  const userId = req.user.id;
  const member = get('SELECT class_id FROM class_members WHERE student_id = ?', [userId]);
  if (!member) return res.status(400).json({ error: '未加入任何班级' });
  const classmates = all('SELECT u.id, u.username, u.real_name, p.level, p.rarity FROM class_members cm JOIN users u ON cm.student_id = u.id LEFT JOIN pets p ON u.id = p.student_id WHERE cm.class_id = ? AND cm.student_id != ? ORDER BY p.level DESC, u.username', [member.class_id, userId]);
  res.json(classmates);
});

router.get('/my-games', (req, res) => {
  const userId = req.user.id;
  const games = all('SELECT g.*, u1.username as player1_name, u1.real_name as player1_realname, u2.username as player2_name, u2.real_name as player2_realname FROM match3_games g JOIN users u1 ON g.player1_id = u1.id LEFT JOIN users u2 ON g.player2_id = u2.id WHERE g.player1_id = ? OR g.player2_id = ? ORDER BY g.created_at DESC LIMIT 50', [userId, userId]);
  res.json(games);
});

// ========== 随机获取单词 ==========
router.get('/random-words', (req, res) => {
  try {
    const count = parseInt(req.query.count) || 8;
    const difficulty = req.query.difficulty;
    const book = req.query.book;
    const unit = req.query.unit;
    let sql = 'SELECT * FROM match3_words';
    const conditions = [];
    const params = [];

    if (book && book !== '全部单词') {
      conditions.push('book = ?');
      params.push(book);
    }
    if (unit && unit !== 'all') {
      conditions.push('unit = ?');
      params.push(parseInt(unit));
    }
    if (difficulty) {
      conditions.push('difficulty = ?');
      params.push(parseInt(difficulty));
    }

    if (conditions.length > 0) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY RANDOM() LIMIT ?';
    params.push(count);

    const words = all(sql, params);
    if (words.length < 4) {
      return res.status(400).json({ error: '该范围内单词不足4个，请选择其他范围' });
    }
    res.json(words);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ========== 书本列表（含单词统计） ==========
router.get('/books', (req, res) => {
  try {
    const books = all('SELECT book, COUNT(*) as word_count FROM match3_words GROUP BY book ORDER BY book');
    res.json(books);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ========== 单元列表（含单词统计） ==========
router.get('/units', (req, res) => {
  try {
    const book = req.query.book;
    if (!book) return res.status(400).json({ error: '请提供book参数' });
    const units = all('SELECT DISTINCT unit, COUNT(*) as word_count FROM match3_words WHERE book = ? GROUP BY unit ORDER BY unit', [book]);
    res.json(units);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ========== 每日次数管理 ==========
// 获取今日剩余次数
router.get('/daily-check', (req, res) => {
  const userId = req.user.id;
  const today = new Date().toISOString().slice(0, 10);
  
  let limit = get('SELECT * FROM match3_daily_limit WHERE student_id = ? AND date = ?', [userId, today]);
  if (!limit) {
    run('INSERT OR IGNORE INTO match3_daily_limit (student_id, date, free_plays) VALUES (?, ?, 3)', [userId, today]);
    limit = { free_plays: 3, paid_plays: 0 };
  }
  
  const pet = get('SELECT diligence_points FROM pets WHERE student_id = ?', [userId]);
  const canPay = pet && pet.diligence_points >= 10;
  
  res.json({ 
    freePlays: limit.free_plays, 
    paidPlays: limit.paid_plays,
    totalPlays: limit.free_plays + limit.paid_plays,
    canPlay: limit.free_plays + limit.paid_plays > 0,
    canPay,
    costToPay: 10
  });
});

// 使用一次挑战机会
router.post('/use-play', (req, res) => {
  const userId = req.user.id;
  const { usePaid } = req.body;
  const today = new Date().toISOString().slice(0, 10);
  
  let limit = get('SELECT * FROM match3_daily_limit WHERE student_id = ? AND date = ?', [userId, today]);
  if (!limit) {
    run('INSERT OR IGNORE INTO match3_daily_limit (student_id, date, free_plays) VALUES (?, ?, 3)', [userId, today]);
    limit = { free_plays: 3, paid_plays: 0 };
  }
  
  if (usePaid) {
    const pet = get('SELECT diligence_points FROM pets WHERE student_id = ?', [userId]);
    if (!pet || pet.diligence_points < 10) {
      return res.status(400).json({ error: '勤学点不足10点，无法付费挑战' });
    }
    run('UPDATE pets SET diligence_points = diligence_points - 10 WHERE student_id = ?', [userId]);
    run('UPDATE match3_daily_limit SET paid_plays = paid_plays + 1, last_play_at = CURRENT_TIMESTAMP WHERE student_id = ? AND date = ?', [userId, today]);
    res.json({ success: true, type: 'paid', remaining: limit.free_plays + limit.paid_plays });
  } else {
    if (limit.free_plays <= 0) {
      return res.status(400).json({ error: '今日免费次数已用完，请付费挑战（消耗10勤学点）' });
    }
    run('UPDATE match3_daily_limit SET free_plays = free_plays - 1, last_play_at = CURRENT_TIMESTAMP WHERE student_id = ? AND date = ?', [userId, today]);
    res.json({ success: true, type: 'free', remaining: limit.free_plays - 1 + limit.paid_plays });
  }
});

// 提交成绩并写入排行榜
router.post('/record', (req, res) => {
  const userId = req.user.id;
  const { book, unit, bestTime, bestScore } = req.body;
  if (!book || !unit || !bestTime) {
    return res.status(400).json({ error: '缺少必要参数' });
  }
  if (bestTime <= 0) {
    return res.status(400).json({ error: '无效成绩' });
  }
  
  const today = new Date().toISOString().slice(0, 10);
  const existing = get('SELECT * FROM match3_records WHERE student_id = ? AND book = ? AND unit = ?', [userId, book, parseInt(unit)]);
  
  // 计算经验值：分数 / 10
  const expGain = Math.floor((bestScore || 0) / 10);
  
  if (existing && existing.best_time <= bestTime) {
    // 即使没破纪录也给经验
    if (expGain > 0) {
      run('UPDATE users SET exp = COALESCE(exp, 0) + ? WHERE id = ?', [expGain, userId]);
      run('UPDATE pets SET exp = COALESCE(exp, 0) + ? WHERE student_id = ?', [expGain, userId]);
      run('INSERT INTO exp_logs (user_id, exp_change, source, source_id, description) VALUES (?, ?, ?, ?, ?)', [userId, expGain, 'match3', null, '连连看得分' + bestScore + '分，获得' + expGain + '经验']);
    }
    return res.json({ success: true, isNewRecord: false, expGain, message: '本次成绩未能打破个人记录，获得 ' + expGain + ' 经验' });
  }
  
  if (existing) {
    run('UPDATE match3_records SET best_time = ?, best_score = ?, played_at = CURRENT_TIMESTAMP WHERE id = ?', [bestTime, bestScore, existing.id]);
  } else {
    run('INSERT INTO match3_records (student_id, book, unit, best_time, best_score) VALUES (?, ?, ?, ?, ?)', [userId, book, parseInt(unit), bestTime, bestScore]);
  }
  
  // 给用户和宠物加经验
  if (expGain > 0) {
    run('UPDATE users SET exp = COALESCE(exp, 0) + ? WHERE id = ?', [expGain, userId]);
    run('UPDATE pets SET exp = COALESCE(exp, 0) + ? WHERE student_id = ?', [expGain, userId]);
    run('INSERT INTO exp_logs (user_id, exp_change, source, source_id, description) VALUES (?, ?, ?, ?, ?)', [userId, expGain, 'match3', null, '连连看新纪录！得分' + bestScore + '分，获得' + expGain + '经验']);
  }
  
  run('UPDATE match3_daily_limit SET last_play_at = CURRENT_TIMESTAMP WHERE student_id = ? AND date = ?', [userId, today]);
  
  res.json({ success: true, isNewRecord: true, expGain, message: '新纪录！获得 ' + expGain + ' 经验' });
});

// 获取排行榜
router.get('/leaderboard', (req, res) => {
  const { book, unit } = req.query;
  if (!book || !unit) return res.status(400).json({ error: '请提供book和unit参数' });
  
  const records = all(`
    SELECT r.*, u.username, u.real_name, p.rarity, p.level 
    FROM match3_records r 
    JOIN users u ON r.student_id = u.id 
    LEFT JOIN pets p ON u.id = p.student_id 
    WHERE r.book = ? AND r.unit = ? 
    ORDER BY r.best_time ASC 
    LIMIT 20
  `, [book, parseInt(unit)]);
  
  res.json(records);
});

// 获取经验记录
router.get('/exp-logs', (req, res) => {
  const userId = req.user?.id;
  console.log('[exp-logs] userId:', userId, 'user:', req.user);
  if (!userId) return res.status(401).json({ error: '未登录' });
  
  try {
    const logs = all(`
      SELECT id, exp_change, source, description, created_at
      FROM exp_logs 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT 50
    `, [userId]);
    console.log('[exp-logs] found', logs?.length || 0, 'records');
    console.log('[exp-logs] data:', JSON.stringify(logs));
    res.json(logs || []);
  } catch (e) {
    console.error('[exp-logs] error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
