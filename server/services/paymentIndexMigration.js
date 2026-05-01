const mongoose = require('mongoose');

async function ensurePaymentIndexes() {
  const collection = mongoose.connection.db.collection('payments');
  const indexes = await collection.indexes();

  if (indexes.some((index) => index.name === 'paddleTransactionId_1')) {
    await collection.dropIndex('paddleTransactionId_1');
    console.info('[migrate] dropped legacy payments index paddleTransactionId_1');
  }

  if (!indexes.some((index) => index.name === 'lemonOrderId_1')) {
    await collection.createIndex({ lemonOrderId: 1 }, { unique: true, sparse: true, name: 'lemonOrderId_1' });
    console.info('[migrate] created payments index lemonOrderId_1');
  }
}

module.exports = { ensurePaymentIndexes };
