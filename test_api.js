const { initDB } = require('./db');
initDB().then(() => {
  const { all, get, run } = require('./db');
  
  // 模拟 daily-check 逻辑
  console.log('=== Test daily-check ===');
  const userId = 1; // admin user
  const today = new Date().toISOString().slice(0, 10);
  
  let limit = get('SELECT * FROM match3_daily_limit WHERE student_id = ? AND date = ?', [userId, today]);
  console.log('limit:', limit);
  
  if (!limit) {
    run('INSERT INTO match3_daily_limit (student_id, date, free_plays) VALUES (?, ?, 3)', [userId, today]);
    limit = { free_plays: 3, paid_plays: 0 };
    console.log('created new limit:', limit);
  }
  
  const pet = get('SELECT diligence_points FROM pets WHERE student_id = ?', [userId]);
  console.log('pet:', pet);
  
  // 测试 random-words
  console.log('\n=== Test random-words ===');
  try {
    const words = all('SELECT * FROM match3_words WHERE book = ? AND unit = ? ORDER BY RANDOM() LIMIT 8', ['必修一', 1]);
    console.log('words count:', words.length);
    if (words.length > 0) console.log('first word:', words[0].word, words[0].translation);
  } catch(e) {
    console.error('random-words error:', e.message);
  }
  
  process.exit(0);
}).catch(e => {
  console.error('DB init failed:', e.message);
  process.exit(1);
});
