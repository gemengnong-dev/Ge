const express = require('express');
const { run, get, all } = require('../db');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// ========= 文件上传配置 =========
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.doc', '.docx', '.ppt', '.pptx', '.pdf', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件类型（仅支持图片、Word、PPT、PDF）'));
    }
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB限制
});

// ========= 路由 =========

// 创建作业（教师）
router.post('/create', upload.array('attachments', 5), (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可布置作业' });
  const { classId, title, description, dueDate } = req.body;
  if (!classId || !title) return res.status(400).json({ error: '缺少必填字段' });

  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权在此班级布置作业' });

  try {
    const result = run('INSERT INTO assignments (class_id, title, description, due_date) VALUES (?, ?, ?, ?)',
      [classId, title, description || '', dueDate || null]);
    const assignmentId = result.lastInsertRowid;

    // 保存附件路径
    if (req.files && req.files.length > 0) {
      const attachments = req.files.map(f => `/uploads/${f.filename}`);
      run('UPDATE assignments SET attachments = ? WHERE id = ?', [JSON.stringify(attachments), assignmentId]);
    }

    res.json({ message: '作业已发布', assignmentId });
  } catch (e) {
    res.status(500).json({ error: '发布失败：' + e.message });
  }
});

// 获取班级作业列表
router.get('/class/:classId', (req, res) => {
  const cls = get('SELECT * FROM classes WHERE id = ?', [req.params.classId]);
  if (!cls) return res.status(404).json({ error: '班级不存在' });

  if (cls.teacher_id !== req.user.id) {
    if (req.user.role === 'student') {
      const member = get('SELECT * FROM class_members WHERE class_id = ? AND student_id = ?', [req.params.classId, req.user.id]);
      if (!member) return res.status(403).json({ error: '你不是该班级成员' });
    } else {
      return res.status(403).json({ error: '无权查看' });
    }
  }

  const assignments = all('SELECT * FROM assignments WHERE class_id = ? ORDER BY created_at DESC', [req.params.classId]);
  
  // 解析附件路径
  assignments.forEach(a => {
    if (a.attachments) {
      try { a.attachments = JSON.parse(a.attachments); } catch(e) { a.attachments = []; }
    } else {
      a.attachments = [];
    }
  });
  
  res.json(assignments);
});

// 提交作业（学生）- 支持文件上传
router.post('/submit', upload.array('files', 5), (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可提交作业' });
  const { assignmentId, content } = req.body;
  if (!assignmentId) return res.status(400).json({ error: '缺少作业ID' });

  const assignment = get('SELECT * FROM assignments WHERE id = ?', [assignmentId]);
  if (!assignment) return res.status(404).json({ error: '作业不存在' });

  // 处理上传的文件
  const filePaths = [];
  if (req.files && req.files.length > 0) {
    req.files.forEach(f => {
      filePaths.push(`/uploads/${f.filename}`);
    });
  }

  const existing = get('SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?', [assignmentId, req.user.id]);
  
  try {
    if (existing) {
      // 更新已有提交
      run("UPDATE submissions SET content = ?, submitted_at = datetime('now') WHERE id = ?", [content || '', existing.id]);
      
      // 删除旧文件记录
      run('DELETE FROM submission_files WHERE submission_id = ?', [existing.id]);
      
      // 插入新文件记录
      filePaths.forEach(fp => {
        run('INSERT INTO submission_files (submission_id, file_path, file_name) VALUES (?, ?, ?)',
          [existing.id, fp, req.files.find(f => `/uploads/${f.filename}` === fp)?.originalname || '']);
      });
      
      res.json({ message: '提交已更新' });
    } else {
      // 新提交
      const result = run('INSERT INTO submissions (assignment_id, student_id, content) VALUES (?, ?, ?)', 
        [assignmentId, req.user.id, content || '']);
      const submissionId = result.lastInsertRowid;
      
      // 插入文件记录
      filePaths.forEach(fp => {
        run('INSERT INTO submission_files (submission_id, file_path, file_name) VALUES (?, ?, ?)',
          [submissionId, fp, req.files.find(f => `/uploads/${f.filename}` === fp)?.originalname || '']);
      });
      
      res.json({ message: '提交成功' });
    }
  } catch (e) {
    res.status(500).json({ error: '提交失败：' + e.message });
  }
});

// 获取作业提交列表（教师）
router.get('/submissions/:assignmentId', (req, res) => {
  const assignment = get('SELECT * FROM assignments WHERE id = ?', [req.params.assignmentId]);
  if (!assignment) return res.status(404).json({ error: '作业不存在' });

  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [assignment.class_id, req.user.id]);
  if (!cls && req.user.role !== 'teacher') return res.status(403).json({ error: '无权查看' });

  const submissions = all(`
    SELECT s.*, u.username
    FROM submissions s
    JOIN users u ON u.id = s.student_id
    WHERE s.assignment_id = ?
    ORDER BY s.submitted_at DESC
  `, [req.params.assignmentId]);
  
  // 加载每个提交的文件
  submissions.forEach(s => {
    s.files = all('SELECT * FROM submission_files WHERE submission_id = ?', [s.id]);
  });
  
  res.json(submissions);
});

// 获取我的提交（学生）
router.get('/my-submission/:assignmentId', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可查看' });
  const submission = get('SELECT * FROM submissions WHERE assignment_id = ? AND student_id = ?', [req.params.assignmentId, req.user.id]);
  
  if (submission) {
    submission.files = all('SELECT * FROM submission_files WHERE submission_id = ?', [submission.id]);
  }
  
  res.json(submission || null);
});

// 评分（教师）
router.put('/grade/:submissionId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可评分' });
  const { grade, feedback } = req.body;
  if (grade === undefined) return res.status(400).json({ error: '缺少分数' });

  const submission = get('SELECT * FROM submissions WHERE id = ?', [req.params.submissionId]);
  if (!submission) return res.status(404).json({ error: '提交不存在' });

  const assignment = get('SELECT * FROM assignments WHERE id = ?', [submission.assignment_id]);
  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [assignment.class_id, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权评分' });

  run("UPDATE submissions SET grade = ?, feedback = ? WHERE id = ?", [grade, feedback || '', req.params.submissionId]);
  res.json({ message: '评分已保存' });
});

// 获取作业详情
router.get('/:id', (req, res) => {
  const assignment = get('SELECT * FROM assignments WHERE id = ?', [req.params.id]);
  if (!assignment) return res.status(404).json({ error: '作业不存在' });
  
  // 解析附件
  if (assignment.attachments) {
    try { assignment.attachments = JSON.parse(assignment.attachments); } catch(e) { assignment.attachments = []; }
  } else {
    assignment.attachments = [];
  }
  
  res.json(assignment);
});

module.exports = router;
