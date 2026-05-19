/**
 * 数据库迁移脚本：为 match3_words 表添加 book 和 unit 字段
 */

const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, 'classroom.db');

async function main() {
  try {
    console.log('开始迁移数据库...');
    
    // 读取数据库
    const buffer = fs.readFileSync(DB_PATH);
    const SQL = await initSqlJs();
    const db = new SQL.Database(buffer);
    
    // 检查并添加 book 字段
    try {
      db.run(`ALTER TABLE match3_words ADD COLUMN book TEXT DEFAULT '必修一'`);
      console.log('✅ 添加 book 字段成功');
    } catch (e) {
      console.log('⚠️ book 字段已存在，跳过');
    }
    
    // 检查并添加 unit 字段
    try {
      db.run(`ALTER TABLE match3_words ADD COLUMN unit INTEGER DEFAULT 1`);
      console.log('✅ 添加 unit 字段成功');
    } catch (e) {
      console.log('⚠️ unit 字段已存在，跳过');
    }
    
    // 保存数据库
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
    
    console.log('✅ 数据库迁移完成！');
    
    // 验证字段
    const columns = db.exec("PRAGMA table_info(match3_words)");
    console.log('\n当前 match3_words 表结构：');
    if (columns[0]) {
      columns[0].values.forEach(([cid, name, type, notnull, dflt_value, pk]) => {
        console.log(`  ${name} (${type})`);
      });
    }
    
    db.close();
  } catch (error) {
    console.error('❌ 迁移失败:', error);
    process.exit(1);
  }
}

main();
