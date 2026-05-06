const jwt = require('jsonwebtoken');
const db = require('../database/database');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: '未提供认证令牌' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: '令牌无效或已过期' });
    }
    
    db.get('SELECT * FROM users WHERE id = ?', [user.id], (err, row) => {
      if (err || !row) {
        return res.status(404).json({ error: '用户不存在' });
      }
      
      req.user = row;
      next();
    });
  });
};

const requireWorker = (req, res, next) => {
  if (req.user.role !== 'worker') {
    return res.status(403).json({ error: '需要工作人员权限' });
  }
  next();
};

const requireResident = (req, res, next) => {
  if (req.user.role !== 'resident') {
    return res.status(403).json({ error: '需要居民权限' });
  }
  next();
};

module.exports = {
  authenticateToken,
  requireWorker,
  requireResident
};
