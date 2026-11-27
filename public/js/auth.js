/**
 * Flatmate Finance — Authentication Pages Logic
 * Validation, password strength guidance, show/hide toggles, and backend API integration.
 */

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

function showAlert(message, type = 'error', allowHtml = false) {
    const alertEl = document.getElementById('authAlert');
    if (!alertEl) return;

    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    alertEl.className = `auth-alert ${type}`;
    alertEl.hidden = false;

    if (allowHtml) {
        alertEl.innerHTML = `<i class="fa-solid ${icon}" style="margin-top:2px;"></i><div>${message}</div>`;
    } else {
        alertEl.innerHTML = `<i class="fa-solid ${icon}" style="margin-top:2px;"></i><span></span>`;
        alertEl.querySelector('span').textContent = message;
    }
}

function hideAlert() {
    const alertEl = document.getElementById('authAlert');
    if (alertEl) alertEl.hidden = true;
}

function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (input) input.classList.toggle('invalid', Boolean(message));
    if (errEl) errEl.textContent = message || '';
}

function initPasswordToggles() {
    document.querySelectorAll('.password-toggle').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.toggleTarget;
            const input = document.getElementById(targetId);
            if (!input) return;

            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
            btn.innerHTML = isPassword
                ? '<i class="fa-regular fa-eye-slash"></i>'
                : '<i class="fa-regular fa-eye"></i>';
        });
    });
}

function initPasswordStrength() {
    const passwordInput = document.getElementById('password');
    const strengthBox = document.getElementById('strengthBox');
    if (!passwordInput || !strengthBox) return;

    const bars = [
        document.getElementById('sBar1'),
        document.getElementById('sBar2'),
        document.getElementById('sBar3'),
        document.getElementById('sBar4')
    ];
    const label = document.getElementById('strengthLabel');
    const rules = {
        length: document.getElementById('ruleLength'),
        upper: document.getElementById('ruleUpper'),
        number: document.getElementById('ruleNumber'),
        special: document.getElementById('ruleSpecial')
    };

    const updateRule = (el, met) => {
        if (!el) return;
        el.classList.toggle('met', met);
        const icon = el.querySelector('i');
        if (icon) {
            icon.className = met ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle';
        }
    };

    passwordInput.addEventListener('input', () => {
        const val = passwordInput.value;
        const checks = {
            length: val.length >= 8,
            upper: /[A-Z]/.test(val),
            number: /[0-9]/.test(val),
            special: /[^A-Za-z0-9]/.test(val)
        };

        updateRule(rules.length, checks.length);
        updateRule(rules.upper, checks.upper);
        updateRule(rules.number, checks.number);
        updateRule(rules.special, checks.special);

        const score = Object.values(checks).filter(Boolean).length;
        const labels = ['Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
        label.textContent = val.length === 0 ? 'Weak' : labels[score];

        bars.forEach((bar, idx) => {
            bar.classList.remove('filled', 'strong');
            if (idx < score) {
                bar.classList.add(score === 4 ? 'strong' : 'filled');
            }
        });
    });
}

async function postAuth(endpoint, payload) {
    const res = await fetch(`/api/auth${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
        throw new Error(data.message || 'Authentication request failed.');
    }
    return data;
}

function initLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const submitBtn = document.getElementById('submitBtn');
    const submitSpinner = document.getElementById('submitSpinner');
    const submitBtnText = document.getElementById('submitBtnText');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        let valid = true;
        if (!EMAIL_REGEX.test(email)) {
            setFieldError('email', 'emailError', 'Enter a valid email address.');
            valid = false;
        } else {
            setFieldError('email', 'emailError', '');
        }

        if (!password) {
            setFieldError('password', 'passwordError', 'Password is required.');
            valid = false;
        } else {
            setFieldError('password', 'passwordError', '');
        }

        if (!valid) return;

        submitBtn.disabled = true;
        submitSpinner.hidden = false;
        submitBtnText.textContent = 'Signing in...';

        try {
            await postAuth('/login', { email, password, rememberMe });
            window.location.href = '/';
        } catch (err) {
            showAlert(err.message, 'error');
            submitBtn.disabled = false;
            submitSpinner.hidden = true;
            submitBtnText.textContent = 'Sign In';
        }
    });
}

function initSignupForm() {
    const form = document.getElementById('signupForm');
    if (!form) return;

    const submitBtn = document.getElementById('submitBtn');
    const submitSpinner = document.getElementById('submitSpinner');
    const submitBtnText = document.getElementById('submitBtnText');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        let valid = true;
        if (name.length < 2) {
            setFieldError('name', 'nameError', 'Full name must be at least 2 characters.');
            valid = false;
        } else {
            setFieldError('name', 'nameError', '');
        }

        if (!EMAIL_REGEX.test(email)) {
            setFieldError('email', 'emailError', 'Enter a valid email address.');
            valid = false;
        } else {
            setFieldError('email', 'emailError', '');
        }

        if (password.length < 8) {
            setFieldError('password', 'passwordError', 'Password must be at least 8 characters.');
            valid = false;
        } else {
            setFieldError('password', 'passwordError', '');
        }

        if (confirmPassword !== password) {
            setFieldError('confirmPassword', 'confirmPasswordError', 'Passwords do not match.');
            valid = false;
        } else {
            setFieldError('confirmPassword', 'confirmPasswordError', '');
        }

        if (!valid) return;

        submitBtn.disabled = true;
        submitSpinner.hidden = false;
        submitBtnText.textContent = 'Creating account...';

        try {
            await postAuth('/register', { name, email, password, confirmPassword });
            window.location.href = '/';
        } catch (err) {
            showAlert(err.message, 'error');
            submitBtn.disabled = false;
            submitSpinner.hidden = true;
            submitBtnText.textContent = 'Create Account';
        }
    });
}

function initPasswordRecovery() {
    const forgotForm = document.getElementById('forgotForm');
    const resetForm = document.getElementById('resetForm');
    if (!forgotForm || !resetForm) return;

    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (token) {
        forgotForm.hidden = true;
        resetForm.hidden = false;
        document.getElementById('recoveryTitle').textContent = 'Set a new password';
        document.getElementById('recoverySubtitle').textContent = 'Choose a new password of at least 8 characters.';
    }

    forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const email = document.getElementById('email').value.trim();
        if (!EMAIL_REGEX.test(email)) {
            setFieldError('email', 'emailError', 'Enter a valid email address.');
            return;
        }
        setFieldError('email', 'emailError', '');

        const btn = document.getElementById('forgotSubmitBtn');
        const spinner = document.getElementById('forgotSpinner');
        btn.disabled = true;
        spinner.hidden = false;

        try {
            const data = await postAuth('/forgot-password', { email });
            if (data.devResetUrl) {
                const safeUrl = data.devResetUrl.replace(/"/g, '&quot;');
                showAlert(
                    `${data.message}<br><a href="${safeUrl}">Open reset password link</a>`,
                    'success',
                    true
                );
            } else {
                showAlert(data.message, 'success');
            }
        } catch (err) {
            showAlert(err.message, 'error');
        } finally {
            btn.disabled = false;
            spinner.hidden = true;
        }
    });

    resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        const password = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmNewPassword').value;

        let valid = true;
        if (password.length < 8) {
            setFieldError('newPassword', 'newPasswordError', 'Password must be at least 8 characters.');
            valid = false;
        } else {
            setFieldError('newPassword', 'newPasswordError', '');
        }

        if (confirmPassword !== password) {
            setFieldError('confirmNewPassword', 'confirmNewPasswordError', 'Passwords do not match.');
            valid = false;
        } else {
            setFieldError('confirmNewPassword', 'confirmNewPasswordError', '');
        }

        if (!valid) return;

        const btn = document.getElementById('resetSubmitBtn');
        const spinner = document.getElementById('resetSpinner');
        btn.disabled = true;
        spinner.hidden = false;

        try {
            const data = await postAuth('/reset-password', { token, password, confirmPassword });
            showAlert(`${data.message} Redirecting to login...`, 'success');
            setTimeout(() => {
                window.location.href = '/login';
            }, 1400);
        } catch (err) {
            showAlert(err.message, 'error');
            btn.disabled = false;
            spinner.hidden = true;
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initPasswordToggles();
    initPasswordStrength();
    initLoginForm();
    initSignupForm();
    initPasswordRecovery();
});
