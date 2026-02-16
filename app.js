/* ========================================
   GÜNLÜK RUTİN TAKİPÇİSİ — Application Logic
   ======================================== */

(function () {
    'use strict';

    // ── Constants ───────────────────────────
    const STORAGE_KEY = 'gunluk-rutin-tasks';

    const CATEGORY_LABELS = {
        'odevler': '📚 Ödevler',
        'konu-tekrari': '🔄 Konu Tekrarı',
        'projeler': '🚀 Projeler',
        'gunluk-rutinler': '☀️ Günlük Rutinler',
    };

    const PRIORITY_LABELS = {
        'yuksek': 'Yüksek',
        'orta': 'Orta',
        'dusuk': 'Düşük',
    };

    // ── State ───────────────────────────────
    let tasks = loadTasks();
    let activeCategory = 'all';
    let activeStatus = 'all';

    // ── DOM References ──────────────────────
    const form = document.getElementById('add-task-form');
    const taskInput = document.getElementById('task-input');
    const categorySelect = document.getElementById('task-category');
    const prioritySelect = document.getElementById('task-priority');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const dateDisplay = document.getElementById('date-display');

    const statTotal = document.getElementById('stat-total');
    const statCompleted = document.getElementById('stat-completed');
    const statPending = document.getElementById('stat-pending');
    const statHigh = document.getElementById('stat-high');

    const progressCircle = document.getElementById('progress-circle');
    const progressText = document.getElementById('progress-text');

    const filterBtns = document.querySelectorAll('.filter-btn');
    const statusBtns = document.querySelectorAll('.status-btn');

    // ── Init ────────────────────────────────
    injectSVGGradient();
    setDateDisplay();
    render();
    bindEvents();

    // ── Event Binding ───────────────────────
    function bindEvents() {
        form.addEventListener('submit', handleAddTask);

        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeCategory = btn.dataset.filter;
                render();
            });
        });

        statusBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                statusBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeStatus = btn.dataset.status;
                render();
            });
        });
    }

    // ── Handlers ────────────────────────────
    function handleAddTask(e) {
        e.preventDefault();
        const title = taskInput.value.trim();
        if (!title) return;

        const task = {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
            title,
            category: categorySelect.value,
            priority: prioritySelect.value,
            completed: false,
            createdAt: Date.now(),
        };

        tasks.unshift(task);
        saveTasks();
        taskInput.value = '';
        taskInput.focus();
        render();
    }

    function toggleTask(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            render();
        }
    }

    function deleteTask(id) {
        const el = document.querySelector(`[data-id="${id}"]`);
        if (el) {
            el.classList.add('removing');
            el.addEventListener('animationend', () => {
                tasks = tasks.filter(t => t.id !== id);
                saveTasks();
                render();
            }, { once: true });
        }
    }

    // ── Rendering ───────────────────────────
    function render() {
        const filtered = getFilteredTasks();
        updateStats();
        updateProgress();

        taskList.innerHTML = '';

        if (filtered.length === 0) {
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';

        filtered.forEach((task, i) => {
            const li = createTaskElement(task, i);
            taskList.appendChild(li);
        });
    }

    function createTaskElement(task, index) {
        const li = document.createElement('li');
        li.className = `task-item${task.completed ? ' completed' : ''}`;
        li.dataset.id = task.id;
        li.style.animationDelay = `${index * 0.04}s`;

        li.innerHTML = `
            <label class="task-checkbox">
                <input type="checkbox" ${task.completed ? 'checked' : ''}>
                <span class="checkmark"></span>
            </label>
            <span class="task-category-badge badge-${task.category}">
                ${CATEGORY_LABELS[task.category] || task.category}
            </span>
            <div class="task-body">
                <span class="task-title">${escapeHTML(task.title)}</span>
                <div class="task-meta">
                    <span class="priority-dot priority-${task.priority}"></span>
                    <span class="priority-label">${PRIORITY_LABELS[task.priority]}</span>
                </div>
            </div>
            <button class="btn-delete" title="Sil">🗑️</button>
        `;

        // Events
        const checkbox = li.querySelector('input[type="checkbox"]');
        checkbox.addEventListener('change', () => toggleTask(task.id));

        const delBtn = li.querySelector('.btn-delete');
        delBtn.addEventListener('click', () => deleteTask(task.id));

        return li;
    }

    // ── Filtering ───────────────────────────
    function getFilteredTasks() {
        return tasks.filter(t => {
            const catMatch = activeCategory === 'all' || t.category === activeCategory;
            const statusMatch =
                activeStatus === 'all' ||
                (activeStatus === 'completed' && t.completed) ||
                (activeStatus === 'pending' && !t.completed);
            return catMatch && statusMatch;
        });
    }

    // ── Stats & Progress ────────────────────
    function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const pending = total - completed;
        const high = tasks.filter(t => t.priority === 'yuksek' && !t.completed).length;

        animateNumber(statTotal, total);
        animateNumber(statCompleted, completed);
        animateNumber(statPending, pending);
        animateNumber(statHigh, high);
    }

    function updateProgress() {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
        const circumference = 2 * Math.PI * 26; // r = 26
        const offset = circumference - (pct / 100) * circumference;

        progressCircle.style.strokeDashoffset = offset;
        progressText.textContent = `${pct}%`;
    }

    function animateNumber(el, target) {
        const current = parseInt(el.textContent) || 0;
        if (current === target) return;
        el.textContent = target;
        el.style.transform = 'scale(1.25)';
        setTimeout(() => (el.style.transform = 'scale(1)'), 200);
        el.style.transition = 'transform 0.2s ease';
    }

    // ── Persistence ─────────────────────────
    function saveTasks() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        } catch (e) {
            console.warn('localStorage error:', e);
        }
    }

    function loadTasks() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : getDefaultTasks();
        } catch {
            return getDefaultTasks();
        }
    }

    function getDefaultTasks() {
        return [
            { id: 'd1', title: 'Matematik ödevini tamamla', category: 'odevler', priority: 'yuksek', completed: false, createdAt: Date.now() },
            { id: 'd2', title: 'Fizik formüllerini tekrar et', category: 'konu-tekrari', priority: 'orta', completed: false, createdAt: Date.now() },
            { id: 'd3', title: 'Proje sunumunu hazırla', category: 'projeler', priority: 'yuksek', completed: false, createdAt: Date.now() },
            { id: 'd4', title: 'Sabah egzersizi yap', category: 'gunluk-rutinler', priority: 'orta', completed: true, createdAt: Date.now() },
            { id: 'd5', title: 'İngilizce kelime çalış (30 dk)', category: 'konu-tekrari', priority: 'dusuk', completed: false, createdAt: Date.now() },
            { id: 'd6', title: 'Tarihi olay kronolojisini gözden geçir', category: 'konu-tekrari', priority: 'orta', completed: false, createdAt: Date.now() },
            { id: 'd7', title: 'Kitap okuma (en az 20 sayfa)', category: 'gunluk-rutinler', priority: 'dusuk', completed: false, createdAt: Date.now() },
            { id: 'd8', title: 'Bilgisayar bilimi proje ödevi', category: 'projeler', priority: 'yuksek', completed: false, createdAt: Date.now() },
        ];
    }

    // ── Helpers ──────────────────────────────
    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function setDateDisplay() {
        const now = new Date();
        const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        dateDisplay.textContent = now.toLocaleDateString('tr-TR', options);
    }

    function injectSVGGradient() {
        // Add an SVG defs block for the progress ring gradient
        const svg = document.querySelector('.progress-ring');
        if (!svg) return;
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.innerHTML = `
            <linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#6366f1"/>
                <stop offset="100%" stop-color="#a78bfa"/>
            </linearGradient>
        `;
        svg.prepend(defs);
    }
})();
