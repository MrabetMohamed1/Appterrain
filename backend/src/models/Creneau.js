const { JsonModel } = require('./JsonModel');

// Schema definition
const CreneauSchema = {
  id: 'string',
  heureDebut: 'string',      // HH:MM
  heureFin: 'string',        // HH:MM
  typeActivite: 'string',    // 'entrainement' | 'padel'
  duree: 'number'            // minutes
};

const Creneau = new JsonModel('creneaux.json');

module.exports = Creneau;
module.exports.CreneauSchema = CreneauSchema;
