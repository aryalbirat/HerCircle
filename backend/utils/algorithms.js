/**
 * Local HerCircle Algorithms (Zero External AI APIs):
 * 1. Keyword-Based Post Classification
 * 2. Cosine Similarity Expert Recommendation
 * 3. Time-Decay Popularity Ranking
 */

const STOPWORDS = new Set([
  "a", "an", "the", "is", "am", "are", "was", "were", "be", "been", "being",
  "and", "or", "but", "if", "in", "on", "at", "to", "for", "of", "with",
  "by", "from", "as", "into", "about", "like", "through", "after", "over",
  "between", "out", "against", "during", "without", "before", "under",
  "around", "among", "this", "that", "these", "those", "it", "its", "they",
  "them", "their", "we", "us", "our", "you", "your", "he", "him", "his",
  "she", "her", "my", "me", "have", "has", "had", "do", "does", "did",
  "will", "would", "shall", "should", "can", "could", "may", "might",
  "must", "not", "no", "nor", "so", "too", "very", "just", "than", "then",
  "there", "here", "when", "where", "why", "how", "all", "any", "both",
  "each", "few", "more", "most", "other", "some", "such", "only", "own",
  "same", "also", "i"
]);

/**
 * Normalize free text: lowercase, strip non-alphanumeric characters to spaces,
 * collapse repeated whitespace, and trim.
 */
function normalizeText(text) {
  if (!text) return "";
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Tokenize text into meaningful lowercase words (>1 char, non-stopword).
 */
function tokenize(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  return normalized
    .split(" ")
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

/**
 * Escape special regex characters for safe dynamic RegExp construction.
 */
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Algorithm 1: Keyword-Based Classification.
 * Matches category keywords (plus category name) against normalized title and content.
 * Title matches receive 2x weight (+2) vs content matches (+1).
 */
function classifyPost(title, content, categories = []) {
  const fallback = {
    category: "General Wellness",
    categorySlug: "general-wellness",
    matchedKeywords: [],
    score: 0
  };

  if (!Array.isArray(categories) || categories.length === 0) {
    return fallback;
  }

  const normTitle = normalizeText(title);
  const normContent = normalizeText(content);

  let best = null;

  for (const cat of categories) {
    if (!cat || !cat.name) continue;

    const keywordSet = new Set();
    const rawKeywords = Array.isArray(cat.keywords) ? cat.keywords : [];
    for (const kw of [...rawKeywords, cat.name]) {
      const normalizedKw = normalizeText(kw);
      if (normalizedKw) {
        keywordSet.add(normalizedKw);
      }
    }

    let score = 0;
    const matchedKeywords = [];

    for (const kw of keywordSet) {
      const pattern = kw.includes(" ")
        ? new RegExp(`\\b${escapeRegex(kw)}\\b`, "i")
        : new RegExp(`\\b${escapeRegex(kw)}(?:s|es)?\\b`, "i");

      const inTitle = normTitle ? pattern.test(normTitle) : false;
      const inContent = normContent ? pattern.test(normContent) : false;

      if (inTitle) score += 2;
      if (inContent) score += 1;
      if (inTitle || inContent) matchedKeywords.push(kw);
    }

    const candidate = {
      category: cat.name,
      categorySlug: cat.slug || normalizeText(cat.name).replace(/\s+/g, "-"),
      matchedKeywords,
      score
    };

    if (
      !best ||
      candidate.score > best.score ||
      (candidate.score === best.score &&
        candidate.matchedKeywords.length > best.matchedKeywords.length) ||
      (candidate.score === best.score &&
        candidate.matchedKeywords.length === best.matchedKeywords.length &&
        candidate.category.localeCompare(best.category) < 0)
    ) {
      best = candidate;
    }
  }

  if (!best || best.score === 0) {
    return fallback;
  }

  return best;
}

/**
 * Add weighted tokens from text into a Map<string, number> term-frequency vector.
 */
function addTokensToVector(vectorMap, text, weight) {
  const tokens = tokenize(text);
  for (const token of tokens) {
    vectorMap.set(token, (vectorMap.get(token) || 0) + weight);
  }
}

/**
 * Compute cosine similarity between two Map<string, number> vectors.
 * Returns 0 safely if either vector has zero magnitude.
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA.size || !vecB.size) return 0;

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [term, valA] of vecA.entries()) {
    magA += valA * valA;
    if (vecB.has(term)) {
      dot += valA * vecB.get(term);
    }
  }

  for (const valB of vecB.values()) {
    magB += valB * valB;
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Algorithm 2: Cosine Similarity Expert Recommendation.
 * Ranks approved experts by cosine similarity between weighted post and expert term vectors.
 */
function recommendExperts(postInput = {}, approvedExperts = [], topN = 3) {
  if (!Array.isArray(approvedExperts) || approvedExperts.length === 0) {
    return [];
  }

  const postVec = new Map();
  addTokensToVector(postVec, postInput.title || "", 2);
  addTokensToVector(postVec, postInput.category || "", 2);
  addTokensToVector(postVec, postInput.content || "", 1);

  if (postVec.size === 0) {
    return [];
  }

  const scored = [];

  for (const expert of approvedExperts) {
    if (!expert || !expert._id) continue;

    const expertVec = new Map();
    addTokensToVector(expertVec, expert.specialty || "", 3);
    addTokensToVector(
      expertVec,
      Array.isArray(expert.expertiseTags) ? expert.expertiseTags.join(" ") : "",
      3
    );
    addTokensToVector(expertVec, expert.bio || "", 1);
    addTokensToVector(expertVec, expert.qualifications || "", 1);

    const rawScore = cosineSimilarity(postVec, expertVec);
    const score = Math.round(rawScore * 10000) / 10000;

    if (score > 0) {
      scored.push({
        expert: expert._id,
        score
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return String(a.expert).localeCompare(String(b.expert));
  });

  return scored.slice(0, topN);
}

/**
 * Algorithm 3: Time-Decay Popularity Score.
 * trendingScore = (upvoteCount + 2 * commentCount + 1) / (hoursSinceCreated + 2)^1.5
 */
function computeTrendingScore(post, now = new Date()) {
  const nowMs = new Date(now).getTime();
  const createdMs = new Date(post.createdAt || now).getTime();
  const hoursSinceCreated = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));

  const upvotes = typeof post.upvoteCount === "number" ? post.upvoteCount : 0;
  const comments = typeof post.commentCount === "number" ? post.commentCount : 0;

  const numerator = upvotes + 2 * comments + 1;
  const denominator = Math.pow(hoursSinceCreated + 2, 1.5);
  return Math.round((numerator / denominator) * 10000) / 10000;
}

/**
 * Rank posts descending by time-decay trendingScore (tie-break by createdAt descending).
 */
function rankTrendingPosts(posts = [], now = new Date()) {
  if (!Array.isArray(posts)) return [];

  const withScores = posts.map((post) => {
    const trendingScore = computeTrendingScore(post, now);
    if (typeof post.toObject === "function") {
      post.trendingScore = trendingScore;
      return post;
    }
    return { ...post, trendingScore };
  });

  withScores.sort((a, b) => {
    if (b.trendingScore !== a.trendingScore) {
      return b.trendingScore - a.trendingScore;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return withScores;
}

module.exports = {
  STOPWORDS,
  normalizeText,
  tokenize,
  escapeRegex,
  classifyPost,
  recommendExperts,
  computeTrendingScore,
  rankTrendingPosts
};
