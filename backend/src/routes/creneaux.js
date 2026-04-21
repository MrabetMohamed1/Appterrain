const express = require('express');
const router = express.Router();
const Creneau = require('../models/Creneau');
const auth = require('../middleware/auth');

// GET /api/creneaux — liste des créneaux (filtrable par type)
router.get('/', auth, (req, res) => {
  try {
    let creneaux = Creneau.find();
    
    if (req.query.type) {
      creneaux = creneaux.filter(c => c.typeActivite === req.query.type);
    }

    // Sort by start time
    creneaux.sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));

    res.json(creneaux);
  } catch (err) {
    console.error('Erreur creneaux:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des créneaux.' });
  }
});

module.exports = router;
