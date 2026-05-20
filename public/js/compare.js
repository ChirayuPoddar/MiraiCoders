document.addEventListener('DOMContentLoaded', () => {
  const radar = document.getElementById('compareRadar');
  if (radar && typeof Chart !== 'undefined') {
    const a = JSON.parse(radar.dataset.a || '{}');
    const b = JSON.parse(radar.dataset.b || '{}');
    new Chart(radar, {
      type: 'radar',
      data: {
        labels: ['LC solved', 'LC rating', 'CF solved', 'CF rating', 'Streak', 'Hard'],
        datasets: [
          { label: a.user?.name || 'A', data: [a.leetcode?.solved, a.leetcode?.contestRating, a.codeforces?.solved, a.codeforces?.rating, (a.streak || 0) * 50, (a.leetcode?.hard || 0) * 12], borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.14)' },
          { label: b.user?.name || 'B', data: [b.leetcode?.solved, b.leetcode?.contestRating, b.codeforces?.solved, b.codeforces?.rating, (b.streak || 0) * 50, (b.leetcode?.hard || 0) * 12], borderColor: '#7c3aed', backgroundColor: 'rgba(124,58,237,.14)' }
        ]
      },
      options: { scales: { r: { beginAtZero: true } }, plugins: { legend: { position: 'bottom' } } }
    });
  }

  const contest = document.getElementById('contestCompare');
  if (contest && typeof Chart !== 'undefined') {
    const a = JSON.parse(contest.dataset.a || '[]').slice(-8);
    const b = JSON.parse(contest.dataset.b || '[]').slice(-8);
    new Chart(contest, {
      type: 'line',
      data: {
        labels: a.map((x, i) => x.name ? x.name.slice(0, 14) : `C${i + 1}`),
        datasets: [
          { label: 'Student A', data: a.map((x) => x.rating || 0), borderColor: '#2563eb', tension: 0.35 },
          { label: 'Student B', data: b.map((x) => x.rating || 0), borderColor: '#7c3aed', tension: 0.35 }
        ]
      },
      options: { plugins: { legend: { position: 'bottom' } } }
    });
  }
});
