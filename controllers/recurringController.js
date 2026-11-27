const RecurringTransaction = require('../models/RecurringTransaction');
const { processDueRecurringTransactions } = require('../utils/recurringProcessor');

const VALID_TYPES = ['income', 'expense'];
const VALID_FREQUENCIES = ['weekly', 'monthly', 'yearly'];

function validateRecurringPayload(body) {
    const errors = [];
    const { amount, type, category, description, frequency, startDate } = body;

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

    const normalizedFrequency = typeof frequency === 'string' ? frequency.trim().toLowerCase() : '';
    if (!VALID_FREQUENCIES.includes(normalizedFrequency)) {
        errors.push('Frequency must be weekly, monthly, or yearly.');
    }

    const parsedStart = startDate ? new Date(startDate) : null;
    if (!parsedStart || Number.isNaN(parsedStart.getTime())) {
        errors.push('A valid start date is required.');
    } else {
        parsedStart.setUTCHours(12, 0, 0, 0);
    }

    return {
        errors,
        data: {
            amount: Math.round(parsedAmount * 100) / 100,
            type: normalizedType,
            category: trimmedCategory,
            description: trimmedDescription,
            frequency: normalizedFrequency,
            startDate: parsedStart
        }
    };
}

// GET /api/recurring
exports.getRecurringTransactions = async (req, res, next) => {
    try {
        await processDueRecurringTransactions(req.user._id);
        const rules = await RecurringTransaction.find({ user: req.user._id })
            .sort({ isActive: -1, nextRunDate: 1 })
            .lean();

        res.json({
            success: true,
            data: rules
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/recurring
exports.createRecurringTransaction = async (req, res, next) => {
    try {
        const { errors, data } = validateRecurringPayload(req.body);
        if (errors.length > 0) {
            return res.status(400).json({ success: false, message: errors.join(' ') });
        }

        const rule = await RecurringTransaction.create({
            ...data,
            user: req.user._id,
            nextRunDate: data.startDate,
            isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true
        });

        await processDueRecurringTransactions(req.user._id);
        const refreshed = await RecurringTransaction.findById(rule._id).lean();

        res.status(201).json({
            success: true,
            message: 'Recurring transaction rule created.',
            data: refreshed || rule
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/recurring/:id
exports.updateRecurringTransaction = async (req, res, next) => {
    try {
        const existing = await RecurringTransaction.findOne({
            _id: req.params.id,
            user: req.user._id
        });
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Recurring rule not found.' });
        }

        // Allow lightweight toggle of isActive
        if (Object.keys(req.body).length === 1 && req.body.isActive !== undefined) {
            existing.isActive = Boolean(req.body.isActive);
            await existing.save();
            return res.json({
                success: true,
                message: existing.isActive ? 'Recurring rule enabled.' : 'Recurring rule paused.',
                data: existing
            });
        }

        const { errors, data } = validateRecurringPayload({
            amount: req.body.amount ?? existing.amount,
            type: req.body.type ?? existing.type,
            category: req.body.category ?? existing.category,
            description: req.body.description ?? existing.description,
            frequency: req.body.frequency ?? existing.frequency,
            startDate: req.body.startDate ?? existing.startDate
        });

        if (errors.length > 0) {
            return res.status(400).json({ success: false, message: errors.join(' ') });
        }

        existing.amount = data.amount;
        existing.type = data.type;
        existing.category = data.category;
        existing.description = data.description;
        existing.frequency = data.frequency;
        existing.startDate = data.startDate;
        if (req.body.isActive !== undefined) {
            existing.isActive = Boolean(req.body.isActive);
        }

        await existing.save();

        res.json({
            success: true,
            message: 'Recurring rule updated.',
            data: existing
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/recurring/:id
exports.deleteRecurringTransaction = async (req, res, next) => {
    try {
        const deleted = await RecurringTransaction.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Recurring rule not found.' });
        }

        res.json({
            success: true,
            message: 'Recurring rule deleted.',
            data: { id: req.params.id }
        });
    } catch (error) {
        next(error);
    }
};
