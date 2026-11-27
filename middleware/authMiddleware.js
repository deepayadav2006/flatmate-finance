const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verify JWT from HttpOnly cookie and attach req.user.
 */
exports.protect = async (req, res, next) => {
    try {
        const token = req.cookies?.token;
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required. Please sign in.'
            });
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error('JWT_SECRET is not configured.');
        }

        const decoded = jwt.verify(token, secret);
        const user = await User.findById(decoded.userId).select('-password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User account no longer exists.'
            });
        }

        req.user = user;
        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: 'Session expired or invalid. Please sign in again.'
        });
    }
};

/**
 * Check if a request carries a valid authenticated session cookie (for HTML route guards).
 */
exports.getAuthenticatedUserFromCookie = async (req) => {
    try {
        const token = req.cookies?.token;
        if (!token || !process.env.JWT_SECRET) return null;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('_id name email currency theme isDemo');
        return user || null;
    } catch {
        return null;
    }
};
