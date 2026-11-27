const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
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
            enum: {
                values: ['income', 'expense'],
                message: 'Type must be either income or expense'
            },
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
        date: {
            type: Date,
            required: [true, 'Transaction date is required']
        },
        recurringId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'RecurringTransaction',
            default: null
        },
        occurrenceKey: {
            type: String,
            default: undefined
        }
    },
    {
        timestamps: true
    }
);

transactionSchema.index({ user: 1, date: -1, createdAt: -1 });
transactionSchema.index({ user: 1, type: 1, category: 1 });
transactionSchema.index(
    { user: 1, occurrenceKey: 1 },
    { unique: true, partialFilterExpression: { occurrenceKey: { $type: 'string' } } }
);

module.exports = mongoose.model('Transaction', transactionSchema);
