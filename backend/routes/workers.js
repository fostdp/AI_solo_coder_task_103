const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../database/database');
const { authenticateToken, requireWorker } = require('../middleware/auth');

const router = express.Router();

router.get('/list', (req, res) => {
    const workers = db.data.users.filter(u => u.role === 'worker').map(worker => {
        const profile = db.data.worker_profiles.find(p => p.worker_id === worker.id);
        const reviews = db.data.reviews.filter(r => {
            const request = db.data.requests.find(req => req.id === r.request_id);
            return request && request.worker_id === worker.id;
        });
        const avgRating = reviews.length > 0 
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
            : 0;
        const completedRequests = db.data.requests.filter(r => 
            r.worker_id === worker.id && r.status === 'confirmed'
        ).length;
        
        return {
            id: worker.id,
            name: worker.name,
            phone: worker.phone,
            profile: profile || null,
            avg_rating: Math.round(avgRating * 10) / 10,
            review_count: reviews.length,
            completed_count: completedRequests
        };
    });
    
    res.json(workers);
});

router.get('/:id', (req, res) => {
    const { id } = req.params;
    
    const worker = db.data.users.find(u => u.id === id && u.role === 'worker');
    if (!worker) {
        return res.status(404).json({ error: '服务者不存在' });
    }
    
    const profile = db.data.worker_profiles.find(p => p.worker_id === worker.id);
    const prices = db.data.service_prices.filter(p => p.worker_id === worker.id && p.is_active);
    const reviews = db.data.reviews.filter(r => {
        const request = db.data.requests.find(req => req.id === r.request_id);
        return request && request.worker_id === worker.id;
    }).map(review => {
        const request = db.data.requests.find(r => r.id === review.request_id);
        const resident = db.data.users.find(u => u.id === review.resident_id);
        return {
            ...review,
            request_title: request ? request.title : '未知',
            resident_name: resident ? resident.name : '未知'
        };
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    
    const avgRating = reviews.length > 0 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : 0;
    const completedRequests = db.data.requests.filter(r => 
        r.worker_id === worker.id && r.status === 'confirmed'
    ).length;
    
    const acceptedRequests = db.data.requests.filter(r => 
        r.worker_id === worker.id && r.accepted_at
    );
    let avgResponseTime = 0;
    if (acceptedRequests.length > 0) {
        const totalResponseTime = acceptedRequests.reduce((sum, r) => {
            const created = new Date(r.created_at);
            const accepted = new Date(r.accepted_at);
            return sum + (accepted - created);
        }, 0);
        avgResponseTime = totalResponseTime / acceptedRequests.length;
    }
    
    res.json({
        id: worker.id,
        name: worker.name,
        phone: worker.phone,
        profile: profile || null,
        prices: prices,
        reviews: reviews,
        stats: {
            avg_rating: Math.round(avgRating * 10) / 10,
            review_count: reviews.length,
            completed_count: completedRequests,
            avg_response_time_ms: avgResponseTime,
            avg_response_time_minutes: Math.round(avgResponseTime / 60000)
        }
    });
});

router.post('/apply', authenticateToken, (req, res) => {
    const { bio, skills, experience_years, service_areas } = req.body;
    
    if (req.user.role === 'worker') {
        return res.status(400).json({ error: '您已经是服务者了' });
    }
    
    const existingProfile = db.data.worker_profiles.find(p => p.worker_id === req.user.id);
    if (existingProfile) {
        return res.status(400).json({ error: '您已经提交过申请了' });
    }
    
    const existingApplication = db.data.worker_applications.find(a => a.user_id === req.user.id && a.status === 'pending');
    if (existingApplication) {
        return res.status(400).json({ error: '您的申请正在审核中' });
    }
    
    const application = {
        id: uuidv4(),
        user_id: req.user.id,
        bio: bio || '',
        skills: skills || [],
        experience_years: experience_years || 0,
        service_areas: service_areas || [],
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
    
    db.data.worker_applications.push(application);
    db.save();
    
    res.status(201).json({
        message: '申请已提交，等待审核',
        application: application
    });
});

router.get('/profile', authenticateToken, requireWorker, (req, res) => {
    const profile = db.data.worker_profiles.find(p => p.worker_id === req.user.id);
    
    if (!profile) {
        return res.status(404).json({ error: '服务者资料不存在' });
    }
    
    res.json(profile);
});

router.put('/profile', authenticateToken, requireWorker, (req, res) => {
    const { bio, skills, experience_years, service_areas } = req.body;
    
    let profile = db.data.worker_profiles.find(p => p.worker_id === req.user.id);
    
    if (!profile) {
        profile = {
            id: uuidv4(),
            worker_id: req.user.id,
            bio: bio || '',
            skills: skills || [],
            experience_years: experience_years || 0,
            service_areas: service_areas || [],
            avatar: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        db.data.worker_profiles.push(profile);
    } else {
        if (bio !== undefined) profile.bio = bio;
        if (skills !== undefined) profile.skills = skills;
        if (experience_years !== undefined) profile.experience_years = experience_years;
        if (service_areas !== undefined) profile.service_areas = service_areas;
        profile.updated_at = new Date().toISOString();
    }
    
    db.save();
    res.json(profile);
});

module.exports = router;
