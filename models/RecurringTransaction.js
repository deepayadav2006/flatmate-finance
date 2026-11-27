const mongoose = require('mongoose');

const recurringTransactionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User reference is required'],
            index: true
        },
        amount: {
            type: Number,
            required: [true, 'Amount is required'],
            min: [0.01, 'Amount must be greater than 0']
        },
        type: {
            type: String,
            required: [true, 'Transaction type is required'],
            enum: ['income', 'expense'],
            lowercase: true,
            trim: true
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            trim: true,
            maxlength: [60, 'Category cannot exceed 60 characters']
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            maxlength: [200, 'Description cannot exceed 200 characters']
        },
        frequency: {
            type: String,
            required: [true, 'Frequency is required'],
            enum: {
                values: ['weekly', 'monthly', 'yearly'],
                message: 'Frequency must be weekly, monthly, or yearly'
            },
            lowercase: true
        },
        startDate: {
            type: Date,
            required: [true, 'Start date is required']
        },
        nextRunDate: {
            type: Date,
            required: [true, 'Next run date is required']
        },
        lastProcessedDate: {
            type: Date,
            default: null
        },
        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

recurringTransactionSchema.index({ user: 1, isActive: 1, nextRunDate: 1 });

module.exports = mongoose.model('RecurringTransaction', recurringTransactionSchema);
