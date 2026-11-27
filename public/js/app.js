/**
 * Flatmate Finance — Frontend Application Engine
 * Multi-view SaaS dashboard connected to Express & MongoDB REST APIs.
 */

const API_BASE = '/api';

const CURRENCY_CONFIG = {
    INR: { symbol: '₹', locale: 'en-IN' },
    USD: { symbol: '$', locale: 'en-US' },
    EUR: { symbol: '€', locale: 'de-DE' },
    GBP: { symbol: '£', locale: 'en-GB' }
};

const LIGHT_BLUE_PALETTE = [
    '#142D4E',
    '#1E40AF',
    '#2563EB',
    '#3B82F6',
    '#60A5FA',
    '#93C5FD',
    '#BFDBFE',
    '#64748B',
    '#94A3B8'
];

const DARK_BLUE_PALETTE = [
    '#60A5FA',
    '#3B82F6',
    '#93C5FD',
    '#2563EB',
    '#BFDBFE',
    '#1D4ED8',
    '#DBEAFE',
    '#94A3B8',
    '#CBD5E1'
];

const VIEW_TITLES = {
    overview: 'Dashboard',
    transactions: 'Transactions',
    budgets: 'Budgets',
    analytics: 'Analytics',
    settings: 'Settings'
};

const state = {
    user: null,
    activeView: 'overview',
    activeTxTab: 'ledger',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    currency: 'INR',
    theme: localStorage.getItem('flatmate_theme') || 'light',
    summary: null,
    budget: { amount: 0, categoryLimits: {} },
    budgetHistory: [],
    transactions: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    recurringRules: [],
    notifications: [],
    editingTxId: null,
    editingRecurringId: null,
    deleteContext: null // { kind: 'transaction' | 'recurring', id, label }
};

const charts = {
    overviewBar: null,
    overviewDoughnut: null,
    analyticsTrend: null,
    analyticsBar: null,
    analyticsDoughnut: null
};

let searchTimer = null;

const dom = {
    sidebar: document.getElementById('sidebar'),
    sidebarOverlay: document.getElementById('sidebarOverlay'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    viewPageTitle: document.getElementById('viewPageTitle'),
    periodMonthInput: document.getElementById('periodMonthInput'),
    periodSubtitle: document.getElementById('periodSubtitle'),
    demoModeBanner: document.getElementById('demoModeBanner'),

    // User & Theme
    userAvatar: document.getElementById('userAvatar'),
    userNameDisplay: document.getElementById('userNameDisplay'),
    userEmailDisplay: document.getElementById('userEmailDisplay'),
    logoutBtn: document.getElementById('logoutBtn'),
    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeToggleCheckbox: document.getElementById('themeToggleCheckbox'),
    themeIcon: document.getElementById('themeIcon'),
    themeIconSidebar: document.getElementById('themeIconSidebar'),

    // Notifications
    notifToggleBtn: document.getElementById('notifToggleBtn'),
    notifCountBadge: document.getElementById('notifCountBadge'),
    notifDropdown: document.getElementById('notifDropdown'),
    notifList: document.getElementById('notifList'),
    markAllReadBtn: document.getElementById('markAllReadBtn'),

    // Budget Banner & Overview KPIs
    budgetExceededBanner: document.getElementById('budgetExceededBanner'),
    budgetAlertTitle: document.getElementById('budgetAlertTitle'),
    budgetAlertDesc: document.getElementById('budgetAlertDesc'),
    balance: document.getElementById('balance'),
    monthlyIncome: document.getElementById('monthlyIncome'),
    monthlyExpenses: document.getElementById('monthlyExpenses'),
    incomeCountBadge: document.getElementById('incomeCountBadge'),
    expenseCountBadge: document.getElementById('expenseCountBadge'),
    remainingBudget: document.getElementById('remainingBudget'),
    budgetPercentLabel: document.getElementById('budgetPercentLabel'),
    overallBudgetProgressBar: document.getElementById('overallBudgetProgressBar'),
    totalBudgetDisplay: document.getElementById('totalBudgetDisplay'),

    // Overview Charts & Recent
    overviewBarCanvas: document.getElementById('overviewBarChart'),
    overviewDoughnutCanvas: document.getElementById('overviewDoughnutChart'),
    overviewCategoryList: document.getElementById('overviewCategoryList'),
    recentTransactionsBody: document.getElementById('recentTransactionsBody'),

    // Transactions & Recurring
    txLedgerTab: document.getElementById('txLedgerTab'),
    txRecurringTab: document.getElementById('txRecurringTab'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    openAddRecurringBtn: document.getElementById('openAddRecurringBtn'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    filterType: document.getElementById('filterType'),
    filterCategory: document.getElementById('filterCategory'),
    filterStartDate: document.getElementById('filterStartDate'),
    filterEndDate: document.getElementById('filterEndDate'),
    sortBy: document.getElementById('sortBy'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    tableLoadingState: document.getElementById('tableLoadingState'),
    transactionTableBody: document.getElementById('transactionTableBody'),
    transactionsEmptyState: document.getElementById('transactionsEmptyState'),
    emptyAddBtn: document.getElementById('emptyAddBtn'),
    paginationInfo: document.getElementById('paginationInfo'),
    pageIndicator: document.getElementById('pageIndicator'),
    prevPageBtn: document.getElementById('prevPageBtn'),
    nextPageBtn: document.getElementById('nextPageBtn'),
    recurringTableBody: document.getElementById('recurringTableBody'),
    recurringEmptyState: document.getElementById('recurringEmptyState'),
    emptyRecurringAddBtn: document.getElementById('emptyRecurringAddBtn'),

    // Budgets View
    budgetPeriodLabel: document.getElementById('budgetPeriodLabel'),
    overallBudgetForm: document.getElementById('overallBudgetForm'),
    overallBudgetInput: document.getElementById('overallBudgetInput'),
    saveOverallBudgetBtn: document.getElementById('saveOverallBudgetBtn'),
    budgetPageSpent: document.getElementById('budgetPageSpent'),
    budgetPageRemaining: document.getElementById('budgetPageRemaining'),
    budgetPageProgressBar: document.getElementById('budgetPageProgressBar'),
    budgetPagePctNote: document.getElementById('budgetPagePctNote'),
    categoryBudgetForm: document.getElementById('categoryBudgetForm'),
    budgetCategory: document.getElementById('budgetCategory'),
    budgetAmount: document.getElementById('budgetAmount'),
    budgetList: document.getElementById('budgetList'),
    budgetHistoryBody: document.getElementById('budgetHistoryBody'),

    // Analytics View
    currentMonthSpend: document.getElementById('currentMonthSpend'),
    currentMonthLabel: document.getElementById('currentMonthLabel'),
    dailyAverageSpend: document.getElementById('dailyAverageSpend'),
    topExpenseCategory: document.getElementById('topExpenseCategory'),
    topExpenseAmount: document.getElementById('topExpenseAmount'),
    analyticsTrendCanvas: document.getElementById('analyticsTrendChart'),
    analyticsBarCanvas: document.getElementById('analyticsBarChart'),
    analyticsDoughnutCanvas: document.getElementById('analyticsDoughnutChart'),
    analyticsCategoryList: document.getElementById('analyticsCategoryList'),
    monthlyTableBody: document.getElementById('monthlyTableBody'),

    // Settings View
    profileForm: document.getElementById('profileForm'),
    settingsName: document.getElementById('settingsName'),
    settingsEmail: document.getElementById('settingsEmail'),
    saveProfileBtn: document.getElementById('saveProfileBtn'),
    preferencesForm: document.getElementById('preferencesForm'),
    settingsCurrency: document.getElementById('settingsCurrency'),
    settingsTheme: document.getElementById('settingsTheme'),
    savePreferencesBtn: document.getElementById('savePreferencesBtn'),
    changePasswordForm: document.getElementById('changePasswordForm'),
    currentPasswordInput: document.getElementById('currentPasswordInput'),
    newPasswordInput: document.getElementById('newPasswordInput'),
    confirmNewPasswordInput: document.getElementById('confirmNewPasswordInput'),
    changePasswordBtn: document.getElementById('changePasswordBtn'),
    settingsExportCsvBtn: document.getElementById('settingsExportCsvBtn'),
    settingsExportJsonBtn: document.getElementById('settingsExportJsonBtn'),
    settingsLogoutBtn: document.getElementById('settingsLogoutBtn'),

    // Transaction Modal
    openAddTxModalBtn: document.getElementById('openAddTxModalBtn'),
    transactionModal: document.getElementById('transactionModal'),
    modalTitle: document.getElementById('modalTitle'),
    modalSubtitle: document.getElementById('modalSubtitle'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    cancelModalBtn: document.getElementById('cancelModalBtn'),
    transactionForm: document.getElementById('transactionForm'),
    typeExpenseBtn: document.getElementById('typeExpenseBtn'),
    typeIncomeBtn: document.getElementById('typeIncomeBtn'),
    typeInput: document.getElementById('type'),
    descriptionInput: document.getElementById('description'),
    amountInput: document.getElementById('amount'),
    dateInput: document.getElementById('date'),
    categoryInput: document.getElementById('category'),
    submitTransactionBtn: document.getElementById('submitTransactionBtn'),
    submitBtnText: document.getElementById('submitBtnText'),

    // Recurring Modal
    recurringModal: document.getElementById('recurringModal'),
    recurringModalTitle: document.getElementById('recurringModalTitle'),
    closeRecurringModalBtn: document.getElementById('closeRecurringModalBtn'),
    cancelRecurringModalBtn: document.getElementById('cancelRecurringModalBtn'),
    recurringForm: document.getElementById('recurringForm'),
    recTypeExpenseBtn: document.getElementById('recTypeExpenseBtn'),
    recTypeIncomeBtn: document.getElementById('recTypeIncomeBtn'),
    recType: document.getElementById('recType'),
    recDescription: document.getElementById('recDescription'),
    recAmount: document.getElementById('recAmount'),
    recFrequency: document.getElementById('recFrequency'),
    recCategory: document.getElementById('recCategory'),
    recStartDate: document.getElementById('recStartDate'),
    submitRecurringBtn: document.getElementById('submitRecurringBtn'),
    submitRecurringText: document.getElementById('submitRecurringText'),

    // Delete Modal
    deleteModal: document.getElementById('deleteModal'),
    deleteTargetName: document.getElementById('deleteTargetName'),
    closeDeleteModalBtn: document.getElementById('closeDeleteModalBtn'),
    cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
    confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),

    toastContainer: document.getElementById('toastContainer')
};

// --- Utilities ---
function formatCurrency(value) {
    const cfg = CURRENCY_CONFIG[state.currency] || CURRENCY_CONFIG.INR;
    const num = Number(value) || 0;
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString(cfg.locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    return num < 0 ? `-${cfg.symbol}${formatted}` : `${cfg.symbol}${formatted}`;
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
    });
}

function formatMonthLabel(month, year) {
    const d = new Date(Date.UTC(year, month - 1, 1));
    return d.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
    });
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = String(str ?? '');
    return div.innerHTML;
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check';
    toast.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}

async function apiRequest(endpoint, options = {}) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    if (res.status === 401) {
        window.location.href = '/login';
        throw new Error('Authentication required.');
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
        throw new Error(data.message || `Request failed (${res.status})`);
    }
    return data;
}

// --- Navigation & View Switching ---
function switchView(viewName) {
    const valid = Object.keys(VIEW_TITLES).includes(viewName) ? viewName : 'overview';
    state.activeView = valid;
    if (window.location.hash !== `#${valid}`) {
        history.replaceState(null, '', `#${valid}`);
    }

    dom.viewPageTitle.textContent = VIEW_TITLES[valid];

    document.querySelectorAll('.view-section').forEach((sec) => {
        sec.hidden = sec.dataset.view !== valid;
    });

    document.querySelectorAll('[data-view-link]').forEach((link) => {
        link.classList.toggle('active', link.dataset.viewLink === valid);
    });

    dom.sidebar.classList.remove('open');
    dom.sidebarOverlay.classList.remove('active');

    if (state.summary && (valid === 'overview' || valid === 'analytics')) {
        renderAllCharts(state.summary);
    }
}

function switchTxTab(tabName) {
    state.activeTxTab = tabName === 'recurring' ? 'recurring' : 'ledger';
    const isRecurring = state.activeTxTab === 'recurring';

    dom.txLedgerTab.hidden = isRecurring;
    dom.txRecurringTab.hidden = !isRecurring;
    dom.exportCsvBtn.hidden = isRecurring;
    dom.openAddRecurringBtn.hidden = !isRecurring;

    document.querySelectorAll('[data-tx-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.txTab === state.activeTxTab);
    });
}

// --- Theme ---
function applyTheme(theme, persistRemote = false) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('flatmate_theme', state.theme);

    const isDark = state.theme === 'dark';
    dom.themeToggleCheckbox.checked = isDark;
    dom.settingsTheme.value = state.theme;
    const iconClass = isDark ? 'fa-regular fa-sun' : 'fa-regular fa-moon';
    dom.themeIcon.className = iconClass;
    dom.themeIconSidebar.className = iconClass;

    if (state.summary) {
        renderAllCharts(state.summary);
    }

    if (persistRemote && state.user) {
        apiRequest('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify({ theme: state.theme })
        }).catch(() => {});
    }
}

// --- Notifications ---
function getDismissedNotifIds() {
    if (!state.user) return [];
    try {
        return JSON.parse(localStorage.getItem(`flatmate_dismissed_${state.user.id}`) || '[]');
    } catch {
        return [];
    }
}

function renderNotifications(notifications) {
    state.notifications = notifications || [];
    const dismissed = new Set(getDismissedNotifIds());
    const unread = state.notifications.filter((n) => !dismissed.has(n.id));

    if (unread.length > 0) {
        dom.notifCountBadge.hidden = false;
        dom.notifCountBadge.textContent = String(unread.length);
    } else {
        dom.notifCountBadge.hidden = true;
    }

    if (state.notifications.length === 0) {
        dom.notifList.innerHTML = '<p class="notif-empty">No active budget or account alerts.</p>';
        return;
    }

    dom.notifList.innerHTML = state.notifications
        .map((n) => `
            <div class="notif-item">
                <strong>${escapeHtml(n.title)}</strong>
                <p>${escapeHtml(n.message)}</p>
            </div>
        `)
        .join('');
}

// --- Data Loading ---
async function loadCurrentUser() {
    const res = await apiRequest('/auth/me');
    const user = res.user;
    state.user = user;
    state.currency = user.currency || 'INR';

    dom.userNameDisplay.textContent = user.name;
    dom.userEmailDisplay.textContent = user.email;
    dom.userAvatar.textContent = user.name.trim().charAt(0).toUpperCase();
    dom.demoModeBanner.hidden = !user.isDemo;

    dom.settingsName.value = user.name;
    dom.settingsEmail.value = user.email;
    dom.settingsCurrency.value = state.currency;

    applyTheme(user.theme || state.theme, false);
}

async function loadDashboardAndBudgets() {
    const periodLabel = formatMonthLabel(state.month, state.year);
    dom.periodSubtitle.textContent = `Reporting period: ${periodLabel}`;
    dom.budgetPeriodLabel.textContent = `Target budget for ${periodLabel}`;

    const [summaryRes, budgetRes, historyRes] = await Promise.all([
        apiRequest(`/transactions/summary?month=${state.month}&year=${state.year}`),
        apiRequest(`/budgets?month=${state.month}&year=${state.year}`),
        apiRequest('/budgets/history')
    ]);

    state.summary = summaryRes.data;
    state.budget = budgetRes.data || { amount: 0, categoryLimits: {} };
    state.budgetHistory = historyRes.data || [];

    renderNotifications(state.summary.notifications);
    renderOverviewAndBudget();
    renderBudgetHistory();
    renderAllCharts(state.summary);
    renderAnalyticsSummary(state.summary);
}

function buildFilterQueryString(includePage = true) {
    const params = new URLSearchParams();
    const search = dom.searchInput.value.trim();
    const type = dom.filterType.value;
    const category = dom.filterCategory.value;
    const startDate = dom.filterStartDate.value;
    const endDate = dom.filterEndDate.value;
    const sortBy = dom.sortBy.value;

    if (search) params.set('search', search);
    if (type !== 'all') params.set('type', type);
    if (category !== 'all') params.set('category', category);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (sortBy) params.set('sortBy', sortBy);

    if (includePage) {
        params.set('page', String(state.pagination.page));
        params.set('limit', String(state.pagination.limit));
    }
    return params.toString();
}

async function loadTransactions() {
    dom.tableLoadingState.hidden = false;
    dom.transactionsEmptyState.hidden = true;

    try {
        const qs = buildFilterQueryString(true);
        const res = await apiRequest(`/transactions?${qs}`);
        state.transactions = res.data || [];
        state.pagination = res.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
        renderTransactionsTable();
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        dom.tableLoadingState.hidden = true;
    }
}

async function loadRecurringRules() {
    const res = await apiRequest('/recurring');
    state.recurringRules = res.data || [];
    renderRecurringTable();
}

async function refreshAll() {
    await Promise.all([loadDashboardAndBudgets(), loadTransactions(), loadRecurringRules()]);
}

// --- Rendering ---
function renderOverviewAndBudget() {
    const s = state.summary;
    if (!s) return;

    const budgetLimit = Number(state.budget.amount) || 0;
    const spent = Number(s.monthlyExpenses) || 0;
    const remaining = budgetLimit - spent;

    dom.balance.textContent = formatCurrency(s.totalBalance);
    dom.monthlyIncome.textContent = formatCurrency(s.monthlyIncome);
    dom.monthlyExpenses.textContent = formatCurrency(spent);
    dom.incomeCountBadge.textContent = `${s.incomeCount} ${s.incomeCount === 1 ? 'entry' : 'entries'}`;
    dom.expenseCountBadge.textContent = `${s.expenseCount} ${s.expenseCount === 1 ? 'entry' : 'entries'}`;

    dom.overallBudgetInput.value = budgetLimit > 0 ? budgetLimit : '';
    dom.totalBudgetDisplay.textContent = formatCurrency(budgetLimit);
    dom.budgetPageSpent.textContent = formatCurrency(spent);

    if (budgetLimit <= 0) {
        dom.remainingBudget.textContent = 'Not set';
        dom.budgetPercentLabel.textContent = 'No limit';
        dom.overallBudgetProgressBar.style.width = '0%';
        dom.overallBudgetProgressBar.className = 'progress-fill';

        dom.budgetPageRemaining.textContent = 'Not set';
        dom.budgetPageProgressBar.style.width = '0%';
        dom.budgetPageProgressBar.className = 'progress-fill';
        dom.budgetPagePctNote.textContent = 'Configure a monthly budget amount above.';
        dom.budgetExceededBanner.hidden = true;
    } else {
        const pct = Math.round((spent / budgetLimit) * 100);
        const clampedPct = Math.min(pct, 100);
        const isExceeded = spent > budgetLimit;
        const fillClass = isExceeded ? 'progress-fill exceeded' : 'progress-fill';

        dom.remainingBudget.textContent = formatCurrency(remaining);
        dom.budgetPercentLabel.textContent = `${pct}% used`;
        dom.overallBudgetProgressBar.style.width = `${clampedPct}%`;
        dom.overallBudgetProgressBar.className = fillClass;

        dom.budgetPageRemaining.textContent = formatCurrency(remaining);
        dom.budgetPageProgressBar.style.width = `${clampedPct}%`;
        dom.budgetPageProgressBar.className = fillClass;
        dom.budgetPagePctNote.textContent = isExceeded
            ? `Exceeded by ${formatCurrency(spent - budgetLimit)} (${pct}% of budget)`
            : `${pct}% of ${formatCurrency(budgetLimit)} monthly budget used`;

        if (isExceeded) {
            dom.budgetExceededBanner.hidden = false;
            dom.budgetExceededBanner.classList.add('exceeded');
            dom.budgetAlertTitle.textContent = 'Monthly budget exceeded';
            dom.budgetAlertDesc.textContent = `Expenses (${formatCurrency(spent)}) exceeded your ${formatCurrency(budgetLimit)} limit by ${formatCurrency(spent - budgetLimit)}.`;
        } else if (pct >= 80) {
            dom.budgetExceededBanner.hidden = false;
            dom.budgetExceededBanner.classList.remove('exceeded');
            dom.budgetAlertTitle.textContent = 'Approaching monthly budget limit';
            dom.budgetAlertDesc.textContent = `You have used ${pct}% of your ${formatCurrency(budgetLimit)} monthly budget.`;
        } else {
            dom.budgetExceededBanner.hidden = true;
        }
    }

    renderCategoryBudgets(s.categoryExpenses || []);
    renderRecentTransactions(s.recentTransactions || []);
}

function renderRecentTransactions(recent) {
    if (recent.length === 0) {
        dom.recentTransactionsBody.innerHTML = `
            <tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 24px;">No transactions recorded yet.</td></tr>
        `;
        return;
    }

    dom.recentTransactionsBody.innerHTML = recent
        .map((tx) => {
            const isIncome = tx.type === 'income';
            const sign = isIncome ? '+' : '-';
            return `
                <tr>
                    <td class="tabular">${formatDate(tx.date)}</td>
                    <td class="tx-desc">${escapeHtml(tx.description)}</td>
                    <td><span class="category-tag">${escapeHtml(tx.category)}</span></td>
                    <td><span class="type-pill ${tx.type}">${escapeHtml(tx.type)}</span></td>
                    <td class="text-right tabular ${isIncome ? 'text-blue' : ''}"><strong>${sign}${formatCurrency(tx.amount)}</strong></td>
                </tr>
            `;
        })
        .join('');
}

function renderCategoryBudgets(categoryExpenses) {
    const limits = state.budget.categoryLimits || {};
    const limitEntries = Object.entries(limits).filter(([, val]) => Number(val) > 0);

    if (limitEntries.length === 0) {
        dom.budgetList.innerHTML = '<p class="panel-sub">No category caps configured for this month.</p>';
        return;
    }

    const spentByCategory = new Map(categoryExpenses.map((c) => [c.category, c.total]));

    dom.budgetList.innerHTML = limitEntries
        .map(([category, limit]) => {
            const spent = Number(spentByCategory.get(category)) || 0;
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const fillClass = spent > limit ? 'exceeded' : '';
            return `
                <div class="budget-item">
                    <div class="budget-item-top">
                        <span class="budget-item-name">${escapeHtml(category)}</span>
                        <div class="budget-item-meta tabular">
                            <span>${formatCurrency(spent)} / ${formatCurrency(limit)} (${pct}%)</span>
                            <button type="button" class="budget-remove-btn" data-remove-cat="${escapeHtml(category)}" title="Remove cap" aria-label="Remove cap for ${escapeHtml(category)}">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill ${fillClass}" style="width: ${Math.min(pct, 100)}%"></div>
                    </div>
                </div>
            `;
        })
        .join('');
}

function renderBudgetHistory() {
    if (!state.budgetHistory || state.budgetHistory.length === 0) {
        dom.budgetHistoryBody.innerHTML = `
            <tr><td colspan="6" style="text-align:center; color: var(--text-muted); padding: 24px;">No monthly budgets configured yet.</td></tr>
        `;
        return;
    }

    dom.budgetHistoryBody.innerHTML = state.budgetHistory
        .map((row) => {
            const statusText = row.exceeded ? 'Exceeded' : row.budgetAmount > 0 ? 'Within Budget' : 'No Cap';
            const pillClass = row.exceeded ? 'pill-navy' : 'pill-blue';
            return `
                <tr>
                    <td><strong>${escapeHtml(row.label)}</strong></td>
                    <td class="text-right tabular">${formatCurrency(row.budgetAmount)}</td>
                    <td class="text-right tabular">${formatCurrency(row.spent)}</td>
                    <td class="text-right tabular">${formatCurrency(row.remaining)}</td>
                    <td class="text-right tabular">${row.percentage}%</td>
                    <td><span class="kpi-pill ${pillClass}">${statusText}</span></td>
                </tr>
            `;
        })
        .join('');
}

function renderDoughnutAndList(canvas, listEl, chartKey, categories) {
    const isDark = state.theme === 'dark';
    const palette = isDark ? DARK_BLUE_PALETTE : LIGHT_BLUE_PALETTE;
    const total = categories.reduce((sum, c) => sum + c.total, 0);

    if (charts[chartKey]) charts[chartKey].destroy();

    if (categories.length === 0) {
        charts[chartKey] = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: ['No Expenses'],
                datasets: [{ data: [1], backgroundColor: [isDark ? '#183055' : '#E2E8F0'], borderWidth: 0 }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '72%',
                plugins: { legend: { display: false }, tooltip: { enabled: false } }
            }
        });
        listEl.innerHTML = '<p class="panel-sub">No expenses recorded for this month.</p>';
        return;
    }

    charts[chartKey] = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels: categories.map((c) => c.category),
            datasets: [
                {
                    data: categories.map((c) => c.total),
                    backgroundColor: categories.map((_, idx) => palette[idx % palette.length]),
                    borderColor: isDark ? '#132542' : '#FFFFFF',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.label}: ${formatCurrency(ctx.parsed)}`
                    }
                }
            }
        }
    });

    listEl.innerHTML = categories
        .map((c, idx) => {
            const pct = total > 0 ? Math.round((c.total / total) * 100) : 0;
            const color = palette[idx % palette.length];
            return `
                <div class="cat-row">
                    <div class="cat-row-left">
                        <span class="cat-swatch" style="background-color: ${color}"></span>
                        <span class="cat-name">${escapeHtml(c.category)}</span>
                    </div>
                    <div class="cat-row-right tabular">
                        <span class="cat-amt">${formatCurrency(c.total)}</span>
                        <span class="cat-pct">${pct}%</span>
                    </div>
                </div>
            `;
        })
        .join('');
}

function renderBarChart(canvas, chartKey, labels, incomeData, expenseData) {
    const isDark = state.theme === 'dark';
    const gridColor = isDark ? 'rgba(248, 250, 252, 0.08)' : 'rgba(20, 45, 78, 0.07)';
    const textColor = isDark ? '#CBD5E1' : '#475569';
    const incomeBar = isDark ? '#60A5FA' : '#2563EB';
    const expenseBar = isDark ? '#1D4ED8' : '#142D4E';

    if (charts[chartKey]) charts[chartKey].destroy();

    charts[chartKey] = new Chart(canvas, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Income',
                    data: incomeData,
                    backgroundColor: incomeBar,
                    borderRadius: 4,
                    barPercentage: 0.65
                },
                {
                    label: 'Expenses',
                    data: expenseData,
                    backgroundColor: expenseBar,
                    borderRadius: 4,
                    barPercentage: 0.65
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    align: 'end',
                    labels: { color: textColor, boxWidth: 10, boxHeight: 10, font: { family: 'Inter', size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`
                    }
                }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: textColor, font: { family: 'Inter', size: 11 } } },
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    ticks: {
                        color: textColor,
                        font: { family: 'Inter', size: 11 },
                        callback: (val) => formatCurrency(val)
                    }
                }
            }
        }
    });
}

function renderAllCharts(summary) {
    const isDark = state.theme === 'dark';
    const gridColor = isDark ? 'rgba(248, 250, 252, 0.08)' : 'rgba(20, 45, 78, 0.07)';
    const textColor = isDark ? '#CBD5E1' : '#475569';

    const series = [...(summary.monthlySeries || [])].slice(0, 6).reverse();
    const labels = series.length ? series.map((s) => s.label) : [formatMonthLabel(state.month, state.year)];
    const incomeData = series.length ? series.map((s) => s.income) : [0];
    const expenseData = series.length ? series.map((s) => s.expenses) : [0];
    const categories = summary.categoryExpenses || [];

    // Overview Charts
    renderBarChart(dom.overviewBarCanvas, 'overviewBar', labels, incomeData, expenseData);
    renderDoughnutAndList(dom.overviewDoughnutCanvas, dom.overviewCategoryList, 'overviewDoughnut', categories);

    // Analytics Charts
    renderBarChart(dom.analyticsBarCanvas, 'analyticsBar', labels, incomeData, expenseData);
    renderDoughnutAndList(dom.analyticsDoughnutCanvas, dom.analyticsCategoryList, 'analyticsDoughnut', categories);

    // Analytics Line Trend Chart (strict blue & white)
    if (charts.analyticsTrend) charts.analyticsTrend.destroy();
    const lineColor = isDark ? '#60A5FA' : '#2563EB';
    const fillColor = isDark ? 'rgba(96, 165, 250, 0.16)' : 'rgba(37, 99, 235, 0.10)';

    charts.analyticsTrend = new Chart(dom.analyticsTrendCanvas, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Monthly Spending',
                    data: expenseData,
                    borderColor: lineColor,
                    backgroundColor: fillColor,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 3.5,
                    pointBackgroundColor: lineColor
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    align: 'end',
                    labels: { color: textColor, boxWidth: 10, boxHeight: 10, font: { family: 'Inter', size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `Spending: ${formatCurrency(ctx.parsed.y)}`
                    }
                }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: textColor, font: { family: 'Inter', size: 11 } } },
                y: {
                    beginAtZero: true,
                    grid: { color: gridColor },
                    ticks: {
                        color: textColor,
                        font: { family: 'Inter', size: 11 },
                        callback: (val) => formatCurrency(val)
                    }
                }
            }
        }
    });
}

function renderAnalyticsSummary(summary) {
    dom.currentMonthSpend.textContent = formatCurrency(summary.monthlyExpenses);
    dom.currentMonthLabel.textContent = formatMonthLabel(state.month, state.year);
    dom.dailyAverageSpend.textContent = formatCurrency(summary.dailyAverage);

    const topCat = (summary.categoryExpenses || [])[0];
    if (topCat) {
        dom.topExpenseCategory.textContent = topCat.category;
        dom.topExpenseAmount.textContent = formatCurrency(topCat.total);
    } else {
        dom.topExpenseCategory.textContent = 'None';
        dom.topExpenseAmount.textContent = formatCurrency(0);
    }

    const series = summary.monthlySeries || [];
    if (series.length === 0) {
        dom.monthlyTableBody.innerHTML = `
            <tr><td colspan="5" style="text-align:center; color: var(--text-muted); padding: 24px;">No monthly history available.</td></tr>
        `;
        return;
    }

    dom.monthlyTableBody.innerHTML = series
        .map((row) => `
            <tr>
                <td><strong>${escapeHtml(row.label)}</strong></td>
                <td class="text-right tabular text-blue">${formatCurrency(row.income)}</td>
                <td class="text-right tabular">${formatCurrency(row.expenses)}</td>
                <td class="text-right tabular ${row.net >= 0 ? 'text-blue' : ''}"><strong>${formatCurrency(row.net)}</strong></td>
                <td class="text-right tabular">${row.savingsRate}%</td>
            </tr>
        `)
        .join('');
}

function renderTransactionsTable() {
    const list = state.transactions;
    const { page, limit, total, totalPages } = state.pagination;

    const startIdx = total === 0 ? 0 : (page - 1) * limit + 1;
    const endIdx = Math.min(page * limit, total);
    dom.paginationInfo.textContent = `Showing ${startIdx}–${endIdx} of ${total} transactions`;
    dom.pageIndicator.textContent = `Page ${page} of ${totalPages}`;
    dom.prevPageBtn.disabled = page <= 1;
    dom.nextPageBtn.disabled = page >= totalPages;

    if (list.length === 0) {
        dom.transactionTableBody.innerHTML = '';
        dom.transactionsEmptyState.hidden = false;
        return;
    }

    dom.transactionsEmptyState.hidden = true;
    dom.transactionTableBody.innerHTML = list
        .map((tx) => {
            const isIncome = tx.type === 'income';
            const sign = isIncome ? '+' : '-';
            return `
                <tr>
                    <td class="tabular">${formatDate(tx.date)}</td>
                    <td class="tx-desc">${escapeHtml(tx.description)}</td>
                    <td><span class="category-tag">${escapeHtml(tx.category)}</span></td>
                    <td><span class="type-pill ${tx.type}">${escapeHtml(tx.type)}</span></td>
                    <td class="text-right tabular ${isIncome ? 'text-blue' : ''}"><strong>${sign}${formatCurrency(tx.amount)}</strong></td>
                    <td class="text-right">
                        <div class="row-actions">
                            <button type="button" class="action-icon-btn" data-edit-tx="${tx._id}" title="Edit transaction" aria-label="Edit transaction">
                                <i class="fa-regular fa-pen-to-square"></i>
                            </button>
                            <button type="button" class="action-icon-btn" data-delete-tx="${tx._id}" title="Delete transaction" aria-label="Delete transaction">
                                <i class="fa-regular fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join('');
}

function renderRecurringTable() {
    const rules = state.recurringRules;
    if (rules.length === 0) {
        dom.recurringTableBody.innerHTML = '';
        dom.recurringEmptyState.hidden = false;
        return;
    }

    dom.recurringEmptyState.hidden = true;
    dom.recurringTableBody.innerHTML = rules
        .map((rule) => {
            const isIncome = rule.type === 'income';
            const sign = isIncome ? '+' : '-';
            const statusPill = rule.isActive ? 'pill-blue' : 'pill-navy';
            return `
                <tr>
                    <td class="tx-desc">${escapeHtml(rule.description)}</td>
                    <td><span class="category-tag">${escapeHtml(rule.category)}</span></td>
                    <td style="text-transform: capitalize;">${escapeHtml(rule.frequency)}</td>
                    <td class="tabular">${formatDate(rule.nextRunDate)}</td>
                    <td>
                        <button type="button" class="kpi-pill ${statusPill}" style="border:none; cursor:pointer;" data-toggle-rec="${rule._id}" data-active="${rule.isActive}">
                            ${rule.isActive ? 'Active' : 'Paused'}
                        </button>
                    </td>
                    <td class="text-right tabular ${isIncome ? 'text-blue' : ''}"><strong>${sign}${formatCurrency(rule.amount)}</strong></td>
                    <td class="text-right">
                        <div class="row-actions">
                            <button type="button" class="action-icon-btn" data-edit-rec="${rule._id}" title="Edit recurring rule" aria-label="Edit recurring rule">
                                <i class="fa-regular fa-pen-to-square"></i>
                            </button>
                            <button type="button" class="action-icon-btn" data-delete-rec="${rule._id}" title="Delete recurring rule" aria-label="Delete recurring rule">
                                <i class="fa-regular fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        })
        .join('');
}

// --- Modals ---
function setTxType(type) {
    dom.typeInput.value = type;
    dom.typeExpenseBtn.classList.toggle('active', type === 'expense');
    dom.typeIncomeBtn.classList.toggle('active', type === 'income');
}

function setRecType(type) {
    dom.recType.value = type;
    dom.recTypeExpenseBtn.classList.toggle('active', type === 'expense');
    dom.recTypeIncomeBtn.classList.toggle('active', type === 'income');
}

function openTransactionModal(tx = null) {
    state.editingTxId = tx ? tx._id : null;
    if (tx) {
        dom.modalTitle.textContent = 'Edit Transaction';
        dom.modalSubtitle.textContent = 'Update transaction details';
        dom.submitBtnText.textContent = 'Update Transaction';
        setTxType(tx.type);
        dom.descriptionInput.value = tx.description;
        dom.amountInput.value = tx.amount;
        dom.categoryInput.value = tx.category;
        dom.dateInput.value = new Date(tx.date).toISOString().split('T')[0];
    } else {
        dom.modalTitle.textContent = 'Add Transaction';
        dom.modalSubtitle.textContent = 'Record a new financial entry';
        dom.submitBtnText.textContent = 'Save Transaction';
        dom.transactionForm.reset();
        setTxType('expense');
        dom.dateInput.value = new Date().toISOString().split('T')[0];
    }
    dom.transactionModal.hidden = false;
    dom.transactionModal.setAttribute('aria-hidden', 'false');
    dom.descriptionInput.focus();
}

function closeTransactionModal() {
    dom.transactionModal.hidden = true;
    dom.transactionModal.setAttribute('aria-hidden', 'true');
    state.editingTxId = null;
}

function openRecurringModal(rule = null) {
    state.editingRecurringId = rule ? rule._id : null;
    if (rule) {
        dom.recurringModalTitle.textContent = 'Edit Recurring Rule';
        dom.submitRecurringText.textContent = 'Update Rule';
        setRecType(rule.type);
        dom.recDescription.value = rule.description;
        dom.recAmount.value = rule.amount;
        dom.recFrequency.value = rule.frequency;
        dom.recCategory.value = rule.category;
        dom.recStartDate.value = new Date(rule.startDate).toISOString().split('T')[0];
    } else {
        dom.recurringModalTitle.textContent = 'New Recurring Rule';
        dom.submitRecurringText.textContent = 'Save Rule';
        dom.recurringForm.reset();
        setRecType('expense');
        dom.recStartDate.value = new Date().toISOString().split('T')[0];
    }
    dom.recurringModal.hidden = false;
    dom.recurringModal.setAttribute('aria-hidden', 'false');
    dom.recDescription.focus();
}

function closeRecurringModal() {
    dom.recurringModal.hidden = true;
    dom.recurringModal.setAttribute('aria-hidden', 'true');
    state.editingRecurringId = null;
}

function openDeleteModal(kind, id, label) {
    state.deleteContext = { kind, id, label };
    dom.deleteTargetName.textContent = label;
    dom.deleteModal.hidden = false;
    dom.deleteModal.setAttribute('aria-hidden', 'false');
}

function closeDeleteModal() {
    dom.deleteModal.hidden = true;
    dom.deleteModal.setAttribute('aria-hidden', 'true');
    state.deleteContext = null;
}

async function performLogout() {
    try {
        await fetch(`${API_BASE}/auth/logout`, { method: 'POST', credentials: 'same-origin' });
    } finally {
        window.location.href = '/login';
    }
}

// --- Event Binding ---
function bindEvents() {
    // Sidebar & View Navigation
    dom.mobileMenuBtn.addEventListener('click', () => {
        dom.sidebar.classList.toggle('open');
        dom.sidebarOverlay.classList.toggle('active');
    });

    dom.sidebarOverlay.addEventListener('click', () => {
        dom.sidebar.classList.remove('open');
        dom.sidebarOverlay.classList.remove('active');
    });

    document.querySelectorAll('[data-view-link]').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(link.dataset.viewLink);
        });
    });

    document.querySelectorAll('[data-view-jump]').forEach((btn) => {
        btn.addEventListener('click', () => switchView(btn.dataset.viewJump));
    });

    document.querySelectorAll('[data-tx-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTxTab(btn.dataset.txTab));
    });

    // Theme Toggles
    dom.themeToggleBtn.addEventListener('click', () => {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
    });

    dom.themeToggleCheckbox.addEventListener('change', (e) => {
        applyTheme(e.target.checked ? 'dark' : 'light', true);
    });

    // Notifications dropdown
    dom.notifToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const open = dom.notifDropdown.hidden;
        dom.notifDropdown.hidden = !open;
        dom.notifToggleBtn.setAttribute('aria-expanded', String(open));
    });

    dom.markAllReadBtn.addEventListener('click', () => {
        if (state.user) {
            const ids = state.notifications.map((n) => n.id);
            localStorage.setItem(`flatmate_dismissed_${state.user.id}`, JSON.stringify(ids));
            renderNotifications(state.notifications);
        }
    });

    document.addEventListener('click', (e) => {
        if (!dom.notifDropdown.hidden && !e.target.closest('.notif-wrap')) {
            dom.notifDropdown.hidden = true;
            dom.notifToggleBtn.setAttribute('aria-expanded', 'false');
        }
    });

    // Period Month Picker
    dom.periodMonthInput.addEventListener('change', (e) => {
        if (!e.target.value) return;
        const [y, m] = e.target.value.split('-').map(Number);
        if (y && m) {
            state.year = y;
            state.month = m;
            loadDashboardAndBudgets();
        }
    });

    // Transaction Modal
    dom.openAddTxModalBtn.addEventListener('click', () => openTransactionModal(null));
    dom.emptyAddBtn.addEventListener('click', () => openTransactionModal(null));
    dom.closeModalBtn.addEventListener('click', closeTransactionModal);
    dom.cancelModalBtn.addEventListener('click', closeTransactionModal);
    dom.transactionModal.addEventListener('click', (e) => {
        if (e.target === dom.transactionModal) closeTransactionModal();
    });
    dom.typeExpenseBtn.addEventListener('click', () => setTxType('expense'));
    dom.typeIncomeBtn.addEventListener('click', () => setTxType('income'));

    dom.transactionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (dom.submitTransactionBtn.disabled) return;

        const payload = {
            type: dom.typeInput.value,
            description: dom.descriptionInput.value.trim(),
            amount: Number(dom.amountInput.value),
            category: dom.categoryInput.value,
            date: dom.dateInput.value
        };

        if (!payload.description || !Number.isFinite(payload.amount) || payload.amount <= 0) {
            showToast('Please enter a valid description and positive amount.', 'error');
            return;
        }

        dom.submitTransactionBtn.disabled = true;
        try {
            if (state.editingTxId) {
                await apiRequest(`/transactions/${state.editingTxId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                showToast('Transaction updated.');
            } else {
                await apiRequest('/transactions', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showToast('Transaction added.');
            }
            closeTransactionModal();
            await refreshAll();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.submitTransactionBtn.disabled = false;
        }
    });

    // Recurring Modal
    dom.openAddRecurringBtn.addEventListener('click', () => openRecurringModal(null));
    dom.emptyRecurringAddBtn.addEventListener('click', () => openRecurringModal(null));
    dom.closeRecurringModalBtn.addEventListener('click', closeRecurringModal);
    dom.cancelRecurringModalBtn.addEventListener('click', closeRecurringModal);
    dom.recurringModal.addEventListener('click', (e) => {
        if (e.target === dom.recurringModal) closeRecurringModal();
    });
    dom.recTypeExpenseBtn.addEventListener('click', () => setRecType('expense'));
    dom.recTypeIncomeBtn.addEventListener('click', () => setRecType('income'));

    dom.recurringForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (dom.submitRecurringBtn.disabled) return;

        const payload = {
            type: dom.recType.value,
            description: dom.recDescription.value.trim(),
            amount: Number(dom.recAmount.value),
            frequency: dom.recFrequency.value,
            category: dom.recCategory.value,
            startDate: dom.recStartDate.value
        };

        dom.submitRecurringBtn.disabled = true;
        try {
            if (state.editingRecurringId) {
                await apiRequest(`/recurring/${state.editingRecurringId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                showToast('Recurring rule updated.');
            } else {
                await apiRequest('/recurring', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showToast('Recurring rule saved.');
            }
            closeRecurringModal();
            await refreshAll();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.submitRecurringBtn.disabled = false;
        }
    });

    // Transaction Table Actions
    dom.transactionTableBody.addEventListener('click', (e) => {
        const editBtn = e.target.closest('[data-edit-tx]');
        if (editBtn) {
            const tx = state.transactions.find((item) => item._id === editBtn.dataset.editTx);
            if (tx) openTransactionModal(tx);
            return;
        }
        const delBtn = e.target.closest('[data-delete-tx]');
        if (delBtn) {
            const tx = state.transactions.find((item) => item._id === delBtn.dataset.deleteTx);
            if (tx) openDeleteModal('transaction', tx._id, tx.description);
        }
    });

    // Recurring Table Actions
    dom.recurringTableBody.addEventListener('click', async (e) => {
        const toggleBtn = e.target.closest('[data-toggle-rec]');
        if (toggleBtn) {
            const id = toggleBtn.dataset.toggleRec;
            const currentlyActive = toggleBtn.dataset.active === 'true';
            try {
                await apiRequest(`/recurring/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ isActive: !currentlyActive })
                });
                showToast(currentlyActive ? 'Recurring rule paused.' : 'Recurring rule enabled.');
                await loadRecurringRules();
            } catch (err) {
                showToast(err.message, 'error');
            }
            return;
        }

        const editBtn = e.target.closest('[data-edit-rec]');
        if (editBtn) {
            const rule = state.recurringRules.find((r) => r._id === editBtn.dataset.editRec);
            if (rule) openRecurringModal(rule);
            return;
        }

        const delBtn = e.target.closest('[data-delete-rec]');
        if (delBtn) {
            const rule = state.recurringRules.find((r) => r._id === delBtn.dataset.deleteRec);
            if (rule) openDeleteModal('recurring', rule._id, rule.description);
        }
    });

    // Delete Modal
    dom.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
    dom.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    dom.deleteModal.addEventListener('click', (e) => {
        if (e.target === dom.deleteModal) closeDeleteModal();
    });

    dom.confirmDeleteBtn.addEventListener('click', async () => {
        if (!state.deleteContext) return;
        const { kind, id } = state.deleteContext;
        dom.confirmDeleteBtn.disabled = true;
        try {
            const endpoint = kind === 'recurring' ? `/recurring/${id}` : `/transactions/${id}`;
            await apiRequest(endpoint, { method: 'DELETE' });
            showToast(kind === 'recurring' ? 'Recurring rule deleted.' : 'Transaction deleted.');
            closeDeleteModal();
            await refreshAll();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.confirmDeleteBtn.disabled = false;
        }
    });

    // Escape closes modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!dom.transactionModal.hidden) closeTransactionModal();
            if (!dom.recurringModal.hidden) closeRecurringModal();
            if (!dom.deleteModal.hidden) closeDeleteModal();
        }
    });

    // Filters & Pagination
    dom.searchInput.addEventListener('input', () => {
        dom.clearSearchBtn.hidden = !dom.searchInput.value;
        state.pagination.page = 1;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(loadTransactions, 250);
    });

    dom.clearSearchBtn.addEventListener('click', () => {
        dom.searchInput.value = '';
        dom.clearSearchBtn.hidden = true;
        state.pagination.page = 1;
        loadTransactions();
    });

    [dom.filterType, dom.filterCategory, dom.filterStartDate, dom.filterEndDate, dom.sortBy].forEach((el) => {
        el.addEventListener('change', () => {
            state.pagination.page = 1;
            loadTransactions();
        });
    });

    dom.resetFiltersBtn.addEventListener('click', () => {
        dom.searchInput.value = '';
        dom.clearSearchBtn.hidden = true;
        dom.filterType.value = 'all';
        dom.filterCategory.value = 'all';
        dom.filterStartDate.value = '';
        dom.filterEndDate.value = '';
        dom.sortBy.value = 'date-desc';
        state.pagination.page = 1;
        loadTransactions();
    });

    dom.prevPageBtn.addEventListener('click', () => {
        if (state.pagination.page > 1) {
            state.pagination.page -= 1;
            loadTransactions();
        }
    });

    dom.nextPageBtn.addEventListener('click', () => {
        if (state.pagination.page < state.pagination.totalPages) {
            state.pagination.page += 1;
            loadTransactions();
        }
    });

    // Budgets Forms
    dom.overallBudgetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        dom.saveOverallBudgetBtn.disabled = true;
        try {
            await apiRequest('/budgets', {
                method: 'PUT',
                body: JSON.stringify({
                    month: state.month,
                    year: state.year,
                    amount: Number(dom.overallBudgetInput.value)
                })
            });
            showToast('Monthly budget saved.');
            await loadDashboardAndBudgets();
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.saveOverallBudgetBtn.disabled = false;
        }
    });

    dom.categoryBudgetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const category = dom.budgetCategory.value;
        const limit = Number(dom.budgetAmount.value);
        try {
            await apiRequest('/budgets/category', {
                method: 'PUT',
                body: JSON.stringify({ month: state.month, year: state.year, category, limit })
            });
            dom.budgetAmount.value = '';
            showToast(`Updated cap for ${category}.`);
            await loadDashboardAndBudgets();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    dom.budgetList.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-remove-cat]');
        if (!btn) return;
        const category = btn.dataset.removeCat;
        try {
            await apiRequest('/budgets/category', {
                method: 'PUT',
                body: JSON.stringify({ month: state.month, year: state.year, category, limit: 0 })
            });
            showToast(`Removed cap for ${category}.`);
            await loadDashboardAndBudgets();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    // Settings Forms
    dom.profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        dom.saveProfileBtn.disabled = true;
        try {
            const res = await apiRequest('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    name: dom.settingsName.value.trim(),
                    email: dom.settingsEmail.value.trim()
                })
            });
            state.user = res.user;
            dom.userNameDisplay.textContent = res.user.name;
            dom.userEmailDisplay.textContent = res.user.email;
            dom.userAvatar.textContent = res.user.name.trim().charAt(0).toUpperCase();
            showToast('Profile updated.');
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.saveProfileBtn.disabled = false;
        }
    });

    dom.preferencesForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        dom.savePreferencesBtn.disabled = true;
        try {
            const currency = dom.settingsCurrency.value;
            const theme = dom.settingsTheme.value;
            const res = await apiRequest('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify({ currency, theme })
            });
            state.user = res.user;
            state.currency = res.user.currency;
            applyTheme(res.user.theme, false);
            await refreshAll();
            showToast('Preferences saved.');
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.savePreferencesBtn.disabled = false;
        }
    });

    dom.changePasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        dom.changePasswordBtn.disabled = true;
        try {
            await apiRequest('/auth/password', {
                method: 'PUT',
                body: JSON.stringify({
                    currentPassword: dom.currentPasswordInput.value,
                    newPassword: dom.newPasswordInput.value,
                    confirmPassword: dom.confirmNewPasswordInput.value
                })
            });
            dom.changePasswordForm.reset();
            showToast('Password updated.');
        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            dom.changePasswordBtn.disabled = false;
        }
    });

    // Exports & Logout
    const exportCsv = () => {
        const qs = buildFilterQueryString(false);
        window.location.href = `${API_BASE}/transactions/export${qs ? `?${qs}` : ''}`;
    };
    dom.exportCsvBtn.addEventListener('click', exportCsv);
    dom.settingsExportCsvBtn.addEventListener('click', exportCsv);
    dom.settingsExportJsonBtn.addEventListener('click', () => {
        window.location.href = `${API_BASE}/transactions/export-json`;
    });

    dom.logoutBtn.addEventListener('click', performLogout);
    dom.settingsLogoutBtn.addEventListener('click', performLogout);
}

// --- Initialization ---
async function init() {
    const monthStr = String(state.month).padStart(2, '0');
    dom.periodMonthInput.value = `${state.year}-${monthStr}`;
    applyTheme(state.theme, false);
    bindEvents();

    const hashView = window.location.hash.replace('#', '');
    if (hashView && VIEW_TITLES[hashView]) {
        switchView(hashView);
    }

    try {
        await loadCurrentUser();
        await refreshAll();
    } catch {
        // Redirect handled by apiRequest on 401
    }
}

document.addEventListener('DOMContentLoaded', init);
