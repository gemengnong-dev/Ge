const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { run, get } = require('../db');
const { SECRET } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { username, password, role, realName, studentId, gradeLevel, classNumber, teacherPwd } = req.body;
  if (!username || !password || !role) return res.status(400).json({ error: '缺少必填字段' });
  if (!['teacher', 'student'].includes(role)) return res.status(400).json({ error: '角色无效' });

  let isAdmin = false;
  if (role === 'teacher') {
    isAdmin = (teacherPwd === 'GMN19961213') || (req.body.adminPwd === 'GMN19961213');
  }

  if (role === 'student') {
    if (!realName || !realName.trim()) return res.status(400).json({ error: '学生必须填写真实姓名' });
    if (!studentId || !studentId.trim()) return res.status(400).json({ error: '学生必须填写学号' });
    if (!gradeLevel || !classNumber) return res.status(400).json({ error: '学生必须选择年段和班级' });
    const existingRealName = get('SELECT * FROM users WHERE real_name = ?', [realName.trim()]);
    if (existingRealName) return res.status(400).json({ error: '该真实姓名已被注册' });
    const existingStudentId = get('SELECT * FROM users WHERE student_id = ?', [studentId.trim()]);
    if (existingStudentId) return res.status(400).json({ error: '该学号已被注册' });
  }

  if (role === 'teacher') {
    if (!teacherPwd || (teacherPwd !== 'xmsz1213' && !isAdmin)) return res.status(400).json({ error: '教师注册密码错误' });
    if (!gradeLevel || !classNumber) return res.status(400).json({ error: '教师必须选择年段和班级' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    run('INSERT INTO users (username, password, role, real_name, student_id, is_admin) VALUES (?, ?, ?, ?, ?, ?)',
      [username, hash, role, role === 'student' ? realName.trim() : null, role === 'student' ? studentId.trim() : null, role === 'teacher' && isAdmin ? 1 : 0]);
    // sql.js lastInsertRowid unreliable, re-query to get userId
    const userRow = get('SELECT id FROM users WHERE username = ?', [username]);
    const userId = userRow ? userRow.id : 0;

    const className = gradeLevel + '(' + classNumber + ')班';

    if (role === 'teacher') {
      let classObj = get('SELECT * FROM classes WHERE name = ?', [className]);
      if (!classObj) {
        // 班级不存在 → 创建新班级，teacher_id 设为当前教师（班主任）
        const inviteCode = 'AUTO_' + gradeLevel + '_' + classNumber;
        run('INSERT INTO classes (name, teacher_id, invite_code) VALUES (?, ?, ?)', [className, userId, inviteCode]);
        classObj = get('SELECT id FROM classes WHERE name = ?', [className]);
      }
      // 多教师支持：通过 class_teachers 关联表绑定
      if (classObj) {
        run('INSERT OR IGNORE INTO class_teachers (class_id, teacher_id) VALUES (?, ?)', [classObj.id, userId]);
        // 如果该班级还没有班主任（teacher_id 为空或为 0），设当前教师为班主任
        const current = get('SELECT teacher_id FROM classes WHERE id = ?', [classObj.id]);
        if (!current || !current.teacher_id) {
          run('UPDATE classes SET teacher_id = ? WHERE id = ?', [userId, classObj.id]);
        }
      }
    }

    if (role === 'student') {
      let classObj = get('SELECT * FROM classes WHERE name = ?', [className]);
      if (!classObj) {
        const inviteCode = 'AUTO_' + gradeLevel + '_' + classNumber;
        run('INSERT INTO classes (name, teacher_id, invite_code) VALUES (?, ?, ?)',
          [className, 1, inviteCode]);
        const newClass = get('SELECT id FROM classes WHERE name = ?', [className]);
        classObj = newClass ? { id: newClass.id } : { id: 0 };
      }
      run('INSERT OR IGNORE INTO class_members (class_id, student_id) VALUES (?, ?)', [classObj.id, userId]);
    }

    res.json({ message: '注册成功', userId });
  } catch (e) {
    console.error('[auth] 注册错误:', e.message || e);
    if (e.message && e.message.includes('UNIQUE')) return res.status(400).json({ error: '用户名或真实姓名已存在' });
    res.status(500).json({ error: '服务器错误' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: '缺少必填字段' });
  const user = get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) return res.status(401).json({ error: '用户名或密码错误' });
  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(401).json({ error: '用户名或密码错误' });
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role, is_admin: user.is_admin }, SECRET, { expiresIn: '7d' });

  // 设置 Session（用于认证fallback）
  if (req.session) {
    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role;
    req.session.isAdmin = user.is_admin || 0;
  }

  res.json({ token, username: user.username, role: user.role, userId: user.id });
});

// 密码重置：实名验证后重置为 1234
router.post('/reset-password', async (req, res) => {
  const { username, realName, teacherPwd } = req.body;
  if (!username) return res.status(400).json({ error: '缺少用户名' });
  const user = get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) return res.status(404).json({ error: '用户不存在' });

  if (user.role === 'student') {
    if (!realName || realName.trim() !== user.real_name) {
      return res.status(400).json({ error: '实名验证失败，姓名不匹配' });
    }
  } else if (user.role === 'teacher') {
    if (!teacherPwd || teacherPwd !== 'xmsz1213') {
      return res.status(400).json({ error: '教师注册密码错误' });
    }
  }

  const hash = await bcrypt.hash('1234', 10);
  run('UPDATE users SET password = ? WHERE id = ?', [hash, user.id]);
  res.json({ message: '密码已重置为 1234' });
});

router.get('/me', (req, res) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: '未登录' });
  try {
    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, SECRET);
    res.json({ id: decoded.id, username: decoded.username, role: decoded.role });
  } catch (e) {
    res.status(403).json({ error: 'token无效' });
  }
});

module.exports = router;

// 教师通过邀请码加入班级（多教师支持）
router.post('/join-class', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可操作' });
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: '请提供邀请码' });

  const cls = get('SELECT * FROM classes WHERE invite_code = ?', [inviteCode.toUpperCase()]);
  if (!cls) return res.status(404).json({ error: '邀请码无效' });

  // 检查是否已加入
  const existing = get('SELECT * FROM class_teachers WHERE class_id = ? AND teacher_id = ?', [cls.id, req.user.id]);
  if (existing) return res.status(400).json({ error: '你已加入该班级' });

  run('INSERT OR IGNORE INTO class_teachers (class_id, teacher_id) VALUES (?, ?)', [cls.id, req.user.id]);
  res.json({ message: '已加入班级', className: cls.name, classId: cls.id });
});
