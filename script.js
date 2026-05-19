class TodoApp {
    constructor() {
        this.tasks = this.loadTasks();
        this.currentFilter = 'all';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.updateDate();
        this.setMinDateTime();
        this.renderTasks();
        this.updateStats();
        this.checkReminders();
        this.requestNotificationPermission();
    }

    loadTasks() {
        const stored = localStorage.getItem('todoTasks');
        return stored ? JSON.parse(stored) : [];
    }

    saveTasks() {
        localStorage.setItem('todoTasks', JSON.stringify(this.tasks));
    }

    updateDate() {
        const now = new Date();
        const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
        document.getElementById('currentDate').textContent = now.toLocaleDateString('zh-CN', options);
    }

    setMinDateTime() {
        const now = new Date();
        now.setMinutes(now.getMinutes() + 1);
        const minDateTime = now.toISOString().slice(0, 16);
        document.getElementById('reminderInput').min = minDateTime;
    }

    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    setupEventListeners() {
        const addBtn = document.getElementById('addBtn');
        const taskInput = document.getElementById('taskInput');
        const clearBtn = document.getElementById('clearCompleted');
        const filterBtns = document.querySelectorAll('.filter-btn');

        addBtn.addEventListener('click', () => this.addTask());
        taskInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.addTask();
        });

        clearBtn.addEventListener('click', () => this.clearCompleted());

        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });
    }

    addTask() {
        const input = document.getElementById('taskInput');
        const reminderInput = document.getElementById('reminderInput');
        const text = input.value.trim();

        if (!text) return;

        const task = {
            id: Date.now(),
            text,
            completed: false,
            createdAt: new Date().toISOString(),
            reminder: reminderInput.value || null
        };

        this.tasks.push(task);
        this.saveTasks();
        input.value = '';
        reminderInput.value = '';
        this.setMinDateTime();
        this.renderTasks();
        this.updateStats();
        
        if (task.reminder) {
            this.scheduleReminder(task);
        }
    }

    scheduleReminder(task) {
        const reminderTime = new Date(task.reminder);
        const now = new Date();
        const delay = reminderTime.getTime() - now.getTime();

        if (delay > 0) {
            setTimeout(() => {
                this.showNotification(task);
            }, delay);
        }
    }

    showNotification(task) {
        if (Notification.permission === 'granted') {
            new Notification('AI Agent 代办提醒', {
                body: task.text,
                icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="%23667eea" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
                tag: `todo-${task.id}`
            });
        }
    }

    checkReminders() {
        const now = new Date();
        this.tasks.forEach(task => {
            if (task.reminder && !task.completed) {
                const reminderTime = new Date(task.reminder);
                if (reminderTime <= now && reminderTime.getTime() > now.getTime() - 60000) {
                    this.showNotification(task);
                }
            }
        });
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveTasks();
            this.renderTasks();
            this.updateStats();
        }
    }

    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
    }

    clearCompleted() {
        this.tasks = this.tasks.filter(t => !t.completed);
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
        
        this.renderTasks();
    }

    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'pending':
                return this.tasks.filter(t => !t.completed);
            case 'completed':
                return this.tasks.filter(t => t.completed);
            default:
                return this.tasks;
        }
    }

    formatReminder(dateString) {
        if (!dateString) return null;
        const date = new Date(dateString);
        const now = new Date();
        const diff = date.getTime() - now.getTime();
        
        if (diff < 0) {
            return { text: '已过期', isOverdue: true };
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

        if (days > 0) {
            return { text: `${days}天后`, isOverdue: false };
        } else if (hours > 0) {
            return { text: `${hours}小时后`, isOverdue: false };
        } else if (minutes > 0) {
            return { text: `${minutes}分钟后`, isOverdue: false };
        } else {
            return { text: '即将提醒', isOverdue: false };
        }
    }

    renderTasks() {
        const taskList = document.getElementById('taskList');
        const filteredTasks = this.getFilteredTasks();

        if (filteredTasks.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                        <path d="M8 7h8"></path>
                        <path d="M8 12h8"></path>
                        <path d="M8 17h8"></path>
                    </svg>
                    <p>暂无代办任务</p>
                    <p class="empty-hint">点击上方输入框添加新任务</p>
                </div>
            `;
            return;
        }

        taskList.innerHTML = filteredTasks.map(task => {
            const reminderInfo = this.formatReminder(task.reminder);
            const reminderHtml = reminderInfo ? `
                <div class="task-reminder">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    <span>${reminderInfo.text}</span>
                </div>
            ` : '';

            return `
                <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}" onclick="todoApp.toggleTask(${task.id})">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                    </div>
                    <span class="task-text">${this.escapeHtml(task.text)}</span>
                    ${reminderHtml}
                    <button class="delete-btn" onclick="todoApp.deleteTask(${task.id})">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
            `;
        }).join('');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;

        document.getElementById('totalCount').textContent = total;
        document.getElementById('pendingCount').textContent = pending;
        document.getElementById('completedCount').textContent = completed;

        const clearBtn = document.getElementById('clearCompleted');
        clearBtn.disabled = completed === 0;
    }
}

const todoApp = new TodoApp();