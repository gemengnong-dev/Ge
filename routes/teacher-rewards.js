const express = require("express");
const { run, get, all, runBatch, saveDB } = require("../db");
const router = express.Router();

// ========== 工具函数 ==========

function buildFilter(query, user) {
  const { classId, reason, studentId, startDate, endDate, minDP, maxDP } = query;
  let where = ["rr.is_deleted=0"];
  let params = [];

  if (classId) {
    if (!user.is_admin) {
      const hasAccess = get("SELECT * FROM class_teachers WHERE class_id=? AND teacher_id=?", [classId, user.id]);
      if (!hasAccess) return null;
    }
    where.push("rr.class_id=?"); params.push(parseInt(classId));
  }

  if (reason) {
    where.push("rr.reason LIKE ?"); params.push("%" + reason + "%");
  }

  if (studentId) {
    where.push("rr.student_id=?"); params.push(parseInt(studentId));
  }

  if (startDate) {
    where.push("rr.created_at>=?"); params.push(startDate + " 00:00:00");
  }
  if (endDate) {
    where.push("rr.created_at<=?"); params.push(endDate + " 23:59:59");
  }

  if (minDP !== undefined && minDP !== "") {
    where.push("rr.diligence_points>=?"); params.push(parseInt(minDP));
  }
  if (maxDP !== undefined && maxDP !== "") {
    where.push("rr.diligence_points<=?"); params.push(parseInt(maxDP));
  }

  return { where: where.join(" AND "), params };
}

// ========== 班级与学生 ==========

router.get("/classes", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  let classes;
  if (req.user.is_admin) {
    classes = all("SELECT id, name FROM classes ORDER BY name");
  } else {
    classes = all("SELECT c.id, c.name FROM classes c JOIN class_teachers ct ON ct.class_id=c.id WHERE ct.teacher_id=? ORDER BY c.name", [req.user.id]);
  }
  res.json(classes);
});

router.get("/students/:classId", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  if (!req.user.is_admin) {
    const hasAccess = get("SELECT * FROM class_teachers WHERE class_id=? AND teacher_id=?", [req.params.classId, req.user.id]);
    if (!hasAccess) return res.status(403).json({ error: "无权访问此班级" });
  }
  const students = all(`
    SELECT u.id, u.username, u.real_name,
           COALESCE(p.diligence_points,0) as diligence_points,
           COALESCE(p.level,1) as pet_level, COALESCE(p.exp,0) as exp,
           p.is_hatched, p.species, p.element, p.rarity
    FROM users u
    JOIN class_members cm ON cm.student_id=u.id
    LEFT JOIN pets p ON p.student_id=u.id
    WHERE cm.class_id=? AND u.role="student"
    ORDER BY u.username
  `, [req.params.classId]);
  res.json(students);
});

router.get("/reason-dict", (req, res) => {
  const dict = all("SELECT id, name, category, dp_default FROM reward_reason_dict ORDER BY category, id");
  res.json(dict);
});

// ========== 全量筛选统计（不受分页影响） ==========

router.get("/stats", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  const filter = buildFilter(req.query, req.user);
  if (filter === null) return res.status(403).json({ error: "无权查看此班级" });

  const stats = get("SELECT COUNT(*) as total_records, COUNT(DISTINCT rr.student_id) as total_students, COALESCE(SUM(rr.diligence_points),0) as total_dp, COALESCE(SUM(rr.exp),0) as total_exp FROM teacher_reward_records rr WHERE " + filter.where, filter.params);

  if (!stats || stats.total_records === 0) {
    return res.json({ totalRecords: 0, totalStudents: 0, totalDP: 0, totalEXP: 0, weakStudents: 0, strongStudents: 0 });
  }

  // 薄弱/优等判定
  const avgCount = stats.total_records / Math.max(stats.total_students, 1);
  const weakThreshold = Math.max(1, Math.floor(avgCount * 0.3));
  const strongThreshold = Math.ceil(avgCount * 1.7);

  const weak = get("SELECT COUNT(*) as cnt FROM (SELECT rr.student_id, COUNT(*) as cnt FROM teacher_reward_records rr WHERE " + filter.where + " GROUP BY rr.student_id HAVING cnt <= " + weakThreshold + ")", filter.params);
  const strong = get("SELECT COUNT(*) as cnt FROM (SELECT rr.student_id, COUNT(*) as cnt FROM teacher_reward_records rr WHERE " + filter.where + " GROUP BY rr.student_id HAVING cnt >= " + strongThreshold + ")", filter.params);

  res.json({
    totalRecords: stats.total_records,
    totalStudents: stats.total_students,
    totalDP: stats.total_dp,
    totalEXP: stats.total_exp,
    weakStudents: weak ? weak.cnt : 0,
    strongStudents: strong ? strong.cnt : 0
  });
});

// ========== 学生周期汇总 ==========

router.get("/summary", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  const filter = buildFilter(req.query, req.user);
  if (filter === null) return res.status(403).json({ error: "无权查看此班级" });
  const { sortBy, sortOrder } = req.query;

  const rows = all("SELECT rr.student_id, MAX(rr.student_name) as student_name, MAX(rr.class_name) as class_name, COUNT(*) as reward_count, COALESCE(SUM(rr.diligence_points),0) as total_dp, COALESCE(SUM(rr.exp),0) as total_exp FROM teacher_reward_records rr WHERE " + filter.where + " GROUP BY rr.student_id, rr.class_name", filter.params);

  const n = rows.length;
  if (n === 0) return res.json({ students: [], stats: { totalStudents: 0, avgReward: 0, weakCount: 0, strongCount: 0 } });

  const avgRw = rows.reduce((s, r) => s + r.reward_count, 0) / n;
  const top30 = [...rows].sort((a, b) => b.total_dp - a.total_dp)[Math.floor(n * 0.3)]?.total_dp || 0;

  const students = rows.map(r => ({
    ...r,
    avgDaily: r.reward_count > 0 ? (r.total_dp / r.reward_count).toFixed(1) : "0",
    rating: (r.reward_count >= avgRw * 1.7 && r.total_dp >= top30) ? "优等生"
          : (r.reward_count === 0 || r.reward_count <= avgRw * 0.3) ? "薄弱生"
          : "普通"
  }));

  const sb = sortBy || "total_dp";
  const so = (sortOrder || "DESC").toUpperCase();
  students.sort((a, b) => so === "ASC" ? (a[sb] - b[sb]) : (b[sb] - a[sb]));

  res.json({
    students,
    stats: {
      totalStudents: n,
      avgReward: Number(avgRw.toFixed(1)),
      weakCount: students.filter(s => s.rating === "薄弱生").length,
      strongCount: students.filter(s => s.rating === "优等生").length
    }
  });
});

// ========== 发放明细（分页） ==========

router.get("/records", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  const filter = buildFilter(req.query, req.user);
  if (filter === null) return res.status(403).json({ error: "无权查看此班级" });
  const { page, pageSize } = req.query;

  const countResult = get("SELECT COUNT(*) as total FROM teacher_reward_records rr WHERE " + filter.where, filter.params);
  const total = countResult ? countResult.total : 0;

  const p = parseInt(page) || 1;
  const ps = Math.min(parseInt(pageSize) || 50, 200);
  const offset = (p - 1) * ps;

  const records = all("SELECT rr.id, rr.student_id, rr.student_name, rr.class_id, rr.class_name, rr.diligence_points, rr.exp, rr.reason, rr.teacher_name, rr.created_at FROM teacher_reward_records rr WHERE " + filter.where + " ORDER BY rr.created_at DESC LIMIT ? OFFSET ?", [...filter.params, ps, offset]);

  res.json({ records, total, page: p, pageSize: ps });
});

// ========== 单学生明细 ==========

router.get("/student-detail/:studentId", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  const sid = parseInt(req.params.studentId);
  const { startDate, endDate } = req.query;

  const student = get("SELECT id, username, real_name FROM users WHERE id=?", [sid]);
  if (!student) return res.status(404).json({ error: "学生不存在" });

  let where = ["rr.student_id=?", "rr.is_deleted=0"];
  let params = [sid];
  if (startDate) { where.push("rr.created_at>=?"); params.push(startDate + " 00:00:00"); }
  if (endDate) { where.push("rr.created_at<=?"); params.push(endDate + " 23:59:59"); }
  const wc = where.join(" AND ");

  const records = all("SELECT rr.diligence_points, rr.exp, rr.reason, rr.teacher_name, rr.created_at FROM teacher_reward_records rr WHERE " + wc + " ORDER BY rr.created_at DESC", params);

  const totals = get("SELECT COUNT(*) as cnt, COALESCE(SUM(diligence_points),0) as tdp, COALESCE(SUM(exp),0) as texp FROM teacher_reward_records WHERE student_id=? AND is_deleted=0", [sid]);

  res.json({
    student: { id: student.id, name: student.real_name || student.username },
    records,
    totals: { count: totals.cnt, dp: totals.tdp, exp: totals.texp }
  });
});

// ========== 导出 CSV ==========

function csvEscape(v) {
  const s = (v !== null && v !== undefined) ? String(v) : "";
  if (s.includes(",") || s.includes("\n") || s.includes("\"")) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

router.get("/export", (req, res) => {
  if (req.user.role !== "teacher") return res.status(403).json({ error: "仅教师可访问" });
  const { startDate, endDate, type, classId, studentId } = req.query;
  if (!startDate || !endDate) return res.status(400).json({ error: "请选择日期范围" });
  const BOM = "\uFEFF";

  // 全量明细导出
  const filter = buildFilter(req.query, req.user);
  if (filter === null) return res.status(403).json({ error: "无权导出" });

  const headers = ["发放时间", "学生姓名", "班级", "勤学点", "EXP", "奖励事由", "操作老师"];

  if (type === "summary") {
    const rows = all("SELECT rr.student_name, rr.class_name, COUNT(*) as cnt, SUM(rr.diligence_points) as tdp, SUM(rr.exp) as texp FROM teacher_reward_records rr WHERE " + filter.where + " GROUP BY rr.student_id ORDER BY tdp DESC", filter.params);
    let csv = BOM + "学生姓名,班级,获奖次数,总勤学点,总EXP\n";
    rows.forEach(r => csv += [r.student_name, r.class_name, r.cnt, r.tdp, r.texp].join(",") + "\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=reward_summary.csv");
    return res.send(csv);
  }

  const records = all("SELECT rr.student_name, rr.class_name, rr.diligence_points, rr.exp, rr.reason, rr.teacher_name, rr.created_at FROM teacher_reward_records rr WHERE " + filter.where + " ORDER BY rr.created_at DESC", filter.params);

  let csv = BOM + headers.join(",") + "\n";
  records.forEach(r => {
    csv += [r.created_at, r.student_name, r.class_name, r.diligence_points, r.exp, r.reason, r.teacher_name].map(csvEscape).join(",") + "\n";
  });

  const fn = type === "student" && studentId ? "reward_student_" + studentId : "reward_records";
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=" + fn + ".csv");
  res.send(csv);
});

module.exports = router;