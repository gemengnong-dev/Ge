const express = require('express');
const { run, get, all } = require('../db');
const router = express.Router();

// 获取班级学生列表
router.get('/class-students/:classId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const cls = req.user.is_admin
    ? get('SELECT * FROM classes WHERE id = ?', [req.params.classId])
    : get(`SELECT c.* FROM classes c
      JOIN class_teachers ct ON ct.class_id = c.id
      WHERE c.id = ? AND ct.teacher_id = ?`, [req.params.classId, req.user.id]);
  if (!cls) return res.status(404).json({ error: '班级不存在或你未加入该班级' });

  const members = all(
    'SELECT u.id, u.real_name, u.student_id, u.exp FROM class_members cm JOIN users u ON cm.student_id = u.id WHERE cm.class_id = ?',
    [req.params.classId]
  );
  res.json({ className: cls.name, students: members });
});

// 随机点名
router.post('/random-pick/:classId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const cls = req.user.is_admin
    ? get('SELECT * FROM classes WHERE id = ?', [req.params.classId])
    : get(`SELECT c.* FROM classes c
      JOIN class_teachers ct ON ct.class_id = c.id
      WHERE c.id = ? AND ct.teacher_id = ?`, [req.params.classId, req.user.id]);
  if (!cls) return res.status(404).json({ error: '班级不存在或你未加入该班级' });

  const { excludeIds } = req.body || {};
  let members = all(
    'SELECT u.id, u.real_name, u.student_id, u.exp FROM class_members cm JOIN users u ON cm.student_id = u.id WHERE cm.class_id = ?',
    [req.params.classId]
  );

  if (excludeIds && Array.isArray(excludeIds) && excludeIds.length > 0) {
    members = members.filter(m => !excludeIds.includes(m.id));
  }

  if (members.length === 0) return res.json({ student: null, remaining: 0 });

  const idx = Math.floor(Math.random() * members.length);
  const picked = members[idx];

  res.json({
    student: { id: picked.id, real_name: picked.real_name, student_id: picked.student_id },
    remaining: members.length - 1
  });
});

// 发放奖励（点名后即时反馈）
router.post('/award', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const { studentId, diligencePoints, expPoints, reason } = req.body;
  if (!studentId) return res.status(400).json({ error: '缺少学生ID' });
  if ((!diligencePoints || diligencePoints <= 0) && (!expPoints || expPoints <= 0)) {
    return res.status(400).json({ error: '至少发放一种奖励' });
  }

  const student = get('SELECT * FROM users WHERE id = ? AND role = ?', [studentId, 'student']);
  if (!student) return res.status(404).json({ error: '学生不存在' });

  let awarded = [];

  // 勤学点 - 同时更新 users 和 pets 表
  if (diligencePoints && diligencePoints > 0) {
    run('UPDATE users SET diligence_points = COALESCE(diligence_points, 0) + ? WHERE id = ?', [diligencePoints, studentId]);
    run('UPDATE pets SET diligence_points = COALESCE(diligence_points, 0) + ? WHERE student_id = ?', [diligencePoints, studentId]);
    run('INSERT INTO diligence_log (student_id, points, reason, teacher_id) VALUES (?, ?, ?, ?)',
      [studentId, diligencePoints, reason || '随机点名回答问题', req.user.id]);
    awarded.push('勤学点+' + diligencePoints);
  }

  // 经验值：同时更新 users 和 pets 表，并自动升级（每100exp升1级）
  if (expPoints && expPoints > 0) {
    run('UPDATE users SET exp = COALESCE(exp, 0) + ? WHERE id = ?', [expPoints, studentId]);
    run('UPDATE pets SET exp = COALESCE(exp, 0) + ? WHERE student_id = ?', [expPoints, studentId]);
    // 自动升级：计算升级数 = (新经验/100) - (旧经验/100)
    run('UPDATE pets SET level = level + CAST((COALESCE(exp,0)+?)/100 AS INTEGER) - CAST(COALESCE(exp,0)/100 AS INTEGER) WHERE student_id = ?', [expPoints, studentId]);
    run('INSERT INTO exp_logs (user_id, exp_change, source, description) VALUES (?, ?, ?, ?)',
      [studentId, expPoints, 'picker', (reason || '随机点名回答问题') + '，获得' + expPoints + '经验']);
    awarded.push('EXP+' + expPoints);
  }

  res.json({ message: '奖励发放成功', awarded: awarded.join('、') });
});

module.exports = router;
