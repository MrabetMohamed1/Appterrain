const { v4: uuidv4 } = require('uuid');
const Terrain = require('../models/Terrain');

// GET /api/terrains — liste terrains actifs
exports.getAllTerrains = (req, res) => {
  try {
    let terrains = Terrain.find();
    
    // Filter by type if provided
    if (req.query.type) {
      terrains = terrains.filter(t => t.type === req.query.type);
    }

    // Non-admin users only see active terrains
    if (req.user.role !== 'admin') {
      terrains = terrains.filter(t => t.actif);
    }

    res.json(terrains);
  } catch (err) {
    console.error('Erreur getAllTerrains:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des terrains.' });
  }
};

// GET /api/terrains/:id
exports.getTerrainById = (req, res) => {
  try {
    const terrain = Terrain.findById(req.params.id);
    if (!terrain) {
      return res.status(404).json({ message: 'Terrain introuvable.' });
    }
    res.json(terrain);
  } catch (err) {
    console.error('Erreur getTerrainById:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération du terrain.' });
  }
};

// POST /api/terrains — créer terrain (admin)
exports.createTerrain = (req, res) => {
  try {
    const { nom, type, couleur, prixParCreneau } = req.body;

    if (!nom || !type) {
      return res.status(400).json({ message: 'Nom et type sont requis.' });
    }

    const existing = Terrain.findOne({ nom });
    if (existing) {
      return res.status(400).json({ message: 'Un terrain avec ce nom existe déjà.' });
    }

    const newTerrain = {
      id: uuidv4(),
      nom,
      type,
      couleur: couleur || '#C4632A',
      actif: true,
      prixParCreneau: prixParCreneau || 30,
      blocageAdmin: {
        actif: false,
        motif: '',
        bloquePar: null,
        dateDebut: null,
        dateFin: null
      }
    };

    Terrain.create(newTerrain);
    res.status(201).json({ message: 'Terrain créé avec succès.', terrain: newTerrain });
  } catch (err) {
    console.error('Erreur createTerrain:', err);
    res.status(500).json({ message: 'Erreur lors de la création du terrain.' });
  }
};

// PUT /api/terrains/:id — modifier terrain (admin)
exports.updateTerrain = (req, res) => {
  try {
    const { nom, type, couleur, prixParCreneau, actif } = req.body;
    const terrain = Terrain.findById(req.params.id);
    
    if (!terrain) {
      return res.status(404).json({ message: 'Terrain introuvable.' });
    }

    const updates = {};
    if (nom !== undefined) updates.nom = nom;
    if (type !== undefined) updates.type = type;
    if (couleur !== undefined) updates.couleur = couleur;
    if (prixParCreneau !== undefined) updates.prixParCreneau = prixParCreneau;
    if (actif !== undefined) updates.actif = actif;

    const updated = Terrain.findByIdAndUpdate(req.params.id, updates);
    res.json({ message: 'Terrain modifié avec succès.', terrain: updated });
  } catch (err) {
    console.error('Erreur updateTerrain:', err);
    res.status(500).json({ message: 'Erreur lors de la modification du terrain.' });
  }
};

// POST /api/terrains/:id/bloquer — bloquer terrain (admin)
exports.bloquerTerrain = (req, res) => {
  try {
    const { motif } = req.body;
    const terrain = Terrain.findById(req.params.id);
    
    if (!terrain) {
      return res.status(404).json({ message: 'Terrain introuvable.' });
    }

    if (terrain.blocageAdmin && terrain.blocageAdmin.actif) {
      return res.status(400).json({ message: 'Ce terrain est déjà bloqué.' });
    }

    const updated = Terrain.findByIdAndUpdate(req.params.id, {
      blocageAdmin: {
        actif: true,
        motif: motif || 'Maintenance',
        bloquePar: req.user.id,
        dateDebut: new Date().toISOString(),
        dateFin: null  // indefinite until manually unblocked
      }
    });

    res.json({ message: 'Terrain bloqué avec succès.', terrain: updated });
  } catch (err) {
    console.error('Erreur bloquerTerrain:', err);
    res.status(500).json({ message: 'Erreur lors du blocage du terrain.' });
  }
};

// POST /api/terrains/:id/debloquer — débloquer terrain (admin)
exports.debloquerTerrain = (req, res) => {
  try {
    const terrain = Terrain.findById(req.params.id);
    
    if (!terrain) {
      return res.status(404).json({ message: 'Terrain introuvable.' });
    }

    if (!terrain.blocageAdmin || !terrain.blocageAdmin.actif) {
      return res.status(400).json({ message: 'Ce terrain n\'est pas bloqué.' });
    }

    const updated = Terrain.findByIdAndUpdate(req.params.id, {
      blocageAdmin: {
        actif: false,
        motif: '',
        bloquePar: null,
        dateDebut: null,
        dateFin: new Date().toISOString()
      }
    });

    res.json({ message: 'Terrain débloqué avec succès.', terrain: updated });
  } catch (err) {
    console.error('Erreur debloquerTerrain:', err);
    res.status(500).json({ message: 'Erreur lors du déblocage du terrain.' });
  }
};
