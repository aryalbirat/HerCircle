const mongoose = require("mongoose");

const resourceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    summary: {
      type: String,
      required: true,
      trim: true
    },

    content: {
      type: String,
      default: ""
    },

    category: {
      type: String,
      default: "General Wellness",
      trim: true
    },

    type: {
      type: String,
      enum: ["article", "guide", "video"],
      default: "article"
    },

    link: {
      type: String,
      default: "",
      trim: true
    },

    readTime: {
      type: String,
      default: "3 min read",
      trim: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Resource", resourceSchema);
