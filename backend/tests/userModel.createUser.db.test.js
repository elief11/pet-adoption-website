// Database test for userModel.createUser: stores a real user in MySQL, checks the row, then deletes it.
// Needs the pet_adoption database running (same as userModel.test.js and the other model tests).
const pool = require('../db');
const userModel = require('../models/userModel');
const { hashPassword, verifyPassword } = require('../utils/password');

const TEST_EMAIL = `jest-store-user-${Date.now()}@example.com`;

describe('userModel.createUser (real database)', () => {
    let passwordHash;
    let saved;

    beforeAll(async () => {
        passwordHash = await hashPassword('secret123');
        saved = await userModel.createUser('Jest Store Test', TEST_EMAIL, passwordHash);
    });

    afterAll(async () => {
        await pool.query('DELETE FROM users WHERE email = ?', [TEST_EMAIL]);
        await pool.end();
    });

    test('returns the new user with its id, adopter role and creation date, but no password', () => {
        expect(Number.isInteger(saved.id)).toBe(true);
        expect(saved.name).toBe('Jest Store Test');
        expect(saved.email).toBe(TEST_EMAIL);
        expect(saved.role).toBe('adopter');
        expect(saved.createdAt instanceof Date).toBe(true);
        expect('password' in saved).toBe(false);
    });

    test('the row is really in the users table, with the bcrypt hash as password', async () => {
        const [rows] = await pool.query('SELECT * FROM users WHERE user_id = ?', [saved.id]);

        expect(rows).toHaveLength(1);
        expect(rows[0].email).toBe(TEST_EMAIL);
        expect(rows[0].password).toBe(passwordHash);
        expect(rows[0].password === 'secret123').toBe(false);
        expect(await verifyPassword('secret123', rows[0].password)).toBe(true);
    });

    test('the same email cannot be stored twice (even in capital letters)', async () => {
        await expect(userModel.createUser('Copy', TEST_EMAIL, passwordHash)).rejects.toThrow(Error);
        await expect(userModel.createUser('Copy', TEST_EMAIL.toUpperCase(), passwordHash)).rejects.toThrow(Error);

        const [rows] = await pool.query('SELECT COUNT(*) AS n FROM users WHERE email = ?', [TEST_EMAIL]);
        expect(rows[0].n).toBe(1);
    });

    test('the stored user can be found by email', async () => {
        expect(await userModel.isEmailTaken(TEST_EMAIL)).toBe(true);
        const user = await userModel.getUserByEmail(TEST_EMAIL);
        expect(user.user_id).toBe(saved.id);
    });
});
