// Unit tests for POST /api/auth/register (authController.register)
// The user model is replaced by a fake, so these tests do not need a MySQL database.
jest.mock('../models/userModel', () => ({
    createUser: jest.fn(),
    getUserByEmail: jest.fn(),
    getUserById: jest.fn(),
    updateUser: jest.fn()
}));

const bcrypt = require('bcrypt');
const userModel = require('../models/userModel');
const { register } = require('../controllers/authController');

function mockResponse() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
}

const validBody = { name: 'Elie Test', email: 'Elie.Test@Example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        userModel.getUserByEmail.mockResolvedValue(undefined);
        userModel.createUser.mockResolvedValue({ insertId: 42 });
    });

    test('registers a new adopter and returns 201', async () => {
        const res = mockResponse();
        await register({ body: validBody }, res);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({
            success: true,
            message: 'User registered successfully',
            user: { id: 42, name: 'Elie Test', email: 'elie.test@example.com', role: 'adopter' }
        });
    });

    test('stores a bcrypt hash, never the plain password', async () => {
        await register({ body: validBody }, mockResponse());

        const [name, email, storedPassword] = userModel.createUser.mock.calls[0];
        expect(name).toBe('Elie Test');
        expect(email).toBe('elie.test@example.com');
        expect(storedPassword).not.toBe(validBody.password);
        expect(await bcrypt.compare(validBody.password, storedPassword)).toBe(true);
    });

    test('ignores a role sent by the client (accounts are always adopters)', async () => {
        const res = mockResponse();
        await register({ body: { ...validBody, role: 'shelter' } }, res);

        expect(userModel.createUser.mock.calls[0]).toHaveLength(3);
        expect(res.json.mock.calls[0][0].user.role).toBe('adopter');
    });

    test.each([
        ['name is missing', { email: 'a@b.com', password: 'secret123' }, 'All fields are required'],
        ['email is missing', { name: 'A', password: 'secret123' }, 'All fields are required'],
        ['password is missing', { name: 'A', email: 'a@b.com' }, 'All fields are required'],
        ['name is only spaces', { name: '   ', email: 'a@b.com', password: 'secret123' }, 'All fields are required'],
        ['email format is invalid', { name: 'A', email: 'not-an-email', password: 'secret123' }, 'Please enter a valid email address'],
        ['password is shorter than 6', { name: 'A', email: 'a@b.com', password: '12345' }, 'Password must be at least 6 characters long'],
        ['name is longer than 100', { name: 'x'.repeat(101), email: 'a@b.com', password: 'secret123' }, 'Name must be at most 100 characters'],
    ])('returns 400 when %s', async (_case, body, message) => {
        const res = mockResponse();
        await register({ body }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ success: false, message });
        expect(userModel.createUser).not.toHaveBeenCalled();
    });

    test('returns 400 when there is no request body at all', async () => {
        const res = mockResponse();
        await register({}, res);
        expect(res.status).toHaveBeenCalledWith(400);
    });

    test('returns 409 when the email is already registered', async () => {
        userModel.getUserByEmail.mockResolvedValue({ user_id: 1, email: 'elie.test@example.com' });
        const res = mockResponse();
        await register({ body: validBody }, res);

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Email already in use' });
        expect(userModel.createUser).not.toHaveBeenCalled();
    });

    test('returns 409 when the database reports a duplicate email', async () => {
        userModel.createUser.mockRejectedValue(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));
        const res = mockResponse();
        await register({ body: validBody }, res);

        expect(res.status).toHaveBeenCalledWith(409);
    });

    test('returns 500 when the database fails', async () => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
        userModel.getUserByEmail.mockRejectedValue(new Error('connection lost'));
        const res = mockResponse();
        await register({ body: validBody }, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Server error' });
        console.error.mockRestore();
    });
});
