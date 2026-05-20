exports.formatDate = (date) =>
  new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date));

exports.percent = (value, max) => Math.min(100, Math.round((value / max) * 100));

exports.csvEscape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
