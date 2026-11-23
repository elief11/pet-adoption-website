// Unit tests for POST /api/auth/login (authController.login): the typed password is checked
// against the stored bcrypt hash, and the hash never leaves the server.
// The user model is replaced by a fake, so these tests do not need a MySQL database.
jest.mock('../models/userModel', () => ({
    createUser: jest.fn(),
    isEmailTaken: jest.fn(),
    getUserByEmail: jest.fn(),
    getUserById: jest.fn(),
    updateUser: jest.fn()
}));

const userModel = require('../models/userModel');
const { hashPassword } = require('../utils/password');
const { login } = require('../controllers/authController');

function mockResponse() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
}

describe('POST /api/auth/login', () => {
    let storedUser;

    beforeAll(async () => {
        process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
        storedUser = {
            user_id: 7,
            name: 'Elie Test',
            email: 'elie@example.com',
            password: await hashPassword('secret123'),   // what the database holds
            role: 'adopter'
        };
    });

    beforeEach(() => {
        jest.clearAllMocks();
        userModel.getUserByEmail.mockResolvedValue(storedUser);
    });

    test('right password: 200 with a token', async () => {
        const res = mockResponse();
        await login({ body: { email: 'elie@example.com', password: 'secret123' } }, res);

        expect(res.status).toHaveBeenCalledWith(200);
        const body = res.json.mock.calls[0][0];
        expect(typeof body.token).toBe('string');
        expect(body.user).toEqual({ id: 7, name: 'Elie Test', email: 'elie@example.com', role: 'adopter' });
    });

    test('the response never contains the password hash', async () => {
        const res = mockResponse();
        await login({ body: { email: 'elie@example.com', password: 'secret123' } }, res);

        expect(JSON.stringify(res.json.mock.calls[0][0]).includes(storedUser.password)).toBe(false);
    });

    test('the password hash is not written to the server log', async () => {
        const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        await login({ body: { email: 'elie@example.com', password: 'secret123' } }, mockResponse());

        const logged = logSpy.mock.calls.map((args) => JSON.stringify(args)).join(' ');
        expect(logged.includes(storedUser.password)).toBe(false);
        logSpy.mockRestore();
    });

    test('wrong password: 400 "Invalid email or password"', async () => {
        const res = mockResponse();
        await login({ body: { email: 'elie@example.com', password: 'wrong-pass' } }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ message: 'Invalid email or password' });
    });

    test('unknown email: same 400 message (does not reveal which part is wrong)', async () => {
        userModel.getUserByEmail.mockResolvedValue(undefined);
        const res = mockResponse();
        await login({ body: { email: 'nobody@example.com', password: 'secret123' } }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ message: 'Invalid email or password' });
    });
});
