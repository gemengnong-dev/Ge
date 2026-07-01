/**
 * 投屏笔记 API
 * POST   /save-batch          - 批量保存多页笔记（新建 session）
 * POST   /update/:sessionId   - 更新已有 session（删旧页 + 插新页）
 * GET    /list                - 列出笔记列表
 * GET    /view/:id            - 获取某个session所有页面
 * DELETE /delete/:id          - 删除单页
 * DELETE /delete-session/:sessionId - 删除整个 session
 */
const express = require('express');
const router = express.Router();
const { run, get, all } = require('../db');

// 批量保存多页
router.post('/save-batch', async (req, res) => {
  try {
    const { pages, classId, title } = req.body;
    const user_id = req.userId || (req.user && req.user.id);
    if (!user_id) return res.status(401).json({ error: '未登录' });
    if (!pages || !pages.length) return res.status(400).json({ error: '无页面数据' });

    const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const ids = [];
    pages.forEach((page, i) => {
      const result = run(
        `INSERT INTO projector_notes (session_id, user_id, class_id, title, image_data, annotations_data, page_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [sessionId, user_id, classId || null, title || '', page.imageData || '', page.annotationsData || null, page.pageOrder || i]
      );
      ids.push(result.lastInsertRowid);
    });
    res.json({ success: true, ids, sessionId });
  } catch (e) {
    console.error('[projector] save-batch error:', e);
    res.status(500).json({ error: e.message });
  }
});

// 更新已有 session
router.post('/update/:sessionId', async (req, res) => {
  try {
    const { pages, classId, title } = req.body;
    const user_id = req.userId || (req.user && req.user.id);
    const { sessionId } = req.params;
    if (!user_id) return res.status(401).json({ error: '未登录' });
    if (!pages || !pages.length) return res.status(400).json({ error: '无页面数据' });

    // 删除旧页
    run(`DELETE FROM projector_notes WHERE user_id = ? AND session_id = ?`, [user_id, sessionId]);

    // 插入新页
    const ids = [];
    pages.forEach((page, i) => {
      const result = run(
        `INSERT INTO projector_notes (session_id, user_id, class_id, title, image_data, annotations_data, page_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [sessionId, user_id, classId || null, title || '', page.imageData || '', page.annotationsData || null, page.pageOrder || i]
      );
      ids.push(result.lastInsertRowid);
    });
    res.json({ success: true, ids, sessionId });
  } catch (e) {
    console.error('[projector] update error:', e);
    res.status(500).json({ error: e.message });
  }
});

// 列出笔记（按 session 分组，最近优先）
router.get('/list', async (req, res) => {
  try {
    const user_id = req.userId || (req.user && req.user.id);
    if (!user_id) return res.status(401).json({ error: '未登录' });

    const classId = req.query.classId || null;
    let sql, params;
    if (classId) {
      sql = `SELECT * FROM projector_notes WHERE user_id = ? AND class_id = ? ORDER BY created_at DESC LIMIT 200`;
      params = [user_id, classId];
    } else {
      sql = `SELECT * FROM projector_notes WHERE user_id = ? ORDER BY created_at DESC LIMIT 200`;
      params = [user_id];
    }
    const rows = all(sql, params);

    // 按 session_id 分组
    const sessionMap = {};
    rows.forEach(r => {
      const sid = r.session_id || 'single_' + r.id;
      if (!sessionMap[sid]) {
        sessionMap[sid] = {
          id: sid,
          title: r.title || '未命名',
          page_count: 0,
          created_at: r.created_at,
          class_id: r.class_id
        };
      }
      sessionMap[sid].page_count++;
      // 取最早的 created_at 作为 session 时间
      if (r.created_at < sessionMap[sid].created_at) {
        sessionMap[sid].created_at = r.created_at;
      }
    });

    // 转为数组并按时间倒序
    const notes = Object.values(sessionMap).sort((a, b) =>
      new Date(b.created_at) - new Date(a.created_at)
    );
    res.json({ notes });
  } catch (e) {
    console.error('[projector] list error:', e);
    res.status(500).json({ error: e.message });
  }
});

// 查看整个 session（所有页面）
router.get('/view/:sessionId', async (req, res) => {
  try {
    const user_id = req.userId || (req.user && req.user.id);
    if (!user_id) return res.status(401).json({ error: '未登录' });

    const pages = all(
      `SELECT * FROM projector_notes WHERE session_id = ? AND user_id = ? ORDER BY page_order ASC`,
      [req.params.sessionId, user_id]
    );
    if (!pages || pages.length === 0) return res.status(404).json({ error: '笔记不存在' });

    const note = {
      id: req.params.sessionId,
      title: pages[0].title || '未命名',
      created_at: pages[0].created_at,
      pages: pages.map(p => ({
        id: p.id,
        page_order: p.page_order,
        image_data: p.image_data,
        annotations_data: p.annotations_data
      }))
    };
    res.json({ note });
  } catch (e) {
    console.error('[projector] view error:', e);
    res.status(500).json({ error: e.message });
  }
});

// 删除单个页面
router.delete('/delete/:id', async (req, res) => {
  try {
    const user_id = req.userId || (req.user && req.user.id);
    if (!user_id) return res.status(401).json({ error: '未登录' });

    run(`DELETE FROM projector_notes WHERE id = ? AND user_id = ?`, [req.params.id, user_id]);
    res.json({ success: true });
  } catch (e) {
    console.error('[projector] delete error:', e);
    res.status(500).json({ error: e.message });
  }
});

// 删除整个 session
router.delete('/delete-session/:sessionId', async (req, res) => {
  try {
    const user_id = req.userId || (req.user && req.user.id);
    if (!user_id) return res.status(401).json({ error: '未登录' });

    run(`DELETE FROM projector_notes WHERE user_id = ? AND session_id = ?`, [user_id, req.params.sessionId]);
    res.json({ success: true });
  } catch (e) {
    console.error('[projector] delete-session error:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
