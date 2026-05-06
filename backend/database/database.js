const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'data.json');

let db = {
  users: [],
  requests: [],
  reviews: [],
  service_prices: [],
  worker_profiles: [],
  worker_applications: []
};

function loadDatabase() {
  try {
    if (fs.existsSync(dbPath)) {
      const data = fs.readFileSync(dbPath, 'utf8');
      db = JSON.parse(data);
      console.log('成功加载数据库');
    } else {
      initDatabase();
    }
  } catch (err) {
    console.error('加载数据库失败:', err.message);
    initDatabase();
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('保存数据库失败:', err.message);
  }
}

function initDatabase() {
  console.log('初始化数据库...');
  
  const workerExists = db.users.find(u => u.username === 'worker');
  if (!workerExists) {
    const hashedPassword = bcrypt.hashSync('worker123', 10);
    const workerId = uuidv4();
    
    db.users.push({
      id: workerId,
      username: 'worker',
      password: hashedPassword,
      name: '张大爷',
      phone: '13800138000',
      role: 'worker',
      created_at: new Date().toISOString()
    });
    
    db.worker_profiles.push({
      id: uuidv4(),
      worker_id: workerId,
      bio: '热心社区服务30年，擅长水电维修、管道疏通等各种便民服务。',
      skills: ['水电维修', '管道疏通', '家电维修', '清洁帮忙'],
      experience_years: 30,
      service_areas: ['阳光小区1-5栋', '幸福大院'],
      avatar: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    
    const defaultPrices = [
      { category: '水电维修', name: '水管维修', base_price: 50, unit: '次', description: '普通水管漏水维修' },
      { category: '水电维修', name: '电路检查', base_price: 30, unit: '次', description: '电路故障排查' },
      { category: '水电维修', name: '灯具安装', base_price: 20, unit: '个', description: '普通灯具安装' },
      { category: '水电维修', name: '插座更换', base_price: 15, unit: '个', description: '普通插座更换' },
      { category: '清洁帮忙', name: '下水道疏通', base_price: 80, unit: '次', description: '普通下水道疏通' },
      { category: '清洁帮忙', name: '卫生间清洁', base_price: 60, unit: '次', description: '卫生间全面清洁' },
      { category: '清洁帮忙', name: '厨房清洁', base_price: 80, unit: '次', description: '厨房油污清洁' },
      { category: '清洁帮忙', name: '搬运帮忙', base_price: 50, unit: '小时', description: '小件物品搬运' }
    ];
    
    defaultPrices.forEach(price => {
      db.service_prices.push({
        id: uuidv4(),
        worker_id: workerId,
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
    
    console.log('默认工作人员账号已创建: worker / worker123');
  }
  
  saveDatabase();
  console.log('数据库初始化完成');
}

loadDatabase();

const dbWrapper = {
  data: db,
  
  save: saveDatabase,
  
  get: function(sql, params = [], callback) {
    try {
      let result = null;
      
      if (sql.includes('FROM users')) {
        if (sql.includes('WHERE username = ?')) {
          result = db.users.find(u => u.username === params[0]) || null;
        } else if (sql.includes('WHERE id = ?')) {
          result = db.users.find(u => u.id === params[0]) || null;
        }
      } else if (sql.includes('FROM service_requests')) {
        if (sql.includes('WHERE id = ?')) {
          const request = db.requests.find(r => r.id === params[0]) || null;
          if (request) {
            const resident = db.users.find(u => u.id === request.resident_id);
            const worker = request.worker_id ? db.users.find(u => u.id === request.worker_id) : null;
            const workerProfile = request.worker_id ? db.worker_profiles.find(p => p.worker_id === request.worker_id) : null;
            result = {
              ...request,
              resident_name: resident ? resident.name : '未知',
              resident_phone: resident ? resident.phone : '',
              worker_name: worker ? worker.name : null,
              worker_phone: worker ? worker.phone : null,
              worker_profile: workerProfile || null
            };
          }
        } else if (sql.includes('worker') && sql.includes('pending')) {
          result = db.requests.find(r => r.status === 'pending' && r.worker_id === params[0]) || null;
        }
      } else if (sql.includes('FROM reviews')) {
        if (sql.includes('WHERE request_id = ?')) {
          const review = db.reviews.find(r => r.request_id === params[0]) || null;
          if (review) {
            const resident = db.users.find(u => u.id === review.resident_id);
            const request = db.requests.find(r => r.id === review.request_id);
            result = {
              ...review,
              resident_name: resident ? resident.name : '未知',
              request_title: request ? request.title : '未知'
            };
          }
        } else if (sql.includes('WHERE id = ?')) {
          const review = db.reviews.find(r => r.id === params[0]) || null;
          if (review) {
            const resident = db.users.find(u => u.id === review.resident_id);
            const request = db.requests.find(r => r.id === review.request_id);
            result = {
              ...review,
              resident_name: resident ? resident.name : '未知',
              request_title: request ? request.title : '未知'
            };
          }
        }
      }
      
      callback(null, result);
    } catch (err) {
      callback(err, null);
    }
  },
  
  all: function(sql, params = [], callback) {
    try {
      let results = [];
      
      if (sql.includes('FROM service_requests')) {
        results = db.requests.map(request => {
          const resident = db.users.find(u => u.id === request.resident_id);
          const worker = request.worker_id ? db.users.find(u => u.id === request.worker_id) : null;
          return {
            ...request,
            resident_name: resident ? resident.name : '未知',
            worker_name: worker ? worker.name : null
          };
        }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        if (sql.includes('WHERE sr.resident_id = ?')) {
          results = results.filter(r => r.resident_id === params[0]);
        }
      } else if (sql.includes('FROM reviews')) {
        results = db.reviews.map(review => {
          const resident = db.users.find(u => u.id === review.resident_id);
          const request = db.requests.find(r => r.id === review.request_id);
          return {
            ...review,
            resident_name: resident ? resident.name : '未知',
            request_title: request ? request.title : '未知'
          };
        }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        if (sql.includes('WHERE r.resident_id = ?')) {
          results = results.filter(r => r.resident_id === params[0]);
        }
      }
      
      callback(null, results);
    } catch (err) {
      callback(err, null);
    }
  },
  
  run: function(sql, params = [], callback) {
    try {
      if (sql.startsWith('INSERT INTO users')) {
        const user = {
          id: params[0],
          username: params[1],
          password: params[2],
          name: params[3],
          phone: params[4],
          role: params[5],
          created_at: new Date().toISOString()
        };
        db.users.push(user);
        saveDatabase();
        callback(null);
      } else if (sql.startsWith('INSERT INTO service_requests')) {
        const request = {
          id: params[0],
          resident_id: params[1],
          title: params[2],
          description: params[3],
          category: params[4],
          address: params[5],
          phone: params[6],
          status: params[7],
          worker_id: null,
          scheduled_time: null,
          accepted_at: null,
          completed_at: null,
          estimated_price: null,
          final_price: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        db.requests.push(request);
        saveDatabase();
        callback(null);
      } else if (sql.startsWith('INSERT INTO reviews')) {
        const review = {
          id: params[0],
          request_id: params[1],
          resident_id: params[2],
          rating: params[3],
          comment: params[4],
          created_at: new Date().toISOString()
        };
        db.reviews.push(review);
        saveDatabase();
        callback(null);
      } else if (sql.startsWith('UPDATE service_requests')) {
        const requestId = params[params.length - 1];
        const request = db.requests.find(r => r.id === requestId);
        
        if (request) {
          if (sql.includes('SET status = ?, worker_id = ?')) {
            request.status = params[0];
            request.worker_id = params[1];
            request.accepted_at = new Date().toISOString();
            request.updated_at = new Date().toISOString();
          } else if (sql.includes('SET scheduled_time = ?')) {
            request.scheduled_time = params[0];
            request.updated_at = new Date().toISOString();
          } else if (sql.includes('SET status = ?')) {
            request.status = params[0];
            if (params[0] === 'completed') {
              request.completed_at = new Date().toISOString();
            }
            request.updated_at = new Date().toISOString();
          } else if (sql.includes('SET status = ?, worker_id = NULL, scheduled_time = NULL')) {
            request.status = params[0];
            request.worker_id = null;
            request.scheduled_time = null;
            request.accepted_at = null;
            request.updated_at = new Date().toISOString();
          }
          saveDatabase();
        }
        callback(null);
      } else {
        callback(null);
      }
    } catch (err) {
      callback(err);
    }
  },
  
  serialize: function(callback) {
    callback();
  }
};

module.exports = dbWrapper;
