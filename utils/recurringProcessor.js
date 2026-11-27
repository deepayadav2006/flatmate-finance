const RecurringTransaction = require('../models/RecurringTransaction');
const Transaction = require('../models/Transaction');

function addFrequencyInterval(date, frequency) {
    const next = new Date(date);
    if (frequency === 'weekly') {
        next.setUTCDate(next.getUTCDate() + 7);
    } else if (frequency === 'yearly') {
        next.setUTCFullYear(next.getUTCFullYear() + 1);
    } else {
        // monthly
        const targetDay = next.getUTCDate();
        next.setUTCDate(1);
        next.setUTCMonth(next.getUTCMonth() + 1);
        const daysInTargetMonth = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
        next.setUTCDate(Math.min(targetDay, daysInTargetMonth));
    }
    return next;
}

function toIsoDateKey(date) {
    return new Date(date).toISOString().split('T')[0];
}

/**
 * Idempotently materialize any due recurring transactions for a user up to today.
 * Uses unique partial index on (user, occurrenceKey) to guarantee no duplicates.
 */
async function processDueRecurringTransactions(userId) {
    const endOfToday = new Date();
    endOfToday.setUTCHours(23, 59, 59, 999);

    const dueRules = await RecurringTransaction.find({
        user: userId,
        isActive: true,
        nextRunDate: { $lte: endOfToday }
    });

    let processedCount = 0;

    for (const rule of dueRules) {
        let cursor = new Date(rule.nextRunDate);
        let guard = 0;
        let lastCreatedDate = rule.lastProcessedDate;

        while (cursor <= endOfToday && guard < 24) {
            guard += 1;
            const dateKey = toIsoDateKey(cursor);
            const occurrenceKey = `${rule._id}_${dateKey}`;

            try {
                await Transaction.create({
                    user: userId,
                    amount: rule.amount,
                    type: rule.type,
                    category: rule.category,
                    description: `${rule.description} (Recurring)`,
                    date: new Date(cursor),
                    recurringId: rule._id,
                    occurrenceKey
                });
                processedCount += 1;
            } catch (err) {
                // Ignore duplicate key error (11000) to guarantee idempotency
                if (err.code !== 11000) {
                    throw err;
                }
            }

            lastCreatedDate = new Date(cursor);
            cursor = addFrequencyInterval(cursor, rule.frequency);
        }

        rule.nextRunDate = cursor;
        rule.lastProcessedDate = lastCreatedDate;
        await rule.save();
    }

    return { processedCount };
}

module.exports = {
    addFrequencyInterval,
    processDueRecurringTransactions
};
