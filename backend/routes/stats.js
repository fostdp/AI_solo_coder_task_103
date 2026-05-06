const express = require('express');
const db = require('../database/database');
const { authenticateToken, requireWorker } = require('../middleware/auth');

const router = express.Router();

router.get('/worker', authenticateToken, requireWorker, (req, res) => {
    const workerId = req.user.id;
    
    const requests = db.data.requests.filter(r => r.worker_id === workerId);
    const reviews = db.data.reviews.filter(r => {
        const request = db.data.requests.find(req => req.id === r.request_id);
        return request && request.worker_id === workerId;
    });
    
    const totalRequests = requests.length;
    const pendingRequests = requests.filter(r => r.status === 'accepted').length;
    const completedRequests = requests.filter(r => r.status === 'confirmed').length;
    const cancelledRequests = requests.filter(r => r.status === 'cancelled').length;
    
    const avgRating = reviews.length > 0 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : 0;
    
    const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(r => {
        if (r.rating >= 1 && r.rating <= 5) {
            ratingDistribution[r.rating]++;
        }
    });
    
    const acceptedRequests = requests.filter(r => r.accepted_at);
    let avgResponseTime = 0;
    if (acceptedRequests.length > 0) {
        const totalResponseTime = acceptedRequests.reduce((sum, r) => {
            const created = new Date(r.created_at);
            const accepted = new Date(r.accepted_at);
            return sum + (accepted - created);
        }, 0);
        avgResponseTime = totalResponseTime / acceptedRequests.length;
    }
    
    const weeklyStats = {};
    requests.forEach(r => {
        const date = new Date(r.created_at);
        const weekKey = `${date.getFullYear()}-${date.getMonth() + 1}-${Math.floor(date.getDate() / 7) + 1}`;
        if (!weeklyStats[weekKey]) {
            weeklyStats[weekKey] = { total: 0, completed: 0, cancelled: 0 };
        }
        weeklyStats[weekKey].total++;
        if (r.status === 'confirmed') weeklyStats[weekKey].completed++;
        if (r.status === 'cancelled') weeklyStats[weekKey].cancelled++;
    });
    
    const ratingTrend = [];
    const sortedReviews = [...reviews].sort((a, b) => 
        new Date(a.created_at) - new Date(b.created_at)
    );
    
    let ratingSum = 0;
    sortedReviews.forEach((r, index) => {
        ratingSum += r.rating;
        ratingTrend.push({
            date: r.created_at,
            rating: r.rating,
            avg_rating: Math.round((ratingSum / (index + 1)) * 10) / 10
        });
    });
    
    res.json({
        overview: {
            total_requests: totalRequests,
            pending_requests: pendingRequests,
            completed_requests: completedRequests,
            cancelled_requests: cancelledRequests,
            completion_rate: totalRequests > 0 
                ? Math.round((completedRequests / totalRequests) * 100) 
                : 0
        },
        ratings: {
            avg_rating: Math.round(avgRating * 10) / 10,
            total_reviews: reviews.length,
            distribution: ratingDistribution
        },
        response_time: {
            avg_response_time_ms: avgResponseTime,
            avg_response_time_minutes: Math.round(avgResponseTime / 60000),
            avg_response_time_hours: Math.round(avgResponseTime / 3600000 * 10) / 10
        },
        weekly_stats: weeklyStats,
        rating_trend: ratingTrend
    });
});

router.get('/overview', (req, res) => {
    const workers = db.data.users.filter(u => u.role === 'worker');
    const residents = db.data.users.filter(u => u.role === 'resident');
    const requests = db.data.requests;
    const reviews = db.data.reviews;
    
    const pendingRequests = requests.filter(r => r.status === 'pending').length;
    const activeRequests = requests.filter(r => r.status === 'accepted').length;
    const completedRequests = requests.filter(r => r.status === 'confirmed').length;
    
    const avgRating = reviews.length > 0 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : 0;
    
    const categoryStats = {};
    requests.forEach(r => {
        if (!categoryStats[r.category]) {
            categoryStats[r.category] = { total: 0, completed: 0 };
        }
        categoryStats[r.category].total++;
        if (r.status === 'confirmed') categoryStats[r.category].completed++;
    });
    
    const workerStats = workers.map(worker => {
        const workerRequests = requests.filter(r => r.worker_id === worker.id);
        const workerReviews = reviews.filter(r => {
            const req = requests.find(request => request.id === r.request_id);
            return req && req.worker_id === worker.id;
        });
        const avgWorkerRating = workerReviews.length > 0 
            ? workerReviews.reduce((sum, r) => sum + r.rating, 0) / workerReviews.length 
            : 0;
        
        return {
            id: worker.id,
            name: worker.name,
            total_requests: workerRequests.length,
            completed_requests: workerRequests.filter(r => r.status === 'confirmed').length,
            avg_rating: Math.round(avgWorkerRating * 10) / 10,
            review_count: workerReviews.length
        };
    }).sort((a, b) => b.avg_rating - a.avg_rating);
    
    res.json({
        users: {
            total_workers: workers.length,
            total_residents: residents.length
        },
        requests: {
            total: requests.length,
            pending: pendingRequests,
            active: activeRequests,
            completed: completedRequests
        },
        reviews: {
            total: reviews.length,
            avg_rating: Math.round(avgRating * 10) / 10
        },
        category_stats: categoryStats,
        top_workers: workerStats.slice(0, 5)
    });
});

module.exports = router;
