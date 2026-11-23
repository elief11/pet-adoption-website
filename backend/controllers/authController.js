const userModel = require('../models/userModel');
const jwt = require('jsonwebtoken');
const { hashPassword, verifyPassword } = require('../utils/password');
const { RULES } = require('../middleware/validateRegistration');

// Check email uniqueness before registering
// GET /api/auth/check-email?email=someone@example.com  →  { success, email, available }
// Used by the register page as soon as the user leaves the email field.
async function checkEmail(req, res) {
    try {
        const email = typeof req.query?.email === 'string' ? req.query.email.trim().toLowerCase() : '';

        if (!email || email.length > RULES.MAX_LENGTH || !RULES.EMAIL_PATTERN.test(email)) {
            return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
        }

        const taken = await userModel.isEmailTaken(email);
        return res.status(200).json({ success: true, email, available: !taken });
    } catch (err) {
        console.error('Error checking email:', err);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
}

// Register new user
// POST /api/auth/register  body: { name, email, password }
// The body is checked and cleaned first by middleware/validateRegistration.js (see routes/authRoutes.js),
// so here name/email/password are already valid. Every new account gets the role "adopter".
async function register(req, res) {
    try {
        const { name, email, password } = req.body;

        // 1. Refuse an email that is already registered (same check as GET /api/auth/check-email)
        if (await userModel.isEmailTaken(email)) {
            return res.status(409).json({ success: false, message: 'Email already in use' });
        }

        // 2. Hash the password with bcrypt (the plain password is never stored)
        const hashedPassword = await hashPassword(password);

        // 3. Store the user in the database (returns the saved row, without the password)
        const user = await userModel.createUser(name, email, hashedPassword);

        return res.status(201).json({
            success: true,
            message: 'User registered successfully',
            user
        });
    } catch (err) {
        // Two sign-ups with the same email at the same moment: the UNIQUE key on users.email stops the second one
        if (err && err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'Email already in use' });
        }
        console.error('Error registering user:', err);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
}

// Login user
async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await userModel.getUserByEmail(email);
        if (!user) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Compare the typed password with the stored bcrypt hash
        const isMatch = await verifyPassword(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        // Create JWT
        const token = jwt.sign(
            { id: user.user_id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.status(200).json({ 
        message: 'Login successful', token,user: 
        { id: user.user_id, name: user.name, email: user.email, role: user.role } 
});

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' ,error: err.message});
    }
}

module.exports = { register, login, checkEmail };