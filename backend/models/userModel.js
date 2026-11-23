const db = require('../db');
const { isBcryptHash } = require('../utils/password');

// Columns that are safe to send back to the browser (never the password hash)
const PUBLIC_COLUMNS = 'user_id, name, email, role, created_at';

// Store a new user in the users table and return the saved row (without the password).
// - passwordHash must be a bcrypt hash (see utils/password.js): a plain password is refused,
//   so it can never end up in the database by mistake.
// - New accounts are always adopters; created_at is filled in by MySQL.
// - A duplicate email is rejected by the UNIQUE key on users.email (error code ER_DUP_ENTRY).
async function createUser(name, email, passwordHash) {
    if (!isBcryptHash(passwordHash)) {
        throw new Error('createUser expects a bcrypt hash, not a plain password');
    }

    const role = 'adopter';
    const insertSql = 'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)';
    const [result] = await db.query(insertSql, [name, email, passwordHash, role]);

    // Read the row back to return exactly what was stored
    const [rows] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE user_id = ?`, [result.insertId]);
    const saved = rows[0];

    return {
        id: saved.user_id,
        name: saved.name,
        email: saved.email,
        role: saved.role,
        createdAt: saved.created_at
    };
}

// Get users by email
async function getUserByEmail(email) {
    const sql = 'SELECT * FROM users WHERE email = ?';
    const [rows] = await db.query(sql, [email]);
    return rows[0];
}

// Replace a user's stored password hash (used to upgrade old hashes at login).
// Like createUser, it refuses anything that is not a bcrypt hash.
async function updatePasswordHash(userId, passwordHash) {
    if (!isBcryptHash(passwordHash)) {
        throw new Error('updatePasswordHash expects a bcrypt hash, not a plain password');
    }
    const [result] = await db.query('UPDATE users SET password = ? WHERE user_id = ?', [passwordHash, userId]);
    return result.affectedRows === 1;
}

// Email uniqueness: true when an account already uses this email.
// The users.email column has a UNIQUE key and a case-insensitive collation,
// so "Elie@Example.com" and "elie@example.com" count as the same email.
async function isEmailTaken(email) {
    const sql = 'SELECT 1 FROM users WHERE email = ? LIMIT 1';
    const [rows] = await db.query(sql, [email]);
    return rows.length > 0;
}

const getUserById = async (user_id) => {
  const [rows] = await db.query('SELECT * FROM users WHERE user_id = ?', [user_id]);
  return rows[0];
};

// // Get all users
// async function getAllUsers() {
//     const sql = 'SELECT user_id, name, email, role FROM users ';
//     const [rows] = await db.query(sql);
//     return rows;
// }


// // Delete user by ID
// async function deleteUser(userId) {
//   await db.query("DELETE FROM users WHERE user_id = ?", [userId]);
// }

// Update user
async function updateUser(userId, data) {
  const fields = [];
  const values = [];

  if (data.name) {
    fields.push("name = ?");
    values.push(data.name);
  }
  if (data.email) {
    fields.push("email = ?");
    values.push(data.email);
  }
  if (data.password) {
    fields.push("password = ?");
    values.push(data.password);
  }

  if (fields.length === 0) {
    throw new Error("No fields to update");
  }

  values.push(userId);

  const sql = `UPDATE users SET ${fields.join(", ")} WHERE user_id = ?`;
  await db.query(sql, values);
}



module.exports = {
    createUser,
    getUserByEmail,
    isEmailTaken,
    updatePasswordHash,
   // getAllUsers,
   // deleteUser,
    updateUser,
    getUserById
};


