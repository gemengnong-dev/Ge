const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'classroom.db');
let db = null;

async function initDB() {
  const SQL = await initSqlJs();
  try {
    if (fs.existsSync(DB_PATH)) {
      const fileBuffer = fs.readFileSync(DB_PATH);
      db = new SQL.Database(fileBuffer);
    } else {
      db = new SQL.Database();
    }
  } catch (e) {
    db = new SQL.Database();
  }

  // ========== 原有表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT CHECK(role IN ('teacher','student')) NOT NULL,
    real_name TEXT DEFAULT NULL,
    student_id TEXT UNIQUE DEFAULT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  // 兼容旧数据库：尝试添加缺失字段
  try { db.run(`ALTER TABLE users ADD COLUMN real_name TEXT DEFAULT NULL`); } catch(e) {}
  try { db.run(`ALTER TABLE users ADD COLUMN student_id TEXT UNIQUE DEFAULT NULL`); } catch(e) {}
  try { db.run(`ALTER TABLE users ADD COLUMN exp INTEGER DEFAULT 0`); } catch(e) {}
  try { db.run(`ALTER TABLE users ADD COLUMN diligence_points INTEGER DEFAULT 0`); } catch(e) {}
  try { db.run(`ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0`); } catch(e) {}
  console.log('[db.js] 用户表字段已检查');

  db.run(`CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    teacher_id INTEGER NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS class_members (
    class_id INTEGER,
    student_id INTEGER,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (class_id, student_id),
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    due_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assignment_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    content TEXT,
    file_path TEXT,
    grade INTEGER,
    feedback TEXT,
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS submission_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id INTEGER NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT,
    file_type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE
  )`);

  // ========== 宠物系统表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS pets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER UNIQUE NOT NULL,
    species TEXT,
    element TEXT CHECK(element IN ('etymo','order','sprachgefuehl')),
    rarity TEXT CHECK(rarity IN ('N','R','SR','SSR','UR')),
    level INTEGER DEFAULT 1,
    exp INTEGER DEFAULT 0,
    diligence_points INTEGER DEFAULT 0,
    is_hatched INTEGER DEFAULT 0,
    is_evolving INTEGER DEFAULT 0,
    skill_slot_1 TEXT,
    skill_slot_2 TEXT,
    skill_slot_3 TEXT,
    skill_slot_4 TEXT,
    hp_base INTEGER,
    atk_base INTEGER,
    def_base INTEGER,
    spd_base INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS skill_inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    skill_code TEXT NOT NULL,
    count INTEGER DEFAULT 1,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS battles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attacker_student_id INTEGER NOT NULL,
    defender_student_id INTEGER NOT NULL,
    winner_id INTEGER,
    battle_log TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (attacker_student_id) REFERENCES users(id),
    FOREIGN KEY (defender_student_id) REFERENCES users(id)
  )`);

  // ========== 作业系统表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS homework (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    class_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    question_type TEXT CHECK(question_type IN ('choice','judgment','fillblank','shortanswer','essay')) NOT NULL,
    question_text TEXT NOT NULL,
    options TEXT,
    correct_answer TEXT,
    explanation TEXT,
    max_score INTEGER DEFAULT 100,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacher_id) REFERENCES users(id),
    FOREIGN KEY (class_id) REFERENCES classes(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS homework_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    homework_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    answer_text TEXT,
    answer_image_path TEXT,
    ocr_result TEXT,
    score INTEGER,
    feedback TEXT,
    graded_by TEXT CHECK(graded_by IN ('auto','teacher','llm')),
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (homework_id) REFERENCES homework(id),
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);

  // ========== 勤学点发放记录表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS diligence_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    points INTEGER NOT NULL,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (teacher_id) REFERENCES users(id)
  )`);

  // ========== 消消乐游戏记录表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS match3_games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    player1_id INTEGER NOT NULL,
    player2_id INTEGER,
    winner_id INTEGER,
    player1_score INTEGER DEFAULT 0,
    player2_score INTEGER DEFAULT 0,
    game_mode TEXT CHECK(game_mode IN ('practice','pk')) NOT NULL,
    duration INTEGER DEFAULT 60,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player1_id) REFERENCES users(id),
    FOREIGN KEY (player2_id) REFERENCES users(id),
    FOREIGN KEY (winner_id) REFERENCES users(id)
  )`);

  // ========== 消消乐单词库表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS match3_words (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT UNIQUE NOT NULL,
    translation TEXT,
    difficulty INTEGER DEFAULT 1,
    book TEXT DEFAULT '必修一',
    unit INTEGER DEFAULT 1,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
  )`);
  
  // 兼容旧数据库：尝试添加缺失字段
  try { db.run(`ALTER TABLE match3_words ADD COLUMN book TEXT DEFAULT '必修一'`); } catch(e) {}
  try { db.run(`ALTER TABLE match3_words ADD COLUMN unit INTEGER DEFAULT 1`); } catch(e) {}

  // ========== 消消乐排行榜记录表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS match3_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    book TEXT NOT NULL,
    unit INTEGER NOT NULL,
    best_time INTEGER NOT NULL,
    best_score INTEGER DEFAULT 0,
    played_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);

  // ========== 消消乐每日限制表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS match3_daily_limit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER UNIQUE NOT NULL,
    date TEXT NOT NULL,
    free_plays INTEGER DEFAULT 3,
    paid_plays INTEGER DEFAULT 0,
    last_play_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);
  // ========== 战斗每日限制表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS battle_daily_limit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER UNIQUE NOT NULL,
    date TEXT NOT NULL,
    free_battles INTEGER DEFAULT 3,
    paid_battles INTEGER DEFAULT 0,
    last_battle_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);
  // ========== 经验获取记录表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS exp_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    exp_change INTEGER NOT NULL,
    source TEXT NOT NULL,
    source_id INTEGER,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);
  try { db.run(`ALTER TABLE exp_logs ADD COLUMN description TEXT`); } catch(e) {}

  // ========== 成绩表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS grades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    exam_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    student_id INTEGER NOT NULL,
    score REAL NOT NULL,
    max_score REAL DEFAULT 100,
    remark TEXT,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS class_teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(class_id, teacher_id),
    FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE
  )`);
  try { db.run(`CREATE INDEX IF NOT EXISTS idx_grades_class_exam ON grades(class_id, exam_name)`); } catch(e) {}
  try { db.run(`CREATE INDEX IF NOT EXISTS idx_grades_student ON grades(student_id)`); } catch(e) {}
  console.log('[db.js] 成绩表就绪');

  saveDB();
  return db;
}

function saveDB() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

function run(sql, params = []) {
  const info = db.run(sql, params);
  saveDB();
  return { lastInsertRowid: info?.lastInsertRowid || 0 };
}

// 批量操作：不自动保存（用于循环场景，避免多次全库写入磁盘）
function runBatch(sql, params = []) {
  const info = db.run(sql, params);
  return { lastInsertRowid: info?.lastInsertRowid || 0 };
}

function get(sql, params = []) {
  const result = db.exec(sql, params);
  if (!result.length || !result[0].values.length) return null;
  const columns = result[0].columns;
  const values = result[0].values[0];
  const obj = {};
  columns.forEach((col, i) => { obj[col] = values[i]; });
  return obj;
}

function all(sql, params = []) {
  const result = db.exec(sql, params);
  if (!result.length) return [];
  const columns = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => { obj[col] = row[i]; });
    return obj;
  });
}

module.exports = { initDB, run, get, all, runBatch, saveDB };