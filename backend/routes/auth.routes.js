const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth.middleware");

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Return a plain user object with password removed. */
function sanitizeUser(userDoc) {
  const userObj = typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  delete userObj.password;
  return userObj;
}

/** Normalize array or comma-separated string tags into unique trimmed strings. */
function normalizeTags(tags) {
  if (!tags) return [];
  const list = Array.isArray(tags) ? tags : String(tags).split(",");
  const cleaned = list
    .map((tag) => String(tag).trim())
    .filter(Boolean);
  return [...new Set(cleaned)];
}

/** Generate a unique lowercase username slug from an email address. */
async function generateUniqueUsername(email) {
  const rawPrefix = String(email).split("@")[0].toLowerCase();
  const base = rawPrefix.replace(/[^a-z0-9_]/g, "") || "member";
  let candidate = base;
  let exists = await User.exists({ username: candidate });

  while (exists) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    candidate = `${base}${suffix}`;
    exists = await User.exists({ username: candidate });
  }

  return candidate;
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const {
      name,
      username,
      email,
      password,
      role,
      specialty,
      qualifications,
      expertiseTags,
      experience,
      bio
    } = req.body;

    if (!name || !String(name).trim() || !email || !String(email).trim() || !password) {
      return res.status(400).json({
        message: "Name, email, and password are required"
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address"
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    const requestedRole = role ? String(role).trim().toLowerCase() : "user";
    if (requestedRole === "admin") {
      return res.status(403).json({
        message: "Admin accounts cannot be self-registered"
      });
    }

    if (!["user", "expert"].includes(requestedRole)) {
      return res.status(400).json({
        message: "Invalid role. Allowed roles: user, expert"
      });
    }

    const emailExists = await User.findOne({ email: normalizedEmail });
    if (emailExists) {
      return res.status(409).json({
        message: "Email already exists"
      });
    }

    let finalUsername;
    if (username && String(username).trim()) {
      finalUsername = String(username).trim().toLowerCase();
      const usernameExists = await User.exists({ username: finalUsername });
      if (usernameExists) {
        return res.status(409).json({
          message: "Username already taken"
        });
      }
    } else {
      finalUsername = await generateUniqueUsername(normalizedEmail);
    }

    let approvalStatus = "approved";
    let cleanedTags = [];

    if (requestedRole === "expert") {
      if (
        !specialty ||
        !String(specialty).trim() ||
        !qualifications ||
        !String(qualifications).trim() ||
        !bio ||
        !String(bio).trim()
      ) {
        return res.status(400).json({
          message: "Experts must provide specialty, qualifications, and bio"
        });
      }
      cleanedTags = normalizeTags(expertiseTags);
      approvalStatus = "pending";
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "JWT secret not configured"
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name: String(name).trim(),
      username: finalUsername,
      email: normalizedEmail,
      password: hashedPassword,
      role: requestedRole,
      isSuspended: false,
      approvalStatus,
      specialty: requestedRole === "expert" ? String(specialty).trim() : "",
      qualifications: requestedRole === "expert" ? String(qualifications).trim() : "",
      expertiseTags: requestedRole === "expert" ? cleanedTags : [],
      experience: experience ? String(experience).trim() : "",
      bio: bio ? String(bio).trim() : ""
    });

    await newUser.save();

    const token = jwt.sign(
      { id: newUser._id, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(201).json({
      message: "User registered successfully",
      token,
      user: sanitizeUser(newUser)
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, username, identifier, password } = req.body;
    const loginId = String(identifier || email || username || "").trim().toLowerCase();

    if (!loginId || !password) {
      return res.status(400).json({
        message: "Please provide email/username and password"
      });
    }

    const user = await User.findOne({
      $or: [{ email: loginId }, { username: loginId }]
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        message: "Your account has been suspended by an administrator"
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "JWT secret not configured"
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    res.status(500).json({
      message: "Server error"
    });
  }
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    user: req.user
  });
});

module.exports = router;
