const express = require('express');
const crypto = require('crypto');
const { run, get, all } = require('../db');

const router = express.Router();

// 创建班级（教师）
router.post('/create', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可创建班级' });
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: '班级名称不能为空' });

  const inviteCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  try {
    const result = run('INSERT INTO classes (name, teacher_id, invite_code) VALUES (?, ?, ?)', [name, req.user.id, inviteCode]);
    run('INSERT OR IGNORE INTO class_teachers (class_id, teacher_id) VALUES (?, ?)', [result.lastInsertRowid, req.user.id]);
  res.json({ message: '班级创建成功', classId: result.lastInsertRowid, inviteCode });
  } catch (e) {
    res.status(500).json({ error: '创建失败' });
  }
});

// 获取教师创建的班级列表
router.get('/my-classes', (req, res) => {
  console.log('[my-classes] user:', req.user.id, req.user.username, 'is_admin:', req.user.is_admin);
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const classes = req.user.is_admin ? all('SELECT * FROM classes ORDER BY created_at DESC') : all(`SELECT DISTINCT c.* FROM classes c
      JOIN class_teachers ct ON ct.class_id = c.id
      WHERE ct.teacher_id = ?
      ORDER BY c.created_at DESC`, [req.user.id]);
  res.json(classes);
});

// 获取学生加入的班级列表
router.get('/my-joined-classes', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可访问' });
  const classes = all(`
    SELECT c.* FROM classes c
    JOIN class_members cm ON cm.class_id = c.id
    WHERE cm.student_id = ?
    ORDER BY cm.joined_at DESC
  `, [req.user.id]);
  res.json(classes);
});

// 加入班级（学生）
router.post('/join', (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: '请提供邀请码' });

  const cls = get('SELECT * FROM classes WHERE invite_code = ?', [inviteCode.toUpperCase()]);
  if (!cls) return res.status(404).json({ error: '邀请码无效' });

  const existing = get('SELECT * FROM class_members WHERE class_id = ? AND student_id = ?', [cls.id, req.user.id]);
  if (existing) return res.status(400).json({ error: '你已经加入了该班级' });

  run('INSERT INTO class_members (class_id, student_id) VALUES (?, ?)', [cls.id, req.user.id]);
  res.json({ message: '加入成功', classId: cls.id, className: cls.name });
});

// 获取班级成员（教师）
router.get('/:id/members', (req, res) => {
  let cls;
  if (req.user.role === 'teacher') {
    cls = req.user.is_admin ? get('SELECT * FROM classes WHERE id = ?', [req.params.id]) : get(`SELECT c.* FROM classes c
        JOIN class_teachers ct ON ct.class_id = c.id
        WHERE c.id = ? AND ct.teacher_id = ?`, [req.params.id, req.user.id]);
  } else {
    // 学生：验证自己是该班级成员
    const membership = get('SELECT * FROM class_members WHERE class_id = ? AND student_id = ?', [req.params.id, req.user.id]);
    if (!membership) return res.status(403).json({ error: '你不是该班级成员' });
    cls = get('SELECT * FROM classes WHERE id = ?', [req.params.id]);
  }
  if (!cls) return res.status(403).json({ error: '无权访问此班级' });

  const members = all(`
    SELECT u.username, u.id, u.real_name, cm.joined_at FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    WHERE cm.class_id = ?
  `, [req.params.id]);

  res.json({ class: cls, members });
});

// 删除班级（教师）
router.delete('/:id', (req, res) => {
  const cls = get(`SELECT c.* FROM classes c
        JOIN class_teachers ct ON ct.class_id = c.id
        WHERE c.id = ? AND ct.teacher_id = ?`, [req.params.id, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权删除此班级' });
  run('DELETE FROM classes WHERE id = ?', [req.params.id]);
  res.json({ message: '班级已删除' });
});

// 查看班级教师列表
router.get('/:id/teachers', (req, res) => {
  const cls = get('SELECT * FROM classes WHERE id = ?', [req.params.id]);
  if (!cls) return res.status(404).json({ error: '班级不存在' });
  // 验证访问权限：管理员或该班教师
  if (!req.user.is_admin) {
    const membership = get('SELECT * FROM class_teachers WHERE class_id = ? AND teacher_id = ?', [req.params.id, req.user.id]);
    if (!membership) return res.status(403).json({ error: '无权访问' });
  }
  const teachers = all(`
    SELECT u.id, u.username, u.is_admin,
       CASE WHEN u.id = c.teacher_id THEN 1 ELSE 0 END as is_homeroom
    FROM class_teachers ct
    JOIN users u ON u.id = ct.teacher_id
    JOIN classes c ON c.id = ct.class_id
    WHERE ct.class_id = ?
    ORDER BY is_homeroom DESC, ct.created_at ASC
  `, [req.params.id]);
  res.json({ classId: parseInt(req.params.id), teachers });
});

module.exports = router;