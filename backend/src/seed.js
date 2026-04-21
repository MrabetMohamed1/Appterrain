const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DATA_DIR = process.env.DATA_PATH || path.join(__dirname, 'data');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeJSON(filename, data) {
  ensureDataDir();
  fs.writeFileSync(path.join(DATA_DIR, filename), JSON.stringify(data, null, 2));
}

async function seed() {
  console.log('🌱 Initialisation des données...');
  ensureDataDir();

  // ====== USERS ======
  const hashedPassword = await bcrypt.hash('Admin123!', 10);
  const users = [
    {
      id: uuidv4(),
      nom: 'Admin',
      prenom: 'TCT',
      email: 'admin@tct.tn',
      motDePasse: hashedPassword,
      role: 'admin',
      initiales: 'AT',
      telephone: '+216 70 000 000',
      solde: 0,
      actif: true,
      dateCreation: new Date().toISOString()
    }
  ];
  writeJSON('users.json', users);
  console.log('✅ Admin créé : admin@tct.tn / Admin123!');

  // ====== TERRAINS ======
  const terrains = [
    { id: uuidv4(), nom: 'C7',  type: 'tennis', couleur: '#C4632A', actif: true, prixParCreneau: 30, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'C8',  type: 'tennis', couleur: '#7B4FA6', actif: true, prixParCreneau: 30, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'C9',  type: 'tennis', couleur: '#4CAF50', actif: true, prixParCreneau: 30, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'C10', type: 'tennis', couleur: '#2E8B9A', actif: true, prixParCreneau: 30, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'C11', type: 'tennis', couleur: '#C4632A', actif: true, prixParCreneau: 30, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'C12', type: 'tennis', couleur: '#7B4FA6', actif: true, prixParCreneau: 30, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'P1',  type: 'padel',  couleur: '#C4632A', actif: true, prixParCreneau: 45, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
    { id: uuidv4(), nom: 'P2',  type: 'padel',  couleur: '#7B4FA6', actif: true, prixParCreneau: 45, blocageAdmin: { actif: false, motif: '', bloquePar: null, dateDebut: null, dateFin: null } },
  ];
  writeJSON('terrains.json', terrains);
  console.log('✅ 8 terrains créés (C7-C12 + P1-P2)');

  // ====== CRENEAUX ======
  const creneaux = [];

  // Entrainement: 1h slots from 06:00 to 22:00
  for (let h = 6; h < 22; h++) {
    const heureDebut = `${String(h).padStart(2, '0')}:00`;
    const heureFin = `${String(h + 1).padStart(2, '0')}:00`;
    creneaux.push({
      id: uuidv4(),
      heureDebut,
      heureFin,
      typeActivite: 'entrainement',
      duree: 60
    });
  }

  // Padel: 1h30 slots from 06:00 to 22:00
  let startMinutes = 6 * 60; // 06:00
  while (startMinutes + 90 <= 22 * 60) {
    const startH = Math.floor(startMinutes / 60);
    const startM = startMinutes % 60;
    const endMinutes = startMinutes + 90;
    const endH = Math.floor(endMinutes / 60);
    const endM = endMinutes % 60;

    creneaux.push({
      id: uuidv4(),
      heureDebut: `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}`,
      heureFin: `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`,
      typeActivite: 'padel',
      duree: 90
    });
    startMinutes += 90;
  }

  writeJSON('creneaux.json', creneaux);
  console.log(`✅ ${creneaux.length} créneaux créés`);

  // ====== RESERVATIONS ======
  writeJSON('reservations.json', []);
  console.log('✅ Fichier réservations initialisé');

  // ====== TRANSACTIONS ======
  writeJSON('transactions.json', []);
  console.log('✅ Fichier transactions initialisé');

  console.log('\n🎾 Seed terminé avec succès !');
}

seed().catch(console.error);
