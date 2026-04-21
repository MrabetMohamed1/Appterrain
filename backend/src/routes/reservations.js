const express = require('express');
const router = express.Router();
const reservationController = require('../controllers/reservationController');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

// GET /api/reservations/disponibilites — must be before /:id
router.get('/disponibilites', auth, reservationController.getDisponibilites);

// GET /api/reservations — toutes ou les siennes
router.get('/', auth, reservationController.getAllReservations);

// POST /api/reservations — créer
router.post('/', auth, reservationController.createReservation);

// POST /api/reservations/bloquer — bloquer un créneau spécifique (admin)
router.post('/bloquer', auth, isAdmin, reservationController.bloquerCreneau);

// DELETE /api/reservations/debloquer/:id — débloquer un créneau (admin)
router.delete('/debloquer/:id', auth, isAdmin, reservationController.debloquerCreneau);

// DELETE /api/reservations/:id — annuler
router.delete('/:id', auth, reservationController.cancelReservation);

module.exports = router;

