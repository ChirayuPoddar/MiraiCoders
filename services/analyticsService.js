const StudentProfile = require('../models/StudentProfile');
const { calculateCombinedScore } = require('../utils/calculateRank');

function sanitize(profile) {
  if (!profile) {
    return {
      leetcode: {},
      codeforces: {},
      contestHistory: [],
      activityLogs: [],
      skillTags: [],
      computedScore: 0
    };
  }
  const plain = profile.toObject ? profile.toObject() : { ...profile };
  if (plain.user?.password) delete plain.user.password;
  plain.computedScore = calculateCombinedScore(plain);
  return plain;
}

function weekKey(date) {
  const d = new Date(date);
  const start = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d - start) / 86400000 + start.getDay() + 1) / 7);
  return { key: `${d.getFullYear()}-${String(week).padStart(2, '0')}`, label: `W${week}` };
}

function lastNDaysActivity(activityLogs = [], days = 30) {
  const byDay = new Map(
    activityLogs.map((entry) => [new Date(entry.date).toISOString().slice(0, 10), Number(entry.count) || 0])
  );
  return Array.from({ length: days }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1 - index));
    const key = date.toISOString().slice(0, 10);
    return { label: key.slice(5), date: key, count: byDay.get(key) || 0 };
  });
}

function cumulativeSolved(profile) {
  if (!profile) return [];
  let totalBeforeWindow = Math.max(0, (profile.leetcode?.solved || 0) - (profile.activityLogs || []).slice(-30).reduce((sum, item) => sum + (item.count || 0), 0));
  return lastNDaysActivity(profile.activityLogs || [], 30).map((entry) => {
    totalBeforeWindow += entry.count;
    return { label: entry.label, value: totalBeforeWindow };
  });
}

function leetcodeRatingSeries(profile) {
  if (!profile) return [];
  return (profile.leetcode?.ratingHistory || [])
    .filter((entry) => entry.rating && entry.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-20)
    .map((entry) => ({
      label: new Date(entry.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      value: entry.rating,
      platform: 'LeetCode'
    }));
}

function codeforcesRatingSeries(profile) {
  if (!profile) return [];
  return (profile.codeforces?.ratingHistory || [])
    .filter((entry) => entry.rating && entry.date)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-20)
    .map((entry) => ({
      label: new Date(entry.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      value: entry.rating,
      platform: 'Codeforces'
    }));
}

function codeforcesSolvedSeries(profile) {
  if (!profile) return [];
  const submissions = (profile.codeforces?.recentSubmissions || [])
    .filter(s => s.verdict === 'OK')
    .map(s => ({ date: new Date(s.creationTimeSeconds * 1000).toISOString().slice(0, 10) }));
  
  const byDay = new Map();
  submissions.forEach(s => {
    byDay.set(s.date, (byDay.get(s.date) || 0) + 1);
  });

  let total = Math.max(0, (profile.codeforces?.solved || 0) - submissions.length);
  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date();
    date.setHours(0,0,0,0);
    date.setDate(date.getDate() - (29 - index));
    const key = date.toISOString().slice(0, 10);
    total += (byDay.get(key) || 0);
    return { label: key.slice(5), value: total };
  });
}

function skillSeries(profile) {
  if (!profile) return [];
  const skills = profile.leetcode?.skills || [];
  if (skills.length) {
    const max = Math.max(...skills.map((skill) => skill.problemsSolved || 0), 1);
    return skills.slice(0, 6).map((skill) => ({
      tag: skill.tagName,
      value: Math.round(((skill.problemsSolved || 0) / max) * 100)
    }));
  }
  return (profile.skillTags || []).slice(0, 6).map((tag) => ({ tag, value: 0 }));
}

function weeklyTrend(profiles) {
  const weeks = new Map();
  profiles.forEach((profile) => {
    (profile.activityLogs || []).forEach((entry) => {
      const { key, label } = weekKey(entry.date);
      weeks.set(key, {
        week: label,
        sortKey: key,
        solved: (weeks.get(key)?.solved || 0) + (entry.count || 0),
        rating: 0,
        ratingSamples: 0
      });
    });
    (profile.codeforces?.ratingHistory || []).forEach((entry) => {
      const { key, label } = weekKey(entry.date);
      const item = weeks.get(key) || { week: label, sortKey: key, solved: 0, rating: 0, ratingSamples: 0 };
      item.rating += entry.rating || 0;
      item.ratingSamples += entry.rating ? 1 : 0;
      weeks.set(key, item);
    });
  });
  return [...weeks.values()]
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .slice(-8)
    .map((item) => ({
      week: item.week,
      solved: item.solved,
      rating: item.ratingSamples ? Math.round(item.rating / item.ratingSamples) : 0
    }));
}

exports.enrichScores = (profiles) =>
  profiles
    .map(sanitize)
    .sort((a, b) => b.computedScore - a.computedScore)
    .map((profile, index) => ({ ...profile, globalRank: index + 1 }));

exports.dashboardMetrics = async () => {
  const profiles = await StudentProfile.find().populate('user').lean();
  const active = profiles.filter((p) => p.user?.isActive !== false);
  const avg = (arr, pick) => (arr.length ? Math.round(arr.reduce((sum, item) => sum + pick(item), 0) / arr.length) : 0);
  const campusMap = profiles.reduce((acc, p) => {
    acc[p.campus] = acc[p.campus] || { campus: p.campus, students: 0, solved: 0, rating: 0 };
    acc[p.campus].students += 1;
    acc[p.campus].solved += p.leetcode?.solved || 0;
    acc[p.campus].rating += p.codeforces?.rating || 0;
    return acc;
  }, {});
  const campusAnalytics = Object.values(campusMap).map((c) => ({
    ...c,
    avgSolved: Math.round(c.solved / c.students),
    avgRating: Math.round(c.rating / c.students)
  }));
  const topCampus = campusAnalytics.sort((a, b) => b.avgSolved - a.avgSolved)[0]?.campus || 'N/A';

  const branchMap = profiles.reduce((acc, p) => {
    acc[p.branch] = acc[p.branch] || { branch: p.branch, students: 0, solved: 0, rating: 0 };
    acc[p.branch].students += 1;
    acc[p.branch].solved += p.leetcode?.solved || 0;
    acc[p.branch].rating += p.codeforces?.rating || 0;
    return acc;
  }, {});
  const branchAnalytics = Object.values(branchMap).map((b) => ({
    ...b,
    avgSolved: Math.round(b.solved / b.students),
    avgRating: Math.round(b.rating / b.students)
  }));
  const ranked = exports.enrichScores(profiles);
  const trend = weeklyTrend(profiles);
  return {
    totalStudents: profiles.length,
    averageLeetCodeSolved: avg(profiles, (p) => p.leetcode?.solved || 0),
    averageCodeforcesRating: avg(profiles, (p) => p.codeforces?.rating || 0),
    activeStudents: active.length,
    weeklyGrowth: trend.length > 1 && trend[trend.length - 2].solved ? Math.round(((trend[trend.length - 1].solved - trend[trend.length - 2].solved) / trend[trend.length - 2].solved) * 100) : 0,
    branchAnalytics,
    campusAnalytics,
    topCampus,
    topPerformers: ranked.slice(0, 5),
    mostImproved: ranked
      .map((p) => {
        const history = p.codeforces?.ratingHistory || [];
        const improvement = history.length > 1 ? history[history.length - 1].rating - history[0].rating : 0;
        return { ...p, improvement };
      })
      .sort((a, b) => b.improvement - a.improvement)
      .slice(0, 5),
    trend,
    heatmap: lastNDaysActivity(profiles.flatMap(p => p.activityLogs || []), 84),
    fallbackCount: profiles.filter((p) => p.syncStatus?.leetcode?.source === 'fallback' || p.syncStatus?.codeforces?.source === 'fallback').length
  };
};

exports.studentAnalytics = (profile) => {
  if (!profile) {
    return {
      leetcodeSolvedSeries: [],
      codeforcesSolvedSeries: [],
      leetcodeRatingSeries: [],
      codeforcesRatingSeries: [],
      skills: [],
      activity: [],
      heatmap: lastNDaysActivity([], 84),
      weeklySolved: 0,
      usingFallback: false
    };
  }
  const activity = profile.activityLogs || [];
  return {
    leetcodeSolvedSeries: cumulativeSolved(profile),
    codeforcesSolvedSeries: codeforcesSolvedSeries(profile),
    leetcodeRatingSeries: leetcodeRatingSeries(profile),
    codeforcesRatingSeries: codeforcesRatingSeries(profile),
    skills: skillSeries(profile),
    activity,
    heatmap: lastNDaysActivity(activity, 84),
    weeklySolved: activity.slice(-7).reduce((sum, a) => sum + (a.count || 0), 0),
    usingFallback:
      profile.syncStatus?.leetcode?.source === 'fallback' ||
      profile.syncStatus?.codeforces?.source === 'fallback'
  };
};

exports.contestTrend = (profiles) => {
  const monthMap = new Map();
  profiles.forEach((profile) => {
    (profile.contestHistory || []).forEach((contest) => {
      const date = new Date(contest.date);
      if (Number.isNaN(date.getTime())) return;
      const key = date.toLocaleDateString('en', { month: 'short', year: '2-digit' });
      monthMap.set(key, (monthMap.get(key) || 0) + 1);
    });
  });
  return [...monthMap.entries()].slice(-8).map(([label, value]) => ({ label, value }));
};
