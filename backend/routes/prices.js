const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/database');
const { authenticateToken, requireWorker } = require('../middleware/auth');

const router = express.Router();

router.get('/worker/:workerId', (req, res) => {
    const { workerId } = req.params;
    
    const prices = db.data.service_prices.filter(p => 
        p.worker_id === workerId && p.is_active
    );
    
    res.json(prices);
});

router.get('/category/:category', (req, res) => {
    const { category } = req.params;
    
    const prices = db.data.service_prices.filter(p => 
        p.category === category && p.is_active
    ).map(price => {
        const worker = db.data.users.find(u => u.id === price.worker_id);
        const profile = db.data.worker_profiles.find(p => p.worker_id === price.worker_id);
        const reviews = db.data.reviews.filter(r => {
            const request = db.data.requests.find(req => req.id === r.request_id);
            return request && request.worker_id === price.worker_id;
        });
        const avgRating = reviews.length > 0 
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
            : 0;
        
        return {
            ...price,
            worker_name: worker ? worker.name : '未知',
            worker_profile: profile || null,
            avg_rating: Math.round(avgRating * 10) / 10,
            review_count: reviews.length
        };
    });
    
    res.json(prices);
});

router.post('/', authenticateToken, requireWorker, (req, res) => {
    const { category, name, base_price, unit, description } = req.body;
    
    if (!category || !name || !base_price || !unit) {
        return res.status(400).json({ error: '请填写所有必填字段' });
    }
    
    const existingPrice = db.data.service_prices.find(p => 
        p.worker_id === req.user.id && p.name === name && p.is_active
    );
    
    if (existingPrice) {
        return res.status(400).json({ error: '该服务项目已存在' });
    }
    
    const price = {
        id: uuidv4(),
        worker_id: req.user.id,
        category,
        name,
        base_price: parseFloat(base_price),
        unit,
        description: description || '',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
    
    db.data.service_prices.push(price);
    db.save();
    
    res.status(201).json(price);
});

router.put('/:id', authenticateToken, requireWorker, (req, res) => {
    const { id } = req.params;
    const { name, base_price, unit, description, is_active } = req.body;
    
    const price = db.data.service_prices.find(p => p.id === id);
    
    if (!price) {
        return res.status(404).json({ error: '服务价格不存在' });
    }
    
    if (price.worker_id !== req.user.id) {
        return res.status(403).json({ error: '无权修改此服务价格' });
    }
    
    if (name !== undefined) price.name = name;
    if (base_price !== undefined) price.base_price = parseFloat(base_price);
    if (unit !== undefined) price.unit = unit;
    if (description !== undefined) price.description = description;
    if (is_active !== undefined) price.is_active = is_active;
    price.updated_at = new Date().toISOString();
    
    db.save();
    res.json(price);
});

router.delete('/:id', authenticateToken, requireWorker, (req, res) => {
    const { id } = req.params;
    
    const priceIndex = db.data.service_prices.findIndex(p => p.id === id);
    
    if (priceIndex === -1) {
        return res.status(404).json({ error: '服务价格不存在' });
    }
    
    const price = db.data.service_prices[priceIndex];
    
    if (price.worker_id !== req.user.id) {
        return res.status(403).json({ error: '无权删除此服务价格' });
    }
    
    price.is_active = false;
    price.updated_at = new Date().toISOString();
    db.save();
    
    res.json({ message: '服务价格已删除', price });
});

router.get('/my', authenticateToken, requireWorker, (req, res) => {
    const prices = db.data.service_prices.filter(p => p.worker_id === req.user.id);
    res.json(prices);
});

module.exports = router;
