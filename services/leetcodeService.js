const axios = require('axios');
const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 60 * 60 * 6, checkperiod: 600 });
const GRAPHQL_URL = 'https://leetcode.com/graphql';
const USERNAME_RE = /^[A-Za-z0-9_-]{1,30}$/;

const USER_QUERY = `
  query userProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        realName
        userAvatar
        ranking
        reputation
        skillTags
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
        }
      }
      submissionCalendar
      badges {
        id
        displayName
        icon
      }
      tagProblemCounts {
        advanced { tagName problemsSolved }
        intermediate { tagName problemsSolved }
        fundamental { tagName problemsSolved }
      }
    }
    userContestRanking(username: $username) {
      attendedContestsCount
      rating
      globalRanking
      topPercentage
    }
    userContestRankingHistory(username: $username) {
      attended
      rating
      ranking
      problemsSolved
      totalProblems
      finishTimeInSeconds
      contest {
        title
        startTime
      }
    }
    recentSubmissionList(username: $username, limit: 20) {
      title
      titleSlug
      timestamp
      statusDisplay
      lang
    }
  }
`;

function cleanUsername(username) {
  return String(username || '').trim();
}

function assertUsername(username) {
  const cleaned = cleanUsername(username);
  if (!cleaned) throw new Error('LeetCode username is required.');
  if (!USERNAME_RE.test(cleaned)) throw new Error('LeetCode username has an invalid format.');
  return cleaned;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function retryRequest(fn, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const retryable = !error.response || [403, 408, 429, 500, 502, 503, 504].includes(error.response.status);
      if (!retryable || i === attempts - 1) break;
      await sleep(650 * (i + 1));
    }
  }
  throw lastError;
}

function calendarToActivity(calendar = {}) {
  return Object.entries(calendar)
    .map(([timestamp, count]) => ({
      date: new Date(Number(timestamp) * 1000),
      count: Number(count) || 0,
      platform: 'LeetCode'
    }))
    .sort((a, b) => a.date - b.date);
}

function calculateStreak(calendar = {}) {
  const byDay = new Map(
    Object.entries(calendar).map(([timestamp, count]) => [
      new Date(Number(timestamp) * 1000).toISOString().slice(0, 10),
      Number(count) || 0
    ])
  );
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let i = 0; i < 730; i += 1) {
    const key = cursor.toISOString().slice(0, 10);
    if ((byDay.get(key) || 0) <= 0) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function normalize(data, username, source = 'live') {
  const matched = data?.matchedUser;
  if (!matched) throw new Error(`LeetCode user "${username}" was not found.`);
  const counts = Object.fromEntries((matched.submitStatsGlobal?.acSubmissionNum || []).map((x) => [x.difficulty, x.count]));
  const calendar = JSON.parse(matched.submissionCalendar || '{}');
  const contest = data.userContestRanking || {};
  const ratingHistory = (data.userContestRankingHistory || [])
    .filter((entry) => entry.attended)
    .map((entry) => ({
      platform: 'LeetCode',
      name: entry.contest?.title || 'LeetCode Contest',
      rank: entry.ranking || 0,
      rating: Math.round(entry.rating || 0),
      ratingChange: 0,
      problemsSolved: entry.problemsSolved || 0,
      totalProblems: entry.totalProblems || 0,
      date: new Date((entry.contest?.startTime || entry.finishTimeInSeconds || 0) * 1000)
    }))
    .filter((entry) => !Number.isNaN(entry.date.getTime()));
  for (let i = 1; i < ratingHistory.length; i += 1) {
    ratingHistory[i].ratingChange = ratingHistory[i].rating - ratingHistory[i - 1].rating;
  }
  const skills = [
    ...(matched.tagProblemCounts?.fundamental || []),
    ...(matched.tagProblemCounts?.intermediate || []),
    ...(matched.tagProblemCounts?.advanced || [])
  ]
    .sort((a, b) => b.problemsSolved - a.problemsSolved)
    .slice(0, 12);

  return {
    ok: true,
    source,
    message: source === 'live' ? 'LeetCode data synced live.' : 'Using cached/fallback data.',
    username: matched.username || username,
    profile: matched.profile || {},
    stats: {
      solved: counts.All || 0,
      easy: counts.Easy || 0,
      medium: counts.Medium || 0,
      hard: counts.Hard || 0,
      contestRating: Math.round(contest.rating || 0),
      ranking: matched.profile?.ranking || contest.globalRanking || 0,
      contributionPoints: 0,
      reputation: matched.profile?.reputation || 0,
      topPercentage: contest.topPercentage || 0,
      attendedContests: contest.attendedContestsCount || ratingHistory.length,
      submissionCalendar: calendar,
      recentSubmissions: (data.recentSubmissionList || []).map((item) => ({
        title: item.title,
        titleSlug: item.titleSlug,
        statusDisplay: item.statusDisplay,
        lang: item.lang,
        timestamp: Number(item.timestamp || 0),
        date: new Date(Number(item.timestamp || 0) * 1000)
      })),
      badges: matched.badges || [],
      skills,
      ratingHistory
    },
    activityLogs: calendarToActivity(calendar),
    streak: calculateStreak(calendar),
    fetchedAt: new Date()
  };
}

function cachedFallback(username, cachedProfile, message) {
  const hasTrustedCache = Boolean(cachedProfile?.syncStatus?.leetcode?.source && cachedProfile.syncStatus.leetcode.source !== 'none');
  if (hasTrustedCache) {
    return {
      ok: false,
      source: 'fallback',
      message: `${message} Using cached/fallback data.`,
      username,
      stats: cachedProfile.leetcode,
      activityLogs: cachedProfile.activityLogs || [],
      streak: cachedProfile.streak || 0,
      fetchedAt: cachedProfile.lastSyncedAt || new Date()
    };
  }
  return {
    ok: false,
    source: 'fallback',
    message: `${message} No previous LeetCode cache exists.`,
    username,
    stats: {
      solved: 0,
      easy: 0,
      medium: 0,
      hard: 0,
      contestRating: 0,
      ranking: 0,
      contributionPoints: 0,
      reputation: 0,
      topPercentage: 0,
      attendedContests: 0,
      submissionCalendar: {},
      recentSubmissions: [],
      badges: [],
      skills: [],
      ratingHistory: []
    },
    activityLogs: [],
    streak: 0,
    fetchedAt: new Date()
  };
}

exports.validateLeetCodeUsername = async (username) => {
  const cleaned = assertUsername(username);
  const result = await exports.fetchLeetCodeStats(cleaned, { force: true });
  return { valid: result.ok, message: result.message, stats: result.stats };
};

exports.fetchLeetCodeStats = async (username, options = {}) => {
  let cleaned;
  try {
    cleaned = assertUsername(username);
  } catch (error) {
    return cachedFallback(cleanUsername(username), options.cachedProfile, error.message);
  }

  const key = `leetcode:${cleaned.toLowerCase()}`;
  if (!options.force) {
    const cached = cache.get(key);
    if (cached) return { ...cached, source: 'cache', message: 'Using cached/fallback data.' };
  }

  try {
    const { data } = await retryRequest(() =>
      axios.post(
        GRAPHQL_URL,
        { query: USER_QUERY, variables: { username: cleaned } },
        {
          timeout: 9000,
          headers: {
            'Content-Type': 'application/json',
            Referer: `https://leetcode.com/${encodeURIComponent(cleaned)}/`,
            'User-Agent': 'MiraiCodeTrack/1.0'
          }
        }
      )
    );
    if (data.errors?.length) throw new Error(data.errors.map((e) => e.message).join('; '));
    const normalized = normalize(data.data, cleaned);
    cache.set(key, normalized);
    return normalized;
  } catch (error) {
    const cached = cache.get(key);
    if (cached) return { ...cached, ok: false, source: 'fallback', message: `${error.message} Using cached/fallback data.` };
    return cachedFallback(cleaned, options.cachedProfile, error.message || 'LeetCode API failed.');
  }
};

exports.calendarToActivity = calendarToActivity;
exports.calculateStreak = calculateStreak;
