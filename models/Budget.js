const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User reference is required'],
            index: true
        },
        amount: {
            type: Number,
            required: [true, 'Monthly budget amount is required'],
            min: [0, 'Budget amount cannot be negative']
        },
        month: {
            type: Number,
            required: [true, 'Month is required'],
            min: [1, 'Month must be between 1 and 12'],
            max: [12, 'Month must be between 1 and 12']
        },
        year: {
            type: Number,
            required: [true, 'Year is required'],
            min: [2000, 'Year must be 2000 or later'],
            max: [2100, 'Year must be 2100 or earlier']
        },
        categoryLimits: {
            type: Map,
            of: Number,
            default: {}
        }
    },
    {
        timestamps: true
    }
);

budgetSchema.index({ user: 1, month: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Budget', budgetSchema);
