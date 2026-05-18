const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth');
const classRoutes = require('./routes/class');
const assignmentRoutes = require('./routes/assignment');
const petRoutes = require('./routes/pet');
const battleRoutes = require('./routes/battle');
const gmRoutes = require('./routes/teacher-gm');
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