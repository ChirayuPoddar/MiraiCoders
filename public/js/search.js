document.addEventListener('input', (event) => {
  const input = event.target;
  if (!input.matches('input[name="q"]')) return;
  const term = input.value.toLowerCase();
  document.querySelectorAll('.searchable').forEach((card) => {
    card.style.display = card.dataset.search.includes(term) ? '' : 'none';
  });
});
