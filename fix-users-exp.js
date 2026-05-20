const fs = require('fs');
const SQL = require('sql.js');
const DB_PATH = '/root/classroom-system/classroom.db';

async function fix() {
  const SQLInstance = await SQL();
  const buffer = fs.readFileSync(DB_PATH);
  const db = new SQLInstance.Database(buffer);
  
  // 检查 users 表结构
  const cols = db.exec('PRAGMA table_info(users)');
  console.log('当前 users 表结构:');
  cols[0].values.forEach(col => console.log('  -', col[1]));
  
  // 检查是否有 exp 列
  const hasExp = cols[0].values.some(col => col[1] === 'exp');
  if (!hasExp) {
    console.log('\n正在添加 exp 列...');
    db.run('ALTER TABLE users ADD COLUMN exp INTEGER DEFAULT 0');
    const data = db.export();
    const newBuffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, newBuffer);
    console.log('✓ exp 列添加成功');
  } else {
    console.log('\n✓ exp 列已存在');
  }
  
  // 再次检查
  const cols2 = db.exec('PRAGMA table_info(users)');
  console.log('\n修复后 users 表结构:');
  cols2[0].values.forEach(col => console.log('  -', col[1]));
}
fix().catch(console.error);
