const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const RecurringTransaction = require('../models/RecurringTransaction');
const { processDueRecurringTransactions } = require('../utils/recurringProcessor');

const VALID_TYPES = ['income', 'expense'];

/**
 * Validate and normalize transaction payload from request body.
 */
function validateTransactionPayload(body) {
    const errors = [];
    const { amount, type, category, description, date } = body;

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
        errors.push('Amount must be a valid number greater than 0.');
    }

    const normalizedType = typeof type === 'string' ? type.trim().toLowerCase() : '';
    if (!VALID_TYPES.includes(normalizedType)) {
        errors.push('Type must be either "income" or "expense".');
    }

    const trimmedCategory = typeof category === 'string' ? category.trim() : '';
    if (!trimmedCategory || trimmedCategory.length > 60) {
        errors.push('Category is required and must be 60 characters or fewer.');
    }

    const trimmedDescription = typeof description === 'string' ? description.trim() : '';
    if (!trimmedDescription || trimmedDescription.length > 200) {
        errors.push('Description is required and must be 200 characters or fewer.');
    }

    const parsedDate = date ? new Date(date) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
        errors.push('A valid transaction date is required.');
    }

    return {
        errors,
        data: {
            amount: Math.round(parsedAmount * 100) / 100,
            type: normalizedType,
            category: trimmedCategory,
            description: trimmedDescription,
            date: parsedDate
        }
    };
}

/**
 * Build MongoDB query filter and sort object from request query parameters.
 */
function buildTransactionQuery(queryParams, userId) {
    const filter = { user: userId };
    const { search, type, category, startDate, endDate, month, year, sortBy } = queryParams;

    if (type && VALID_TYPES.includes(type.toLowerCase())) {
        filter.type = type.toLowerCase();
    }

    if (category && category !== 'all') {
        filter.category = category;
    }

    if (search && search.trim()) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');
        filter.$or = [{ description: regex }, { category: regex }];
    }

    if (startDate || endDate) {
        filter.date = {};
        if (startDate) {
            const start = new Date(startDate);
            if (!Number.isNaN(start.getTime())) {
                start.setUTCHours(0, 0, 0, 0);
                filter.date.$gte = start;
            }
        }
        if (endDate) {
            const end = new Date(endDate);
            if (!Number.isNaN(end.getTime())) {
                end.setUTCHours(23, 59, 59, 999);
                filter.date.$lte = end;
            }
        }
        if (Object.keys(filter.date).length === 0) {
            delete filter.date;
        }
    } else if (month && year) {
        const m = parseInt(month, 10);
        const y = parseInt(year, 10);
        if (m >= 1 && m <= 12 && y >= 2000 && y <= 2100) {
            const start = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
            const end = new Date(Date.UTC(y, m, 0, 23, 59, 59, 999));
            filter.date = { $gte: start, $lte: end };
        }
    }

    let sort = { date: -1, createdAt: -1 };
    switch (sortBy) {
        case 'date-asc':
            sort = { date: 1, createdAt: 1 };
            break;
        case 'amount-desc':
            sort = { amount: -1, date: -1 };
            break;
        case 'amount-asc':
            sort = { amount: 1, date: -1 };
            break;
        case 'date-desc':
        default:
            sort = { date: -1, createdAt: -1 };
            break;
    }

    return { filter, sort };
}

function escapeCsvField(value) {
    const str = String(value ?? '');
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

// GET /api/transactions
exports.getTransactions = async (req, res, next) => {
    try {
        await processDueRecurringTransactions(req.user._id);

        const { filter, sort } = buildTransactionQuery(req.query, req.user._id);
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const rawLimit = parseInt(req.query.limit, 10) || 10;
        const limit = Math.min(100, Math.max(1, rawLimit));
        const skip = (page - 1) * limit;

        const [transactions, total] = await Promise.all([
            Transaction.find(filter).sort(sort).skip(skip).limit(limit).lean(),
            Transaction.countDocuments(filter)
        ]);

        const totalPages = Math.max(1, Math.ceil(total / limit));

        res.json({
            success: true,
            count: transactions.length,
            data: transactions,
            pagination: {
                page,
                limit,
                total,
                totalPages
            }
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/transactions/summary
exports.getDashboardSummary = async (req, res, next) => {
    try {
        const { processedCount } = await processDueRecurringTransactions(req.user._id);

        const now = new Date();
        const selectedMonth = parseInt(req.query.month, 10) || now.getUTCMonth() + 1;
        const selectedYear = parseInt(req.query.year, 10) || now.getUTCFullYear();

        const userObjectId = new mongoose.Types.ObjectId(req.user._id);
        const monthStart = new Date(Date.UTC(selectedYear, selectedMonth - 1, 1, 0, 0, 0, 0));
        const monthEnd = new Date(Date.UTC(selectedYear, selectedMonth, 0, 23, 59, 59, 999));

        const [allTimeAgg, monthAgg, categoryAgg, monthlyHistoryAgg, recentTransactions, currentBudget] =
            await Promise.all([
                Transaction.aggregate([
                    { $match: { user: userObjectId } },
                    {
                        $group: {
                            _id: '$type',
                            total: { $sum: '$amount' },
                            count: { $sum: 1 }
                        }
                    }
                ]),
                Transaction.aggregate([
                    { $match: { user: userObjectId, date: { $gte: monthStart, $lte: monthEnd } } },
                    {
                        $group: {
                            _id: '$type',
                            total: { $sum: '$amount' },
                            count: { $sum: 1 }
                        }
                    }
                ]),
                Transaction.aggregate([
                    {
                        $match: {
                            user: userObjectId,
                            type: 'expense',
                            date: { $gte: monthStart, $lte: monthEnd }
                        }
                    },
                    {
                        $group: {
                            _id: '$category',
                            total: { $sum: '$amount' },
                            count: { $sum: 1 }
                        }
                    },
                    { $sort: { total: -1 } }
                ]),
                Transaction.aggregate([
                    { $match: { user: userObjectId } },
                    {
                        $group: {
                            _id: {
                                year: { $year: '$date' },
                                month: { $month: '$date' },
                                type: '$type'
                            },
                            total: { $sum: '$amount' }
                        }
                    },
                    { $sort: { '_id.year': -1, '_id.month': -1 } }
                ]),
                Transaction.find({ user: req.user._id })
                    .sort({ date: -1, createdAt: -1 })
                    .limit(6)
                    .lean(),
                Budget.findOne({ user: req.user._id, month: selectedMonth, year: selectedYear }).lean()
            ]);

        const extractTotals = (agg) => {
            const result = { income: 0, expense: 0, incomeCount: 0, expenseCount: 0 };
            for (const row of agg) {
                if (row._id === 'income') {
                    result.income = row.total;
                    result.incomeCount = row.count;
                } else if (row._id === 'expense') {
                    result.expense = row.total;
                    result.expenseCount = row.count;
                }
            }
            return result;
        };

        const allTime = extractTotals(allTimeAgg);
        const monthly = extractTotals(monthAgg);

        const isCurrentMonth =
            selectedYear === now.getUTCFullYear() && selectedMonth === now.getUTCMonth() + 1;
        const daysInMonth = new Date(Date.UTC(selectedYear, selectedMonth, 0)).getUTCDate();
        const elapsedDays = isCurrentMonth ? Math.max(1, now.getUTCDate()) : daysInMonth;
        const dailyAverage = monthly.expense / elapsedDays;

        const categoryExpenses = categoryAgg.map((item) => ({
            category: item._id,
            total: item.total,
            count: item.count
        }));

        const monthMap = new Map();
        for (const row of monthlyHistoryAgg) {
            const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
            if (!monthMap.has(key)) {
                monthMap.set(key, {
                    key,
                    year: row._id.year,
                    month: row._id.month,
                    income: 0,
                    expenses: 0
                });
            }
            const entry = monthMap.get(key);
            if (row._id.type === 'income') {
                entry.income = row.total;
            } else if (row._id.type === 'expense') {
                entry.expenses = row.total;
            }
        }

        const monthlySeries = Array.from(monthMap.values())
            .sort((a, b) => (a.year !== b.year ? b.year - a.year : b.month - a.month))
            .map((item) => {
                const net = item.income - item.expenses;
                const savingsRate = item.income > 0 ? (net / item.income) * 100 : 0;
                const dateObj = new Date(Date.UTC(item.year, item.month - 1, 1));
                const label = dateObj.toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC'
                });
                return {
                    ...item,
                    label,
                    net,
                    savingsRate: Math.round(savingsRate * 10) / 10
                };
            });

        // Build real database-backed notifications
        const notifications = [];
        const budgetLimit = currentBudget?.amount || 0;
        if (budgetLimit > 0) {
            const pct = Math.round((monthly.expense / budgetLimit) * 100);
            if (monthly.expense > budgetLimit) {
                notifications.push({
                    id: `budget-exceeded-${selectedYear}-${selectedMonth}`,
                    level: 'exceeded',
                    title: 'Monthly budget exceeded',
                    message: `Spending has reached ${pct}% of your monthly budget.`,
                    createdAt: new Date().toISOString()
                });
            } else if (pct >= 80) {
                notifications.push({
                    id: `budget-approaching-${selectedYear}-${selectedMonth}`,
                    level: 'warning',
                    title: 'Approaching budget limit',
                    message: `You have used ${pct}% of your monthly budget.`,
                    createdAt: new Date().toISOString()
                });
            }
        }

        if (currentBudget?.categoryLimits) {
            for (const cat of categoryExpenses) {
                const limit = currentBudget.categoryLimits[cat.category];
                if (limit && limit > 0 && cat.total > limit) {
                    notifications.push({
                        id: `cat-exceeded-${cat.category}-${selectedYear}-${selectedMonth}`,
                        level: 'exceeded',
                        title: `${cat.category} limit exceeded`,
                        message: `${cat.category} spending exceeded its category cap.`,
                        createdAt: new Date().toISOString()
                    });
                }
            }
        }

        if (processedCount > 0) {
            notifications.push({
                id: `recurring-processed-${Date.now()}`,
                level: 'info',
                title: 'Recurring transactions posted',
                message: `${processedCount} scheduled recurring ${processedCount === 1 ? 'entry was' : 'entries were'} recorded.`,
                createdAt: new Date().toISOString()
            });
        }

        res.json({
            success: true,
            data: {
                period: { month: selectedMonth, year: selectedYear },
                totalBalance: allTime.income - allTime.expense,
                allTimeIncome: allTime.income,
                allTimeExpenses: allTime.expense,
                monthlyIncome: monthly.income,
                monthlyExpenses: monthly.expense,
                monthlyNet: monthly.income - monthly.expense,
                incomeCount: monthly.incomeCount,
                expenseCount: monthly.expenseCount,
                dailyAverage: Math.round(dailyAverage * 100) / 100,
                categoryExpenses,
                monthlySeries,
                recentTransactions,
                notifications
            }
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/transactions
exports.createTransaction = async (req, res, next) => {
    try {
        const { errors, data } = validateTransactionPayload(req.body);
        if (errors.length > 0) {
            return res.status(400).json({ success: false, message: errors.join(' ') });
        }

        const transaction = await Transaction.create({
            ...data,
            user: req.user._id
        });

        res.status(201).json({
            success: true,
            message: 'Transaction created successfully.',
            data: transaction
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/transactions/:id
exports.updateTransaction = async (req, res, next) => {
    try {
        const { errors, data } = validateTransactionPayload(req.body);
        if (errors.length > 0) {
            return res.status(400).json({ success: false, message: errors.join(' ') });
        }

        const transaction = await Transaction.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            data,
            { new: true, runValidators: true }
        );

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found.'
            });
        }

        res.json({
            success: true,
            message: 'Transaction updated successfully.',
            data: transaction
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/transactions/:id
exports.deleteTransaction = async (req, res, next) => {
    try {
        const transaction = await Transaction.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!transaction) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found.'
            });
        }

        res.json({
            success: true,
            message: 'Transaction deleted successfully.',
            data: { id: req.params.id }
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/transactions/export
exports.exportTransactionsCsv = async (req, res, next) => {
    try {
        const { filter, sort } = buildTransactionQuery(req.query, req.user._id);
        const transactions = await Transaction.find(filter).sort(sort).lean();

        const header = ['Date', 'Description', 'Category', 'Type', 'Amount'];
        const rows = transactions.map((tx) => [
            new Date(tx.date).toISOString().split('T')[0],
            tx.description,
            tx.category,
            tx.type,
            Number(tx.amount).toFixed(2)
        ]);

        const csvContent = [header, ...rows]
            .map((row) => row.map(escapeCsvField).join(','))
            .join('\r\n');

        const dateStamp = new Date().toISOString().split('T')[0];
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="flatmate-finance-transactions-${dateStamp}.csv"`
        );
        res.status(200).send(csvContent);
    } catch (error) {
        next(error);
    }
};

// GET /api/transactions/export-json
exports.exportUserDataJson = async (req, res, next) => {
    try {
        const [transactions, budgets, recurring] = await Promise.all([
            Transaction.find({ user: req.user._id }).sort({ date: -1 }).lean(),
            Budget.find({ user: req.user._id }).sort({ year: -1, month: -1 }).lean(),
            RecurringTransaction.find({ user: req.user._id }).lean()
        ]);

        const payload = {
            exportedAt: new Date().toISOString(),
            account: {
                name: req.user.name,
                email: req.user.email,
                currency: req.user.currency
            },
            transactions,
            budgets,
            recurringTransactions: recurring
        };

        const dateStamp = new Date().toISOString().split('T')[0];
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="flatmate-finance-backup-${dateStamp}.json"`
        );
        res.status(200).send(JSON.stringify(payload, null, 2));
    } catch (error) {
        next(error);
    }
};
