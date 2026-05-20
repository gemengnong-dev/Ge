const jwt = require('/root/classroom-system/node_modules/jsonwebtoken');
const token = jwt.sign({ id: 1, role: 'teacher' }, 'classroom-secret-key-2024', { expiresIn: '24h' });
console.log(token);
