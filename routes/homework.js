const express = require('express');
const router = express.Router();
const db = require('../db');
const fs = require('fs');
const path = require('path');

// ========== 教师端接口 ==========

// 发布作业
router.post('/create', (req, res) => {
  const teacherId = req.userId;
  const { classId, title, questionType, questionText, options, correctAnswer, explanation, maxScore } = req.body;
  
  if (!classId || !title || !questionType || !questionText) {
    return res.status(400).json({ error: '缺少必填字段' });
  }
  
  const stmt = db.prepare(`INSERT INTO homework (teacher_id, class_id, title, question_type, question_text, options, correct_answer, explanation, max_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const result = stmt.run(teacherId, classId, title, questionType, questionText, options ? JSON.stringify(options) : null, correctAnswer, explanation, maxScore || 100);
  
  res.json({ success: true, homeworkId: result.lastInsertRowid });
});

// 查看作业列表
router.get('/list', (req, res) => {
  const teacherId = req.userId;
  const { classId } = req.query;
  
  let sql = `SELECT h.*, c.name as class_name, 
             (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id) as submission_count
             FROM homework h 
             JOIN classes c ON h.class_id = c.id
             WHERE h.teacher_id = ?`;
  let params = [teacherId];
  
  if (classId) {
    sql += ` AND h.class_id = ?`;
    params.push(classId);
  }
  
  sql += ` ORDER BY h.created_at DESC`;
  
  const stmt = db.prepare(sql);
  const homework = stmt.all(...params);
  
  res.json(homework);
});

// 查看作业提交记录
router.get('/submissions/:homeworkId', (req, res) => {
  const teacherId = req.userId;
  const { homeworkId } = req.params;
  
  // 验证是教师自己的作业
  const hw = db.prepare('SELECT * FROM homework WHERE id = ? AND teacher_id = ?').get(homeworkId, teacherId);
  if (!hw) {
    return res.status(403).json({ error: '无权限查看此作业' });
  }
  
  const submissions = db.prepare(`SELECT s.*, u.username, u.real_name 
                                 FROM homework_submissions s 
                                 JOIN users u ON s.student_id = u.id 
                                 WHERE s.homework_id = ? 
                                 ORDER BY s.submitted_at DESC`).all(homeworkId);
  
  res.json(submissions);
});

// ========== 学生端接口 ==========

// 获取待完成作业
router.get('/pending', (req, res) => {
  const studentId = req.userId;
  
  // 获取学生所在班级
  const member = db.prepare('SELECT class_id FROM class_members WHERE student_id = ?').get(studentId);
  if (!member) {
    return res.status(400).json({ error: '未加入任何班级' });
  }
  
  const homework = db.prepare(`SELECT h.*, 
                               (SELECT COUNT(*) FROM homework_submissions WHERE homework_id = h.id AND student_id = ?) as submitted
                               FROM homework h 
                               WHERE h.class_id = ? 
                               ORDER BY h.created_at DESC`).all(studentId, member.class_id);
  
  res.json(homework);
});

// 提交答案
router.post('/submit', async (req, res) => {
  const studentId = req.userId;
  const { homeworkId, answerText, answerImagePath } = req.body;
  
  if (!homeworkId) {
    return res.status(400).json({ error: '缺少作业ID' });
  }
  
  // 获取作业信息
  const homework = db.prepare('SELECT * FROM homework WHERE id = ?').get(homeworkId);
  if (!homework) {
    return res.status(404).json({ error: '作业不存在' });
  }
  
  // 检查是否已提交
  const existing = db.prepare('SELECT * FROM homework_submissions WHERE homework_id = ? AND student_id = ?').get(homeworkId, studentId);
  if (existing) {
    return res.status(400).json({ error: '已提交过此作业' });
  }
  
  let finalAnswer = answerText;
  let ocrResult = null;
  
  // 如果有图片，需要前端先OCR（Tesseract.js）
  if (answerImagePath && !answerText) {
    return res.status(400).json({ error: '请提供OCR识别后的答案文本' });
  }
  
  // 自动批改
  let score = null;
  let feedback = null;
  let gradedBy = 'auto';
  
  if (['choice', 'judgment', 'fillblank'].includes(homework.question_type)) {
    // 客观题：代码比对
    const isCorrect = answerText.trim().toLowerCase() === homework.correct_answer.trim().toLowerCase();
    score = isCorrect ? homework.max_score : 0;
    feedback = isCorrect ? '回答正确！' : `回答错误。正确答案：${homework.correct_answer}。` + (homework.explanation ? `\n解析：${homework.explanation}` : '');
    
    // 更新灵宠经验
    const exp = isCorrect ? 30 : 10;
    db.run(`UPDATE pets SET exp = exp + ? WHERE student_id = ?`, [exp, studentId]);
  } else if (['shortanswer', 'essay'].includes(homework.question_type)) {
    // 主观题：需要调用LLM API（暂用占位符）
    score = null; // 待LLM批改
    feedback = '等待AI批改...';
    gradedBy = 'pending_llm';
  }
  
  // 保存提交记录
  const stmt = db.prepare(`INSERT INTO homework_submissions (homework_id, student_id, answer_text, answer_image_path, ocr_result, score, feedback, graded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const result = stmt.run(homeworkId, studentId, finalAnswer, answerImagePath, ocrResult, score, feedback, gradedBy);
  
  res.json({
    success: true,
    submissionId: result.lastInsertRowid,
    score,
    feedback,
    gradedBy
  });
});

// 查看我的提交记录
router.get('/my-submissions', (req, res) => {
  const studentId = req.userId;
  
  const submissions = db.prepare(`SELECT s.*, h.title, h.question_type, h.max_score
                                 FROM homework_submissions s 
                                 JOIN homework h ON s.homework_id = h.id 
                                 WHERE s.student_id = ? 
                                 ORDER BY s.submitted_at DESC`).all(studentId);
  
  res.json(submissions);
});

module.exports = router;
