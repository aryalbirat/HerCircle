const express = require("express");
const mongoose = require("mongoose");
const Category = require("../models/Category");
const { protect, authorize } = require("../middleware/auth.middleware");

const router = express.Router();

/** Convert a category name or custom slug into a URL-safe lowercase slug. */
function toSlug(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Normalize keywords from array or comma-separated string into lowercase unique array. */
function normalizeKeywords(keywords) {
  if (!keywords) return [];
  const list = Array.isArray(keywords) ? keywords : String(keywords).split(",");
  const cleaned = list
    .map((kw) => String(kw).trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(cleaned)];
}

// GET /api/categories (public)
router.get("/", async (_req, res) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.status(200).json(categories);
  } catch (error) {
    console.error("FETCH CATEGORIES ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/categories (admin only)
router.post("/", protect, authorize("admin"), async (req, res) => {
  try {
    const { name, slug, description, keywords } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Category name is required" });
    }

    const trimmedName = String(name).trim();
    const finalSlug = slug && String(slug).trim() ? toSlug(slug) : toSlug(trimmedName);

    if (!finalSlug) {
      return res.status(400).json({ message: "Valid category slug could not be generated" });
    }

    const existing = await Category.findOne({
      $or: [{ name: trimmedName }, { slug: finalSlug }]
    });
    if (existing) {
      return res.status(409).json({ message: "Category name or slug already exists" });
    }

    const category = new Category({
      name: trimmedName,
      slug: finalSlug,
      description: description ? String(description).trim() : "",
      keywords: normalizeKeywords(keywords)
    });

    await category.save();
    res.status(201).json(category);
  } catch (error) {
    console.error("CREATE CATEGORY ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/categories/:id (admin only)
router.put("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    const { name, slug, description, keywords } = req.body;

    const nextName = name !== undefined ? String(name).trim() : category.name;
    if (!nextName) {
      return res.status(400).json({ message: "Category name cannot be empty" });
    }

    const nextSlug = slug !== undefined ? toSlug(slug) : category.slug;
    if (!nextSlug) {
      return res.status(400).json({ message: "Category slug cannot be empty" });
    }

    const duplicate = await Category.findOne({
      _id: { $ne: id },
      $or: [{ name: nextName }, { slug: nextSlug }]
    });
    if (duplicate) {
      return res.status(409).json({ message: "Category name or slug already exists" });
    }

    category.name = nextName;
    category.slug = nextSlug;
    if (description !== undefined) category.description = String(description).trim();
    if (keywords !== undefined) category.keywords = normalizeKeywords(keywords);

    await category.save();
    res.status(200).json(category);
  } catch (error) {
    console.error("UPDATE CATEGORY ERROR:", error);
    res.status(500).json({ message: "Update failed" });
  }
});

// DELETE /api/categories/:id (admin only)
router.delete("/:id", protect, authorize("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid category ID" });
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Category not found" });
    }

    res.status(200).json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("DELETE CATEGORY ERROR:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
