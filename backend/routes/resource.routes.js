const express = require("express");
const mongoose = require("mongoose");
const Resource = require("../models/Resource");
const { protect, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

const ALLOWED_TYPES = ["article", "guide", "video"];

/** Escape special regex characters in user search input. */
function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/resources (public)
router.get("/", async (req, res) => {
  try {
    const { category, type, search } = req.query;
    const filter = {};

    if (category && String(category).trim() && String(category).trim().toLowerCase() !== "all") {
      filter.category = String(category).trim();
    }

    if (type && ALLOWED_TYPES.includes(String(type).trim().toLowerCase())) {
      filter.type = String(type).trim().toLowerCase();
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [
        { title: regex },
        { summary: regex },
        { content: regex },
        { category: regex }
      ];
    }

    const resources = await Resource.find(filter)
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    res.status(200).json(resources);
  } catch (error) {
    console.error("FETCH RESOURCES ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/resources/:id (public)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid resource ID" });
    }

    const resource = await Resource.findById(id).populate("createdBy", "name role");
    if (!resource) {
      return res.status(404).json({ message: "Resource not found" });
    }

    res.status(200).json(resource);
  } catch (error) {
    console.error("FETCH RESOURCE DETAIL ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/resources (admin only)
router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { title, summary, content, category, type, link, readTime } = req.body;

    if (!title || !String(title).trim() || !summary || !String(summary).trim()) {
      return res.status(400).json({
        message: "Title and summary are required"
      });
    }

    const normalizedType = type ? String(type).trim().toLowerCase() : "article";
    if (!ALLOWED_TYPES.includes(normalizedType)) {
      return res.status(400).json({
        message: "Invalid resource type. Allowed: article, guide, video"
      });
    }

    const resource = new Resource({
      title: String(title).trim(),
      summary: String(summary).trim(),
      content: content !== undefined ? String(content) : "",
      category: category && String(category).trim() ? String(category).trim() : "General Wellness",
      type: normalizedType,
      link: link ? String(link).trim() : "",
      readTime: readTime && String(readTime).trim() ? String(readTime).trim() : "3 min read",
      createdBy: req.user._id
    });

    await resource.save();

    const populatedResource = await resource.populate("createdBy", "name role");
    res.status(201).json(populatedResource);
  } catch (error) {
    console.error("CREATE RESOURCE ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/resources/:id (admin only)
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid resource ID" });
    }

    const resource = await Resource.findById(id);
    if (!resource) {
      return res.status(404).json({ message: "Resource not found" });
    }

    const { title, summary, content, category, type, link, readTime } = req.body;

    if (title !== undefined) {
      const trimmedTitle = String(title).trim();
      if (!trimmedTitle) {
        return res.status(400).json({ message: "Title cannot be empty" });
      }
      resource.title = trimmedTitle;
    }

    if (summary !== undefined) {
      const trimmedSummary = String(summary).trim();
      if (!trimmedSummary) {
        return res.status(400).json({ message: "Summary cannot be empty" });
      }
      resource.summary = trimmedSummary;
    }

    if (type !== undefined) {
      const normalizedType = String(type).trim().toLowerCase();
      if (!ALLOWED_TYPES.includes(normalizedType)) {
        return res.status(400).json({
          message: "Invalid resource type. Allowed: article, guide, video"
        });
      }
      resource.type = normalizedType;
    }

    if (content !== undefined) resource.content = String(content);
    if (category !== undefined && String(category).trim()) resource.category = String(category).trim();
    if (link !== undefined) resource.link = String(link).trim();
    if (readTime !== undefined && String(readTime).trim()) resource.readTime = String(readTime).trim();

    await resource.save();

    const updated = await resource.populate("createdBy", "name role");
    res.status(200).json(updated);
  } catch (error) {
    console.error("UPDATE RESOURCE ERROR:", error);
    res.status(500).json({ message: "Update failed" });
  }
});

// DELETE /api/resources/:id (admin only)
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid resource ID" });
    }

    const resource = await Resource.findById(id);
    if (!resource) {
      return res.status(404).json({ message: "Resource not found" });
    }

    await resource.deleteOne();
    res.status(200).json({ message: "Resource deleted successfully" });
  } catch (error) {
    console.error("DELETE RESOURCE ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
