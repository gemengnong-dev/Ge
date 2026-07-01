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

  // ========== 农场系统表 ==========
  // 种子商品表
  db.run(`CREATE TABLE IF NOT EXISTS farm_seeds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    emoji TEXT DEFAULT '🌱',
    grow_seconds INTEGER DEFAULT 300,
    harvest_amount INTEGER DEFAULT 1,
    price INTEGER DEFAULT 10,
    unlocked_by_pet_level INTEGER DEFAULT 0
  )`);
  // 插入默认种子（如果为空）
  const seedCount = db.exec("SELECT COUNT(*) as c FROM farm_seeds")[0]?.values[0][0] || 0;
  if (seedCount === 0) {
    const insertSeeds = [
      ['小麦', '🌾', 120, 2, 5, 0],
      ['番茄', '🍅', 300, 2, 10, 0],
      ['玉米', '🌽', 480, 3, 15, 1],
      ['草莓', '🍓', 600, 2, 20, 2],
      ['南瓜', '🎃', 900, 4, 25, 3],
      ['西瓜', '🍉', 1200, 5, 35, 5],
      ['人参果', '🍑', 1800, 3, 50, 8],
      ['智慧果', '🍎', 3600, 2, 80, 12],
    ];
    const stmt = db.prepare('INSERT INTO farm_seeds (name,emoji,grow_seconds,harvest_amount,price,unlocked_by_pet_level) VALUES (?,?,?,?,?,?)');
    for (const s of insertSeeds) { stmt.run(s); }
    stmt.free();
  }

  // 用户农田（每用户多块地）
  db.run(`CREATE TABLE IF NOT EXISTS farm_plots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    plot_index INTEGER NOT NULL,
    seed_id INTEGER,
    planted_at DATETIME,
    status TEXT CHECK(status IN ('empty','growing','ready')) DEFAULT 'empty',
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (seed_id) REFERENCES farm_seeds(id),
    UNIQUE(student_id, plot_index)
  )`);

  // 农作物库存
  db.run(`CREATE TABLE IF NOT EXISTS farm_inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    seed_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 0,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (seed_id) REFERENCES farm_seeds(id),
    UNIQUE(student_id, seed_id)
  )`);

  // 烹饪食谱
  db.run(`CREATE TABLE IF NOT EXISTS farm_recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    emoji TEXT DEFAULT '🍲',
    ingredients TEXT NOT NULL,
    aroma_strength INTEGER DEFAULT 3,
    reward_dp INTEGER DEFAULT 5,
    reward_exp INTEGER DEFAULT 10,
    unlocked_by_pet_level INTEGER DEFAULT 0
  )`);
  const recipeCount = db.exec("SELECT COUNT(*) as c FROM farm_recipes")[0]?.values[0][0] || 0;
  if (recipeCount === 0) {
    const insertRecipes = [
      ['番茄沙拉', '🥗', JSON.stringify([[1,1]]), 2, 3, 5, 0],
      ['玉米浓汤', '🍲', JSON.stringify([[3,1],[0,1]]), 3, 5, 10, 1],
      ['水果拼盘', '🍇', JSON.stringify([[4,1],[5,1]]), 4, 8, 15, 3],
      ['南瓜灯', '🎃', JSON.stringify([[5,2]]), 5, 10, 20, 5],
      ['西瓜冰沙', '🧊', JSON.stringify([[5,1],[6,1]]), 6, 15, 30, 8],
      ['智慧盛宴', '🍽️', JSON.stringify([[7,2],[6,1],[4,1]]), 8, 25, 50, 12],
    ];
    const stmt2 = db.prepare('INSERT INTO farm_recipes (name,emoji,ingredients,aroma_strength,reward_dp,reward_exp,unlocked_by_pet_level) VALUES (?,?,?,?,?,?,?)');
    for (const r of insertRecipes) { stmt2.run(r); }
    stmt2.free();
  }

  // 香气记录（吸引宠物的香气气泡）
  db.run(`CREATE TABLE IF NOT EXISTS farm_aromas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    recipe_id INTEGER NOT NULL,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (recipe_id) REFERENCES farm_recipes(id)
  )`);

  // ========== 教师奖励台账表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS teacher_reward_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    student_name TEXT NOT NULL,
    class_id INTEGER,
    class_name TEXT NOT NULL,
    diligence_points INTEGER DEFAULT 0,
    exp INTEGER DEFAULT 0,
    reason TEXT NOT NULL DEFAULT '日常奖励',
    teacher_id INTEGER NOT NULL,
    teacher_name TEXT,
    created_at DATETIME DEFAULT (datetime('now','localtime')),
    is_deleted INTEGER DEFAULT 0,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (class_id) REFERENCES classes(id),
    FOREIGN KEY (teacher_id) REFERENCES users(id)
  )`);
  console.log('[db.js] 教师奖励台账表就绪');

  // ========== 作文智能批改系统表 ==========
  db.run(`CREATE TABLE IF NOT EXISTS essay_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    class_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    prompt TEXT DEFAULT '',
    word_limit INTEGER DEFAULT NULL,
    due_date TEXT DEFAULT NULL,
    max_score INTEGER DEFAULT 25,
    created_at DATETIME DEFAULT (datetime('now','localtime')),
    FOREIGN KEY (teacher_id) REFERENCES users(id),
    FOREIGN KEY (class_id) REFERENCES classes(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS essay_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assignment_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    image_path TEXT NOT NULL,
    ocr_text TEXT,
    ocr_confidence REAL DEFAULT 0,
    ocr_engine TEXT DEFAULT '',
    total_score REAL,
    content_score REAL,
    language_score REAL,
    structure_score REAL,
    feedback TEXT,
    status TEXT DEFAULT 'submitted' CHECK(status IN ('submitted','ocr_processing','ocr_done','grading','graded','grading_failed','failed')),
    submitted_at DATETIME DEFAULT (datetime('now','localtime')),
    graded_at DATETIME,
    FOREIGN KEY (assignment_id) REFERENCES essay_assignments(id),
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);
  console.log('[db.js] 作文批改系统表就绪');

  console.log('[db.js] 农场系统表就绪');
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
  db.run(sql, params);
  saveDB();
  const result = db.exec('SELECT last_insert_rowid()');
  const lastInsertRowid = (result[0] && result[0].values && result[0].values[0] && result[0].values[0][0]) || 0;
  return { lastInsertRowid };
}

// 批量操作：不自动保存（用于循环场景，避免多次全库写入磁盘）
function runBatch(sql, params = []) {
  db.run(sql, params);
  const result = db.exec('SELECT last_insert_rowid()');
  const lastInsertRowid = (result[0] && result[0].values && result[0].values[0] && result[0].values[0][0]) || 0;
  return { lastInsertRowid };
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