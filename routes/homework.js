/**
 * homework.js - 作业系统后端（方案B·干净重写版）
 * 对应 db.js 的 sql.js API（run/get/all）
 */

const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

// ========== 教师端 ==========

// POST /api/homework/create - 发布作业
router.post('/create', (req, res) => {
  const teacherId = req.user.id;
  const { classId, title, questionType, questionText, options, correctAnswer, explanation, maxScore } = req.body;

  if (!classId || !title || !questionType || !questionText) {
    return res.status(400).json({ error: '缺少必填字段（班级/标题/题型/题目内容）' });
  }

  const validTypes = ['choice', 'judgment', 'fillblank', 'shortanswer', 'essay'];
  if (!validTypes.includes(questionType)) {
    return res.status(400).json({ error: 'question_type 必须是 choice/judgment/fillblank/shortanswer/essay' });
  }

  try {
    const result = run(
      `INSERT INTO homework (teacher_id, class_id, title, question_type, question_text, options, correct_answer, explanation, max_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [teacherId, classId, title, questionType, questionText, options ? JSON.stringify(options) : null, correctAnswer || null, explanation || null, maxScore || 100]
    );
    res.json({ success: true, homeworkId: result.lastInsertRowid });
  } catch (e) {
    console.error('[/api/homework/create 错误]', e.message);
    res.status(500).json({ error: '发布失败: ' + e.message });
  }
});

// GET /api/homework/list - 作业列表（教师）
router.get('/list', (req, res) => {
  const teacherId = req.user.id;
  const { classId } = req.query;
  let sql = `SELECT h.*, c.name AS class_name, (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id) AS submission_count FROM homework h JOIN classes c ON h.class_id = c.id WHERE h.teacher_id = ?`;
  const params = [teacherId];
  if (classId) { sql += ` AND h.class_id = ?`; params.push(classId); }
  sql += ` ORDER BY h.created_at DESC`;
  try { res.json(all(sql, params)); } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/homework/submissions/:homeworkId - 查看提交记录
router.get('/submissions/:homeworkId', (req, res) => {
  const teacherId = req.user.id;
  const { homeworkId } = req.params;
  try {
    const hw = get('SELECT * FROM homework WHERE id = ? AND teacher_id = ?', [homeworkId, teacherId]);
    if (!hw) return res.status(403).json({ error: '无权限查看此作业' });
    const submissions = all(`SELECT s.*, u.username, u.real_name FROM homework_submissions s JOIN users u ON s.student_id = u.id WHERE s.homework_id = ? ORDER BY s.submitted_at DESC`, [homeworkId]);
    res.json(submissions);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/homework/grade - 教师手动批改主观题
router.post('/grade', (req, res) => {
  const teacherId = req.user.id;
  const { submissionId, score, feedback } = req.body;
  if (!submissionId || score === undefined) return res.status(400).json({ error: '缺少参数' });
  try {
    const submission = get(`SELECT s.*, h.teacher_id FROM homework_submissions s JOIN homework h ON s.homework_id = h.id WHERE s.id = ?`, [submissionId]);
    if (!submission) return res.status(404).json({ error: '提交记录不存在' });
    if (submission.teacher_id !== teacherId) return res.status(403).json({ error: '无权限' });
    run(`UPDATE homework_submissions SET score=?, feedback=?, graded_by='teacher', submitted_at=CURRENT_TIMESTAMP WHERE id=?`, [score, feedback || '', submissionId]);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ========== 学生端 ==========

// GET /api/homework/pending - 获取待完成作业
router.get('/pending', (req, res) => {
  const studentId = req.user.id;
  try {
    const classes = all('SELECT class_id FROM class_members WHERE student_id = ?', [studentId]);
    if (!classes || classes.length === 0) return res.status(400).json({ error: '未加入任何班级' });
    const classIds = classes.map(c => c.class_id);
    const placeholders = classIds.map(() => '?').join(',');
    const homework = all(`SELECT h.*, (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id AND student_id = ?) AS submitted FROM homework h WHERE h.class_id IN (${placeholders}) ORDER BY h.created_at DESC`, [studentId, ...classIds]);
    res.json(homework);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/homework/submit - 提交答案
router.post('/submit', (req, res) => {
  const studentId = req.user.id;
  const { homeworkId, answerText } = req.body;
  if (!homeworkId) return res.status(400).json({ error: '缺少 homeworkId' });
  try {
    const homework = get('SELECT * FROM homework WHERE id = ?', [homeworkId]);
    if (!homework) return res.status(404).json({ error: '作业不存在' });
    const existing = get('SELECT * FROM homework_submissions WHERE homework_id = ? AND student_id = ?', [homeworkId, studentId]);
    let score = null, feedback = null, gradedBy = 'auto';
    if (['choice', 'judgment', 'fillblank'].includes(homework.question_type)) {
      const isCorrect = answerText && answerText.trim().toLowerCase() === (homework.correct_answer || '').trim().toLowerCase();
      score = isCorrect ? (homework.max_score || 100) : 0;
      feedback = isCorrect ? '✅ 回答正确！' : `❌ 回答错误。正确答案：${homework.correct_answer || '未知'}` + (homework.explanation ? `\n📖 解析：${homework.explanation}` : '');
      const expValue = isCorrect ? 30 : 10;
      run(`UPDATE pets SET exp = exp + ? WHERE student_id = ?`, [expValue, studentId]);
      run(`INSERT INTO exp_logs (user_id, exp_change, source, source_id, description) VALUES (?,?,?,?,?)`,
        [studentId, expValue, 'homework', homeworkId, `作业答题${isCorrect ? '正确' : '错误'}，获得${expValue}经验`]);
    } else {
      score = null; feedback = '📝 主观题已提交，等待教师批改...'; gradedBy = 'pending';
    }
    if (existing) {
      run(`UPDATE homework_submissions SET answer_text=?, score=?, feedback=?, graded_by=?, submitted_at=CURRENT_TIMESTAMP WHERE id=?`, [answerText || '', score, feedback, gradedBy, existing.id]);
    } else {
      run(`INSERT INTO homework_submissions (homework_id, student_id, answer_text, score, feedback, graded_by) VALUES (?,?,?,?,?,?)`, [homeworkId, studentId, answerText || '', score, feedback, gradedBy]);
    }
    res.json({ success: true, score, feedback, gradedBy });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/homework/my-submissions - 我的提交记录
router.get('/my-submissions', (req, res) => {
  const studentId = req.user.id;
  try {
    const submissions = all(`SELECT s.*, h.title, h.question_type, h.max_score, h.correct_answer, h.explanation FROM homework_submissions s JOIN homework h ON s.homework_id = h.id WHERE s.student_id = ? ORDER BY s.submitted_at DESC`, [studentId]);
    res.json(submissions);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;