const jwt = require('jsonwebtoken');
const SECRET = 'classroom-secret-key-2024';

function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: '未登录' });
  }
  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    if (!req.user.is_admin) req.user.is_admin = 0;
    next();
  } catch (e) {
    return res.status(403).json({ error: '登录过期，请重新登录' });
  }
}

module.exports = authMiddleware;
module.exports.SECRET = SECRET;