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

async function start() {
  await initDB();
  app.listen(PORT, () => {
    console.log(`班级管理系统运行在 http://localhost:${PORT}`);
  });
}

start();