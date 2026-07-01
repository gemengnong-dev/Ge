/**
 * essay.js - 作文智能批改系统
 * 工作流：学生拍照上传 → OCR识别 → AI批改 → 反馈展示
 * OCR: 百度OCR手写识别（主）→ Tesseract.js（备）
 * AI:  DeepSeek / OpenAI-compatible API
 */

const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// ========== 文件上传配置 ==========
const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'essays');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = Date.now() + '-' + crypto.randomBytes(4).toString('hex') + ext;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];
    const ext = path.extname(file.originalname).toLowerCase();
    allowed.includes(ext) ? cb(null, true) : cb(new Error('仅支持 JPG/PNG/WebP/BMP 图片格式'));
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ========== OCR 引擎 ==========
let BaiduOcrClient = null;
try {
  BaiduOcrClient = require('baidu-aip-sdk').ocr;
} catch (e) {
  console.log('[essay] 百度OCR SDK 未安装，将降级使用 Tesseract');
}

function getBaiduClient() {
  const APP_ID = process.env.BAIDU_OCR_APP_ID || '';
  const API_KEY = process.env.BAIDU_OCR_API_KEY || '';
  const SECRET_KEY = process.env.BAIDU_OCR_SECRET_KEY || '';
  if (!APP_ID || !API_KEY || !SECRET_KEY) return null;
  return new BaiduOcrClient(APP_ID, API_KEY, SECRET_KEY);
}

async function ocrWithBaidu(imageBuffer) {
  const client = getBaiduClient();
  if (!client) throw new Error('百度OCR未配置');
  const base64 = imageBuffer.toString('base64');
  // 先用 handwriting 接口（手写体专用），失败则降级到 accurateBasic
  try {
    const result = await client.handwriting(base64);
    if (result.error_code) throw new Error(result.error_msg);
    const text = result.words_result.map(w => w.words).join('\n');
    return { text, confidence: 0.9, engine: 'baidu-handwriting' };
  } catch (e) {
    console.log('[OCR] handwriting 失败，尝试 accurateBasic:', e.message);
    const result2 = await client.accurateBasic(base64);
    if (result2.error_code) throw new Error(result2.error_msg);
    const text2 = result2.words_result.map(w => w.words).join('\n');
    return { text: text2, confidence: 0.85, engine: 'baidu-accurate' };
  }
}

let tesseractWorker = null;
async function getTesseractWorker() {
  if (tesseractWorker) return tesseractWorker;
  try {
    const { createWorker } = require('tesseract.js');
    tesseractWorker = await createWorker('eng', 1, {
      logger: m => { if (m.status === 'recognizing text') console.log('[Tesseract]', Math.round(m.progress * 100) + '%'); }
    });
    console.log('[essay] Tesseract Worker 已就绪');
    return tesseractWorker;
  } catch (e) {
    console.error('[essay] Tesseract 初始化失败:', e.message);
    return null;
  }
}

async function ocrWithTesseract(imagePath) {
  const worker = await getTesseractWorker();
  if (!worker) throw new Error('Tesseract 不可用');
  const { data } = await worker.recognize(imagePath);
  return { text: data.text.trim(), confidence: data.confidence / 100, engine: 'tesseract' };
}

async function runOCR(imagePath) {
  const imageBuffer = fs.readFileSync(imagePath);

  // 策略1: 百度OCR（手写体）
  if (BaiduOcrClient) {
    try {
      console.log('[OCR] 尝试百度手写识别...');
      return await ocrWithBaidu(imageBuffer);
    } catch (e) {
      console.log('[OCR] 百度OCR失败:', e.message);
    }
  }

  // 策略2: Tesseract.js
  try {
    console.log('[OCR] 尝试 Tesseract...');
    return await ocrWithTesseract(imagePath);
  } catch (e) {
    console.log('[OCR] Tesseract 也失败了:', e.message);
  }

  throw new Error('所有OCR引擎均不可用，请检查配置');
}

// ========== AI 批改引擎 ==========
async function callAI(systemPrompt, userPrompt) {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || '';
  const baseUrl = process.env.DEEPSEEK_BASE_URL || process.env.OPENAI_BASE_URL || 'https://api.deepseek.com';
  const model = process.env.AI_GRADING_MODEL || 'deepseek-chat';

  if (!apiKey) {
    // 没有 API Key 时返回模拟结果（用于测试/演示）
    return simulateGrading(userPrompt);
  }

  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3,
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`AI API 调用失败 [${response.status}]: ${err.slice(0, 200)}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

function simulateGrading(userPrompt) {
  // 演示模式：返回模板化反馈
  return `## 评分结果（演示模式）

**总分：18 / 25**

| 维度 | 得分 | 满分 |
|------|------|------|
| 内容 Content | 7 | 10 |
| 语言 Language | 7 | 10 |
| 结构 Structure | 4 | 5 |

### 亮点
1. 文章结构清晰，有明确的开头段落
2. 使用了一些恰当的连接词（如 "first", "finally"）

### 需改进之处
1. 部分句子存在语法错误，建议多练习基本句型
2. 词汇使用较为基础，可以尝试更多高级表达

### 修改后的范文
（请在 DeepSeek 中查看实际批改结果。配置 DEEPSEEK_API_KEY 环境变量后即可启用 AI 批改。）

### 提升建议
1. 多读英文原著，积累地道的表达方式
2. 写作后自查：主谓一致、时态、冠词使用

---
⚠️ 这是演示模式输出。配置 \`DEEPSEEK_API_KEY\` 环境变量以启用真实 AI 批改。`;
}

function parseGradingResult(aiResponse) {
  // 尝试从 AI 返回中提取结构化数据
  const totalMatch = aiResponse.match(/总分[：:]\s*(\d+\.?\d*)\s*\/?\s*(\d+)/);
  const contentMatch = aiResponse.match(/内容.*?(\d+\.?\d*)\s*\/?\s*(\d+)/);
  const languageMatch = aiResponse.match(/语言.*?(\d+\.?\d*)\s*\/?\s*(\d+)/);
  const structureMatch = aiResponse.match(/结构.*?(\d+\.?\d*)\s*\/?\s*(\d+)/);

  return {
    totalScore: totalMatch ? parseFloat(totalMatch[1]) : null,
    contentScore: contentMatch ? parseFloat(contentMatch[1]) : null,
    languageScore: languageMatch ? parseFloat(languageMatch[1]) : null,
    structureScore: structureMatch ? parseFloat(structureMatch[1]) : null,
    fullFeedback: aiResponse.trim()
  };
}

// ========== 教师端 API ==========

// POST /api/essay/create - 发布作文作业
router.post('/create', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可发布作文作业' });
  const { classId, title, prompt, wordLimit, dueDate, maxScore } = req.body;
  if (!classId || !title) return res.status(400).json({ error: '缺少必填字段（班级/标题）' });

  const cls = get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [classId, req.user.id]);
  if (!cls) return res.status(403).json({ error: '无权在此班级发布作业' });

  try {
    const result = run(
      `INSERT INTO essay_assignments (teacher_id, class_id, title, prompt, word_limit, due_date, max_score)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, classId, title, prompt || '', wordLimit || null, dueDate || null, maxScore || 25]
    );
    res.json({ success: true, assignmentId: result.lastInsertRowid });
  } catch (e) {
    console.error('[essay/create]', e.message);
    res.status(500).json({ error: '发布失败: ' + e.message });
  }
});

// GET /api/essay/assignments - 作文列表（教师看自己发布的，学生看班级的）
router.get('/assignments', (req, res) => {
  try {
    let sql, params;
    if (req.user.role === 'teacher') {
      sql = `SELECT ea.*, c.name AS class_name,
        (SELECT COUNT(*) FROM essay_submissions WHERE assignment_id = ea.id) AS submission_count
        FROM essay_assignments ea JOIN classes c ON ea.class_id = c.id
        WHERE ea.teacher_id = ? ORDER BY ea.created_at DESC`;
      params = [req.user.id];
    } else {
      sql = `SELECT ea.*, c.name AS class_name,
        (SELECT COUNT(*) FROM essay_submissions WHERE assignment_id = ea.id AND student_id = ?) AS my_submission_count,
        (SELECT es.status FROM essay_submissions es WHERE es.assignment_id = ea.id AND es.student_id = ? LIMIT 1) AS my_status
        FROM essay_assignments ea
        JOIN classes c ON ea.class_id = c.id
        JOIN class_members cm ON cm.class_id = ea.class_id AND cm.student_id = ?
        ORDER BY ea.created_at DESC`;
      params = [req.user.id, req.user.id, req.user.id];
    }
    res.json(all(sql, params));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/essay/assignment/:id - 单篇作文详情
router.get('/assignment/:id', (req, res) => {
  const essay = get(
    `SELECT ea.*, c.name AS class_name, u.real_name AS teacher_name
     FROM essay_assignments ea JOIN classes c ON ea.class_id = c.id
     JOIN users u ON ea.teacher_id = u.id WHERE ea.id = ?`,
    [req.params.id]
  );
  if (!essay) return res.status(404).json({ error: '作文作业不存在' });
  res.json(essay);
});

// GET /api/essay/submissions/:assignmentId - 教师查看所有提交
router.get('/submissions/:assignmentId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可查看' });
  const essay = get('SELECT * FROM essay_assignments WHERE id = ? AND teacher_id = ?', [req.params.assignmentId, req.user.id]);
  if (!essay) return res.status(403).json({ error: '无权查看' });

  const submissions = all(
    `SELECT es.*, u.username, u.real_name AS student_name
     FROM essay_submissions es JOIN users u ON es.student_id = u.id
     WHERE es.assignment_id = ? ORDER BY es.submitted_at DESC`,
    [req.params.assignmentId]
  );
  res.json(submissions);
});

// ========== 学生端 API ==========

// POST /api/essay/submit - 提交作文图片
router.post('/submit', upload.single('essayImage'), (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可提交' });
  const { assignmentId } = req.body;
  if (!assignmentId || !req.file) {
    return res.status(400).json({ error: '缺少作业ID或图片' });
  }

  const essay = get('SELECT * FROM essay_assignments WHERE id = ?', [assignmentId]);
  if (!essay) return res.status(404).json({ error: '作文作业不存在' });

  const imagePath = '/uploads/essays/' + req.file.filename;

  try {
    const existing = get(
      'SELECT * FROM essay_submissions WHERE assignment_id = ? AND student_id = ?',
      [assignmentId, req.user.id]
    );

    let submissionId;
    if (existing) {
      // 删除旧图片
      const oldPath = path.join(__dirname, '..', 'public', existing.image_path);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      run(
        `UPDATE essay_submissions SET image_path=?, ocr_text=NULL, ocr_confidence=NULL,
         ocr_engine=NULL, total_score=NULL, content_score=NULL, language_score=NULL,
         structure_score=NULL, feedback=NULL, status='submitted', submitted_at=CURRENT_TIMESTAMP WHERE id=?`,
        [imagePath, existing.id]
      );
      submissionId = existing.id;
    } else {
      const result = run(
        `INSERT INTO essay_submissions (assignment_id, student_id, image_path, status)
         VALUES (?, ?, ?, 'submitted')`,
        [assignmentId, req.user.id, imagePath]
      );
      submissionId = result.lastInsertRowid;
    }

    // 异步触发 OCR + 批改
    processSubmission(submissionId, path.join(__dirname, '..', 'public', imagePath));

    res.json({ success: true, submissionId, message: '提交成功，正在识别中...' });
  } catch (e) {
    console.error('[essay/submit]', e.message);
    res.status(500).json({ error: '提交失败: ' + e.message });
  }
});

// GET /api/essay/my-submission/:assignmentId - 学生查看自己的提交
router.get('/my-submission/:assignmentId', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可查看' });
  const sub = get(
    `SELECT * FROM essay_submissions WHERE assignment_id = ? AND student_id = ?`,
    [req.params.assignmentId, req.user.id]
  );
  res.json(sub || null);
});

// GET /api/essay/feedback/:submissionId - 获取批改结果
router.get('/feedback/:submissionId', (req, res) => {
  const sub = get('SELECT * FROM essay_submissions WHERE id = ?', [req.params.submissionId]);
  if (!sub) return res.status(404).json({ error: '提交不存在' });

  // 权限检查：学生只能看自己的，教师可以看所有
  if (req.user.role === 'student' && sub.student_id !== req.user.id) {
    return res.status(403).json({ error: '无权查看' });
  }
  if (req.user.role === 'teacher') {
    const essay = get('SELECT * FROM essay_assignments WHERE id = ? AND teacher_id = ?', [sub.assignment_id, req.user.id]);
    if (!essay) return res.status(403).json({ error: '无权查看' });
  }

  res.json(sub);
});

// POST /api/essay/regrade/:submissionId - 重新批改（教师手动触发）
router.post('/regrade/:submissionId', (req, res) => {
  if (req.user.role !== 'teacher') return res.status(403).json({ error: '仅教师可操作' });
  const sub = get(
    `SELECT es.* FROM essay_submissions es
     JOIN essay_assignments ea ON es.assignment_id = ea.id
     WHERE es.id = ? AND ea.teacher_id = ?`,
    [req.params.submissionId, req.user.id]
  );
  if (!sub) return res.status(403).json({ error: '无权操作' });
  if (!sub.ocr_text) return res.status(400).json({ error: '暂无OCR文本，请等待识别完成' });

  run("UPDATE essay_submissions SET status='grading' WHERE id=?", [sub.id]);

  // 异步重新批改
  gradeSubmission(sub.id);
  res.json({ message: '重新批改已触发' });
});

// POST /api/essay/confirm-ocr/:submissionId - 学生确认/修改OCR文本后触发批改
router.post('/confirm-ocr/:submissionId', (req, res) => {
  if (req.user.role !== 'student') return res.status(403).json({ error: '仅学生可操作' });
  const { correctedText } = req.body;
  const sub = get('SELECT * FROM essay_submissions WHERE id = ? AND student_id = ?', [req.params.submissionId, req.user.id]);
  if (!sub) return res.status(403).json({ error: '无权操作' });

  if (correctedText) {
    run("UPDATE essay_submissions SET ocr_text=?, status='ocr_done' WHERE id=?", [correctedText.trim(), sub.id]);
  }

  // 触发AI批改
  gradeSubmission(sub.id);
  res.json({ message: '已确认，开始批改' });
});

// ========== 异步处理管道 ==========

async function processSubmission(submissionId, imagePath) {
  try {
    // 步骤1: OCR
    run("UPDATE essay_submissions SET status='ocr_processing' WHERE id=?", [submissionId]);
    const ocrResult = await runOCR(imagePath);

    run(
      "UPDATE essay_submissions SET ocr_text=?, ocr_confidence=?, ocr_engine=?, status='ocr_done' WHERE id=?",
      [ocrResult.text, ocrResult.confidence, ocrResult.engine, submissionId]
    );
    console.log(`[essay] OCR完成 [#${submissionId}]: ${ocrResult.engine}, ${ocrResult.text.length} 字符`);

    // 步骤2: AI 批改
    await gradeSubmission(submissionId);

  } catch (e) {
    console.error(`[essay] 处理失败 [#${submissionId}]:`, e.message);
    run("UPDATE essay_submissions SET status='failed', ocr_text=COALESCE(ocr_text, ?) WHERE id=?", [e.message, submissionId]);
  }
}

async function gradeSubmission(submissionId) {
  try {
    run("UPDATE essay_submissions SET status='grading' WHERE id=?", [submissionId]);

    const sub = get(
      `SELECT es.*, ea.title, ea.prompt, ea.word_limit, ea.max_score
       FROM essay_submissions es JOIN essay_assignments ea ON es.assignment_id = ea.id
       WHERE es.id = ?`, [submissionId]
    );
    if (!sub || !sub.ocr_text) throw new Error('无OCR文本');

    const systemPrompt = `You are an experienced English teacher grading a student's handwritten essay. 
The essay was photographed and OCR'd, so there may be minor recognition errors — please account for this.
Grade based on content, language, and structure. Be constructive and encouraging.

Return your feedback in the following format:

## 评分结果

**总分：[score] / [max:${sub.max_score}]**

| 维度 | 得分 | 满分 |
|------|------|------|
| 内容 Content | [score] | [max] |
| 语言 Language | [score] | [max] |
| 结构 Structure | [score] | [max] |

### 亮点 Highlights
- [point 1]
- [point 2]
- [point 3]

### 需改进之处 Areas for Improvement
1. [Original error] → [Correction] — [Brief explanation]
2. ...

### 修改后范文 Improved Version
[Rewrite the essay with corrections while preserving the student's voice and ideas]

### 针对性提升建议 Specific Advice
1. [Actionable advice 1]
2. [Actionable advice 2]`;

    const userPrompt = `【作文题目】${sub.prompt || sub.title}
${sub.word_limit ? '【字数要求】' + sub.word_limit + '词' : ''}

【学生作文原文】
${sub.ocr_text}

请批改这篇作文，严格按照系统提示的格式输出。`;

    const aiResponse = await callAI(systemPrompt, userPrompt);
    const grading = parseGradingResult(aiResponse);

    run(
      `UPDATE essay_submissions
       SET total_score=?, content_score=?, language_score=?, structure_score=?,
           feedback=?, status='graded', graded_at=CURRENT_TIMESTAMP
       WHERE id=?`,
      [grading.totalScore, grading.contentScore, grading.languageScore, grading.structureScore,
       grading.fullFeedback, submissionId]
    );

    console.log(`[essay] AI批改完成 [#${submissionId}]: 总分 ${grading.totalScore}`);

  } catch (e) {
    console.error(`[essay] 批改失败 [#${submissionId}]:`, e.message);
    run("UPDATE essay_submissions SET status='grading_failed', feedback=COALESCE(feedback, '批改失败: ' || ?) WHERE id=?",
      [e.message, submissionId]);
  }
}

module.exports = router;
