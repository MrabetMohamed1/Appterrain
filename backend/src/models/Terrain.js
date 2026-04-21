const { JsonModel } = require('./JsonModel');

// Schema definition
const TerrainSchema = {
  id: 'string',
  nom: 'string',             // ex: C7, C8, P1...
  type: 'string',            // 'tennis' | 'padel'
  couleur: 'string',         // hex color
  actif: 'boolean',
  prixParCreneau: 'number',
  blocageAdmin: {
    actif: 'boolean',
    motif: 'string',
    bloquePar: 'string',     // admin userId
    dateDebut: 'string',     // ISO date
    dateFin: 'string|null'   // null = indefinite
  }
};

const Terrain = new JsonModel('terrains.json');

module.exports = Terrain;
module.exports.TerrainSchema = TerrainSchema;
