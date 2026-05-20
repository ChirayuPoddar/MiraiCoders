const axios = require('axios');
const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 60 * 60 * 6, checkperiod: 600 });
const BASE_URL = 'https://codeforces.com/api';
const HANDLE_RE = /^[A-Za-z0-9_.-]{1,24}$/;
let nextAllowedRequestAt = 0;

function cleanHandle(handle) {
  return String(handle || '').trim();
}

function assertHandle(handle) {
  const cleaned = cleanHandle(handle);
  if (!cleaned) throw new Error('Codeforces handle is required.');
  if (!HANDLE_RE.test(cleaned)) throw new Error('Codeforces handle has an invalid format.');
  return cleaned;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function throttledGet(method, params = {}) {
  const wait = Math.max(0, nextAllowedRequestAt - Date.now());
  if (wait) await sleep(wait);
  nextAllowedRequestAt = Date.now() + 2100;
  const { data } = await axios.get(`${BASE_URL}/${method}`, { params, timeout: 9000 });
  if (data.status !== 'OK') throw new Error(data.comment || `Codeforces ${method} failed.`);
  return data.result;
}

async function retryRequest(fn, attempts = 3) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const retryable = !error.response || [408, 429, 500, 502, 503, 504].includes(error.response.status);
      if (!retryable || i === attempts - 1) break;
      await sleep(1200 * (i + 1));
    }
  }
  throw lastError;
}

function normalizeSubmissions(submissions = []) {
  const accepted = new Map();
  submissions.forEach((submission) => {
    if (submission.verdict !== 'OK' || !submission.problem) return;
    const key = `${submission.problem.contestId || 'gym'}-${submission.problem.index}-${submission.problem.name}`;
    accepted.set(key, submission.problem);
  });
  const recentSubmissions = submissions.slice(0, 25).map((submission) => ({
    id: submission.id,
    verdict: submission.verdict,
    language: submission.programmingLanguage,
    problemName: submission.problem?.name,
    contestId: submission.problem?.contestId,
    index: submission.problem?.index,
    creationTimeSeconds: submission.creationTimeSeconds,
    date: new Date(submission.creationTimeSeconds * 1000)
  }));
  return {
    solved: accepted.size,
    recentSubmissions,
    submissionStats: {
      accepted: submissions.filter((s) => s.verdict === 'OK').length,
      attempted: submissions.length
    }
  };
}

function normalize(info, ratings, submissions, handle, source = 'live') {
  const user = info?.[0];
  if (!user) throw new Error(`Codeforces user "${handle}" was not found.`);
  const history = (ratings || []).map((entry) => ({
    platform: 'Codeforces',
    name: entry.contestName,
    rank: entry.rank,
    rating: entry.newRating,
    ratingChange: entry.newRating - entry.oldRating,
    date: new Date(entry.ratingUpdateTimeSeconds * 1000)
  }));
  const submissionData = normalizeSubmissions(submissions);
  return {
    ok: true,
    source,
    message: source === 'live' ? 'Codeforces data synced live.' : 'Using cached/fallback data.',
    handle: user.handle || handle,
    stats: {
      rating: user.rating || 0,
      maxRating: user.maxRating || user.rating || 0,
      rank: user.rank || 'unrated',
      maxRank: user.maxRank || user.rank || 'unrated',
      contests: history.length,
      solved: submissionData.solved,
      ratingHistory: history,
      recentSubmissions: submissionData.recentSubmissions,
      submissionStats: submissionData.submissionStats
    },
    history,
    fetchedAt: new Date()
  };
}

function cachedFallback(handle, cachedProfile, message) {
  const hasTrustedCache = Boolean(cachedProfile?.syncStatus?.codeforces?.source && cachedProfile.syncStatus.codeforces.source !== 'none');
  if (hasTrustedCache) {
    return {
      ok: false,
      source: 'fallback',
      message: `${message} Using cached/fallback data.`,
      handle,
      stats: cachedProfile.codeforces,
      history: cachedProfile.codeforces?.ratingHistory || cachedProfile.contestHistory?.filter((c) => c.platform === 'Codeforces') || [],
      fetchedAt: cachedProfile.lastSyncedAt || new Date()
    };
  }
  return {
    ok: false,
    source: 'fallback',
    message: `${message} No previous Codeforces cache exists.`,
    handle,
    stats: {
      rating: 0,
      maxRating: 0,
      rank: 'unrated',
      maxRank: 'unrated',
      contests: 0,
      solved: 0,
      ratingHistory: [],
      recentSubmissions: [],
      submissionStats: { accepted: 0, attempted: 0 }
    },
    history: [],
    fetchedAt: new Date()
  };
}

exports.validateCodeforcesHandle = async (handle) => {
  const cleaned = assertHandle(handle);
  const result = await exports.fetchCodeforcesStats(cleaned, { force: true });
  return { valid: result.ok, message: result.message, stats: result.stats };
};

exports.fetchCodeforcesStats = async (handle, options = {}) => {
  let cleaned;
  try {
    cleaned = assertHandle(handle);
  } catch (error) {
    return cachedFallback(cleanHandle(handle), options.cachedProfile, error.message);
  }

  const key = `codeforces:${cleaned.toLowerCase()}`;
  if (!options.force) {
    const cached = cache.get(key);
    if (cached) return { ...cached, source: 'cache', message: 'Using cached/fallback data.' };
  }

  try {
    const info = await retryRequest(() => throttledGet('user.info', { handles: cleaned }));
    const ratings = await retryRequest(() => throttledGet('user.rating', { handle: cleaned }));
    const submissions = await retryRequest(() => throttledGet('user.status', { handle: cleaned, from: 1, count: 10000 }));
    const normalized = normalize(info, ratings, submissions, cleaned);
    cache.set(key, normalized);
    return normalized;
  } catch (error) {
    const cached = cache.get(key);
    if (cached) return { ...cached, ok: false, source: 'fallback', message: `${error.message} Using cached/fallback data.` };
    return cachedFallback(cleaned, options.cachedProfile, error.message || 'Codeforces API failed.');
  }
};

exports.fetchUpcomingContests = async () => {
  const key = 'codeforces:upcoming-contests';
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const contests = await retryRequest(() => throttledGet('contest.list'));
    const upcoming = contests
      .filter((contest) => contest.phase === 'BEFORE')
      .slice(0, 8)
      .map((contest) => ({
        name: contest.name,
        platform: 'Codeforces',
        startTime: new Date(contest.startTimeSeconds * 1000),
        durationSeconds: contest.durationSeconds
      }));
    cache.set(key, upcoming, 60 * 30);
    return upcoming;
  } catch (error) {
    return [];
  }
};
