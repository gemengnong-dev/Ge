const express = require('express');
const { run, get, all } = require('../db');

const router = express.Router();

// 教师查看班级学生的宠物和积分
router.get('/class-stats/:classId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const cls = get('SELECT * FROM classes WHERE id=? AND teacher_id=?', [req.params.classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权访问此班级' });

  const students = all(`
    SELECT u.id, u.username, p.diligence_points, p.level, p.exp, p.is_hatched, p.species, p.element, p.rarity
    FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    LEFT JOIN pets p ON p.student_id = u.id
    WHERE cm.class_id = ?
    ORDER BY u.username
  `, [req.params.classId]);

  res.json(students);
});

// 发放资源（勤学点、经验值）
router.post('/grant', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可操作' });

  const { studentIds, diligencePoints, exp } = req.body;
  if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ error: '请选择至少一个学生' });
  }

  const dp = parseInt(diligencePoints) || 0;
  const xp = parseInt(exp) || 0;
  if (dp === 0 && xp === 0) return res.status(400).json({ error: '请输入要发放的资源量' });

  let updated = 0;
  for (const sid of studentIds) {
    // 确保宠物存在
    let pet = get('SELECT * FROM pets WHERE student_id=?', [sid]);
    if (!pet) {
      run('INSERT INTO pets (student_id) VALUES (?)', [sid]);
      pet = get('SELECT * FROM pets WHERE student_id=?', [sid]);
    }

    if (dp > 0) {
      run('UPDATE pets SET diligence_points=diligence_points+? WHERE student_id=?', [dp, sid]);
    }
    if (xp > 0) {
      // 经验值增加可能导致升级（每100exp升1级）
      run('UPDATE pets SET exp=exp+?, level=level+CAST((exp+?)/100 AS INTEGER) WHERE student_id=?', [xp, xp, sid]);
    }
    updated++;
  }

  res.json({ message: `已为 ${updated} 名学生发放 ${dp} 勤学点、${xp} 经验值` });
});

module.exports = router;