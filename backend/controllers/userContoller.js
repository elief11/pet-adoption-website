// Profile of the logged-in user: read it and save changes.
// (Old admin functions getAllUsers / deleteUser were removed: their routes were never enabled.)

const userModel = require('../models/userModel');
const { hashPassword } = require('../utils/password');

// Save profile changes
// The body was checked and cleaned by middleware/validateProfileUpdate.js (see routes/userRoutes.js),
// so name/email/password here are valid and only the fields to change are present.
// PUT /api/users/:id   body: { name, email, password } (each one optional; password = the new password)
// Answers { success, message, user } with the updated profile (never the password).
async function updateProfile(req, res) {
  const userId = req.params.id;
  const { name, email, password } = req.body || {};

  try {
    const changes = {};
    if (typeof name === 'string' && name.trim()) {
      changes.name = name.trim();
    }
    if (typeof email === 'string' && email.trim()) {
      changes.email = email.trim().toLowerCase();   // stored like at registration

      // Refuse an email that belongs to another account (the user's own email is fine)
      if (await userModel.isEmailTakenByOther(changes.email, userId)) {
        return res.status(409).json({ success: false, code: 'EMAIL_TAKEN', message: 'This email is already used by another account' });
      }
    }
    if (typeof password === 'string' && password !== '') {
      changes.passwordHash = await hashPassword(password);   // the plain password is never stored
    }

    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ success: false, code: 'NO_CHANGES', message: 'Nothing to update' });
    }

    const user = await userModel.updateProfile(userId, changes);
    if (!user) {
      return res.status(404).json({ success: false, code: 'USER_NOT_FOUND', message: 'User not found' });
    }

    return res.status(200).json({ success: true, message: 'Profile updated successfully', user });
  } catch (err) {
    // Two requests at the same moment: the UNIQUE key on users.email still refuses the second one
    if (err && err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, code: 'EMAIL_TAKEN', message: 'This email is already used by another account' });
    }
    console.error('Error updating profile:', err);
    return res.status(500).json({ success: false, code: 'SERVER_ERROR', message: 'Server error while updating the profile' });
  }
}

module.exports = { updateProfile };
