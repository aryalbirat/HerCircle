const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Resource = require("../models/Resource");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Report = require("../models/Report");
const Category = require("../models/Category");
const { protect, authorize } = require("../middleware/auth.middleware");
const { deletePostCascade, deleteCommentCascade } = require("../utils/moderation");

const router = express.Router();

// Protect all admin routes
router.use(protect, authorize("admin"));

// GET /api/admin/stats
router.get("/stats", async (_req, res) => {
  try {
    const [
      totalUsers,
      approvedExperts,
      pendingExperts,
      rejectedExperts,
      resources,
      totalPosts,
      totalComments,
      openReports,
      categories
    ] = await Promise.all([
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "expert", approvalStatus: "approved" }),
      User.countDocuments({ role: "expert", approvalStatus: "pending" }),
      User.countDocuments({ role: "expert", approvalStatus: "rejected" }),
      Resource.countDocuments(),
      Post.countDocuments(),
      Comment.countDocuments(),
      Report.countDocuments({ status: "open" }),
      Category.countDocuments()
    ]);

    res.status(200).json({
      totalUsers,
      approvedExperts,
      pendingExperts,
      rejectedExperts,
      resources,
      totalPosts,
      totalComments,
      openReports,
      categories
    });
  } catch (error) {
    console.error("ADMIN STATS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/users
router.get("/users", async (req, res) => {
  try {
    const { role, approvalStatus } = req.query;
    const filter = {};

    if (role && ["user", "expert", "admin"].includes(role)) {
      filter.role = role;
    }

    if (approvalStatus && ["pending", "approved", "rejected"].includes(approvalStatus)) {
      filter.approvalStatus = approvalStatus;
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json(users);
  } catch (error) {
    console.error("ADMIN LIST USERS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/users/:id/suspend
router.patch("/users/:id/suspend", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        message: "Administrators cannot suspend their own account"
      });
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.isSuspended = !user.isSuspended;
    await user.save();

    res.status(200).json({
      message: user.isSuspended ? "User suspended" : "User unsuspended",
      user
    });
  } catch (error) {
    console.error("ADMIN SUSPEND USER ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/users/:id
router.delete("/users/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        message: "Administrators cannot delete their own account"
      });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("ADMIN DELETE USER ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/experts/pending
router.get("/experts/pending", async (_req, res) => {
  try {
    const pending = await User.find({
      role: "expert",
      approvalStatus: "pending"
    })
      .select("-password")
      .sort({ createdAt: 1 });

    res.status(200).json(pending);
  } catch (error) {
    console.error("ADMIN PENDING EXPERTS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/experts/:id/approve
router.patch("/experts/:id/approve", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== "expert") {
      return res.status(400).json({ message: "Target user is not an expert" });
    }

    user.approvalStatus = "approved";
    user.approvedAt = new Date();
    user.approvedBy = req.user._id;
    await user.save();

    res.status(200).json({
      message: "Expert approved successfully",
      user
    });
  } catch (error) {
    console.error("ADMIN APPROVE EXPERT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/experts/:id/reject
router.patch("/experts/:id/reject", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role !== "expert") {
      return res.status(400).json({ message: "Target user is not an expert" });
    }

    user.approvalStatus = "rejected";
    user.approvedAt = null;
    user.approvedBy = null;
    await user.save();

    res.status(200).json({
      message: "Expert application rejected",
      user
    });
  } catch (error) {
    console.error("ADMIN REJECT EXPERT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// ================= MODERATION & REPORTS =================

// GET /api/admin/reports
router.get("/reports", async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};

    if (status && ["open", "resolved", "dismissed"].includes(status)) {
      filter.status = status;
    }

    const reports = await Report.find(filter)
      .populate("reportedBy", "role")
      .populate("resolvedBy", "name role")
      .sort({ createdAt: -1 });

    const postIds = reports
      .filter((r) => r.targetType === "post")
      .map((r) => r.targetId);
    const commentIds = reports
      .filter((r) => r.targetType === "comment")
      .map((r) => r.targetId);

    const [posts, comments] = await Promise.all([
      postIds.length > 0
        ? Post.find({ _id: { $in: postIds } }).select("_id title content category createdAt")
        : [],
      commentIds.length > 0
        ? Comment.find({ _id: { $in: commentIds } }).select(
            "_id postId content isExpertComment expertName createdAt"
          )
        : []
    ]);

    const postMap = new Map(posts.map((p) => [String(p._id), p]));
    const commentMap = new Map(comments.map((c) => [String(c._id), c]));

    const enriched = reports.map((r) => {
      const targetKey = String(r.targetId);
      let targetExists = false;
      let targetPreview = null;

      if (r.targetType === "post") {
        const post = postMap.get(targetKey);
        if (post) {
          targetExists = true;
          targetPreview = {
            title: post.title,
            content: post.content,
            category: post.category,
            createdAt: post.createdAt
          };
        }
      } else {
        const comment = commentMap.get(targetKey);
        if (comment) {
          targetExists = true;
          targetPreview = {
            postId: String(comment.postId),
            content: comment.content,
            isExpertComment: Boolean(comment.isExpertComment),
            authorDisplay: comment.isExpertComment ? comment.expertName || "Verified Expert" : "Anonymous",
            createdAt: comment.createdAt
          };
        }
      }

      return {
        _id: r._id,
        targetType: r.targetType,
        targetId: r.targetId,
        reason: r.reason,
        details: r.details,
        status: r.status,
        reporterRole: r.reportedBy?.role || "unknown",
        targetExists,
        targetPreview,
        resolvedBy: r.resolvedBy
          ? { _id: r.resolvedBy._id, name: r.resolvedBy.name, role: r.resolvedBy.role }
          : null,
        resolvedAt: r.resolvedAt,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt
      };
    });

    res.status(200).json(enriched);
  } catch (error) {
    console.error("ADMIN FETCH REPORTS ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PATCH /api/admin/reports/:id
router.patch("/reports/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid report ID" });
    }

    if (!["dismiss", "resolve", "delete_content"].includes(action)) {
      return res.status(400).json({
        message: "Invalid action. Allowed: dismiss, resolve, delete_content"
      });
    }

    const report = await Report.findById(id);
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    const now = new Date();

    if (action === "delete_content") {
      if (report.targetType === "post") {
        await deletePostCascade(report.targetId, req.user._id);
      } else {
        const comment = await Comment.findById(report.targetId);
        if (comment) {
          await deleteCommentCascade(comment, req.user._id);
        }
      }

      await Report.updateMany(
        { targetType: report.targetType, targetId: report.targetId, status: "open" },
        {
          $set: {
            status: "resolved",
            resolvedBy: req.user._id,
            resolvedAt: now
          }
        }
      );

      report.status = "resolved";
      report.resolvedBy = req.user._id;
      report.resolvedAt = now;
      await report.save();

      return res.status(200).json({
        message: "Reported content deleted and report resolved",
        report
      });
    }

    report.status = action === "dismiss" ? "dismissed" : "resolved";
    report.resolvedBy = req.user._id;
    report.resolvedAt = now;
    await report.save();

    res.status(200).json({
      message: action === "dismiss" ? "Report dismissed" : "Report resolved",
      report
    });
  } catch (error) {
    console.error("ADMIN HANDLE REPORT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/posts/:id
router.delete("/posts/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid post ID" });
    }

    const exists = await Post.exists({ _id: id });
    if (!exists) {
      return res.status(404).json({ message: "Post not found" });
    }

    await deletePostCascade(id, req.user._id);
    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    console.error("ADMIN DELETE POST ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/admin/comments/:id
router.delete("/comments/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid comment ID" });
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    await deleteCommentCascade(comment, req.user._id);
    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error("ADMIN DELETE COMMENT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
