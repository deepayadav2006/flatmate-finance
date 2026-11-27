const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');

function parseMonthYear(queryOrBody) {
    const now = new Date();
    const month = parseInt(queryOrBody.month, 10) || now.getUTCMonth() + 1;
    const year = parseInt(queryOrBody.year, 10) || now.getUTCFullYear();
    return { month, year };
}

// GET /api/budgets?month=M&year=Y
exports.getBudget = async (req, res, next) => {
    try {
        const { month, year } = parseMonthYear(req.query);
        if (month < 1 || month > 12 || year < 2000 || year > 2100) {
            return res.status(400).json({
                success: false,
                message: 'Invalid month or year.'
            });
        }

        const budget = await Budget.findOne({ user: req.user._id, month, year }).lean();
        res.json({
            success: true,
            data: budget || {
                month,
                year,
                amount: 0,
                categoryLimits: {}
            }
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/budgets/history
exports.getBudgetHistory = async (req, res, next) => {
    try {
        const userObjectId = new mongoose.Types.ObjectId(req.user._id);

        const [budgets, expenseAgg] = await Promise.all([
            Budget.find({ user: req.user._id }).sort({ year: -1, month: -1 }).lean(),
            Transaction.aggregate([
                { $match: { user: userObjectId, type: 'expense' } },
                {
                    $group: {
                        _id: {
                            year: { $year: '$date' },
                            month: { $month: '$date' }
                        },
                        spent: { $sum: '$amount' }
                    }
                }
            ])
        ]);

        const spentMap = new Map();
        for (const row of expenseAgg) {
            spentMap.set(`${row._id.year}-${row._id.month}`, row.spent);
        }

        const history = budgets.map((b) => {
            const spent = spentMap.get(`${b.year}-${b.month}`) || 0;
            const remaining = b.amount - spent;
            const percentage = b.amount > 0 ? Math.round((spent / b.amount) * 100) : 0;
            const d = new Date(Date.UTC(b.year, b.month - 1, 1));
            const label = d.toLocaleDateString('en-US', {
                month: 'short',
                year: 'numeric',
                timeZone: 'UTC'
            });

            return {
                _id: b._id,
                month: b.month,
                year: b.year,
                label,
                budgetAmount: b.amount,
                spent,
                remaining,
                percentage,
                exceeded: b.amount > 0 && spent > b.amount
            };
        });

        res.json({
            success: true,
            data: history
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/budgets
exports.upsertBudget = async (req, res, next) => {
    try {
        const { month, year } = parseMonthYear(req.body);
        if (month < 1 || month > 12 || year < 2000 || year > 2100) {
            return res.status(400).json({
                success: false,
                message: 'Month must be between 1 and 12, and year between 2000 and 2100.'
            });
        }

        const updateFields = {};

        if (req.body.amount !== undefined) {
            const parsedAmount = Number(req.body.amount);
            if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Budget amount must be a non-negative number.'
                });
            }
            updateFields.amount = Math.round(parsedAmount * 100) / 100;
        }

        if (req.body.categoryLimits && typeof req.body.categoryLimits === 'object') {
            const sanitizedLimits = {};
            for (const [cat, val] of Object.entries(req.body.categoryLimits)) {
                const num = Number(val);
                if (Number.isFinite(num) && num > 0) {
                    sanitizedLimits[cat.trim()] = Math.round(num * 100) / 100;
                }
            }
            updateFields.categoryLimits = sanitizedLimits;
        }

        const budget = await Budget.findOneAndUpdate(
            { user: req.user._id, month, year },
            {
                $set: updateFields,
                $setOnInsert: {
                    user: req.user._id,
                    month,
                    year,
                    ...(updateFields.amount === undefined ? { amount: 0 } : {})
                }
            },
            { new: true, upsert: true, runValidators: true }
        );

        res.json({
            success: true,
            message: 'Monthly budget saved.',
            data: budget
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/budgets/category
exports.setCategoryBudget = async (req, res, next) => {
    try {
        const { month, year } = parseMonthYear(req.body);
        const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';
        const limit = Number(req.body.limit);

        if (!category) {
            return res.status(400).json({
                success: false,
                message: 'Category is required.'
            });
        }

        if (!Number.isFinite(limit) || limit < 0) {
            return res.status(400).json({
                success: false,
                message: 'Category limit must be a non-negative number.'
            });
        }

        let budget = await Budget.findOne({ user: req.user._id, month, year });
        if (!budget) {
            budget = new Budget({ user: req.user._id, month, year, amount: 0, categoryLimits: {} });
        }

        if (limit === 0) {
            budget.categoryLimits.delete(category);
        } else {
            budget.categoryLimits.set(category, Math.round(limit * 100) / 100);
        }

        await budget.save();

        res.json({
            success: true,
            message: limit === 0
                ? `Removed budget limit for ${category}.`
                : `Category budget for ${category} updated.`,
            data: budget
        });
    } catch (error) {
        next(error);
    }
};
