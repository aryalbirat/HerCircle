const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Report = require("../models/Report");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

// POST /api/reports
router.post("/", protect, async (req, res) => {
  try {
    const { targetType, targetId, reason, details } = req.body;

    if (!["post", "comment"].includes(targetType)) {
      return res.status(400).json({
        message: "Invalid targetType. Must be 'post' or 'comment'"
      });
    }

    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ message: "Invalid targetId" });
    }

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ message: "Report reason is required" });
    }

    const TargetModel = targetType === "post" ? Post : Comment;
    const targetExists = await TargetModel.exists({ _id: targetId });
    if (!targetExists) {
      return res.status(404).json({ message: "Target content not found" });
    }

    const duplicate = await Report.exists({
      targetType,
      targetId,
      reportedBy: req.user._id,
      status: "open"
    });
    if (duplicate) {
      return res.status(409).json({
        message: "You have already reported this content"
      });
    }

    const report = new Report({
      targetType,
      targetId,
      reportedBy: req.user._id,
      reason: String(reason).trim(),
      details: details ? String(details).trim() : ""
    });

    await report.save();

    res.status(201).json({
      message: "Report submitted successfully",
      report: {
        _id: report._id,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        details: report.details,
        status: report.status,
        createdAt: report.createdAt
      }
    });
  } catch (error) {
    console.error("CREATE REPORT ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
