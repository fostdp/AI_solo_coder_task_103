const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', (req, res) => {
  const { username, password, name, phone, register_as_worker, worker_bio, worker_skills, worker_experience } = req.body;

  if (!username || !password || !name || !phone) {
    return res.status(400).json({ error: '请填写所有必填字段' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '数据库查询失败' });
    }

    if (row) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    const userId = uuidv4();
    const role = register_as_worker ? 'worker' : 'resident';

    db.run(
      'INSERT INTO users (id, username, password, name, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, username, hashedPassword, name, phone, role],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '注册失败' });
        }

        if (register_as_worker) {
          const profile = {
            id: uuidv4(),
            worker_id: userId,
            bio: worker_bio || '',
            skills: worker_skills || [],
            experience_years: worker_experience || 0,
            service_areas: [],
            avatar: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          db.data.worker_profiles.push(profile);
          
          const defaultPrices = [
            { category: '水电维修', name: '水管维修', base_price: 50, unit: '次', description: '普通水管漏水维修' },
            { category: '水电维修', name: '电路检查', base_price: 30, unit: '次', description: '电路故障排查' },
            { category: '清洁帮忙', name: '下水道疏通', base_price: 80, unit: '次', description: '普通下水道疏通' },
            { category: '清洁帮忙', name: '卫生清洁', base_price: 50, unit: '小时', description: '家庭卫生清洁' }
          ];
          
          defaultPrices.forEach(price => {
            db.data.service_prices.push({
              id: uuidv4(),
              worker_id: userId,
              category: price.category,
              name: price.name,
              base_price: price.base_price,
              unit: price.unit,
              description: price.description,
              is_active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          });
          
          db.save();
        }

        const token = jwt.sign(
          { id: userId, username, role },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );

        res.status(201).json({
          message: '注册成功',
          token,
          user: {
            id: userId,
            username,
            name,
            phone,
            role
          }
        });
      }
    );
  });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: '请提供用户名和密码' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: '数据库查询失败' });
    }

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: '密码错误' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        phone: user.phone,
        role: user.role
      }
    });
  });
});

router.get('/me', authenticateToken, (req, res) => {
  res.json({
    user: {
      id: req.user.id,
      username: req.user.username,
      name: req.user.name,
      phone: req.user.phone,
      role: req.user.role
    }
  });
});

module.exports = router;
