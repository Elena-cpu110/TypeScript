function formatCurrency(amount) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB'
  }).format(amount);
}

function parseDate(dateString) {
  return new Date(dateString);
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

module.exports = {
  formatCurrency,
  parseDate,
  formatDate
};

