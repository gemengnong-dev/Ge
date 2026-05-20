const fs = require('fs');
const SQL = require('sql.js');
const DB_PATH = '/root/classroom-system/classroom.db';

async function checkAndFix() {
  const SQLInstance = await SQL();
  const buffer = fs.readFileSync(DB_PATH);
  const db = new SQLInstance.Database(buffer);
  
  // 检查 exp_logs 表是否存在
  const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='exp_logs'");
  if (tables.length === 0 || tables[0].values.length === 0) {
    console.log('exp_logs 表不存在，正在创建...');
    db.run(`CREATE TABLE exp_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      exp_change INTEGER NOT NULL,
      source TEXT NOT NULL,
      source_id INTEGER,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`);
    const data = db.export();
    const newBuffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, newBuffer);
    console.log('✓ exp_logs 表创建成功');
  } else {
    console.log('exp_logs 表已存在');
    // 检查列
    const cols = db.exec('PRAGMA table_info(exp_logs)');
    console.log('exp_logs 表结构:');
    cols[0].values.forEach(col => console.log('  -', col[1], col[2]));
  }
}

checkAndFix().catch(console.error);
