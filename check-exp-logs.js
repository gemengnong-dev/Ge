const fs = require('fs');
const SQL = require('sql.js');
const DB_PATH = '/root/classroom-system/classroom.db';

async function check() {
  const SQLInstance = await SQL();
  const buffer = fs.readFileSync(DB_PATH);
  const db = new SQLInstance.Database(buffer);
  
  // 检查 exp_logs 表是否有数据
  const count = db.exec('SELECT COUNT(*) as cnt FROM exp_logs');
  console.log('exp_logs 记录数:', count[0].values[0][0]);
  
  // 查看最近的记录
  const recent = db.exec('SELECT * FROM exp_logs ORDER BY id DESC LIMIT 5');
  if (recent.length > 0) {
    console.log('\n最近5条记录:');
    console.log('列名:', recent[0].columns);
    recent[0].values.forEach(row => console.log(row));
  }
  
  // 检查用户表
  const users = db.exec('SELECT id, username, real_name FROM users LIMIT 5');
  console.log('\n用户表:');
  users[0].values.forEach(row => console.log(row));
}
check();
