// 初始化数据库并创建表
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, 'classroom.db');

async function init() {
  const SQL = await initSqlJs();
  let db;
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  
  // 创建 match3_records 表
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
  
  // 创建 match3_daily_limit 表
  db.run(`CREATE TABLE IF NOT EXISTS match3_daily_limit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER UNIQUE NOT NULL,
    date TEXT NOT NULL,
    free_plays INTEGER DEFAULT 3,
    paid_plays INTEGER DEFAULT 0,
    last_play_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  )`);
  
  // 保存
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
  console.log('Tables created successfully');
}

init().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });