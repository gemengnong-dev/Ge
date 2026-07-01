require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const authRoutes = require('./routes/auth');
const classRoutes = require('./routes/class');
const assignmentRoutes = require('./routes/assignment');
const petRoutes = require('./routes/pet');
const battleRoutes = require('./routes/battle');
const gmRoutes = require('./routes/teacher-gm');
const homeworkRoutes = require('./routes/homework');
const match3Routes = require('./routes/match3');

const ollamaRoutes = require('./routes/ollama');
const gradeRoutes = require('./routes/grades');
const essayRoutes = require('./routes/essay');
const teacherRewardRoutes = require('./routes/teacher-rewards');
const authMiddleware = require('./middleware/auth');
const { initDB } = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// V19: JSON parse error logging — 捕获 body-parser 错误并记录 URL
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.error('[JSON-PARSE-ERROR]', req.method, req.url, 'Body preview:', String(err.body || '').slice(0, 120));
  }
  next(err);
});

// Session 配置（用于认证fallback）
app.use(session({
  secret: 'classroom-session-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 } // 7天，HTTP环境不用secure
}));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/classes', authMiddleware, classRoutes);
app.use('/api/assignments', authMiddleware, assignmentRoutes);
app.use('/api/pet', authMiddleware, petRoutes);
app.use('/api/battle', authMiddleware, battleRoutes);
app.use('/api/gm', authMiddleware, gmRoutes);
app.use('/api/homework', authMiddleware, homeworkRoutes);
app.use('/api/match3', authMiddleware, match3Routes);

app.use('/api/ollama', authMiddleware, ollamaRoutes);
app.use('/api/grades', authMiddleware, gradeRoutes);
app.use('/api/essay', authMiddleware, essayRoutes);
app.use('/api/teacher-rewards', authMiddleware, teacherRewardRoutes);
const pickerRoutes = require('./routes/picker');
const farmRoutes = require('./routes/farm');
const guideRoutes = require('./routes/guide');
app.use('/api/picker', authMiddleware, pickerRoutes);

// 管理员清空数据接口（密码验证）
app.post('/api/admin/reset-database', (req, res) => {
  const { adminPassword } = req.body;
  if (adminPassword !== '19961213') {
    return res.status(403).json({ error: '管理员密码错误' });
  }
  
  const { run } = require('./db');
  try {
    // 清空所有数据表（保留表结构）
    // 注意：必须按照外键依赖顺序删除，避免引用错误
    
    // 1. 先删除有外键依赖的表
    run('DELETE FROM submission_files');       // 依赖 submissions
    run('DELETE FROM submissions');             // 依赖 assignments, users
    run('DELETE FROM assignments');             // 依赖 users, classes
    run('DELETE FROM diligence_log');          // 依赖 users
    run('DELETE FROM battles');                // 依赖 users, pets
    run('DELETE FROM skill_inventory');        // 依赖 users, pets
    run('DELETE FROM pets');                   // 依赖 users
    run('DELETE FROM class_members');          // 依赖 users, classes
    run('DELETE FROM match3_records');         // 依赖 users（排行榜）
    run('DELETE FROM match3_daily_limit');    // 依赖 users
    run('DELETE FROM exp_logs');               // 依赖 users
    run('DELETE FROM battle_daily_limit');     // 依赖 users
    run('DELETE FROM essay_submissions');       // 依赖 essay_assignments, users
    run('DELETE FROM essay_assignments');       // 依赖 users, classes
    
    // 2. 最后删除主表
    run('DELETE FROM classes');                // 依赖 users（teacher_id）
    run('DELETE FROM users');
    
    res.json({ 
      message: '数据库已清空（含排行榜数据）',
      cleared: [
        'users', 'classes', 'class_members', 
        'assignments', 'submissions', 'submission_files',
        'pets', 'skill_inventory', 'battles', 'diligence_log',
        'match3_records', 'match3_daily_limit', 
        'exp_logs', 'battle_daily_limit',
        'essay_assignments', 'essay_submissions'
      ]
    });
  } catch (e) {
    console.error('重置数据库失败:', e);
    res.status(500).json({ error: '清空失败: ' + e.message });
  }
});

app.use('/api/farm', authMiddleware, farmRoutes);
app.use('/api/guide', authMiddleware, guideRoutes);
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 防止未捕获异常导致进程崩溃
process.on('uncaughtException', (err) => {
  console.error('未捕获异常:', err.message || err);
});
process.on('unhandledRejection', (reason) => {
  console.error('未处理的Promise拒绝:', reason);
});

async function start() {
  try {
    await initDB();
    app.listen(PORT, () => {
      console.log(`班级管理系统运行在 http://localhost:${PORT}`);
    });
  } catch (e) {
    console.error('启动失败:', e.message || e);
    process.exit(1);
  }
}

start();
