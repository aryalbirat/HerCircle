/**
 * Extract string ID from an ObjectId, populated document, or string.
 */
function extractId(value) {
  if (!value) return null;
  if (typeof value === "object" && value._id !== undefined) {
    return String(value._id);
  }
  return String(value);
}

/**
 * Safely compare two MongoDB ObjectIds / populated refs / strings.
 */
function idsEqual(a, b) {
  const idA = extractId(a);
  const idB = extractId(b);
  return Boolean(idA && idB && idA === idB);
}

/**
 * Sanitize a Post document for public/authenticated API responses.
 * Strictly omits authorId and raw upvotes array.
 * Optional non-PII computed metadata can be attached via extras.
 */
function sanitizePost(post, currentUser, extras = {}) {
  const recommendedExperts = Array.isArray(post.recommendedExperts)
    ? post.recommendedExperts
        .filter((entry) => entry && entry.expert)
        .map((entry) => {
          const exp = entry.expert;
          const score = typeof entry.score === "number" ? entry.score : 0;

          if (typeof exp === "object" && (exp.name !== undefined || exp.specialty !== undefined)) {
            return {
              _id: extractId(exp),
              name: exp.name || "",
              specialty: exp.specialty || "",
              qualifications: exp.qualifications || "",
              expertiseTags: Array.isArray(exp.expertiseTags) ? exp.expertiseTags : [],
              bio: exp.bio || "",
              score
            };
          }

          return {
            _id: extractId(exp),
            score
          };
        })
    : [];

  const result = {
    _id: extractId(post._id),
    title: post.title,
    content: post.content,
    category: post.category || "General Wellness",
    categorySlug: post.categorySlug || "general-wellness",
    upvoteCount: typeof post.upvoteCount === "number" ? post.upvoteCount : 0,
    commentCount: typeof post.commentCount === "number" ? post.commentCount : 0,
    hasExpertReply: Boolean(post.hasExpertReply),
    needsExpertAttention: Boolean(post.needsExpertAttention),
    attentionRequestedAt: post.attentionRequestedAt || null,
    recommendedExperts,
    authorDisplay: "Anonymous",
    isOwner: Boolean(currentUser && idsEqual(post.authorId, currentUser._id)),
    hasUpvoted: Boolean(
      currentUser &&
        Array.isArray(post.upvotes) &&
        post.upvotes.some((id) => idsEqual(id, currentUser._id))
    ),
    createdAt: post.createdAt,
    updatedAt: post.updatedAt
  };

  if (extras && typeof extras === "object") {
    if (extras.trendingScore !== undefined) {
      result.trendingScore = extras.trendingScore;
    }
    if (extras.isRecommendedForMe !== undefined) {
      result.isRecommendedForMe = Boolean(extras.isRecommendedForMe);
    }
    if (extras.matchScore !== undefined) {
      result.matchScore = extras.matchScore;
    }
  }

  return result;
}

/**
 * Sanitize a Comment document for public/authenticated API responses.
 * Strictly omits authorId and authorRole; reveals expert name/specialty only for expert comments.
 */
function sanitizeComment(comment, currentUser) {
  const isExpert = Boolean(comment.isExpertComment);

  return {
    _id: extractId(comment._id),
    postId: extractId(comment.postId),
    content: comment.content,
    authorDisplay: isExpert ? comment.expertName || "Verified Expert" : "Anonymous",
    isExpertComment: isExpert,
    expertSpecialty: isExpert ? comment.expertSpecialty || "" : "",
    isOwner: Boolean(currentUser && idsEqual(comment.authorId, currentUser._id)),
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt
  };
}

module.exports = {
  idsEqual,
  sanitizePost,
  sanitizeComment
};
