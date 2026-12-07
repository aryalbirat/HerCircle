const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

/** Normalize array or comma-separated string tags into unique trimmed strings. */
function normalizeTags(tags) {
  if (!tags) return [];
  const list = Array.isArray(tags) ? tags : String(tags).split(",");
  const cleaned = list
    .map((tag) => String(tag).trim())
    .filter(Boolean);
  return [...new Set(cleaned)];
}

// GET /api/users/me
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    user: req.user
  });
});

// PUT /api/users/me
router.put("/me", protect, async (req, res) => {
  try {
    const {
      name,
      bio,
      specialty,
      qualifications,
      expertiseTags,
      experience,
      avatar
    } = req.body;

    const updateData = {};

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return res.status(400).json({ message: "Name cannot be empty" });
      }
      updateData.name = trimmedName;
    }

    if (bio !== undefined) updateData.bio = String(bio).trim();
    if (specialty !== undefined) updateData.specialty = String(specialty).trim();
    if (qualifications !== undefined) updateData.qualifications = String(qualifications).trim();
    if (experience !== undefined) updateData.experience = String(experience).trim();
    if (avatar !== undefined) updateData.avatar = String(avatar).trim();
    if (expertiseTags !== undefined) updateData.expertiseTags = normalizeTags(expertiseTags);

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Profile updated successfully",
      user: updatedUser
    });
  } catch (error) {
    console.error("PROFILE UPDATE ERROR:", error);
    res.status(500).json({ message: "Update failed" });
  }
});

// PUT /api/users/change-password
router.put("/change-password", protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect"
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({
      message: "Password updated successfully"
    });
  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);
    res.status(500).json({
      message: "Error updating password"
    });
  }
});

// GET /api/users/experts (public)
router.get("/experts", async (_req, res) => {
  try {
    const experts = await User.find({
      role: "expert",
      approvalStatus: "approved",
      isSuspended: false
    })
      .select("_id name specialty qualifications expertiseTags experience bio")
      .sort({ approvedAt: -1, createdAt: -1 });

    res.status(200).json(experts);
  } catch (error) {
    console.error("FETCH EXPERTS ERROR:", error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

module.exports = router;
