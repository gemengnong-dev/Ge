const jwt = require('jsonwebtoken');
const SECRET = 'classroom-secret-key-2024';

function authMiddleware(req, res, next) {
  // 公开路由（无需登录）
  const path = req.path;
  if (
    path === '/leaderboard' ||
    path.startsWith('/classmates') ||
    path === '/api/farm/leaderboard' ||
    path.startsWith('/api/farm/classmates')
  ) {
    return next(); // 放行，不检查 token
  }

  const authHeader = req.headers['authorization'];

  // JWT 认证（优先）
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, SECRET);
      req.user = decoded;
      if (!req.user.is_admin) req.user.is_admin = 0;
      return next();
    } catch (e) {
      // JWT无效，继续尝试Session
    }
  }

  // Session 认证（fallback）
  if (req.session && req.session.userId) {
    req.user = {
      id: req.session.userId,
      username: req.session.username || 'session_user',
      role: req.session.role || 'student',
      is_admin: req.session.isAdmin || 0
    };
    return next();
  }

  // 都没有 → 返回401
  return res.status(401).json({ error: '未登录' });
}

module.exports = authMiddleware;
module.exports.SECRET = SECRET;