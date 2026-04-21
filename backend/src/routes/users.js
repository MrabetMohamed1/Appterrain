const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

// GET /api/users/me — profil connecté (doit être avant /:id)
router.get('/me', auth, userController.getMe);

// GET /api/users — liste tous (admin)
router.get('/', auth, isAdmin, userController.getAllUsers);

// POST /api/users — créer un utilisateur (admin)
router.post('/', auth, isAdmin, userController.createUser);

// PUT /api/users/:id — modifier un utilisateur
router.put('/:id', auth, userController.updateUser);

// PATCH /api/users/:id/toggle — activer/désactiver (admin)
router.patch('/:id/toggle', auth, isAdmin, userController.toggleUser);

// POST /api/users/:id/recharge — recharger portefeuille (admin)
router.post('/:id/recharge', auth, isAdmin, userController.rechargeWallet);

// GET /api/users/transactions/all — historique complet des transactions (admin)
router.get('/transactions/all', auth, isAdmin, userController.getAllTransactions);

// GET /api/users/:id/transactions — historique transactions
router.get('/:id/transactions', auth, userController.getTransactions);

module.exports = router;
