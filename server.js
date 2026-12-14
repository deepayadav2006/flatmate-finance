require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
const budgetRoutes = require('./routes/budgetRoutes');
const recurringRoutes = require('./routes/recurringRoutes');
const errorHandler = require('./middleware/errorHandler');
const { getAuthenticatedUserFromCookie } = require('./middleware/authMiddleware');

const app = express();
const PORT = process.env.PORT || 5000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/recurring', recurringRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

// Auth pages (redirect to dashboard if already authenticated)
app.get(['/login', '/login.html'], async (req, res) => {
    const user = await getAuthenticatedUserFromCookie(req);
    if (user) return res.redirect('/');
    res.sendFile(path.join(PUBLIC_DIR, 'login.html'));
});

app.get(['/signup', '/signup.html'], async (req, res) => {
    const user = await getAuthenticatedUserFromCookie(req);
    if (user) return res.redirect('/');
    res.sendFile(path.join(PUBLIC_DIR, 'signup.html'));
});

app.get(['/forgot-password', '/forgot-password.html'], (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'forgot-password.html'));
});

// Protected Dashboard route
app.get(['/', '/index.html'], async (req, res) => {
    const user = await getAuthenticatedUserFromCookie(req);
    if (!user) return res.redirect('/login');
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Serve static assets (CSS, JS, images) without auto-serving index.html
app.use(express.static(PUBLIC_DIR, { index: false }));

// Fallback
app.get('*', async (req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ success: false, message: 'API endpoint not found.' });
    }
    const user = await getAuthenticatedUserFromCookie(req);
    return res.redirect(user ? '/' : '/login');
});

// Global error handler
app.use(errorHandler);

// Start server after connecting to MongoDB
const startServer = async () => {
    try {
        await connectDB();
        if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();
