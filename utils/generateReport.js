const { csvEscape } = require('./formatData');

exports.buildSummaryReport = (profiles) => {
  const rows = profiles.map((profile) => ({
    name: profile.user?.name || 'Student',
    usn: profile.usn,
    branch: profile.branch,
    campus: profile.campus,
    year: profile.year,
    leetcodeSolved: profile.leetcode.solved,
    codeforcesRating: profile.codeforces.rating,
    contests: profile.codeforces?.contests || profile.contestHistory?.length || 0,
    streak: profile.streak,
    score: profile.combinedScore || profile.computedScore || 0,
    lastSyncedAt: profile.lastSyncedAt,
    leetcodeSource: profile.syncStatus?.leetcode?.source || 'none',
    codeforcesSource: profile.syncStatus?.codeforces?.source || 'none'
  }));
  return {
    title: 'Mirai CodeTrack Performance Report',
    summary: `${rows.length} students tracked across ${new Set(rows.map((r) => r.branch)).size} branches.`,
    rows
  };
};

exports.toCsv = (rows) => {
  const headers = ['Name', 'USN', 'Branch', 'Campus', 'Year', 'LeetCode Solved', 'Codeforces Rating', 'Contests', 'Streak', 'Score', 'Last Synced', 'LeetCode Source', 'Codeforces Source'];
  const body = rows.map((r) =>
    [r.name, r.usn, r.branch, r.campus, r.year, r.leetcodeSolved, r.codeforcesRating, r.contests, r.streak, r.score, r.lastSyncedAt, r.leetcodeSource, r.codeforcesSource].map(csvEscape).join(',')
  );
  return [headers.join(','), ...body].join('\n');
};
