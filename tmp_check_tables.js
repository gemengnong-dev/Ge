// 检查表是否存在
const { initDB, all } = require('./db.js');
initDB().then(async function() {
  const tables = all("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'match3%'");
  console.log('Tables:', tables.map(t => t.name).join(', '));
  process.exit(0);
});