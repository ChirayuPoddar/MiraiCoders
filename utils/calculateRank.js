exports.calculateCombinedScore = (profile) =>
  Math.round(
    (profile.leetcode?.solved || 0) * 2 +
      (profile.codeforces?.rating || 0) * 1.5 +
      (profile.codeforces?.contests || profile.contestHistory?.length || 0) * 25 +
      (profile.streak || 0) * 10
  );

exports.rankProfiles = (profiles) =>
  profiles
    .map((profile) => ({ ...profile, combinedScore: exports.calculateCombinedScore(profile) }))
    .sort((a, b) => b.combinedScore - a.combinedScore)
    .map((profile, index) => ({ ...profile, rank: index + 1 }));
