require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

function daysAgo(days) {
    const d = new Date();
    d.setUTCHours(12, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - days);
    return d;
}

function monthDate(monthsBack, day) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, day, 12, 0, 0));
}

async function seed() {
    await connectDB();

    const demoEmail = (process.env.SEED_DEMO_EMAIL || 'demo@clearledger.app').toLowerCase();
    const demoPassword = process.env.SEED_DEMO_PASSWORD || 'DemoPass@2026';
    const demoName = process.env.SEED_DEMO_NAME || 'Aarav Mehta';

    let demoUser = await User.findOne({ email: demoEmail });
    if (!demoUser) {
        demoUser = await User.create({
            name: demoName,
            email: demoEmail,
            password: demoPassword
        });
    } else {
        demoUser.name = demoName;
        demoUser.password = demoPassword;
        await demoUser.save();
    }

    const now = new Date();
    const currentMonth = now.getUTCMonth() + 1;
    const currentYear = now.getUTCFullYear();

    await Transaction.deleteMany({ user: demoUser._id });
    await Budget.deleteMany({ user: demoUser._id });

    const sampleTransactions = [
        // Current month
        { user: demoUser._id, description: 'Monthly Software Engineering Salary', amount: 92000, type: 'income', category: 'Salary', date: monthDate(0, 1) },
        { user: demoUser._id, description: 'Apartment Rent - Koramangala', amount: 24500, type: 'expense', category: 'Housing & Rent', date: monthDate(0, 2) },
        { user: demoUser._id, description: 'BESCOM Electricity & ACT Fiber', amount: 3180, type: 'expense', category: 'Bills & Utilities', date: monthDate(0, 4) },
        { user: demoUser._id, description: 'BigBasket Weekly Groceries', amount: 3840, type: 'expense', category: 'Food & Dining', date: monthDate(0, 6) },
        { user: demoUser._id, description: 'Frontend Architecture Consulting', amount: 26500, type: 'income', category: 'Freelance', date: monthDate(0, 8) },
        { user: demoUser._id, description: 'Metro Card & Uber Commute', amount: 1950, type: 'expense', category: 'Transportation', date: monthDate(0, 10) },
        { user: demoUser._id, description: 'Third Wave Coffee & Team Lunch', amount: 1420, type: 'expense', category: 'Food & Dining', date: monthDate(0, 13) },
        { user: demoUser._id, description: 'Pharmacy & Annual Health Checkup', amount: 2600, type: 'expense', category: 'Healthcare', date: monthDate(0, 16) },
        { user: demoUser._id, description: 'Cloud Hosting & Domain Renewal', amount: 1850, type: 'expense', category: 'Bills & Utilities', date: monthDate(0, 19) },
        { user: demoUser._id, description: 'Bookstore & Ergonomic Desk Stand', amount: 3200, type: 'expense', category: 'Shopping', date: daysAgo(2) },
        { user: demoUser._id, description: 'Weekend Dinner at Indiranagar', amount: 2150, type: 'expense', category: 'Food & Dining', date: daysAgo(1) },

        // 1 month ago
        { user: demoUser._id, description: 'Monthly Software Engineering Salary', amount: 92000, type: 'income', category: 'Salary', date: monthDate(1, 1) },
        { user: demoUser._id, description: 'Apartment Rent - Koramangala', amount: 24500, type: 'expense', category: 'Housing & Rent', date: monthDate(1, 2) },
        { user: demoUser._id, description: 'Quarterly Dividend Payout', amount: 7400, type: 'income', category: 'Investments', date: monthDate(1, 12) },
        { user: demoUser._id, description: 'Groceries & Fresh Produce', amount: 6900, type: 'expense', category: 'Food & Dining', date: monthDate(1, 14) },
        { user: demoUser._id, description: 'Electricity, Water & Internet', amount: 3450, type: 'expense', category: 'Bills & Utilities', date: monthDate(1, 16) },
        { user: demoUser._id, description: 'Weekend Flight to Goa', amount: 8900, type: 'expense', category: 'Travel', date: monthDate(1, 20) },
        { user: demoUser._id, description: 'Streaming & Concert Tickets', amount: 2400, type: 'expense', category: 'Entertainment', date: monthDate(1, 24) },

        // 2 months ago
        { user: demoUser._id, description: 'Monthly Software Engineering Salary', amount: 88000, type: 'income', category: 'Salary', date: monthDate(2, 1) },
        { user: demoUser._id, description: 'Apartment Rent - Koramangala', amount: 24500, type: 'expense', category: 'Housing & Rent', date: monthDate(2, 2) },
        { user: demoUser._id, description: 'Groceries & Dining Out', amount: 7200, type: 'expense', category: 'Food & Dining', date: monthDate(2, 11) },
        { user: demoUser._id, description: 'Utilities & Mobile Postpaid', amount: 3100, type: 'expense', category: 'Bills & Utilities', date: monthDate(2, 15) },
        { user: demoUser._id, description: 'Online System Design Course', amount: 4500, type: 'expense', category: 'Education', date: monthDate(2, 19) },
        { user: demoUser._id, description: 'Fuel & Cab Rides', amount: 2800, type: 'expense', category: 'Transportation', date: monthDate(2, 22) }
    ];

    await Transaction.insertMany(sampleTransactions);

    await Budget.create({
        user: demoUser._id,
        month: currentMonth,
        year: currentYear,
        amount: 55000,
        categoryLimits: {
            'Housing & Rent': 25000,
            'Food & Dining': 10000,
            'Bills & Utilities': 6000,
            'Transportation': 4000,
            'Shopping': 5000
        }
    });

    console.log(`Seeded demo user (${demoEmail}), ${sampleTransactions.length} transactions, and budget for ${currentMonth}/${currentYear}.`);
    await mongoose.connection.close();
}

seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
