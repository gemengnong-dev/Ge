const db = require('./db');
(async () => {
  await db.initDB();
  // Check for empty/null translations
  const empty = db.all("SELECT word, translation FROM match3_words WHERE translation='' OR translation IS NULL");
  console.log('Empty translations:', empty.length);
  empty.forEach(w => console.log('  ', w.word, '->', w.translation));
  
  // Check a sample of words
  const sample = db.all("SELECT word, translation FROM match3_words LIMIT 10");
  console.log('\nSample:');
  sample.forEach(w => console.log('  ', w.word, '->', w.translation));
  
  // Check if recipe and disorder exist
  const check = db.all("SELECT word, translation FROM match3_words WHERE word IN ('recipe','disorder')");
  console.log('\nRecipe/Disorder:');
  check.forEach(w => console.log('  ', w.word, '->', w.translation));
})();
