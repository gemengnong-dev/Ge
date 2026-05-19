const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth');
const classRoutes = require('./routes/class');
const assignmentRoutes = require('./routes/assignment');
const petRoutes = require('./routes/pet');
const battleRoutes = require('./routes/battle');
const gmRoutes = require('./routes/teacher-gm');
const homeworkRoutes = require('./routes/homework');
const match3Routes = require('./routes/match3');
const authMiddleware = require('./middleware/auth');
const { initDB } = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/classes', authMiddleware, classRoutes);
app.use('/api/assignments', authMiddleware, assignmentRoutes);
app.use('/api/pet', authMiddleware, petRoutes);
app.use('/api/battle', authMiddleware, battleRoutes);
app.use('/api/gm', authMiddleware, gmRoutes);
app.use('/api/homework', authMiddleware, homeworkRoutes);
app.use('/api/match3', authMiddleware, match3Routes);

// 管理员清空数据接口（密码验证）
app.post('/api/admin/reset-database', (req, res) => {
  const { adminPassword } = req.body;
  if (adminPassword !== '19961213') {
    return res.status(403).json({ error: '管理员密码错误' });
  }
  
  const { run } = require('./db');
  try {
    // 清空所有数据表（保留表结构）
    run('DELETE FROM submission_files');
    run('DELETE FROM submissions');
    run('DELETE FROM assignments');
    run('DELETE FROM diligence_log');
    run('DELETE FROM battles');
    run('DELETE FROM skill_inventory');
    run('DELETE FROM pets');
    run('DELETE FROM class_members');
    run('DELETE FROM classes');
    run('DELETE FROM users');
    
    res.json({ 
      message: '数据库已清空',
      cleared: ['users', 'classes', 'class_members', 'assignments', 'submissions', 
                'submission_files', 'pets', 'skill_inventory', 'battles', 'diligence_log']
    });
  } catch (e) {
    res.status(500).json({ error: '清空失败: ' + e.message });
  }
});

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