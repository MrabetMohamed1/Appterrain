const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Transaction = require('../models/Transaction');

// GET /api/users — liste tous les utilisateurs (admin)
exports.getAllUsers = (req, res) => {
  try {
    const users = User.find();
    const safeUsers = users.map(({ motDePasse, ...rest }) => rest);
    res.json(safeUsers);
  } catch (err) {
    console.error('Erreur getAllUsers:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des utilisateurs.' });
  }
};

// GET /api/users/me — profil de l'utilisateur connecté
exports.getMe = (req, res) => {
  try {
    const user = User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }
    const { motDePasse, ...userSafe } = user;
    res.json(userSafe);
  } catch (err) {
    console.error('Erreur getMe:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération du profil.' });
  }
};

// POST /api/users — créer un utilisateur (admin)
exports.createUser = async (req, res) => {
  try {
    const { nom, prenom, email, motDePasse, telephone, role } = req.body;

    if (!nom || !prenom || !email || !motDePasse) {
      return res.status(400).json({ message: 'Nom, prénom, email et mot de passe sont requis.' });
    }

    const existing = User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'Un utilisateur avec cet email existe déjà.' });
    }

    const hashedPassword = await bcrypt.hash(motDePasse, 10);
    const initiales = `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase();

    const newUser = {
      id: uuidv4(),
      nom,
      prenom,
      email: email.toLowerCase(),
      motDePasse: hashedPassword,
      role: role || 'user',
      initiales,
      telephone: telephone || '',
      solde: 0,
      actif: true,
      dateCreation: new Date().toISOString()
    };

    User.create(newUser);
    const { motDePasse: _, ...userSafe } = newUser;
    res.status(201).json({ message: 'Utilisateur créé avec succès.', user: userSafe });
  } catch (err) {
    console.error('Erreur createUser:', err);
    res.status(500).json({ message: 'Erreur lors de la création de l\'utilisateur.' });
  }
};

// PUT /api/users/:id — modifier un utilisateur
exports.updateUser = (req, res) => {
  try {
    const { nom, prenom, telephone } = req.body;
    const userId = req.params.id;

    // Regular users can only update their own profile
    if (req.user.role !== 'admin' && req.user.id !== userId) {
      return res.status(403).json({ message: 'Accès interdit.' });
    }

    const user = User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    const updates = {};
    if (nom) updates.nom = nom;
    if (prenom) updates.prenom = prenom;
    if (telephone !== undefined) updates.telephone = telephone;
    if (nom || prenom) {
      updates.initiales = `${(prenom || user.prenom).charAt(0)}${(nom || user.nom).charAt(0)}`.toUpperCase();
    }

    const updated = User.findByIdAndUpdate(userId, updates);
    const { motDePasse, ...userSafe } = updated;
    res.json({ message: 'Utilisateur modifié avec succès.', user: userSafe });
  } catch (err) {
    console.error('Erreur updateUser:', err);
    res.status(500).json({ message: 'Erreur lors de la modification de l\'utilisateur.' });
  }
};

// PATCH /api/users/:id/toggle — activer/désactiver
exports.toggleUser = (req, res) => {
  try {
    const user = User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    const updated = User.findByIdAndUpdate(req.params.id, { actif: !user.actif });
    const { motDePasse, ...userSafe } = updated;
    res.json({ 
      message: `Utilisateur ${updated.actif ? 'activé' : 'désactivé'} avec succès.`, 
      user: userSafe 
    });
  } catch (err) {
    console.error('Erreur toggleUser:', err);
    res.status(500).json({ message: 'Erreur lors de la modification du statut.' });
  }
};

// POST /api/users/:id/recharge — recharger portefeuille (admin)
exports.rechargeWallet = (req, res) => {
  try {
    const { montant, commentaire } = req.body;

    if (!montant || montant <= 0) {
      return res.status(400).json({ message: 'Le montant doit être supérieur à 0.' });
    }

    const user = User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    const soldeAvant = user.solde;
    const soldeApres = soldeAvant + montant;

    User.findByIdAndUpdate(req.params.id, { solde: soldeApres });

    // Create transaction record
    const transaction = {
      id: uuidv4(),
      userId: req.params.id,
      type: 'credit',
      montant,
      soldeAvant,
      soldeApres,
      description: commentaire || `Rechargement par admin`,
      date: new Date().toISOString(),
      creePar: req.user.id
    };
    Transaction.create(transaction);

    res.json({ 
      message: `Portefeuille rechargé de ${montant} DT.`, 
      nouveauSolde: soldeApres,
      transaction
    });
  } catch (err) {
    console.error('Erreur rechargeWallet:', err);
    res.status(500).json({ message: 'Erreur lors du rechargement.' });
  }
};

// GET /api/users/:id/transactions — historique des transactions
exports.getTransactions = (req, res) => {
  try {
    const userId = req.params.id;

    // Regular users can only see their own transactions
    if (req.user.role !== 'admin' && req.user.id !== userId) {
      return res.status(403).json({ message: 'Accès interdit.' });
    }

    const transactions = Transaction.find({ userId });
    // Sort by date descending
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(transactions);
  } catch (err) {
    console.error('Erreur getTransactions:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des transactions.' });
  }
};

// GET /api/users/transactions/all — historique complet de toutes les transactions (admin)
exports.getAllTransactions = (req, res) => {
  try {
    let transactions = Transaction.find();
    
    // Enrich with user info
    transactions = transactions.map(t => {
      const user = User.findById(t.userId);
      let admin = null;
      if (t.creePar && t.creePar !== 'system') {
        admin = User.findById(t.creePar);
      }
      return {
        ...t,
        userName: user ? `${user.prenom} ${user.nom}` : 'Utilisateur supprimé',
        userInitiales: user ? user.initiales : '?',
        adminName: admin ? `${admin.prenom} ${admin.nom}` : (t.creePar === 'system' ? 'Système' : 'Inconnu')
      };
    });

    // Sort by date descending
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Convert to JSON explicitly to send
    res.json(transactions);
  } catch (err) {
    console.error('Erreur getAllTransactions:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération de toutes les transactions.' });
  }
};
