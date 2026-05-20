document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.metric-card, .student-card, .leader-row').forEach((card, index) => {
    card.style.animationDelay = `${index * 35}ms`;
    card.classList.add('rise-in');
  });
  const printButton = document.getElementById('printReport');
  if (printButton) printButton.addEventListener('click', () => window.print());
});
