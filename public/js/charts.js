function makeChart(id, config) {
  const el = document.getElementById(id);
  if (!el || typeof Chart === 'undefined') return null;
  return new Chart(el, config);
}

document.addEventListener('DOMContentLoaded', () => {
  const trend = document.getElementById('trendChart');
  if (trend) {
    const data = JSON.parse(trend.dataset.chart || '[]');
    makeChart('trendChart', {
      type: 'line',
      data: {
        labels: data.map((d) => d.week),
        datasets: [
          { label: 'Solved', data: data.map((d) => d.solved), borderColor: '#2563eb', tension: 0.35 },
          { label: 'Avg rating', data: data.map((d) => d.rating), borderColor: '#7c3aed', tension: 0.35 }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
  }

  const branch = document.getElementById('branchChart');
  if (branch) {
    const data = JSON.parse(branch.dataset.chart || '[]');
    makeChart('branchChart', {
      type: 'bar',
      data: {
        labels: data.map((d) => d.branch),
        datasets: [
          { label: 'Avg solved', data: data.map((d) => d.avgSolved), backgroundColor: '#2563eb' },
          { label: 'Avg CF rating', data: data.map((d) => d.avgRating), backgroundColor: '#7c3aed' }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
  }

  const campus = document.getElementById('campusChart');
  if (campus) {
    const data = JSON.parse(campus.dataset.chart || '[]');
    makeChart('campusChart', {
      type: 'bar',
      data: {
        labels: data.map((d) => d.campus),
        datasets: [
          { label: 'Avg solved', data: data.map((d) => d.avgSolved), backgroundColor: '#10b981' },
          { label: 'Avg CF rating', data: data.map((d) => d.avgRating), backgroundColor: '#f59e0b' }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
  }

  ['lcSolved', 'cfSolved'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const series = JSON.parse(el.dataset.series || '[]');
      const labels = series.map((item, i) => item.label || `Day ${i + 1}`);
      const values = series.map((item) => typeof item === 'number' ? item : item.value);
      makeChart(id, {
        type: 'line',
        data: { labels, datasets: [{ label: 'Solved', data: values, borderColor: id === 'lcSolved' ? '#2563eb' : '#0891b2', fill: true, backgroundColor: id === 'lcSolved' ? 'rgba(37,99,235,.1)' : 'rgba(8,145,178,.1)', tension: 0.35 }] },
        options: { plugins: { legend: { display: false } } }
      });
    }
  });

  ['lcRating', 'cfRating'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const series = JSON.parse(el.dataset.series || '[]');
      const labels = series.map((item, i) => item.label || `C${i + 1}`);
      const values = series.map((item) => typeof item === 'number' ? item : item.value);
      makeChart(id, {
        type: 'line',
        data: { labels, datasets: [{ label: 'Rating', data: values, borderColor: id === 'lcRating' ? '#7c3aed' : '#db2777', fill: true, backgroundColor: id === 'lcRating' ? 'rgba(124,58,237,.1)' : 'rgba(219,39,119,.1)', tension: 0.35 }] },
        options: { plugins: { legend: { display: false } } }
      });
    }
  });

  const skill = document.getElementById('skillRadar');
  if (skill) {
    const data = JSON.parse(skill.dataset.skills || '[]');
    makeChart('skillRadar', {
      type: 'radar',
      data: { labels: data.map((d) => d.tag), datasets: [{ label: 'Skill', data: data.map((d) => d.value), borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.16)' }] },
      options: { plugins: { legend: { display: false } }, scales: { r: { beginAtZero: true, max: 100 } } }
    });
  }

  const difficulty = document.getElementById('difficultyChart');
  if (difficulty) {
    makeChart('difficultyChart', {
      type: 'doughnut',
      data: { labels: ['Easy', 'Medium', 'Hard'], datasets: [{ data: JSON.parse(difficulty.dataset.values), backgroundColor: ['#10b981', '#2563eb', '#dc2626'] }] },
      options: { plugins: { legend: { position: 'bottom' } } }
    });
  }

  const contestTrend = document.getElementById('contestTrend');
  if (contestTrend) {
    const data = JSON.parse(contestTrend.dataset.chart || '[]');
    makeChart('contestTrend', {
      type: 'bar',
      data: { labels: data.map((item) => item.label), datasets: [{ label: 'Participation', data: data.map((item) => item.value), backgroundColor: '#2563eb' }] },
      options: { plugins: { legend: { display: false } } }
    });
  }

  const compareRadar = document.getElementById('compareRadar');
  if (compareRadar) {
    const a = JSON.parse(compareRadar.dataset.a);
    const b = JSON.parse(compareRadar.dataset.b);
    const labels = ['Solved', 'Easy', 'Medium', 'Hard', 'CF Rating', 'Score'];
    const dataA = [
      a.leetcode?.solved || 0,
      a.leetcode?.easy || 0,
      a.leetcode?.medium || 0,
      a.leetcode?.hard || 0,
      a.codeforces?.rating || 0,
      a.computedScore || 0
    ];
    const dataB = [
      b.leetcode?.solved || 0,
      b.leetcode?.easy || 0,
      b.leetcode?.medium || 0,
      b.leetcode?.hard || 0,
      b.codeforces?.rating || 0,
      b.computedScore || 0
    ];

    // Normalize for radar (simple max-based normalization)
    const maxValues = [1000, 500, 300, 200, 3000, 10000];
    const normalizedA = dataA.map((v, i) => Math.min(100, (v / maxValues[i]) * 100));
    const normalizedB = dataB.map((v, i) => Math.min(100, (v / maxValues[i]) * 100));

    makeChart('compareRadar', {
      type: 'radar',
      data: {
        labels,
        datasets: [
          { label: a.user?.name || 'A', data: normalizedA, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,.2)' },
          { label: b.user?.name || 'B', data: normalizedB, borderColor: '#7c3aed', backgroundColor: 'rgba(124,58,237,.2)' }
        ]
      },
      options: { scales: { r: { beginAtZero: true, max: 100 } } }
    });
  }

  const contestCompare = document.getElementById('contestCompare');
  if (contestCompare) {
    const a = JSON.parse(contestCompare.dataset.a);
    const b = JSON.parse(contestCompare.dataset.b);
    
    const labels = a.length > b.length ? a.map((c, i) => `C${i+1}`) : b.map((c, i) => `C${i+1}`);

    makeChart('contestCompare', {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Student A', data: a.map(c => c.rating), borderColor: '#2563eb', tension: 0.35 },
          { label: 'Student B', data: b.map(c => c.rating), borderColor: '#7c3aed', tension: 0.35 }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
    });
  }
});

