const pool = require('../db');

// The statuses a pet can have (same list as the `status` ENUM of the pets table)
const PET_STATUSES = ['available', 'reserved', 'adopted'];
const MAX_PAGE_SIZE = 100;

// A query-string value as a whole number between min and max, or null (missing or invalid)
function toInt(value, min, max) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

// A query-string value as trimmed lower-case text ('' when missing)
function toText(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

// Get all pets (the public Pets page). Every filter is optional; a missing or invalid one is
// ignored, so GET /api/pets always answers the list:
//   status   available | reserved | adopted   e.g. ?status=available for adoptable pets only
//   limit    1-100 pets per page, offset = how many to skip (only with limit)
const getAllPets = async (filters = {}) => {
  let sql = "SELECT * FROM pets WHERE 1=1";
  const params = [];

  // Filtering
  if (filters.species) {
    sql += " AND species = ?";
    params.push(filters.species);
  }

  if (filters.gender) {
    sql += " AND gender = ?";
    params.push(filters.gender);
  }

  const status = toText(filters.status);
  if (PET_STATUSES.includes(status)) {
    sql += " AND status = ?";
    params.push(status);
  }

  if (filters.maxAge) {
    sql += " AND age <= ?";
    params.push(filters.maxAge);
  }

  // Sorting
  if (filters.sort) {
    const allowedSort = ["name", "age", "species"];
    if (allowedSort.includes(filters.sort)) {
      sql += ` ORDER BY ${filters.sort}`;
    }
  }

  // Pagination (MySQL only accepts OFFSET after LIMIT)
  const limit = toInt(filters.limit, 1, MAX_PAGE_SIZE);
  if (limit !== null) {
    sql += " LIMIT ?";
    params.push(limit);
    const offset = toInt(filters.offset, 0, Number.MAX_SAFE_INTEGER);
    if (offset) {
      sql += " OFFSET ?";
      params.push(offset);
    }
  }

  const [rows] = await pool.query(sql, params);
  return rows;
};



// Get pet by ID
const getPetById = async (id) => {
  try {
    const [rows] = await pool.query('SELECT * FROM pets WHERE pet_id = ?', [id]);
    return rows[0];
  } catch (err) {
    throw err;
  }
};


// Get all pets for a specific user 
const getPetsByUser = async (userId) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM pets WHERE user_id = ?',
      [userId]
    );
    return rows;
  } catch (err) {
    throw err;
  }
};

// const getPetsByAdopter = async (adopterId) => {
//   try {
//     const [rows] = await pool.query(
//       `SELECT p.* 
//        FROM pets p 
//        JOIN adoption_requests ar ON p.pet_id = ar.pet_id
//        WHERE ar.adopter_id = ? AND ar.status = 'approved'`,
//       [adopterId]
//     );
//     return rows;
//   } catch (err) {
//     throw err;
//   }
// };

// Add new pet
const addPet = async (pet, shelterUserId) => {
  const { name, species, breed, age, gender, status, photo_url } = pet;

  try {
    const [result] = await pool.query(
      `INSERT INTO pets 
       (name, species, breed, age, gender, status, photo_url, user_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, species, breed, age, gender, status, photo_url, shelterUserId]
    );
    return result.insertId;
  } catch (err) {
    throw err;
  }
};


// Update pet info
const updatePet = async (id, pet, shelterUserId) => {
  try {
    const { name, species, breed, age, gender, status, photo_url } = pet;

    const [result] = await pool.query(
      `UPDATE pets 
       SET name = ?, species = ?, breed = ?, age = ?, gender = ?, status = ?, photo_url = ?, user_id = ? 
       WHERE pet_id = ?`,
      [
        name || null,
        species || null,
        breed || null,
        age || null,
        gender || null,
        status || null,
        photo_url || null,
        shelterUserId, // <-- use logged-in shelter ID
        id
      ]
    );

    return result.affectedRows;
  } catch (err) {
    console.error('Error in updatePet:', err);
    throw err;
  }
};



// Delete pet
const deletePet = async (id) => {
  try {
    const [result] = await pool.query('DELETE FROM pets WHERE pet_id=?', [id]);
    return result.affectedRows;
  } catch (err) {
    throw err;
  }
};


const updatePetStatus = async (pet_id, status) => {
  const [result] = await pool.query(
    'UPDATE pets SET status = ? WHERE pet_id = ?',
    [status, pet_id]
  );
  return result.affectedRows;
};


module.exports = {
  getAllPets,
  getPetById,
  getPetsByUser,
  addPet,
  updatePet,
  deletePet,
  updatePetStatus
};
