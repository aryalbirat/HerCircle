const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const User = require("../models/User");
const Category = require("../models/Category");
const {
  protect,
  optionalAuth,
  authorize,
  requireApprovedExpert
} = require("../middleware/auth.middleware");
const { idsEqual, sanitizePost, sanitizeComment } = require("../utils/sanitize");
const { deletePostCascade, deleteCommentCascade } = require("../utils/moderation");
const {
  escapeRegex,
  classifyPost,
  recommendExperts,
  rankTrendingPosts
} = require("../utils/algorithms");

const router = express.Router();

const EXPERT_PUBLIC_SELECT = "_id name specialty qualifications expertiseTags bio";
const EXPERT_ALGO_SELECT = "_id specialty expertiseTags bio qualifications";

/**
 * Run local classification (Algorithm 1) and expert recommendation (Algorithm 2)
 * against current categories and approved non-suspended experts.
 */
async function runPostAlgorithms(title, content) {
  const [categories, approvedExperts] = await Promise.all([
    Category.find().lean(),
    User.find({
      role: "expert",
      approvalStatus: "approved",
      isSuspended: false
    })
      .select(EXPERT_ALGO_SELECT)
      .lean()
  ]);

  const classification = classifyPost(title, content, categories);
  const recommendedExperts = recommendExperts(
    {
      title,
      content,
      category: classification.category
    },
    approvedExperts,
    3
  );

  return { classification, recommendedExperts };
}

// ================= STATIC /expert/... ROUTES FIRST =================

// GET /api/posts/expert/attention-requests
router.get(
  "/expert/attention-requests",
  protect,
  requireApprovedExpert,
  async (req, res) => {
    try {
      const filterMode = req.query.filter === "recommended" ? "recommended" : "all";

      const posts = await Post.find({ needsExpertAttention: true })
        .populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT);

      const enriched = posts.map((post) => {
        const matchEntry = Array.isArray(post.recommendedExperts)
          ? post.recommendedExperts.find((entry) => idsEqual(entry.expert, req.user._id))
          : null;

        const isRecommendedForMe = Boolean(matchEntry);
        const matchScore =
          matchEntry && typeof matchEntry.score === "number" ? matchEntry.score : 0;

        return sanitizePost(post, req.user, {
          isRecommendedForMe,
          matchScore
        });
      });

      let result = enriched;
      if (filterMode === "recommended") {
        result = enriched
          .filter((p) => p.isRecommendedForMe)
          .sort((a, b) => {
            if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
            return (
              new Date(b.attentionRequestedAt || b.createdAt).getTime() -
              new Date(a.attentionRequestedAt || a.createdAt).getTime()
            );
          });
      } else {
        result = enriched.sort((a, b) => {
          if (a.isRecommendedForMe !== b.isRecommendedForMe) {
            return a.isRecommendedForMe ? -1 : 1;
          }
          return (
            new Date(b.attentionRequestedAt || b.createdAt).getTime() -
            new Date(a.attentionRequestedAt || a.createdAt).getTime()
          );
        });
      }

      res.status(200).json({ posts: result });
    } catch (error) {
      console.error("EXPERT ATTENTION REQUESTS ERROR:", error);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// GET /api/posts/expert/contributions
router.get(
  "/expert/contributions",
  protect,
  requireApprovedExpert,
  async (req, res) => {
    try {
      const comments = await Comment.find({ authorId: req.user._id })
        .populate("postId", "_id title category categorySlug upvoteCount commentCount createdAt")
        .sort({ createdAt: -1 });

      const contributions = comments.map((comment) => {
        const parent = comment.postId;
        const safePost =
          parent && typeof parent === "object" && parent._id
            ? {
                _id: String(parent._id),
                title: parent.title,
                category: parent.category,
                categorySlug: parent.categorySlug,
                upvoteCount: parent.upvoteCount,
                commentCount: parent.commentCount,
                createdAt: parent.createdAt
              }
            : null;

        return {
          comment: sanitizeComment(comment, req.user),
          post: safePost
        };
      });

      res.status(200).json({ contributions });
    } catch (error) {
      console.error("EXPERT CONTRIBUTIONS ERROR:", error);
      res.status(500).json({ message: "Server error" });
    }
  }
);

// ================= PUBLIC & COMMUNITY ROUTES =================

// GET /api/posts
router.get("/", optionalAuth, async (req, res) => {
  try {
    const { sort = "trending", category, search } = req.query;
    const conditions = [];

    if (category && String(category).trim() && String(category).trim().toLowerCase() !== "all") {
      const cat = String(category).trim();
      conditions.push({
        $or: [
          { categorySlug: cat.toLowerCase() },
          { category: new RegExp("^" + escapeRegex(cat) + "$", "i") }
        ]
      });
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      conditions.push({
        $or: [{ title: regex }, { content: regex }, { category: regex }]
      });
    }

    const filter = conditions.length > 0 ? { $and: conditions } : {};

    if (sort === "latest") {
      const posts = await Post.find(filter)
        .populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT)
        .sort({ createdAt: -1 });

      return res.status(200).json({
        posts: posts.map((p) => sanitizePost(p, req.user))
      });
    }

    if (sort === "top") {
      const posts = await Post.find(filter)
        .populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT)
        .sort({ upvoteCount: -1, createdAt: -1 });

      return res.status(200).json({
        posts: posts.map((p) => sanitizePost(p, req.user))
      });
    }

    // Default and sort=trending use Algorithm 3 (Time-Decay Popularity Ranking)
    const posts = await Post.find(filter)
      .populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT);

    const ranked = rankTrendingPosts(posts);
    res.status(200).json({
      posts: ranked.map((p) =>
        sanitizePost(p, req.user, { trendingScore: p.trendingScore })
      )
    });
  } catch (error) {
    console.error("FETCH POSTS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/posts (user role only)
router.post("/", protect, authorize("user"), async (req, res) => {
  try {
    const { title, content, needsExpertAttention } = req.body;

    if (!title || !String(title).trim() || !content || !String(content).trim()) {
      return res.status(400).json({ message: "Title and content are required" });
    }

    const trimmedTitle = String(title).trim();
    if (trimmedTitle.length > 200) {
      return res.status(400).json({ message: "Title must be 200 characters or fewer" });
    }

    const trimmedContent = String(content).trim();
    const needsAttention = Boolean(needsExpertAttention);

    const { classification, recommendedExperts } = await runPostAlgorithms(
      trimmedTitle,
      trimmedContent
    );

    const post = new Post({
      authorId: req.user._id,
      title: trimmedTitle,
      content: trimmedContent,
      category: classification.category,
      categorySlug: classification.categorySlug,
      recommendedExperts,
      needsExpertAttention: needsAttention,
      attentionRequestedAt: needsAttention ? new Date() : null
    });

    await post.save();
    await post.populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT);

    res.status(201).json({
      post: sanitizePost(post, req.user),
      classification
    });
  } catch (error) {
    console.error("CREATE POST ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/posts/:id
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const post = await Post.findById(id).populate(
      "recommendedExperts.expert",
      EXPERT_PUBLIC_SELECT
    );

    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const comments = await Comment.find({ postId: id }).sort({
      isExpertComment: -1,
      createdAt: 1
    });

    res.status(200).json({
      post: sanitizePost(post, req.user),
      comments: comments.map((c) => sanitizeComment(c, req.user))
    });
  } catch (error) {
    console.error("FETCH POST DETAIL ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/posts/:id (owner only)
router.put("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (!post.authorId.equals(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own posts" });
    }

    const { title, content } = req.body;
    if (!title || !String(title).trim() || !content || !String(content).trim()) {
      return res.status(400).json({ message: "Title and content are required" });
    }

    const trimmedTitle = String(title).trim();
    if (trimmedTitle.length > 200) {
      return res.status(400).json({ message: "Title must be 200 characters or fewer" });
    }

    const trimmedContent = String(content).trim();
    const { classification, recommendedExperts } = await runPostAlgorithms(
      trimmedTitle,
      trimmedContent
    );

    post.title = trimmedTitle;
    post.content = trimmedContent;
    post.category = classification.category;
    post.categorySlug = classification.categorySlug;
    post.recommendedExperts = recommendedExperts;
    await post.save();
    await post.populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT);

    res.status(200).json({
      post: sanitizePost(post, req.user),
      classification
    });
  } catch (error) {
    console.error("UPDATE POST ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/posts/:id (owner or admin)
router.delete("/:id", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const isOwner = post.authorId.equals(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to delete this post" });
    }

    await deletePostCascade(post._id, req.user._id);
    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    console.error("DELETE POST ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/posts/:id/upvote
router.patch("/:id/upvote", protect, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const existingIdx = post.upvotes.findIndex((uid) => uid.equals(req.user._id));
    let hasUpvoted;

    if (existingIdx >= 0) {
      post.upvotes.splice(existingIdx, 1);
      hasUpvoted = false;
    } else {
      post.upvotes.push(req.user._id);
      hasUpvoted = true;
    }

    post.upvoteCount = post.upvotes.length;
    await post.save();

    res.status(200).json({
      upvoteCount: post.upvoteCount,
      hasUpvoted
    });
  } catch (error) {
    console.error("UPVOTE POST ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/posts/:id/request-expert (owner, user role)
router.patch("/:id/request-expert", protect, authorize("user"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    if (!post.authorId.equals(req.user._id)) {
      return res.status(403).json({
        message: "Only the post author can request expert attention"
      });
    }

    const nextState =
      typeof req.body?.needsExpertAttention === "boolean"
        ? req.body.needsExpertAttention
        : true;

    post.needsExpertAttention = nextState;
    post.attentionRequestedAt = nextState ? new Date() : null;

    if (nextState) {
      const approvedExperts = await User.find({
        role: "expert",
        approvalStatus: "approved",
        isSuspended: false
      })
        .select(EXPERT_ALGO_SELECT)
        .lean();

      post.recommendedExperts = recommendExperts(
        {
          title: post.title,
          content: post.content,
          category: post.category
        },
        approvedExperts,
        3
      );
    }

    await post.save();
    await post.populate("recommendedExperts.expert", EXPERT_PUBLIC_SELECT);

    res.status(200).json({
      post: sanitizePost(post, req.user)
    });
  } catch (error) {
    console.error("REQUEST EXPERT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= COMMENTS =================

// POST /api/posts/:id/comments
router.post("/:id/comments", protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    if (!content || !String(content).trim()) {
      return res.status(400).json({ message: "Comment content is required" });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    let isExpertComment = false;
    let expertName = "";
    let expertSpecialty = "";

    if (req.user.role === "expert") {
      if (req.user.approvalStatus !== "approved") {
        return res.status(403).json({
          message:
            req.user.approvalStatus === "pending"
              ? "Your expert account is pending admin approval"
              : "Your expert application is not approved to reply"
        });
      }
      isExpertComment = true;
      expertName = req.user.name;
      expertSpecialty = req.user.specialty || "";
      post.hasExpertReply = true;
    }

    const comment = new Comment({
      postId: post._id,
      authorId: req.user._id,
      authorRole: req.user.role,
      content: String(content).trim(),
      isExpertComment,
      expertName,
      expertSpecialty
    });

    await comment.save();

    post.commentCount += 1;
    await post.save();

    res.status(201).json({
      comment: sanitizeComment(comment, req.user)
    });
  } catch (error) {
    console.error("CREATE COMMENT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/posts/:postId/comments/:commentId (owner or admin)
router.delete("/:postId/comments/:commentId", protect, async (req, res) => {
  try {
    const { postId, commentId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(postId) ||
      !mongoose.Types.ObjectId.isValid(commentId)
    ) {
      return res.status(400).json({ message: "Invalid post or comment ID" });
    }

    const comment = await Comment.findOne({ _id: commentId, postId });
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const isOwner = comment.authorId.equals(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        message: "You do not have permission to delete this comment"
      });
    }

    await deleteCommentCascade(comment, req.user._id);
    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error("DELETE COMMENT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
