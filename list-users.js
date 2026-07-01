const { initDB, all } = require('./db');
(async () => {
  await initDB();
  const classes = all('SELECT id, name, teacher_id FROM classes');
  console.log('classes:', JSON.stringify(classes, null, 2));
})().catch(e => console.error(e.message));
