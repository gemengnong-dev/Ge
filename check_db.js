const db = require('./db');
const cols = db.get('PRAGMA table_info(users)').map(c => c[1]);
console.log('users columns:', cols.join(', '));
console.log('has diligence_points:', cols.includes('diligence_points'));