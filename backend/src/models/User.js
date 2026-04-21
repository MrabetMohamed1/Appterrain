const { JsonModel } = require('./JsonModel');

// Schema definition (for documentation and future MongoDB migration)
const UserSchema = {
  id: 'string',           // UUID
  nom: 'string',
  prenom: 'string',
  email: 'string',
  motDePasse: 'string',   // bcrypt hash
  role: 'string',         // 'admin' | 'user'
  initiales: 'string',    // ex: 'YS'
  telephone: 'string',
  solde: 'number',        // wallet balance
  actif: 'boolean',
  dateCreation: 'string'  // ISO date
};

const User = new JsonModel('users.json');

module.exports = User;
module.exports.UserSchema = UserSchema;
