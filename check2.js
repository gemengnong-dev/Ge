const db = require('./db');
(async () => {
  await db.initDB();
  const r = db.all('SELECT count(*) as c FROM match3_words');
  console.log('match3_words:', r[0].c);
  const u = db.all('SELECT count(*) as c FROM users');
  console.log('users:', u[0].c);
})();
