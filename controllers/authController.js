const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const VALID_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];
const VALID_THEMES = ['light', 'dark'];

function signToken(userId, rememberMe = false) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not configured.');
    }
    const expiresIn = rememberMe ? '30d' : (process.env.JWT_EXPIRES_IN || '1d');
    return jwt.sign({ userId }, secret, { expiresIn });
}

function getCookieOptions(rememberMe = false) {
    const maxAgeDays = rememberMe ? 30 : 1;
    return {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: maxAgeDays * 24 * 60 * 60 * 1000
    };
}

function formatUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        currency: user.currency || 'INR',
        theme: user.theme || 'light',
        isDemo: Boolean(user.isDemo),
        createdAt: user.createdAt
    };
}

// POST /api/auth/register
exports.register = async (req, res, next) => {
    try {
        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : undefined;

        if (name.length < 2 || name.length > 80) {
            return res.status(400).json({
                success: false,
                message: 'Full name must be between 2 and 80 characters.'
            });
        }

        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long.'
            });
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match.'
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.'
            });
        }

        const user = await User.create({ name, email, password });
        const token = signToken(user._id, false);
        res.cookie('token', token, getCookieOptions(false));

        res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const rememberMe = Boolean(req.body.rememberMe);

        if (!EMAIL_REGEX.test(email) || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide both a valid email and password.'
            });
        }

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const token = signToken(user._id, rememberMe);
        res.cookie('token', token, getCookieOptions(rememberMe));

        res.json({
            success: true,
            message: 'Signed in successfully.',
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    });
    res.json({
        success: true,
        message: 'Logged out successfully.'
    });
};

// GET /api/auth/me
exports.getMe = (req, res) => {
    res.json({
        success: true,
        user: formatUser(req.user)
    });
};

// PUT /api/auth/profile
exports.updateProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        if (req.body.name !== undefined) {
            const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
            if (name.length < 2 || name.length > 80) {
                return res.status(400).json({
                    success: false,
                    message: 'Full name must be between 2 and 80 characters.'
                });
            }
            user.name = name;
        }

        if (req.body.email !== undefined) {
            const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
            if (!EMAIL_REGEX.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: 'Please enter a valid email address.'
                });
            }
            if (email !== user.email) {
                const duplicate = await User.findOne({ email, _id: { $ne: user._id } });
                if (duplicate) {
                    return res.status(409).json({
                        success: false,
                        message: 'That email address is already in use.'
                    });
                }
                user.email = email;
            }
        }

        if (req.body.currency !== undefined) {
            if (!VALID_CURRENCIES.includes(req.body.currency)) {
                return res.status(400).json({
                    success: false,
                    message: 'Unsupported currency selected.'
                });
            }
            user.currency = req.body.currency;
        }

        if (req.body.theme !== undefined) {
            if (!VALID_THEMES.includes(req.body.theme)) {
                return res.status(400).json({
                    success: false,
                    message: 'Theme must be light or dark.'
                });
            }
            user.theme = req.body.theme;
        }

        await user.save();

        res.json({
            success: true,
            message: 'Account preferences updated.',
            user: formatUser(user)
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/auth/password
exports.changePassword = async (req, res, next) => {
    try {
        const currentPassword = typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
        const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
        const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : '';

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current password and new password are required.'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 8 characters long.'
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'New passwords do not match.'
            });
        }

        const user = await User.findById(req.user._id).select('+password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect.'
            });
        }

        user.password = newPassword;
        await user.save();

        res.json({
            success: true,
            message: 'Password updated successfully.'
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
    try {
        const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address.'
            });
        }

        const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
        const user = await User.findOne({ email });

        if (!user) {
            return res.json({
                success: true,
                emailConfigured: smtpConfigured,
                message: smtpConfigured
                    ? 'If an account exists for this email, a reset link has been sent.'
                    : 'SMTP email delivery is not configured on this server. No email was sent.'
            });
        }

        const rawToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save({ validateBeforeSave: false });

        const responsePayload = {
            success: true,
            emailConfigured: smtpConfigured,
            message: smtpConfigured
                ? 'If an account exists for this email, a reset link has been sent.'
                : 'Reset token created in MongoDB (15-minute expiry). Email delivery is not configured in .env, so no email was sent.'
        };

        if (!smtpConfigured && process.env.NODE_ENV !== 'production') {
            responsePayload.devResetUrl = `/forgot-password?token=${rawToken}`;
        }

        res.json(responsePayload);
    } catch (error) {
        next(error);
    }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
    try {
        const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        const confirmPassword = typeof req.body.confirmPassword === 'string' ? req.body.confirmPassword : undefined;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Reset token is required.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 8 characters long.'
            });
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match.'
            });
        }

        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() }
        }).select('+resetPasswordToken +resetPasswordExpires');

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Reset token is invalid or has expired.'
            });
        }

        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        res.json({
            success: true,
            message: 'Password updated successfully. You can now sign in.'
        });
    } catch (error) {
        next(error);
    }
};
