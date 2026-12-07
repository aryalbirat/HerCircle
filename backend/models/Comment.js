const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      index: true
    },

    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    authorRole: {
      type: String,
      enum: ["user", "expert", "admin"],
      required: true
    },

    content: {
      type: String,
      required: true,
      trim: true
    },

    isExpertComment: {
      type: Boolean,
      default: false
    },

    expertName: {
      type: String,
      default: "",
      trim: true
    },

    expertSpecialty: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Comment", commentSchema);
