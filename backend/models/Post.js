const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },

    content: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      default: "General Wellness",
      trim: true
    },

    categorySlug: {
      type: String,
      default: "general-wellness",
      lowercase: true,
      trim: true
    },

    upvotes: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        }
      ],
      default: []
    },

    upvoteCount: {
      type: Number,
      default: 0
    },

    commentCount: {
      type: Number,
      default: 0
    },

    hasExpertReply: {
      type: Boolean,
      default: false
    },

    needsExpertAttention: {
      type: Boolean,
      default: false
    },

    attentionRequestedAt: {
      type: Date,
      default: null
    },

    recommendedExperts: {
      type: [
        {
          expert: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
          },
          score: {
            type: Number,
            default: 0
          }
        }
      ],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Post", postSchema);
