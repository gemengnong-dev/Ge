const express = require('express');
const router = express.Router();
const { db, run, get, all } = require('../db');

router.use((req, res, next) => {
  req.userId = req.user.id;
  next();
});

// GET /api/grades?class_id=X&exam_name=Y&subject=Z
// GET /api/grades/my - 学生查询自己的成绩（不需要class_id）
router.get('/my', (req, res) => {
  const userId = req.user.id;
  let sql = 'SELECT g.*, u.username, u.real_name FROM grades g LEFT JOIN users u ON g.student_id = u.id WHERE g.student_id = ?';
  const params = [userId];
  sql += ' ORDER BY g.created_at DESC';
  res.json(all(sql, params));
});

router.get('/', (req, res) => {
  const { class_id, exam_name, subject } = req.query;
  if (!class_id) return res.status(400).json({ error: 'class_id required' });
  let sql = 'SELECT g.*, u.username, u.real_name, u.student_id as student_no FROM grades g LEFT JOIN users u ON g.student_id = u.id WHERE g.class_id = ?';
  const params = [class_id];
  if (exam_name) { sql += ' AND g.exam_name = ?'; params.push(exam_name); }
  if (subject) { sql += ' AND g.subject = ?'; params.push(subject); }
  sql += ' ORDER BY g.exam_name, g.subject, g.created_at';
  res.json(all(sql, params));
});

// POST /api/grades - single or batch
router.post('/', (req, res) => {
  const { class_id, exam_name, subject, records } = req.body;
  if (!class_id || !exam_name || !subject) return res.status(400).json({ error: 'Missing params' });
  if (records && Array.isArray(records)) {
    let success = 0, fail = 0;
    for (const rec of records) {
      if (!rec.student_id || rec.score === undefined || rec.score === null) { fail++; continue; }
      try {
        const ex = get('SELECT id FROM grades WHERE class_id=? AND exam_name=? AND subject=? AND student_id=?', [class_id, exam_name, subject, rec.student_id]);
        if (ex) { run('UPDATE grades SET score=?, full_score=?, remark=?, created_by=?, created_at=CURRENT_TIMESTAMP WHERE id=?', [rec.score, rec.full_score||100, rec.remark||'', req.userId, ex.id]); }
        else { run('INSERT INTO grades (class_id, exam_name, subject, student_id, score, full_score, remark, created_by) VALUES (?,?,?,?,?,?,?,?)', [class_id, exam_name, subject, rec.student_id, rec.score, rec.full_score||100, rec.remark||'', req.userId]); }
        success++;
      } catch(e) { fail++; }
    }
    return res.json({ success, fail, message: 'success:'+success+', fail:'+fail });
  }
  const { student_id, score, full_score, remark } = req.body;
  if (!student_id || score === undefined) return res.status(400).json({ error: 'Missing student_id or score' });
  try {
    const ex = get('SELECT id FROM grades WHERE class_id=? AND exam_name=? AND subject=? AND student_id=?', [class_id, exam_name, subject, student_id]);
    if (ex) { run('UPDATE grades SET score=?, full_score=?, remark=?, created_by=?, created_at=CURRENT_TIMESTAMP WHERE id=?', [score, full_score||100, remark||'', req.userId, ex.id]); }
    else { run('INSERT INTO grades (class_id, exam_name, subject, student_id, score, full_score, remark, created_by) VALUES (?,?,?,?,?,?,?,?)', [class_id, exam_name, subject, student_id, score, full_score||100, remark||'', req.userId]); }
    res.json({ success: true, message: 'saved' });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/grades/:id
router.delete('/:id', (req, res) => {
  try { run('DELETE FROM grades WHERE id = ?', [req.params.id]); res.json({ success: true }); }
  catch(e) { res.status(500).json({ error: e.message }); }
});

// GET /api/grades/exams/:class_id
router.get('/exams/:class_id', (req, res) => {
  res.json(all('SELECT DISTINCT exam_name, subject FROM grades WHERE class_id = ? ORDER BY created_at DESC', [req.params.class_id]));
});

// GET /api/grades/stats/:class_id
router.get('/stats/:class_id', (req, res) => {
  const { exam_name, subject } = req.query;
  let sql = 'SELECT COUNT(*) as total, AVG(score) as avg_score, MAX(score) as max_score, MIN(score) as min_score, SUM(CASE WHEN score >= 60 THEN 1 ELSE 0 END) * 100.0 / COUNT(*) as pass_rate FROM grades WHERE class_id = ?';
  const params = [req.params.class_id];
  if (exam_name) { sql += ' AND exam_name = ?'; params.push(exam_name); }
  if (subject) { sql += ' AND subject = ?'; params.push(subject); }
  res.json(get(sql, params) || {});
});

module.exports = router;
