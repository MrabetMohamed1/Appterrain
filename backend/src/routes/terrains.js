const express = require('express');
const router = express.Router();
const terrainController = require('../controllers/terrainController');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');

// GET /api/terrains — liste terrains
router.get('/', auth, terrainController.getAllTerrains);

// GET /api/terrains/:id
router.get('/:id', auth, terrainController.getTerrainById);

// POST /api/terrains — créer terrain (admin)
router.post('/', auth, isAdmin, terrainController.createTerrain);

// PUT /api/terrains/:id — modifier terrain (admin)
router.put('/:id', auth, isAdmin, terrainController.updateTerrain);

// POST /api/terrains/:id/bloquer — bloquer terrain (admin)
router.post('/:id/bloquer', auth, isAdmin, terrainController.bloquerTerrain);

// POST /api/terrains/:id/debloquer — débloquer terrain (admin)
router.post('/:id/debloquer', auth, isAdmin, terrainController.debloquerTerrain);

module.exports = router;
