const { JsonModel } = require('./JsonModel');

// Schema definition
const TransactionSchema = {
  id: 'string',
  userId: 'string',
  type: 'string',           // 'credit' | 'debit' | 'remboursement'
  montant: 'number',
  soldeAvant: 'number',
  soldeApres: 'number',
  description: 'string',
  date: 'string',           // ISO date
  creePar: 'string'         // userId of admin or 'system'
};

const Transaction = new JsonModel('transactions.json');

module.exports = Transaction;
module.exports.TransactionSchema = TransactionSchema;
