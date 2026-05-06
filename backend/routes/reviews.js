const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/database');
const { authenticateToken, requireResident } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, requireResident, (req, res) => {
  const { request_id, rating, comment } = req.body;

  if (!request_id || !rating) {
    return res.status(400).json({ error: '请填写所有必填字段' });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: '评分必须在1-5之间' });
  }

  db.get('SELECT * FROM service_requests WHERE id = ?', [request_id], (err, request) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!request) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (request.resident_id !== req.user.id) {
      return res.status(403).json({ error: '无权评价此服务请求' });
    }

    if (request.status !== 'confirmed') {
      return res.status(400).json({ error: '只能评价已确认完成的服务请求' });
    }

    db.get('SELECT * FROM reviews WHERE request_id = ?', [request_id], (err, existingReview) => {
      if (err) {
        return res.status(500).json({ error: '查询评价失败' });
      }

      if (existingReview) {
        return res.status(400).json({ error: '此服务请求已评价过' });
      }

      const reviewId = uuidv4();

      db.run(
        'INSERT INTO reviews (id, request_id, resident_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
        [reviewId, request_id, req.user.id, rating, comment],
        (err) => {
          if (err) {
            return res.status(500).json({ error: '创建评价失败' });
          }

          db.get(
            `SELECT r.*, u.name as resident_name,
             (SELECT title FROM service_requests WHERE id = r.request_id) as request_title
             FROM reviews r 
             JOIN users u ON r.resident_id = u.id 
             WHERE r.id = ?`,
            [reviewId],
            (err, row) => {
              if (err) {
                return res.status(500).json({ error: '查询评价失败' });
              }
              res.status(201).json(row);
            }
          );
        }
      );
    });
  });
});

router.get('/', authenticateToken, (req, res) => {
  let query = `SELECT r.*, u.name as resident_name,
               (SELECT title FROM service_requests WHERE id = r.request_id) as request_title
               FROM reviews r 
               JOIN users u ON r.resident_id = u.id`;
  let params = [];

  if (req.user.role === 'resident') {
    query += ' WHERE r.resident_id = ?';
    params = [req.user.id];
  }

  query += ' ORDER BY r.created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: '查询评价失败' });
    }
    res.json(rows);
  });
});

router.get('/request/:requestId', authenticateToken, (req, res) => {
  const { requestId } = req.params;

  db.get(
    `SELECT r.*, u.name as resident_name,
     (SELECT title FROM service_requests WHERE id = r.request_id) as request_title
     FROM reviews r 
     JOIN users u ON r.resident_id = u.id 
     WHERE r.request_id = ?`,
    [requestId],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: '查询评价失败' });
      }

      if (!row) {
        return res.status(404).json({ error: '评价不存在' });
      }

      if (req.user.role === 'resident' && row.resident_id !== req.user.id) {
        return res.status(403).json({ error: '无权访问此评价' });
      }

      res.json(row);
    }
  );
});

module.exports = router;
