const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const jwt = require('jsonwebtoken');

// Validation rules for registration (same rules as the register page)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LENGTH = 100;          // users.name and users.email are VARCHAR(100)
const MIN_PASSWORD_LENGTH = 6;

// Register new user
// POST /api/auth/register  body: { name, email, password }
// Every new account gets the role "adopter"; a role sent by the client is ignored.
async function register(req, res) {
    try {
        const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const password = typeof req.body?.password === 'string' ? req.body.password : '';

        // 1. Validate the input
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }
        if (name.length > MAX_LENGTH) {
            return res.status(400).json({ success: false, message: `Name must be at most ${MAX_LENGTH} characters` });
        }
        if (email.length > MAX_LENGTH || !EMAIL_PATTERN.test(email)) {
            return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`
            });
        }

        // 2. Refuse an email that is already registered
        const existingUser = await userModel.getUserByEmail(email);
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'Email already in use' });
        }

        // 3. Hash the password (the plain password is never stored)
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4. Save the user
        const result = await userModel.createUser(name, email, hashedPassword);

        return res.status(201).json({
            success: true,
            message: 'User registered successfully',
            user: { id: result.insertId, name, email, role: 'adopter' }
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

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid email or password' });
        }

        console.log("User before sending:", user);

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

module.exports = { register, login };