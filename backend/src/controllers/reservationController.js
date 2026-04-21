const { v4: uuidv4 } = require('uuid');
const Reservation = require('../models/Reservation');
const Terrain = require('../models/Terrain');
const User = require('../models/User');
const Creneau = require('../models/Creneau');
const Transaction = require('../models/Transaction');

// GET /api/reservations — toutes (admin) ou les siennes (user)
exports.getAllReservations = (req, res) => {
  try {
    let reservations;
    
    if (req.user.role === 'admin') {
      reservations = Reservation.find();
    } else {
      reservations = Reservation.find({ userId: req.user.id });
    }

    // Apply filters
    if (req.query.date) {
      reservations = reservations.filter(r => r.date === req.query.date);
    }
    if (req.query.terrainId) {
      reservations = reservations.filter(r => r.terrainId === req.query.terrainId);
    }
    if (req.query.statut) {
      reservations = reservations.filter(r => r.statut === req.query.statut);
    }
    if (req.query.userId && req.user.role === 'admin') {
      reservations = reservations.filter(r => r.userId === req.query.userId);
    }

    // Enrich with user and terrain info
    reservations = reservations.map(r => {
      const user = User.findById(r.userId);
      const terrain = Terrain.findById(r.terrainId);
      return {
        ...r,
        userName: user ? `${user.prenom} ${user.nom}` : 'Inconnu',
        userInitiales: user ? user.initiales : '?',
        terrainNom: terrain ? terrain.nom : 'Inconnu',
        terrainCouleur: terrain ? terrain.couleur : '#ccc'
      };
    });

    // Sort by date desc, then time
    reservations.sort((a, b) => {
      const dateComp = b.date.localeCompare(a.date);
      if (dateComp !== 0) return dateComp;
      return a.heureDebut.localeCompare(b.heureDebut);
    });

    res.json(reservations);
  } catch (err) {
    console.error('Erreur getAllReservations:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des réservations.' });
  }
};

// GET /api/reservations/disponibilites — créneaux disponibles pour une date et type
exports.getDisponibilites = (req, res) => {
  try {
    const { date, type } = req.query;
    
    if (!date || !type) {
      return res.status(400).json({ message: 'Date et type d\'activité requis.' });
    }

    // Get terrains for this type
    const terrainType = type === 'padel' ? 'padel' : 'tennis';
    const terrains = Terrain.find({ type: terrainType, actif: true });

    // Get creneaux for this type
    const creneaux = Creneau.find({ typeActivite: type });

    // Get reservations for this date
    const reservations = Reservation.find({ date, statut: 'confirmé' });

    // Build availability matrix
    const disponibilites = creneaux.map(creneau => {
      const terrainDispo = terrains.map(terrain => {
        // Check if terrain is fully blocked by admin
        const isTerrainBlocked = terrain.blocageAdmin && terrain.blocageAdmin.actif;
        
        // Check if this specific créneau is blocked by admin
        const adminBlock = reservations.find(r => 
          r.terrainId === terrain.id && 
          r.heureDebut === creneau.heureDebut && 
          r.heureFin === creneau.heureFin &&
          r.typeBlocage === 'permanente' &&
          r.statut === 'confirmé'
        );
        const isCreneauBlocked = !!adminBlock;

        // Check if already reserved (normal reservation)
        const normalReservation = reservations.find(r => 
          r.terrainId === terrain.id && 
          r.heureDebut === creneau.heureDebut && 
          r.heureFin === creneau.heureFin &&
          r.typeBlocage !== 'permanente'
        );
        const isReserved = !!normalReservation;

        // Find who reserved it
        let reservePar = null;
        let reservationId = null;
        if (isReserved && normalReservation) {
          const user = User.findById(normalReservation.userId);
          reservePar = user ? user.initiales : '?';
          reservationId = normalReservation.id;
        }
        if (isCreneauBlocked && adminBlock) {
          reservationId = adminBlock.id;
        }

        const isBlocked = isTerrainBlocked || isCreneauBlocked;

        return {
          terrainId: terrain.id,
          terrainNom: terrain.nom,
          terrainCouleur: terrain.couleur,
          disponible: !isBlocked && !isReserved,
          bloque: isBlocked,
          bloqueType: isTerrainBlocked ? 'terrain' : isCreneauBlocked ? 'creneau' : null,
          motifBlocage: isTerrainBlocked ? terrain.blocageAdmin.motif : isCreneauBlocked ? (adminBlock.motifBlocage || 'Bloqué') : null,
          reserve: isReserved,
          reservePar,
          reservationId,
          prix: terrain.prixParCreneau
        };
      });

      return {
        creneauId: creneau.id,
        heureDebut: creneau.heureDebut,
        heureFin: creneau.heureFin,
        duree: creneau.duree,
        terrains: terrainDispo
      };
    });

    res.json({
      date,
      type,
      terrains: terrains.map(t => ({ id: t.id, nom: t.nom, couleur: t.couleur, bloque: t.blocageAdmin && t.blocageAdmin.actif })),
      creneaux: disponibilites
    });
  } catch (err) {
    console.error('Erreur getDisponibilites:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des disponibilités.' });
  }
};

// POST /api/reservations — créer une réservation
exports.createReservation = (req, res) => {
  try {
    const { terrainId, date, heureDebut, heureFin, typeActivite } = req.body;

    if (!terrainId || !date || !heureDebut || !heureFin || !typeActivite) {
      return res.status(400).json({ message: 'Tous les champs sont requis (terrainId, date, heureDebut, heureFin, typeActivite).' });
    }

    // Check terrain exists and is active
    const terrain = Terrain.findById(terrainId);
    if (!terrain) {
      return res.status(404).json({ message: 'Terrain introuvable.' });
    }
    if (!terrain.actif) {
      return res.status(400).json({ message: 'Ce terrain n\'est pas actif.' });
    }

    // Check if terrain is blocked
    if (terrain.blocageAdmin && terrain.blocageAdmin.actif) {
      return res.status(400).json({ 
        message: `Ce terrain est bloqué : ${terrain.blocageAdmin.motif || 'Indisponible'}.` 
      });
    }

    // Check if slot is already reserved
    const existingReservation = Reservation.findOne({
      terrainId,
      date,
      heureDebut,
      heureFin,
      statut: 'confirmé'
    });

    if (existingReservation) {
      return res.status(400).json({ message: 'Ce créneau est déjà réservé.' });
    }

    // For regular users, check wallet balance
    const user = User.findById(req.user.id);
    const montant = terrain.prixParCreneau;

    if (req.user.role !== 'admin') {
      if (user.solde < montant) {
        return res.status(400).json({ 
          message: `Solde insuffisant. Votre solde : ${user.solde} DT, montant requis : ${montant} DT.` 
        });
      }

      // Debit wallet
      const soldeAvant = user.solde;
      const soldeApres = soldeAvant - montant;
      User.findByIdAndUpdate(req.user.id, { solde: soldeApres });

      // Record transaction
      Transaction.create({
        id: uuidv4(),
        userId: req.user.id,
        type: 'debit',
        montant: -montant,
        soldeAvant,
        soldeApres,
        description: `Réservation ${terrain.nom} - ${date} ${heureDebut}-${heureFin}`,
        date: new Date().toISOString(),
        creePar: 'system'
      });
    }

    const newReservation = {
      id: uuidv4(),
      userId: req.user.id,
      terrainId,
      date,
      heureDebut,
      heureFin,
      typeActivite,
      statut: 'confirmé',
      montant,
      dateReservation: new Date().toISOString(),
      creePar: req.user.role === 'admin' ? 'admin' : 'user',
      typeBlocage: 'normale',
      motifBlocage: null
    };

    Reservation.create(newReservation);

    res.status(201).json({ 
      message: 'Réservation confirmée.', 
      reservation: newReservation,
      nouveauSolde: req.user.role !== 'admin' ? user.solde - montant : undefined
    });
  } catch (err) {
    console.error('Erreur createReservation:', err);
    res.status(500).json({ message: 'Erreur lors de la création de la réservation.' });
  }
};

// DELETE /api/reservations/:id — annuler une réservation
exports.cancelReservation = (req, res) => {
  try {
    const reservation = Reservation.findById(req.params.id);
    
    if (!reservation) {
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }

    if (reservation.statut === 'annulé') {
      return res.status(400).json({ message: 'Cette réservation est déjà annulée.' });
    }

    // Regular users can only cancel their own reservations
    if (req.user.role !== 'admin' && reservation.userId !== req.user.id) {
      return res.status(403).json({ message: 'Vous ne pouvez annuler que vos propres réservations.' });
    }

    // Check cancellation deadline (4 hours before) for regular users
    if (req.user.role !== 'admin') {
      const reservationDateTime = new Date(`${reservation.date}T${reservation.heureDebut}:00`);
      const now = new Date();
      const hoursUntil = (reservationDateTime - now) / (1000 * 60 * 60);
      
      if (hoursUntil < 4) {
        return res.status(400).json({ 
          message: 'Annulation impossible. Les réservations ne peuvent être annulées que 4 heures avant le début du créneau.' 
        });
      }
    }

    // Update reservation status
    Reservation.findByIdAndUpdate(req.params.id, { statut: 'annulé' });

    // Refund wallet for non-admin created reservations
    if (reservation.creePar !== 'admin' || req.user.role === 'admin') {
      const user = User.findById(reservation.userId);
      if (user) {
        const soldeAvant = user.solde;
        const soldeApres = soldeAvant + reservation.montant;
        User.findByIdAndUpdate(reservation.userId, { solde: soldeApres });

        // Record refund transaction
        const terrain = Terrain.findById(reservation.terrainId);
        Transaction.create({
          id: uuidv4(),
          userId: reservation.userId,
          type: 'remboursement',
          montant: reservation.montant,
          soldeAvant,
          soldeApres,
          description: `Remboursement - ${terrain ? terrain.nom : 'Terrain'} - ${reservation.date} ${reservation.heureDebut}-${reservation.heureFin}`,
          date: new Date().toISOString(),
          creePar: req.user.id
        });
      }
    }

    res.json({ message: 'Réservation annulée avec succès.' });
  } catch (err) {
    console.error('Erreur cancelReservation:', err);
    res.status(500).json({ message: 'Erreur lors de l\'annulation.' });
  }
};

// POST /api/reservations/bloquer — admin bloque un créneau spécifique
exports.bloquerCreneau = (req, res) => {
  try {
    const { terrainId, date, heureDebut, heureFin, typeActivite, motif } = req.body;

    if (!terrainId || !date || !heureDebut || !heureFin || !typeActivite) {
      return res.status(400).json({ message: 'Tous les champs sont requis.' });
    }

    const terrain = Terrain.findById(terrainId);
    if (!terrain) {
      return res.status(404).json({ message: 'Terrain introuvable.' });
    }

    // Check if already blocked or reserved
    const existing = Reservation.findOne({
      terrainId, date, heureDebut, heureFin, statut: 'confirmé'
    });
    if (existing) {
      return res.status(400).json({ message: 'Ce créneau est déjà réservé ou bloqué.' });
    }

    const blocage = {
      id: uuidv4(),
      userId: req.user.id,
      terrainId,
      date,
      heureDebut,
      heureFin,
      typeActivite,
      statut: 'confirmé',
      montant: 0,
      dateReservation: new Date().toISOString(),
      creePar: 'admin',
      typeBlocage: 'permanente',
      motifBlocage: motif || 'Bloqué par admin'
    };

    Reservation.create(blocage);
    res.status(201).json({ message: 'Créneau bloqué avec succès.', reservation: blocage });
  } catch (err) {
    console.error('Erreur bloquerCreneau:', err);
    res.status(500).json({ message: 'Erreur lors du blocage du créneau.' });
  }
};

// DELETE /api/reservations/debloquer/:id — admin débloque un créneau
exports.debloquerCreneau = (req, res) => {
  try {
    const reservation = Reservation.findById(req.params.id);
    if (!reservation) {
      return res.status(404).json({ message: 'Blocage introuvable.' });
    }
    if (reservation.typeBlocage !== 'permanente') {
      return res.status(400).json({ message: 'Ce créneau n\'est pas un blocage admin.' });
    }

    Reservation.findByIdAndDelete(req.params.id);
    res.json({ message: 'Créneau débloqué avec succès.' });
  } catch (err) {
    console.error('Erreur debloquerCreneau:', err);
    res.status(500).json({ message: 'Erreur lors du déblocage.' });
  }
};
