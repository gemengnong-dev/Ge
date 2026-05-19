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
  const userId = req.userId;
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
  const userId = req.userId;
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
  const player1Id = req.userId;
  const { opponentId, duration } = req.body;
  if (!opponentId) return res.status(400).json({ error: '请选择对手' });
  const r = run('INSERT INTO match3_games (player1_id, player2_id, game_mode, duration) VALUES (?, ?, "pk", ?)', [player1Id, opponentId, duration || 60]);
  res.json({ success: true, gameId: r.lastInsertRowid, message: 'PK已发起，等待对手接受...' });
});

router.post('/pk/:gameId/accept', (req, res) => {
  const { gameId } = req.params;
  const userId = req.userId;
  const game = get('SELECT * FROM match3_games WHERE id = ? AND player2_id = ? AND winner_id IS NULL', [gameId, userId]);
  if (!game) return res.status(404).json({ error: '对局不存在或已结束' });
  res.json({ success: true, gameId: game.id, duration: game.duration, message: 'PK开始！' });
});

router.post('/pk/:gameId/submit', (req, res) => {
  const { gameId } = req.params;
  const userId = req.userId;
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
  const userId = req.userId;
  const member = get('SELECT class_id FROM class_members WHERE student_id = ?', [userId]);
  if (!member) return res.status(400).json({ error: '未加入任何班级' });
  const classmates = all('SELECT u.id, u.username, u.real_name, p.level, p.rarity FROM class_members cm JOIN users u ON cm.student_id = u.id LEFT JOIN pets p ON u.id = p.student_id WHERE cm.class_id = ? AND cm.student_id != ? ORDER BY p.level DESC, u.username', [member.class_id, userId]);
  res.json(classmates);
});

router.get('/my-games', (req, res) => {
  const userId = req.userId;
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

module.exports = router;
