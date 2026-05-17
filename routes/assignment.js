const express = require('express');
const { run, get, all } = require('../db');

const router = express.Router();

// 创建作业（教师）
router.post('/create', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可布置作业' });
  const { classId, title, description, dueDate } = req.body;
  if (!classId || !title) return res.status(400).json({ error: '缺少必填字段' });

  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权在此班级布置作业' });

  try {
    const result = run('INSERT INTO assignments (class_id, title, description, due_date) VALUES (?, ?, ?, ?)',
      [classId, title, description || '', dueDate || null]);
    res.json({ message: '作业已发布', assignmentId: result.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: '发布失败' });
  }
});

// 获取班级作业列表
router.get('/class/:classId', (req, res) => {
  const cls = get('SELECT * FROM classes WHERE id = ?', [req.params.classId]);
  if (!cls) return res.status(404).json({ error: '班级不存在' });

  if (cls.teacher_id !== req.user.id) {
    if (req.user.role === 'student') {
      const member = get('SELECT * FROM class_members WHERE class_id = ? AND student_id = ?', [req.params.classId, req.user.id]);
      if (!member) return res.status(403).json({ error: '你不是该班级成员' });
    } else {
      return res.status(403).json({ error: '无权查看' });
    }
  }

  const assignments = all('SELECT * FROM assignments WHERE class_id = ? ORDER BY created_at DESC', [req.params.classId]);
  res.json(assignments);
});

// 提交作业（学生）
router.post('/submit', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可提交作业' });
  const { assignmentId, content } = req.body;
  if (!assignmentId) return res.status(400).json({ error: '缺少作业ID' });

  const assignment = get('SELECT * FROM assignments WHERE id = ?', [assignmentId]);
  if (!assignment) return res.status(404).json({ error: '作业不存在' });

  const existing = get('SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?', [assignmentId, req.user.id]);
  if (existing) {
    run("UPDATE submissions SET content = ?, submitted_at = datetime('now') WHERE id = ?", [content || '', existing.id]);
    res.json({ message: '提交已更新' });
  } else {
    run('INSERT INTO submissions (assignment_id, student_id, content) VALUES (?, ?, ?)', [assignmentId, req.user.id, content || '']);
    res.json({ message: '提交成功' });
  }
});

// 获取作业提交列表（教师）
router.get('/submissions/:assignmentId', (req, res) => {
  const assignment = get('SELECT * FROM assignments WHERE id = ?', [req.params.assignmentId]);
  if (!assignment) return res.status(404).json({ error: '作业不存在' });

  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [assignment.class_id, req.user.id]);
  if (!cls && req.user.role !== 'teacher') return res.status(403).json({ error: '无权查看' });

  const submissions = all(`
    SELECT s.*, u.username
    FROM submissions s
    JOIN users u ON u.id = s.student_id
    WHERE s.assignment_id = ?
    ORDER BY s.submitted_at DESC
  `, [req.params.assignmentId]);
  res.json(submissions);
});

// 获取我的提交（学生）
router.get('/my-submission/:assignmentId', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可查看' });
  const submission = get('SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?', [req.params.assignmentId, req.user.id]);
  res.json(submission || null);
});

// 评分（教师）
router.put('/grade/:submissionId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可评分' });
  const { grade, feedback } = req.body;
  if (grade === undefined) return res.status(400).json({ error: '缺少分数' });

  const submission = get('SELECT * FROM submissions WHERE id = ?', [req.params.submissionId]);
  if (!submission) return res.status(404).json({ error: '提交不存在' });

  const assignment = get('SELECT * FROM assignments WHERE id = ?', [submission.assignment_id]);
  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [assignment.class_id, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权评分' });

  run("UPDATE submissions SET grade = ?, feedback = ? WHERE id = ?", [grade, feedback || '', req.params.submissionId]);
  res.json({ message: '评分已保存' });
});

// 获取作业详情
router.get('/:id', (req, res) => {
  const assignment = get('SELECT * FROM assignments WHERE id = ?', [req.params.id]);
  if (!assignment) return res.status(404).json({ error: '作业不存在' });
  res.json(assignment);
});

module.exports = router;