const express = require('express');
const router = express.Router();
const userController = require('../controllers/userContoller');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { validateProfileUpdate } = require('../middleware/validateProfileUpdate');

// router.get('/', userController.getAllUsers);
// router.delete('/:id', userController.deleteUser);


/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Profile of the logged-in user (shown on the edit profile page)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: "{ success, user: { id, name, email, role, createdAt } } - never the password"
 *       401:
 *         description: NO_TOKEN, INVALID_TOKEN or TOKEN_EXPIRED
 *       404:
 *         description: USER_NOT_FOUND
 */
router.get('/me', authenticate, userController.getProfile);


/**
 * @swagger
 * /api/users/{id}:
 *   put:
 *     summary: Update user profile information
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the user to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Updated Name"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "updated@example.com"
 *               password:
 *                 type: string
 *                 example: "NewSecurePassword123"
 *     responses:
 *       200:
 *         description: "Profile updated successfully (or \"No changes to save\"); the answer holds the saved profile"
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Profile updated successfully"
 *       400:
 *         description: VALIDATION_ERROR - invalid name, email or password (message says which), or nothing to update
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: USER_NOT_FOUND
 *       409:
 *         description: EMAIL_TAKEN - the new email belongs to another account
 *       500:
 *         description: Server error
 */
router.put('/:id', validateProfileUpdate, userController.updateProfile);

module.exports = router;
