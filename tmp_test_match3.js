// 测试 match3 每日次数功能
// 先获取 token: http://localhost:3000/api/auth/login
const { initDB, run, get, all } = require('./db.js');

async function test() {
  await initDB();
  
  // 查找一个学生用户
  const student = get("SELECT id, username FROM users WHERE role='student' LIMIT 1");
  if (!student) {
    console.log('No student found, creating test user...');
    run("INSERT INTO users (username, password, role, real_name) VALUES ('test001', '1234', 'student', '测试同学')");
    const s = get("SELECT id, username FROM users WHERE username='test001'");
    console.log('Created test user:', s);
  } else {
    console.log('Found student:', student);
  }
  
  // 插入pets记录（如果没有）
  const pet = get("SELECT * FROM pets WHERE student_id = ?", [student.id]);
  if (!pet) {
    run("INSERT INTO pets (student_id, species, element, rarity, level, exp, diligence_points) VALUES (?, 's1', 'etymo', 'N', 1, 0, 100)", [student.id]);
    console.log('Created pet for student');
  } else {
    console.log('Pet exists:', pet);
  }
  
  // 测试每日限制
  const today = new Date().toISOString().slice(0, 10);
  let limit = get("SELECT * FROM match3_daily_limit WHERE student_id = ? AND date = ?", [student.id, today]);
  if (!limit) {
    run("INSERT INTO match3_daily_limit (student_id, date, free_plays) VALUES (?, ?, 3)", [student.id, today]);
    console.log('Created daily limit: 3 free plays');
  } else {
    console.log('Daily limit:', limit);
  }
  
  console.log('\\n=== Test data ready ===');
  console.log('Student ID:', student.id);
  console.log('Use API with Authorization: Bearer token for user', student.username);
}

test().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });