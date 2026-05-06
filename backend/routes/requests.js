const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/database');
const { authenticateToken, requireResident, requireWorker } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, requireResident, (req, res) => {
  const { title, description, category, address, phone } = req.body;

  if (!title || !category || !address || !phone) {
    return res.status(400).json({ error: '请填写所有必填字段' });
  }

  const requestId = uuidv4();

  db.run(
    `INSERT INTO service_requests 
     (id, resident_id, title, description, category, address, phone, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [requestId, req.user.id, title, description, category, address, phone, 'pending'],
    (err) => {
      if (err) {
        return res.status(500).json({ error: '创建服务请求失败' });
      }

      db.get(
        `SELECT sr.*, u.name as resident_name 
         FROM service_requests sr 
         JOIN users u ON sr.resident_id = u.id 
         WHERE sr.id = ?`,
        [requestId],
        (err, row) => {
          if (err) {
            return res.status(500).json({ error: '查询服务请求失败' });
          }
          res.status(201).json(row);
        }
      );
    }
  );
});

router.get('/', authenticateToken, (req, res) => {
  let query = `SELECT sr.*, u.name as resident_name, 
               (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
               FROM service_requests sr 
               JOIN users u ON sr.resident_id = u.id`;
  let params = [];

  if (req.user.role === 'resident') {
    query += ' WHERE sr.resident_id = ?';
    params = [req.user.id];
  }

  query += ' ORDER BY sr.created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }
    res.json(rows);
  });
});

router.get('/:id', authenticateToken, (req, res) => {
  const { id } = req.params;

  db.get(
    `SELECT sr.*, u.name as resident_name, u.phone as resident_phone,
     (SELECT name FROM users WHERE id = sr.worker_id) as worker_name,
     (SELECT phone FROM users WHERE id = sr.worker_id) as worker_phone
     FROM service_requests sr 
     JOIN users u ON sr.resident_id = u.id 
     WHERE sr.id = ?`,
    [id],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: '查询服务请求失败' });
      }

      if (!row) {
        return res.status(404).json({ error: '服务请求不存在' });
      }

      if (req.user.role === 'resident' && row.resident_id !== req.user.id) {
        return res.status(403).json({ error: '无权访问此服务请求' });
      }

      res.json(row);
    }
  );
});

router.put('/:id/accept', authenticateToken, requireWorker, (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM service_requests WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!row) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (row.status !== 'pending') {
      return res.status(400).json({ error: '此服务请求已被处理' });
    }

    db.run(
      `UPDATE service_requests 
       SET status = ?, worker_id = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      ['accepted', req.user.id, id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '接单失败' });
        }

        db.get(
          `SELECT sr.*, u.name as resident_name,
           (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
           FROM service_requests sr 
           JOIN users u ON sr.resident_id = u.id 
           WHERE sr.id = ?`,
          [id],
          (err, updatedRow) => {
            if (err) {
              return res.status(500).json({ error: '查询服务请求失败' });
            }
            res.json(updatedRow);
          }
        );
      }
    );
  });
});

router.put('/:id/schedule', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { scheduled_time } = req.body;

  if (!scheduled_time) {
    return res.status(400).json({ error: '请提供预约时间' });
  }

  db.get('SELECT * FROM service_requests WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!row) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (row.status !== 'accepted') {
      return res.status(400).json({ error: '只能对已接单的请求预约时间' });
    }

    if (req.user.role === 'resident' && row.resident_id !== req.user.id) {
      return res.status(403).json({ error: '无权修改此服务请求' });
    }

    if (req.user.role === 'worker' && row.worker_id !== req.user.id) {
      return res.status(403).json({ error: '无权修改此服务请求' });
    }

    db.run(
      `UPDATE service_requests 
       SET scheduled_time = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [scheduled_time, id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '预约时间失败' });
        }

        db.get(
          `SELECT sr.*, u.name as resident_name,
           (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
           FROM service_requests sr 
           JOIN users u ON sr.resident_id = u.id 
           WHERE sr.id = ?`,
          [id],
          (err, updatedRow) => {
            if (err) {
              return res.status(500).json({ error: '查询服务请求失败' });
            }
            res.json(updatedRow);
          }
        );
      }
    );
  });
});

router.put('/:id/complete', authenticateToken, requireWorker, (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM service_requests WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!row) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (row.status !== 'accepted') {
      return res.status(400).json({ error: '只能完成已接单的请求' });
    }

    if (row.worker_id !== req.user.id) {
      return res.status(403).json({ error: '无权完成此服务请求' });
    }

    db.run(
      `UPDATE service_requests 
       SET status = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      ['completed', id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '完成服务请求失败' });
        }

        db.get(
          `SELECT sr.*, u.name as resident_name,
           (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
           FROM service_requests sr 
           JOIN users u ON sr.resident_id = u.id 
           WHERE sr.id = ?`,
          [id],
          (err, updatedRow) => {
            if (err) {
              return res.status(500).json({ error: '查询服务请求失败' });
            }
            res.json(updatedRow);
          }
        );
      }
    );
  });
});

router.put('/:id/confirm', authenticateToken, requireResident, (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM service_requests WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!row) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (row.status !== 'completed') {
      return res.status(400).json({ error: '只能确认已完成的请求' });
    }

    if (row.resident_id !== req.user.id) {
      return res.status(403).json({ error: '无权确认此服务请求' });
    }

    db.run(
      `UPDATE service_requests 
       SET status = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      ['confirmed', id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '确认服务请求失败' });
        }

        db.get(
          `SELECT sr.*, u.name as resident_name,
           (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
           FROM service_requests sr 
           JOIN users u ON sr.resident_id = u.id 
           WHERE sr.id = ?`,
          [id],
          (err, updatedRow) => {
            if (err) {
              return res.status(500).json({ error: '查询服务请求失败' });
            }
            res.json(updatedRow);
          }
        );
      }
    );
  });
});

router.put('/:id/cancel', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  db.get('SELECT * FROM service_requests WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!row) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (row.status !== 'accepted' && row.status !== 'pending') {
      return res.status(400).json({ error: '只能取消待接单或已接单的请求' });
    }

    if (req.user.role === 'worker') {
      if (row.status === 'accepted' && row.worker_id !== req.user.id) {
        return res.status(403).json({ error: '无权取消此服务请求' });
      }
    } else if (req.user.role === 'resident') {
      if (row.resident_id !== req.user.id) {
        return res.status(403).json({ error: '无权取消此服务请求' });
      }
    }

    db.run(
      `UPDATE service_requests 
       SET status = ?, worker_id = NULL, scheduled_time = NULL, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      ['cancelled', id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '取消服务请求失败' });
        }

        db.get(
          `SELECT sr.*, u.name as resident_name,
           (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
           FROM service_requests sr 
           JOIN users u ON sr.resident_id = u.id 
           WHERE sr.id = ?`,
          [id],
          (err, updatedRow) => {
            if (err) {
              return res.status(500).json({ error: '查询服务请求失败' });
            }
            res.json(updatedRow);
          }
        );
      }
    );
  });
});

router.put('/:id/reopen', authenticateToken, (req, res) => {
  const { id } = req.params;

  db.get('SELECT * FROM service_requests WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: '查询服务请求失败' });
    }

    if (!row) {
      return res.status(404).json({ error: '服务请求不存在' });
    }

    if (row.status !== 'cancelled') {
      return res.status(400).json({ error: '只能重新打开已取消的请求' });
    }

    if (req.user.role === 'resident' && row.resident_id !== req.user.id) {
      return res.status(403).json({ error: '无权重新打开此服务请求' });
    }

    db.run(
      `UPDATE service_requests 
       SET status = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      ['pending', id],
      (err) => {
        if (err) {
          return res.status(500).json({ error: '重新打开服务请求失败' });
        }

        db.get(
          `SELECT sr.*, u.name as resident_name,
           (SELECT name FROM users WHERE id = sr.worker_id) as worker_name
           FROM service_requests sr 
           JOIN users u ON sr.resident_id = u.id 
           WHERE sr.id = ?`,
          [id],
          (err, updatedRow) => {
            if (err) {
              return res.status(500).json({ error: '查询服务请求失败' });
            }
            res.json(updatedRow);
          }
        );
      }
    );
  });
});

module.exports = router;
