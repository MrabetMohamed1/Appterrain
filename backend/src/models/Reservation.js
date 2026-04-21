const { JsonModel } = require('./JsonModel');

// Schema definition
const ReservationSchema = {
  id: 'string',
  userId: 'string',
  terrainId: 'string',
  date: 'string',             // YYYY-MM-DD
  heureDebut: 'string',       // HH:MM
  heureFin: 'string',         // HH:MM
  typeActivite: 'string',     // 'entrainement' | 'padel'
  statut: 'string',           // 'confirmé' | 'annulé' | 'en_attente'
  montant: 'number',
  dateReservation: 'string',  // ISO date
  creePar: 'string',          // 'user' | 'admin'
  typeBlocage: 'string',      // 'normale' | 'permanente'
  motifBlocage: 'string|null'
};

const Reservation = new JsonModel('reservations.json');

module.exports = Reservation;
module.exports.ReservationSchema = ReservationSchema;
