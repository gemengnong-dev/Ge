const initSqlite = require('sql.js');
const fs = require('fs');

(async () => {
  const SQL = await initSqlite();
  const buf = fs.readFileSync('classroom.db');
  const db = new SQL.Database(buf);

  db.run(`CREATE TABLE IF NOT EXISTS battle_daily_limit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    date TEXT NOT NULL DEFAULT (date('now')),
    free_battles INTEGER DEFAULT 3,
    paid_battles INTEGER DEFAULT 0,
    last_battle_at DATETIME
  )`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_battle_daily ON battle_daily_limit(student_id, date)`);

  const data = db.export();
  fs.writeFileSync('classroom.db', Buffer.from(data));
  console.log('OK: battle_daily_limit table created');
  db.close();
})();
