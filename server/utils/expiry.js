const dayMs = 24 * 60 * 60 * 1000;

function computeExpiry(paymentDate) {
  return new Date(new Date(paymentDate).getTime() + 30 * dayMs);
}

function daysRemaining(expiryDate) {
  return Math.ceil((new Date(expiryDate).getTime() - Date.now()) / dayMs);
}

module.exports = { computeExpiry, daysRemaining };
