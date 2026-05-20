const { initDB } = require('./db');
initDB().then(() => {
  const { all, get } = require('./db');
  console.log('=== Tables ===');
  const tables = all("SELECT name FROM sqlite_master WHERE type='table'");
  tables.forEach(t => console.log('  ' + t.name));
  
  console.log('\n=== Check match3_daily_limit ===');
  try {
    get('SELECT * FROM match3_daily_limit LIMIT 1');
    console.log('  OK - table exists');
  } catch(e) {
    console.log('  MISSING: ' + e.message);
  }
  
  console.log('\n=== Check match3_records ===');
  try {
    get('SELECT * FROM match3_records LIMIT 1');
    console.log('  OK - table exists');
  } catch(e) {
    console.log('  MISSING: ' + e.message);
  }
  
  process.exit(0);
}).catch(e => {
  console.error('DB init failed:', e.message);
  process.exit(1);
});
