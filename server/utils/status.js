const STATUS_ORDER = [
  'Pending',
  'Payment Received',
  'Processing',
  'Creating Server',
  'Installing',
  'Deploying',
  'Almost Ready',
  'ACTIVE',
  'Complete',
  'Expired',
  'Cancelled',
];

function statusProgress(status) {
  const doneStates = STATUS_ORDER.slice(0, 9);
  const index = doneStates.indexOf(status);
  if (index < 0) return 0;
  return Math.round(((index + 1) / doneStates.length) * 100);
}

module.exports = { STATUS_ORDER, statusProgress };
