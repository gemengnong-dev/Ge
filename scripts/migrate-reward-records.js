const { initDB, run, get, all, saveDB } = require('../db');

(async () => {
  await initDB();
  console.log('=== 历史奖励记录迁移开始 ===\n');

  run(`CREATE TABLE IF NOT EXISTS teacher_reward_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL, student_name TEXT, class_id INTEGER, class_name TEXT,
    diligence_points INTEGER DEFAULT 0, exp INTEGER DEFAULT 0,
    reason TEXT, teacher_id INTEGER, teacher_name TEXT,
    created_at DATETIME, is_deleted INTEGER DEFAULT 0
  )`);

  const existingCount = get('SELECT COUNT(*) as cnt FROM teacher_reward_records WHERE is_deleted=0');
  console.log('已有记录: ' + existingCount.cnt + ' 条');

  const dLogs = all(`
    SELECT dl.id, dl.student_id, dl.teacher_id, dl.points, dl.reason, dl.created_at,
           u.username as sname, u.real_name as sreal,
           tu.username as tname, tu.real_name as treal
    FROM diligence_log dl
    LEFT JOIN users u ON u.id = dl.student_id
    LEFT JOIN users tu ON tu.id = dl.teacher_id
    ORDER BY dl.created_at
  `);
  console.log('diligence_log: ' + dLogs.length + ' 条');

  const eLogs = all(`
    SELECT id, user_id as student_id, exp_change as exp, source, description, created_at
    FROM exp_logs
    WHERE source IN ('teacher_reward','gm_grant')
    ORDER BY created_at
  `);
  console.log('exp_logs (奖励来源): ' + eLogs.length + ' 条');

  function getStudentClass(sid) {
    return get(
      `SELECT cm.class_id, c.name as class_name FROM class_members cm
       JOIN classes c ON c.id=cm.class_id WHERE cm.student_id=? LIMIT 1`,
      [sid]
    );
  }

  let inserted = 0, skipped = 0;
  const seen = new Set();

  for (const dl of dLogs) {
    const key = dl.student_id + '_' + dl.teacher_id + '_' + dl.created_at;
    if (seen.has(key)) { skipped++; continue; }
    seen.add(key);

    const studentName = dl.sreal || dl.sname || '未知学生';
    const teacherName = dl.treal || dl.tname || '未知教师';
    const cls = getStudentClass(dl.student_id);
    const dlTime = new Date(dl.created_at).getTime();

    let matchedExp = 0;
    for (const el of eLogs) {
      const elTime = new Date(el.created_at).getTime();
      if (el.student_id === dl.student_id && Math.abs(elTime - dlTime) <= 10000) {
        matchedExp += el.exp;
      }
    }

    run(`INSERT INTO teacher_reward_records (student_id,student_name,class_id,class_name,diligence_points,exp,reason,teacher_id,teacher_name,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [dl.student_id, studentName, cls?cls.class_id:null, cls?cls.class_name:'未知班级',
       dl.points, matchedExp, dl.reason||'历史奖励', dl.teacher_id, teacherName, dl.created_at]);
    inserted++;
  }

  for (const el of eLogs) {
    const elTime = new Date(el.created_at).getTime();
    let covered = false;
    for (const dl of dLogs) {
      if (el.student_id === dl.student_id && Math.abs(elTime - new Date(dl.created_at).getTime()) <= 10000) {
        covered = true; break;
      }
    }
    if (covered) continue;

    const key = 'exp_' + el.student_id + '_' + el.created_at;
    if (seen.has(key)) { skipped++; continue; }
    seen.add(key);

    const user = get('SELECT username,real_name FROM users WHERE id=?', [el.student_id]);
    const studentName = user ? (user.real_name || user.username) : '未知学生';
    const cls = getStudentClass(el.student_id);
    let reason = '历史奖励';
    if (el.description) {
      const m = el.description.match(/[\u4e00-\u9fa5]{2,10}(?:奖励|表现|优秀|发言|回答|进步|作业|考试|课堂|班级|全勤|积极|互动|综合)/);
      if (m) reason = m[0];
    }

    run(`INSERT INTO teacher_reward_records (student_id,student_name,class_id,class_name,diligence_points,exp,reason,teacher_id,teacher_name,created_at) VALUES (?,?,?,?,0,?,?,?,?,?)`,
      [el.student_id, studentName, cls?cls.class_id:null, cls?cls.class_name:'未知班级',
       el.exp, reason, null, '系统迁移', el.created_at]);
    inserted++;
  }

  saveDB();
  const finalCount = get('SELECT COUNT(*) as cnt FROM teacher_reward_records WHERE is_deleted=0');
  console.log('\n=== 迁移完成 ===');
  console.log('新增记录: ' + inserted + ' 条');
  console.log('跳过重复: ' + skipped + ' 条');
  console.log('最终总数: ' + finalCount.cnt + ' 条');
})().catch(e => { console.error('迁移失败:', e.message); process.exit(1); });
