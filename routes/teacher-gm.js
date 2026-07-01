const express = require('express');
const { run, get, all, runBatch, saveDB } = require('../db');

const router = express.Router();

// 教师查看班级学生的宠物和积分
router.get('/class-stats/:classId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const cls = req.user.is_admin 
    ? get('SELECT * FROM classes WHERE id=?', [req.params.classId])
    : get('SELECT c.* FROM classes c JOIN class_teachers ct ON ct.class_id = c.id WHERE c.id=? AND ct.teacher_id=?', [req.params.classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权访问此班级' });

  const students = all(`
    SELECT u.id, u.username, u.real_name, p.diligence_points, p.level, p.exp, p.is_hatched, p.species, p.element, p.rarity
    FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    LEFT JOIN pets p ON p.student_id = u.id
    WHERE cm.class_id = ?
    ORDER BY u.username
  `, [req.params.classId]);
  res.json(students);
});

// 获取班级学生详细列表（含实名、宠物信息）
router.get('/students/:classId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const cls = req.user.is_admin 
    ? get('SELECT * FROM classes WHERE id=?', [req.params.classId])
    : get('SELECT c.* FROM classes c JOIN class_teachers ct ON ct.class_id = c.id WHERE c.id=? AND ct.teacher_id=?', [req.params.classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权访问此班级' });

  const students = all(`
    SELECT u.id, u.username, u.real_name, 
           p.diligence_points, p.level, p.exp, p.is_hatched, p.species, p.element, p.rarity,
           (SELECT COUNT(*) FROM skill_inventory WHERE student_id = u.id) as skill_count
    FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    LEFT JOIN pets p ON p.student_id = u.id
    WHERE cm.class_id = ? AND u.role = 'student'
    ORDER BY u.username
  `, [req.params.classId]);
  res.json(students);
});

// 删除学生账号（含宠物、技能等所有数据）
router.delete('/student-pet/:studentId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可操作' });
  
  const studentId = parseInt(req.params.studentId);
  if (isNaN(studentId) || studentId <= 0) return res.status(400).json({ error: '无效的学生ID' });
  
  // 查找学生（不依赖 class_members，直接查 users 表）
  const student = get('SELECT * FROM users WHERE id = ? AND role = ?', [studentId, 'student']);
  if (!student) return res.status(404).json({ error: '学生不存在' });
  
  // 验证教师权限：管理员可操作所有，普通教师必须是该学生的班级教师
  if (!req.user.is_admin) {
    const auth = get(`
      SELECT cm.* FROM class_members cm
      JOIN class_teachers ct ON ct.class_id = cm.class_id
      WHERE cm.student_id = ? AND ct.teacher_id = ?
    `, [studentId, req.user.id]);
    if (!auth) return res.status(403).json({ error: '无权操作此学生' });
  }
  
  // 彻底删除所有关联数据（禁用外键约束保证删除成功）
  const tables = [
    'skill_inventory', 'pets', 'diligence_log', 'grades',
    'homework_submissions', 'battles', 'match3_games',
    'match3_records', 'match3_daily_limit', 'battle_daily_limit',
    'exp_logs', 'submissions', 'class_members'
  ];
  for (const tbl of tables) {
    try { run(`DELETE FROM ${tbl} WHERE student_id = ?`, [studentId]); } catch(e) {}
  }
  
  // 最后删除用户账号
  run('DELETE FROM users WHERE id = ?', [studentId]);
  
  res.json({ message: '已删除该学生的所有数据（含账号）' });
});

// 发放资源（勤学点、经验值）
router.post('/grant', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可操作' });

  const { studentIds, diligencePoints, exp, reason, classId } = req.body;
  if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ error: '请选择至少一个学生' });
  }

  // 验证班级权限（管理员可操作所有班级）
  if (!req.user.is_admin && classId) {
    const hasAccess = get('SELECT * FROM class_teachers WHERE class_id=? AND teacher_id=?', [classId, req.user.id]);
    if (!hasAccess) return res.status(403).json({ error: '无权操作此班级' });
  }

  const dp = parseInt(diligencePoints) || 0;
  const xp = parseInt(exp) || 0;
  if (dp === 0 && xp === 0) return res.status(400).json({ error: '请输入要发放的资源量' });

  // 获取班级名称
  const classInfo = classId ? get('SELECT name FROM classes WHERE id=?', [classId]) : null;
  const className = classInfo ? classInfo.name : '未知班级';
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const teacherName = req.user.real_name || req.user.username;

  let updated = 0;
  for (const sid of studentIds) {
    const sidInt = parseInt(sid);
    
    // 获取学生姓名
    const student = get('SELECT username, real_name FROM users WHERE id=?', [sidInt]);
    const studentName = student ? (student.real_name || student.username) : String(sidInt);

    // 确保宠物存在
    let pet = get('SELECT * FROM pets WHERE student_id=?', [sidInt]);
    if (!pet) {
      runBatch('INSERT INTO pets (student_id, diligence_points) VALUES (?, 0)', [sidInt]);
    }

    // 勤学点：同时更新 users 和 pets 表（保证两边一致）
    if (dp > 0) {
      runBatch('UPDATE users SET diligence_points = COALESCE(diligence_points, 0) + ? WHERE id = ?', [dp, sidInt]);
      runBatch('UPDATE pets SET diligence_points = COALESCE(diligence_points, 0) + ? WHERE student_id = ?', [dp, sidInt]);
      // 记录勤学点发放日志
      runBatch('INSERT INTO diligence_log (student_id, teacher_id, points, reason) VALUES (?, ?, ?, ?)', 
        [sidInt, req.user.id, dp, reason || '班级奖励']);
    }
    // 经验值：同时更新 users 和 pets 表，并自动升级（每100exp升1级）
    if (xp > 0) {
      runBatch('UPDATE users SET exp = COALESCE(exp, 0) + ? WHERE id = ?', [xp, sidInt]);
      runBatch('UPDATE pets SET exp = COALESCE(exp, 0) + ? WHERE student_id = ?', [xp, sidInt]);
      // 自动升级：计算升级数 = (新经验/100) - (旧经验/100)
      runBatch('UPDATE pets SET level = level + CAST((COALESCE(exp,0)+?)/100 AS INTEGER) - CAST(COALESCE(exp,0)/100 AS INTEGER) WHERE student_id = ?', [xp, sidInt]);
      // 记录经验日志
      runBatch('INSERT INTO exp_logs (user_id, exp_change, source, description) VALUES (?, ?, ?, ?)', 
        [sidInt, xp, 'gm_grant', (reason || '班级奖励') + '，获得' + xp + '经验']);
    }

    // 写入台账表（teacher_reward_records）
    runBatch(
      `INSERT INTO teacher_reward_records (student_id, student_name, class_id, class_name, diligence_points, exp, reason, teacher_id, teacher_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [sidInt, studentName, classId || null, className, dp, xp, reason || '班级奖励', req.user.id, teacherName, now]
    );

    updated++;
  }

  // 批量操作结束后，一次性保存数据库（避免多次全库写入磁盘）
  saveDB();

  res.json({ message: `已为 ${updated} 名学生发放 ${dp} 勤学点、${xp} 经验值` });
});

// 勤学点排行榜
router.get('/ranking/:classId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可访问' });
  const cls = req.user.is_admin 
    ? get('SELECT * FROM classes WHERE id=?', [req.params.classId])
    : get('SELECT c.* FROM classes c JOIN class_teachers ct ON ct.class_id = c.id WHERE c.id=? AND ct.teacher_id=?', [req.params.classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权访问此班级' });

  const order = (req.query.order || 'DESC').toUpperCase();
  const safeOrder = ['ASC', 'DESC'].includes(order) ? order : 'DESC';
  const limit = parseInt(req.query.limit) || 20;

  const students = all(`
    SELECT u.id, u.username, u.real_name, p.diligence_points 
    FROM users u
    JOIN class_members cm ON cm.student_id = u.id
    LEFT JOIN pets p ON p.student_id = u.id
    WHERE cm.class_id = ?
    ORDER BY COALESCE(p.diligence_points, 0) ${safeOrder}
    LIMIT ?
  `, [req.params.classId, limit]);

  res.json(students);
});

module.exports = router;
