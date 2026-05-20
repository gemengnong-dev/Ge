const fs = require('fs');
const SQL = require('sql.js');
const DB_PATH = '/root/classroom-system/classroom.db';

async function fixDB() {
  const SQLInstance = await SQL();
  let db;
  
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQLInstance.Database(buffer);
    console.log('数据库加载成功');
  } else {
    db = new SQLInstance.Database();
    console.log('创建新数据库');
  }
  
  // 添加 exp 列
  try {
    db.run('ALTER TABLE users ADD COLUMN exp INTEGER DEFAULT 0');
    console.log('✓ users.exp 列添加成功');
  } catch (e) {
    console.log('✗ users.exp 列已存在或失败:', e.message);
  }
  
  // 创建 exp_logs 表
  try {
    db.run(`
      CREATE TABLE IF NOT EXISTS exp_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        exp_change INTEGER NOT NULL,
        source TEXT NOT NULL,
        source_id INTEGER,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    console.log('✓ exp_logs 表创建成功');
  } catch (e) {
    console.log('✗ exp_logs 表创建失败:', e.message);
  }
  
  // 保存
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
  console.log('数据库保存成功');
}

fixDB().catch(console.error);
