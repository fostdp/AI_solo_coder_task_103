const API_BASE = '/api';

let currentUser = null;
let currentView = 'welcome';
let currentWorkerId = null;

const elements = {
    navHome: document.getElementById('nav-home'),
    navWorkers: document.getElementById('nav-workers'),
    navRequests: document.getElementById('nav-requests'),
    navNewRequest: document.getElementById('nav-new-request'),
    navAllRequests: document.getElementById('nav-all-requests'),
    navMyPrices: document.getElementById('nav-my-prices'),
    navStats: document.getElementById('nav-stats'),
    welcomeSection: document.getElementById('welcome-section'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    workersSection: document.getElementById('workers-section'),
    workerDetailSection: document.getElementById('worker-detail-section'),
    myRequestsSection: document.getElementById('my-requests-section'),
    newRequestSection: document.getElementById('new-request-section'),
    allRequestsSection: document.getElementById('all-requests-section'),
    myPricesSection: document.getElementById('my-prices-section'),
    statsSection: document.getElementById('stats-section'),
    requestDetailSection: document.getElementById('request-detail-section'),
    authButtons: document.getElementById('auth-buttons'),
    userInfo: document.getElementById('user-info'),
    loginBtn: document.getElementById('login-btn'),
    registerBtn: document.getElementById('register-btn'),
    workerLoginBtn: document.getElementById('worker-login-btn'),
    loginFormElement: document.getElementById('login-form-element'),
    registerFormElement: document.getElementById('register-form-element'),
    backToWelcome: document.getElementById('back-to-welcome'),
    backToWelcome2: document.getElementById('back-to-welcome2'),
    newRequestForm: document.getElementById('new-request-form'),
    backToList: document.getElementById('back-to-list'),
    backToWorkers: document.getElementById('back-to-workers'),
    refreshWorkers: document.getElementById('refresh-workers'),
    addPriceBtn: document.getElementById('add-price-btn'),
    filterCategory: document.getElementById('filter-category'),
    requestCategory: document.getElementById('request-category'),
    modal: document.getElementById('modal'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalClose: document.getElementById('modal-close'),
    requestsList: document.getElementById('requests-list'),
    allRequestsList: document.getElementById('all-requests-list'),
    requestDetailContent: document.getElementById('request-detail-content'),
    workersList: document.getElementById('workers-list'),
    workerDetailContent: document.getElementById('worker-detail-content'),
    pricesList: document.getElementById('prices-list'),
    statsContent: document.getElementById('stats-content'),
    featuredWorkersSection: document.getElementById('featured-workers'),
    featuredWorkersList: document.getElementById('featured-workers-list'),
    pricePreview: document.querySelector('.price-preview'),
    pricePreviewList: document.getElementById('price-preview-list'),
    registerAsWorker: document.getElementById('register-as-worker'),
    workerExtraFields: document.getElementById('worker-extra-fields')
};

function init() {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (token && savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            updateUserUI();
        } catch (e) {
            console.error('解析用户数据失败:', e);
            logout();
        }
    }
    
    bindEvents();
    loadFeaturedWorkers();
}

function bindEvents() {
    elements.navHome.addEventListener('click', () => showView('welcome'));
    elements.navWorkers.addEventListener('click', () => showView('workers'));
    elements.navRequests.addEventListener('click', () => showView('myRequests'));
    elements.navNewRequest.addEventListener('click', () => showView('newRequest'));
    elements.navAllRequests.addEventListener('click', () => showView('allRequests'));
    elements.navMyPrices.addEventListener('click', () => showView('myPrices'));
    elements.navStats.addEventListener('click', () => showView('stats'));
    
    elements.loginBtn.addEventListener('click', () => showView('login'));
    elements.registerBtn.addEventListener('click', () => showView('register'));
    elements.workerLoginBtn.addEventListener('click', () => {
        document.getElementById('login-username').value = 'worker';
        document.getElementById('login-password').value = 'worker123';
        showView('login');
    });
    
    elements.backToWelcome.addEventListener('click', () => showView('welcome'));
    elements.backToWelcome2.addEventListener('click', () => showView('welcome'));
    elements.backToWorkers.addEventListener('click', () => showView('workers'));
    
    elements.loginFormElement.addEventListener('submit', handleLogin);
    elements.registerFormElement.addEventListener('submit', handleRegister);
    elements.newRequestForm.addEventListener('submit', handleNewRequest);
    elements.backToList.addEventListener('click', () => showView(currentUser && currentUser.role === 'worker' ? 'allRequests' : 'myRequests'));
    
    elements.modalClose.addEventListener('click', closeModal);
    elements.modal.addEventListener('click', (e) => {
        if (e.target === elements.modal) {
            closeModal();
        }
    });
    
    elements.refreshWorkers.addEventListener('click', loadWorkers);
    elements.filterCategory.addEventListener('change', loadWorkers);
    elements.addPriceBtn.addEventListener('click', openAddPriceModal);
    
    if (elements.registerAsWorker) {
        elements.registerAsWorker.addEventListener('change', (e) => {
            elements.workerExtraFields.style.display = e.target.checked ? 'block' : 'none';
        });
    }
    
    if (elements.requestCategory) {
        elements.requestCategory.addEventListener('change', (e) => {
            if (e.target.value) {
                loadPricePreview(e.target.value);
            } else {
                elements.pricePreview.style.display = 'none';
            }
        });
    }
}

function showView(view) {
    currentView = view;
    
    elements.welcomeSection.style.display = 'none';
    elements.loginForm.style.display = 'none';
    elements.registerForm.style.display = 'none';
    elements.workersSection.style.display = 'none';
    elements.workerDetailSection.style.display = 'none';
    elements.myRequestsSection.style.display = 'none';
    elements.newRequestSection.style.display = 'none';
    elements.allRequestsSection.style.display = 'none';
    elements.myPricesSection.style.display = 'none';
    elements.statsSection.style.display = 'none';
    elements.requestDetailSection.style.display = 'none';
    
    elements.navHome.classList.remove('active');
    elements.navWorkers.classList.remove('active');
    elements.navRequests.classList.remove('active');
    elements.navNewRequest.classList.remove('active');
    elements.navAllRequests.classList.remove('active');
    elements.navMyPrices.classList.remove('active');
    elements.navStats.classList.remove('active');
    
    switch (view) {
        case 'welcome':
            elements.welcomeSection.style.display = 'block';
            elements.navHome.classList.add('active');
            loadFeaturedWorkers();
            break;
        case 'login':
            elements.loginForm.style.display = 'block';
            break;
        case 'register':
            elements.registerForm.style.display = 'block';
            break;
        case 'workers':
            elements.workersSection.style.display = 'block';
            elements.navWorkers.classList.add('active');
            loadWorkers();
            break;
        case 'workerDetail':
            elements.workerDetailSection.style.display = 'block';
            break;
        case 'myRequests':
            elements.myRequestsSection.style.display = 'block';
            elements.navRequests.classList.add('active');
            loadMyRequests();
            break;
        case 'newRequest':
            elements.newRequestSection.style.display = 'block';
            elements.navNewRequest.classList.add('active');
            if (currentUser) {
                document.getElementById('request-phone').value = currentUser.phone;
            }
            elements.requestCategory.value = '';
            elements.pricePreview.style.display = 'none';
            break;
        case 'allRequests':
            elements.allRequestsSection.style.display = 'block';
            elements.navAllRequests.classList.add('active');
            loadAllRequests();
            break;
        case 'myPrices':
            elements.myPricesSection.style.display = 'block';
            elements.navMyPrices.classList.add('active');
            loadMyPrices();
            break;
        case 'stats':
            elements.statsSection.style.display = 'block';
            elements.navStats.classList.add('active');
            loadMyStats();
            break;
        case 'requestDetail':
            elements.requestDetailSection.style.display = 'block';
            break;
    }
}

function updateUserUI() {
    if (currentUser) {
        elements.authButtons.style.display = 'none';
        elements.userInfo.innerHTML = `
            <span>欢迎, ${currentUser.name} (${currentUser.role === 'worker' ? '服务者' : '居民'})</span>
            <button id="logout-btn" class="btn btn-secondary btn-small">退出</button>
        `;
        
        document.getElementById('logout-btn').addEventListener('click', logout);
        
        if (currentUser.role === 'worker') {
            elements.navAllRequests.style.display = 'inline-block';
            elements.navMyPrices.style.display = 'inline-block';
            elements.navStats.style.display = 'inline-block';
            elements.navRequests.style.display = 'none';
            elements.navNewRequest.style.display = 'none';
        } else {
            elements.navAllRequests.style.display = 'none';
            elements.navMyPrices.style.display = 'none';
            elements.navStats.style.display = 'none';
            elements.navRequests.style.display = 'inline-block';
            elements.navNewRequest.style.display = 'inline-block';
        }
    } else {
        elements.authButtons.style.display = 'flex';
        elements.userInfo.innerHTML = '';
        elements.navAllRequests.style.display = 'none';
        elements.navMyPrices.style.display = 'none';
        elements.navStats.style.display = 'none';
        elements.navRequests.style.display = 'inline-block';
        elements.navNewRequest.style.display = 'inline-block';
    }
}

async function apiCall(endpoint, method = 'GET', data = null) {
    const token = localStorage.getItem('token');
    
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(API_BASE + endpoint, options);
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.error || '请求失败');
        }
        
        return result;
    } catch (error) {
        console.error('API调用失败:', error);
        throw error;
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const result = await apiCall('/auth/login', 'POST', { username, password });
        
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        currentUser = result.user;
        
        updateUserUI();
        showView('welcome');
        showNotification('登录成功！', 'success');
        
        elements.loginFormElement.reset();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    const name = document.getElementById('register-name').value;
    const phone = document.getElementById('register-phone').value;
    const registerAsWorker = elements.registerAsWorker && elements.registerAsWorker.checked;
    
    const data = { username, password, name, phone };
    
    if (registerAsWorker) {
        data.register_as_worker = true;
        const bio = document.getElementById('worker-bio')?.value;
        const skills = document.getElementById('worker-skills')?.value;
        const experience = document.getElementById('worker-experience')?.value;
        
        if (bio) data.worker_bio = bio;
        if (skills) data.worker_skills = skills.split(',').map(s => s.trim()).filter(s => s);
        if (experience) data.worker_experience = parseInt(experience);
    }
    
    try {
        const result = await apiCall('/auth/register', 'POST', data);
        
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        currentUser = result.user;
        
        updateUserUI();
        showView('welcome');
        showNotification(`注册成功！您已注册为${registerAsWorker ? '服务者' : '居民'}`, 'success');
        
        elements.registerFormElement.reset();
        if (elements.workerExtraFields) {
            elements.workerExtraFields.style.display = 'none';
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    updateUserUI();
    showView('welcome');
    showNotification('已退出登录', 'info');
}

async function handleNewRequest(e) {
    e.preventDefault();
    
    const title = document.getElementById('request-title').value;
    const category = document.getElementById('request-category').value;
    const description = document.getElementById('request-description').value;
    const address = document.getElementById('request-address').value;
    const phone = document.getElementById('request-phone').value;
    
    if (!phone) {
        showNotification('请填写联系电话', 'error');
        return;
    }
    
    try {
        await apiCall('/requests', 'POST', { title, category, description, address, phone });
        
        showNotification('需求提交成功！服务者会尽快查看。', 'success');
        elements.newRequestForm.reset();
        elements.pricePreview.style.display = 'none';
        showView('myRequests');
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadMyRequests() {
    try {
        const requests = await apiCall('/requests');
        renderRequestsList(requests, elements.requestsList);
    } catch (error) {
        showNotification('加载需求列表失败', 'error');
    }
}

async function loadAllRequests() {
    try {
        const requests = await apiCall('/requests');
        renderRequestsList(requests, elements.allRequestsList);
    } catch (error) {
        showNotification('加载需求列表失败', 'error');
    }
}

function renderRequestsList(requests, container) {
    if (requests.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📭</div>
                <p>暂无服务需求</p>
            </div>
        `;
        return;
    }
    
    const pendingRequests = requests.filter(r => r.status === 'pending' || r.status === 'accepted');
    const finishedRequests = requests.filter(r => r.status === 'completed' || r.status === 'confirmed');
    const cancelledRequests = requests.filter(r => r.status === 'cancelled');
    
    let html = '';
    
    if (pendingRequests.length > 0) {
        html += `<h3 style="margin-bottom: 15px; color: #667eea; border-left: 4px solid #667eea; padding-left: 10px;">🔄 进行中 (${pendingRequests.length})</h3>`;
        html += pendingRequests.map(request => renderRequestCard(request)).join('');
    }
    
    if (finishedRequests.length > 0) {
        html += `<h3 style="margin-top: 30px; margin-bottom: 15px; color: #28a745; border-left: 4px solid #28a745; padding-left: 10px;">✅ 已完成 (${finishedRequests.length})</h3>`;
        html += finishedRequests.map(request => renderRequestCard(request)).join('');
    }
    
    if (cancelledRequests.length > 0) {
        html += `<h3 style="margin-top: 30px; margin-bottom: 15px; color: #dc3545; border-left: 4px solid #dc3545; padding-left: 10px;">❌ 已取消 (${cancelledRequests.length})</h3>`;
        html += cancelledRequests.map(request => renderRequestCard(request, true)).join('');
    }
    
    container.innerHTML = html;
}

function renderRequestCard(request, isCancelled = false) {
    const cancelledClass = isCancelled ? ' request-card-cancelled' : '';
    return `
        <div class="request-card${cancelledClass}" data-id="${request.id}">
            <div class="request-header">
                <span class="request-title">${request.title}</span>
                <span class="request-status status-${request.status}">${getStatusText(request.status)}</span>
            </div>
            <div class="request-info">
                <span class="request-info-item">
                    <span class="request-category">${request.category}</span>
                </span>
                <span class="request-info-item">📍 ${request.address}</span>
                <span class="request-info-item">👤 ${request.resident_name}</span>
                <span class="request-info-item">📞 ${request.phone}</span>
            </div>
            ${request.worker_name ? `<div class="request-info"><span class="request-info-item">👷 服务者: ${request.worker_name}</span></div>` : ''}
            ${request.description ? `<p class="request-description">${request.description}</p>` : ''}
            ${request.scheduled_time ? `<p class="request-time">⏰ 预约时间: ${formatDateTime(request.scheduled_time)}</p>` : ''}
            <p class="request-time">🕐 提交时间: ${formatDateTime(request.created_at)}</p>
            <div class="request-actions">
                <button class="btn btn-primary btn-small" onclick="viewRequest('${request.id}')">查看详情</button>
                ${renderActionButtons(request)}
            </div>
        </div>
    `;
}

function renderActionButtons(request) {
    let buttons = '';
    
    if (currentUser && currentUser.role === 'worker') {
        if (request.status === 'pending') {
            buttons += `<button class="btn btn-worker btn-small" onclick="acceptRequest('${request.id}')">接单</button>`;
        }
        if (request.status === 'accepted' && request.worker_id === currentUser.id) {
            buttons += `<button class="btn btn-primary btn-small" onclick="openScheduleModal('${request.id}')">预约时间</button>`;
            buttons += `<button class="btn btn-success btn-small" onclick="completeRequest('${request.id}')">标记完成</button>`;
            buttons += `<button class="btn btn-danger btn-small" onclick="cancelRequest('${request.id}')">取消接单</button>`;
        }
    } else if (currentUser) {
        if (request.status === 'pending') {
            buttons += `<button class="btn btn-danger btn-small" onclick="cancelRequest('${request.id}')">取消需求</button>`;
        }
        if (request.status === 'completed') {
            buttons += `<button class="btn btn-primary btn-small" onclick="confirmRequest('${request.id}')">确认完成</button>`;
        }
        if (request.status === 'confirmed') {
            buttons += `<button class="btn btn-worker btn-small" onclick="openReviewModal('${request.id}')">评价</button>`;
        }
        if (request.status === 'cancelled') {
            buttons += `<button class="btn btn-primary btn-small" onclick="reopenRequest('${request.id}')">重新提交</button>`;
        }
    }
    
    return buttons;
}

async function viewRequest(id) {
    try {
        const request = await apiCall(`/requests/${id}`);
        renderRequestDetail(request);
        showView('requestDetail');
    } catch (error) {
        showNotification('加载需求详情失败', 'error');
    }
}

function renderRequestDetail(request) {
    elements.requestDetailContent.innerHTML = `
        <div class="request-detail-item">
            <label>需求标题</label>
            <p>${request.title}</p>
        </div>
        <div class="request-detail-item">
            <label>服务类别</label>
            <p>${request.category}</p>
        </div>
        <div class="request-detail-item">
            <label>详细描述</label>
            <p>${request.description || '无'}</p>
        </div>
        <div class="request-detail-item">
            <label>详细地址</label>
            <p>${request.address}</p>
        </div>
        <div class="request-detail-item">
            <label>联系电话</label>
            <p>${request.phone}</p>
        </div>
        <div class="request-detail-item">
            <label>当前状态</label>
            <p><span class="request-status status-${request.status}">${getStatusText(request.status)}</span></p>
        </div>
        ${request.worker_name ? `
        <div class="request-detail-item">
            <label>服务者</label>
            <p>${request.worker_name} ${request.worker_phone ? `(${request.worker_phone})` : ''}</p>
        </div>
        ` : ''}
        ${request.scheduled_time ? `
        <div class="request-detail-item">
            <label>预约时间</label>
            <p>${formatDateTime(request.scheduled_time)}</p>
        </div>
        ` : ''}
        <div class="request-detail-item">
            <label>提交时间</label>
            <p>${formatDateTime(request.created_at)}</p>
        </div>
        <div class="request-actions">
            ${renderActionButtons(request)}
        </div>
    `;
}

async function acceptRequest(id) {
    try {
        await apiCall(`/requests/${id}/accept`, 'PUT');
        showNotification('接单成功！', 'success');
        loadAllRequests();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

function openScheduleModal(id) {
    elements.modalTitle.textContent = '预约上门时间';
    elements.modalBody.innerHTML = `
        <form id="schedule-form">
            <div class="form-group">
                <label for="schedule-datetime">选择时间</label>
                <input type="datetime-local" id="schedule-datetime" required>
            </div>
            <button type="submit" class="btn btn-primary">确认预约</button>
            <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
        </form>
    `;
    
    document.getElementById('schedule-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const scheduledTime = document.getElementById('schedule-datetime').value;
        
        try {
            await apiCall(`/requests/${id}/schedule`, 'PUT', { scheduled_time: scheduledTime });
            closeModal();
            showNotification('预约时间成功！', 'success');
            loadAllRequests();
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });
    
    openModal();
}

async function completeRequest(id) {
    if (!confirm('确定要标记此服务为已完成吗？')) {
        return;
    }
    
    try {
        await apiCall(`/requests/${id}/complete`, 'PUT');
        showNotification('服务已标记为完成！', 'success');
        loadAllRequests();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function confirmRequest(id) {
    if (!confirm('确认服务已完成？确认后可以进行评价。')) {
        return;
    }
    
    try {
        await apiCall(`/requests/${id}/confirm`, 'PUT');
        showNotification('已确认服务完成！', 'success');
        loadMyRequests();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function cancelRequest(id) {
    if (!confirm('确定要取消吗？')) {
        return;
    }
    
    try {
        await apiCall(`/requests/${id}/cancel`, 'PUT');
        showNotification('已取消', 'success');
        if (currentUser && currentUser.role === 'worker') {
            loadAllRequests();
        } else {
            loadMyRequests();
        }
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function reopenRequest(id) {
    if (!confirm('确定要重新提交此需求吗？')) {
        return;
    }
    
    try {
        await apiCall(`/requests/${id}/reopen`, 'PUT');
        showNotification('已重新提交', 'success');
        loadMyRequests();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

let currentRating = 0;

function openReviewModal(id) {
    elements.modalTitle.textContent = '服务评价';
    elements.modalBody.innerHTML = `
        <form id="review-form">
            <div class="form-group">
                <label>服务评分</label>
                <div class="rating" id="rating-stars">
                    <span class="rating-star" data-rating="1">★</span>
                    <span class="rating-star" data-rating="2">★</span>
                    <span class="rating-star" data-rating="3">★</span>
                    <span class="rating-star" data-rating="4">★</span>
                    <span class="rating-star" data-rating="5">★</span>
                </div>
            </div>
            <div class="form-group">
                <label for="review-comment">评价内容</label>
                <textarea id="review-comment" rows="4" placeholder="请分享您的服务体验..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">提交评价</button>
            <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
        </form>
    `;
    
    currentRating = 0;
    const stars = document.querySelectorAll('.rating-star');
    stars.forEach(star => {
        star.addEventListener('click', () => {
            currentRating = parseInt(star.dataset.rating);
            updateStars(currentRating);
        });
        star.addEventListener('mouseover', () => {
            updateStars(parseInt(star.dataset.rating), true);
        });
    });
    
    document.getElementById('rating-stars').addEventListener('mouseleave', () => {
        updateStars(currentRating);
    });
    
    document.getElementById('review-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (currentRating === 0) {
            showNotification('请选择评分', 'error');
            return;
        }
        
        const comment = document.getElementById('review-comment').value;
        
        try {
            await apiCall('/reviews', 'POST', { 
                request_id: id, 
                rating: currentRating, 
                comment 
            });
            closeModal();
            showNotification('评价提交成功！感谢您的反馈。', 'success');
            loadMyRequests();
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });
    
    openModal();
}

function updateStars(rating, preview = false) {
    const stars = document.querySelectorAll('.rating-star');
    stars.forEach(star => {
        const starRating = parseInt(star.dataset.rating);
        if (starRating <= rating) {
            star.classList.add('active');
        } else if (!preview) {
            star.classList.remove('active');
        }
    });
}

async function loadWorkers() {
    try {
        const category = elements.filterCategory.value;
        let workers = await apiCall('/workers/list');
        
        if (category) {
            workers = workers.filter(w => {
                if (w.profile && w.profile.skills) {
                    return w.profile.skills.includes(category);
                }
                return true;
            });
        }
        
        renderWorkersList(workers);
    } catch (error) {
        showNotification('加载服务者列表失败', 'error');
    }
}

function renderWorkersList(workers) {
    if (workers.length === 0) {
        elements.workersList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">👷</div>
                <p>暂无服务者</p>
            </div>
        `;
        return;
    }
    
    elements.workersList.innerHTML = workers.map(worker => renderWorkerCard(worker)).join('');
}

function renderWorkerCard(worker) {
    const avgRating = worker.avg_rating || 0;
    const stars = '★'.repeat(Math.floor(avgRating)) + '☆'.repeat(5 - Math.floor(avgRating));
    
    return `
        <div class="worker-card" onclick="viewWorkerDetail('${worker.id}')">
            <div class="worker-header">
                <div class="worker-avatar">👷</div>
                <div class="worker-info">
                    <h3>${worker.name}</h3>
                    <div class="worker-stats">
                        <span class="worker-stat">
                            <span class="star-rating">${stars}</span>
                            <span>${avgRating > 0 ? avgRating.toFixed(1) : '暂无评分'}</span>
                        </span>
                        <span class="worker-stat">📋 ${worker.completed_count || 0} 单完成</span>
                        <span class="worker-stat">💬 ${worker.review_count || 0} 评价</span>
                    </div>
                </div>
            </div>
            ${worker.profile && worker.profile.bio ? `<p class="worker-bio">${worker.profile.bio}</p>` : ''}
            ${worker.profile && worker.profile.skills && worker.profile.skills.length > 0 ? `
                <div class="worker-skills">
                    ${worker.profile.skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
                </div>
            ` : ''}
        </div>
    `;
}

async function viewWorkerDetail(id) {
    currentWorkerId = id;
    try {
        const worker = await apiCall(`/workers/${id}`);
        renderWorkerDetail(worker);
        showView('workerDetail');
    } catch (error) {
        showNotification('加载服务者详情失败', 'error');
    }
}

function renderWorkerDetail(worker) {
    const avgRating = worker.stats?.avg_rating || 0;
    const stars = '★'.repeat(Math.floor(avgRating)) + '☆'.repeat(5 - Math.floor(avgRating));
    
    let pricesHtml = '';
    if (worker.prices && worker.prices.length > 0) {
        pricesHtml = `
            <div class="request-detail-item">
                <label>💰 服务价格</label>
                <div class="worker-prices-preview">
                    <h4>价格参考</h4>
                    ${worker.prices.map(price => `
                        <div class="price-item">
                            <span class="price-name">${price.name}</span>
                            <span class="price-value">¥${price.base_price}/${price.unit}</span>
                        </div>
                    `).join('')}
                    <p style="font-size: 12px; color: #666; margin-top: 10px;">注：以上价格为参考价，实际费用根据具体情况而定</p>
                </div>
            </div>
        `;
    }
    
    let reviewsHtml = '';
    if (worker.reviews && worker.reviews.length > 0) {
        reviewsHtml = `
            <div class="request-detail-item">
                <label>💬 用户评价 (${worker.reviews.length})</label>
                ${worker.reviews.slice(0, 5).map(review => `
                    <div style="border-bottom: 1px solid #eee; padding: 10px 0;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                            <span><strong>${review.resident_name}</strong></span>
                            <span class="star-rating">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span>
                        </div>
                        ${review.comment ? `<p style="margin: 0; color: #666;">${review.comment}</p>` : ''}
                        <p style="margin: 5px 0 0 0; font-size: 12px; color: #999;">${formatDateTime(review.created_at)}</p>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    elements.workerDetailContent.innerHTML = `
        <div class="request-detail-item">
            <label>基本信息</label>
            <div class="worker-header" style="margin-bottom: 10px;">
                <div class="worker-avatar">👷</div>
                <div class="worker-info">
                    <h3>${worker.name}</h3>
                    <div class="worker-stats">
                        <span class="worker-stat">
                            <span class="star-rating">${stars}</span>
                            <span>${avgRating > 0 ? avgRating.toFixed(1) : '暂无评分'}</span>
                        </span>
                        <span class="worker-stat">📋 ${worker.stats?.completed_count || 0} 单完成</span>
                    </div>
                </div>
            </div>
            ${worker.profile && worker.profile.bio ? `<p class="worker-bio">${worker.profile.bio}</p>` : ''}
            ${worker.profile && worker.profile.experience_years ? `<p style="margin: 5px 0;">📅 服务经验: ${worker.profile.experience_years} 年</p>` : ''}
        </div>
        ${worker.profile && worker.profile.skills && worker.profile.skills.length > 0 ? `
            <div class="request-detail-item">
                <label>擅长技能</label>
                <div class="worker-skills">
                    ${worker.profile.skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
                </div>
            </div>
        ` : ''}
        ${worker.stats && worker.stats.avg_response_time_minutes > 0 ? `
            <div class="request-detail-item">
                <label>⏱️ 平均响应时间</label>
                <p>${worker.stats.avg_response_time_minutes} 分钟</p>
            </div>
        ` : ''}
        ${pricesHtml}
        ${reviewsHtml}
    `;
}

async function loadFeaturedWorkers() {
    try {
        const workers = await apiCall('/workers/list');
        const topWorkers = workers
            .filter(w => w.completed_count > 0 || w.avg_rating > 0)
            .sort((a, b) => {
                const scoreA = (a.avg_rating || 0) * 10 + (a.completed_count || 0);
                const scoreB = (b.avg_rating || 0) * 10 + (b.completed_count || 0);
                return scoreB - scoreA;
            })
            .slice(0, 3);
        
        if (topWorkers.length > 0) {
            elements.featuredWorkersSection.style.display = 'block';
            elements.featuredWorkersList.innerHTML = topWorkers.map(worker => {
                const avgRating = worker.avg_rating || 0;
                const stars = '★'.repeat(Math.floor(avgRating)) + '☆'.repeat(5 - Math.floor(avgRating));
                return `
                    <div class="worker-card" style="cursor: pointer;" onclick="viewWorkerDetail('${worker.id}')">
                        <div class="worker-header">
                            <div class="worker-avatar">👷</div>
                            <div class="worker-info">
                                <h3>${worker.name}</h3>
                                <div class="worker-stats">
                                    <span class="worker-stat">
                                        <span class="star-rating">${stars}</span>
                                        <span>${avgRating > 0 ? avgRating.toFixed(1) : '暂无评分'}</span>
                                    </span>
                                    <span class="worker-stat">📋 ${worker.completed_count || 0} 单完成</span>
                                </div>
                            </div>
                        </div>
                        ${worker.profile && worker.profile.bio ? `<p class="worker-bio">${worker.profile.bio.substring(0, 50)}...</p>` : ''}
                    </div>
                `;
            }).join('');
        } else {
            elements.featuredWorkersSection.style.display = 'none';
        }
    } catch (error) {
        console.error('加载推荐服务者失败:', error);
    }
}

async function loadPricePreview(category) {
    try {
        const prices = await apiCall(`/prices/category/${encodeURIComponent(category)}`);
        
        if (prices.length > 0) {
            elements.pricePreview.style.display = 'block';
            elements.pricePreviewList.innerHTML = prices.map(price => `
                <div class="price-item">
                    <span class="price-name">${price.worker_name} - ${price.name}</span>
                    <span class="price-value">¥${price.base_price}/${price.unit}</span>
                </div>
            `).join('');
        } else {
            elements.pricePreview.style.display = 'none';
        }
    } catch (error) {
        elements.pricePreview.style.display = 'none';
    }
}

async function loadMyPrices() {
    try {
        const prices = await apiCall('/prices/my');
        renderPricesList(prices);
    } catch (error) {
        showNotification('加载价格列表失败', 'error');
    }
}

function renderPricesList(prices) {
    if (prices.length === 0) {
        elements.pricesList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">💰</div>
                <p>暂无服务价格</p>
            </div>
        `;
        return;
    }
    
    elements.pricesList.innerHTML = prices.map(price => `
        <div class="price-card">
            <div class="price-info-left">
                <h4>${price.name}</h4>
                <div>
                    <span class="request-category">${price.category}</span>
                </div>
                ${price.description ? `<p class="price-desc">${price.description}</p>` : ''}
            </div>
            <div class="price-amount">
                <span class="amount">¥${price.base_price}</span>
                <span class="unit">/${price.unit}</span>
            </div>
            <div class="price-actions">
                <button class="btn btn-secondary btn-small" onclick="editPrice('${price.id}')">编辑</button>
                <button class="btn btn-danger btn-small" onclick="deletePrice('${price.id}')">删除</button>
            </div>
        </div>
    `).join('');
}

function openAddPriceModal() {
    elements.modalTitle.textContent = '添加服务价格';
    elements.modalBody.innerHTML = `
        <form id="add-price-form">
            <div class="form-group">
                <label for="price-category">服务类别</label>
                <select id="price-category" required>
                    <option value="">请选择类别</option>
                    <option value="水电维修">水电维修</option>
                    <option value="清洁帮忙">清洁帮忙</option>
                </select>
            </div>
            <div class="form-group">
                <label for="price-name">服务项目名称</label>
                <input type="text" id="price-name" placeholder="例如：水管维修" required>
            </div>
            <div class="form-group">
                <label for="price-base-price">基础价格 (元)</label>
                <input type="number" id="price-base-price" min="0" step="0.01" required>
            </div>
            <div class="form-group">
                <label for="price-unit">计价单位</label>
                <select id="price-unit" required>
                    <option value="次">次</option>
                    <option value="小时">小时</option>
                    <option value="件">件</option>
                    <option value="个">个</option>
                    <option value="平米">平米</option>
                </select>
            </div>
            <div class="form-group">
                <label for="price-description">描述说明</label>
                <textarea id="price-description" rows="2" placeholder="价格说明..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">添加</button>
            <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
        </form>
    `;
    
    document.getElementById('add-price-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const category = document.getElementById('price-category').value;
        const name = document.getElementById('price-name').value;
        const basePrice = parseFloat(document.getElementById('price-base-price').value);
        const unit = document.getElementById('price-unit').value;
        const description = document.getElementById('price-description').value;
        
        try {
            await apiCall('/prices', 'POST', { 
                category, name, base_price: basePrice, unit, description 
            });
            closeModal();
            showNotification('价格添加成功！', 'success');
            loadMyPrices();
        } catch (error) {
            showNotification(error.message, 'error');
        }
    });
    
    openModal();
}

async function editPrice(id) {
    try {
        const prices = await apiCall('/prices/my');
        const price = prices.find(p => p.id === id);
        
        if (!price) {
            showNotification('价格不存在', 'error');
            return;
        }
        
        elements.modalTitle.textContent = '编辑服务价格';
        elements.modalBody.innerHTML = `
            <form id="edit-price-form">
                <div class="form-group">
                    <label for="edit-price-category">服务类别</label>
                    <select id="edit-price-category" required>
                        <option value="水电维修" ${price.category === '水电维修' ? 'selected' : ''}>水电维修</option>
                        <option value="清洁帮忙" ${price.category === '清洁帮忙' ? 'selected' : ''}>清洁帮忙</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="edit-price-name">服务项目名称</label>
                    <input type="text" id="edit-price-name" value="${price.name}" required>
                </div>
                <div class="form-group">
                    <label for="edit-price-base-price">基础价格 (元)</label>
                    <input type="number" id="edit-price-base-price" min="0" step="0.01" value="${price.base_price}" required>
                </div>
                <div class="form-group">
                    <label for="edit-price-unit">计价单位</label>
                    <select id="edit-price-unit" required>
                        <option value="次" ${price.unit === '次' ? 'selected' : ''}>次</option>
                        <option value="小时" ${price.unit === '小时' ? 'selected' : ''}>小时</option>
                        <option value="件" ${price.unit === '件' ? 'selected' : ''}>件</option>
                        <option value="个" ${price.unit === '个' ? 'selected' : ''}>个</option>
                        <option value="平米" ${price.unit === '平米' ? 'selected' : ''}>平米</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="edit-price-description">描述说明</label>
                    <textarea id="edit-price-description" rows="2">${price.description || ''}</textarea>
                </div>
                <button type="submit" class="btn btn-primary">保存</button>
                <button type="button" class="btn btn-secondary" onclick="closeModal()">取消</button>
            </form>
        `;
        
        document.getElementById('edit-price-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const category = document.getElementById('edit-price-category').value;
            const name = document.getElementById('edit-price-name').value;
            const basePrice = parseFloat(document.getElementById('edit-price-base-price').value);
            const unit = document.getElementById('edit-price-unit').value;
            const description = document.getElementById('edit-price-description').value;
            
            try {
                await apiCall(`/prices/${id}`, 'PUT', { 
                    category, name, base_price: basePrice, unit, description 
                });
                closeModal();
                showNotification('价格更新成功！', 'success');
                loadMyPrices();
            } catch (error) {
                showNotification(error.message, 'error');
            }
        });
        
        openModal();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function deletePrice(id) {
    if (!confirm('确定要删除此价格吗？')) {
        return;
    }
    
    try {
        await apiCall(`/prices/${id}`, 'DELETE');
        showNotification('价格已删除', 'success');
        loadMyPrices();
    } catch (error) {
        showNotification(error.message, 'error');
    }
}

async function loadMyStats() {
    try {
        const stats = await apiCall('/stats/worker');
        renderStats(stats);
    } catch (error) {
        showNotification('加载统计数据失败', 'error');
    }
}

function renderStats(stats) {
    const overview = stats.overview || {};
    const ratings = stats.ratings || {};
    const responseTime = stats.response_time || {};
    
    elements.statsContent.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-value">${overview.total_requests || 0}</div>
                <div class="stat-label">总服务单数</div>
            </div>
            <div class="stat-card green">
                <div class="stat-value">${overview.completed_requests || 0}</div>
                <div class="stat-label">已完成</div>
            </div>
            <div class="stat-card orange">
                <div class="stat-value">${overview.pending_requests || 0}</div>
                <div class="stat-label">进行中</div>
            </div>
            <div class="stat-card blue">
                <div class="stat-value">${overview.completion_rate || 0}%</div>
                <div class="stat-label">完成率</div>
            </div>
        </div>
        
        <div class="stats-grid">
            <div class="stat-card green">
                <div class="stat-value">${ratings.avg_rating || 0}</div>
                <div class="stat-label">平均评分 (${ratings.total_reviews || 0} 条评价)</div>
            </div>
            <div class="stat-card blue">
                <div class="stat-value">${responseTime.avg_response_time_minutes || 0}</div>
                <div class="stat-label">平均响应时间 (分钟)</div>
            </div>
        </div>
        
        ${ratings.distribution ? `
            <div class="rating-distribution">
                <h3>评分分布</h3>
                ${[5, 4, 3, 2, 1].map(star => {
                    const count = ratings.distribution[star] || 0;
                    const total = ratings.total_reviews || 1;
                    const percentage = (count / total * 100).toFixed(0);
                    return `
                        <div class="rating-bar">
                            <span>${star}★</span>
                            <div class="bar">
                                <div class="bar-fill" style="width: ${percentage}%"></div>
                            </div>
                            <span class="count">${count}</span>
                        </div>
                    `;
                }).join('')}
            </div>
        ` : ''}
    `;
}

function showServiceCategory(category) {
    if (elements.filterCategory) {
        elements.filterCategory.value = category;
    }
    showView('workers');
}

function getStatusText(status) {
    const statusMap = {
        'pending': '待接单',
        'accepted': '已接单',
        'completed': '待确认',
        'confirmed': '已完成',
        'cancelled': '已取消'
    };
    return statusMap[status] || status;
}

function formatDateTime(dateTime) {
    const date = new Date(dateTime);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function openModal() {
    elements.modal.style.display = 'flex';
}

function closeModal() {
    elements.modal.style.display = 'none';
}

function showNotification(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '20px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '2000';
    alertDiv.style.maxWidth = '300px';
    alertDiv.textContent = message;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.style.opacity = '0';
        alertDiv.style.transition = 'opacity 0.3s';
        setTimeout(() => alertDiv.remove(), 300);
    }, 3000);
}

document.addEventListener('DOMContentLoaded', init);
