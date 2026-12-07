const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Report = require("../models/Report");

/**
 * Delete a post, all its comments, and resolve any open reports
 * targeting the post or any of its comments.
 */
async function deletePostCascade(postId, resolvedById) {
  const comments = await Comment.find({ postId }).select("_id");
  const commentIds = comments.map((c) => c._id);

  await Comment.deleteMany({ postId });
  await Post.findByIdAndDelete(postId);

  const reportConditions = [{ targetType: "post", targetId: postId }];
  if (commentIds.length > 0) {
    reportConditions.push({ targetType: "comment", targetId: { $in: commentIds } });
  }

  await Report.updateMany(
    { status: "open", $or: reportConditions },
    {
      $set: {
        status: "resolved",
        resolvedBy: resolvedById,
        resolvedAt: new Date()
      }
    }
  );
}

/**
 * Delete a comment, recalculate its parent post's commentCount and hasExpertReply,
 * and resolve any open reports targeting this comment.
 */
async function deleteCommentCascade(commentDoc, resolvedById) {
  await Comment.findByIdAndDelete(commentDoc._id);

  const [commentCount, expertReplyExists] = await Promise.all([
    Comment.countDocuments({ postId: commentDoc.postId }),
    Comment.exists({ postId: commentDoc.postId, isExpertComment: true })
  ]);

  await Post.findByIdAndUpdate(commentDoc.postId, {
    $set: {
      commentCount,
      hasExpertReply: Boolean(expertReplyExists)
    }
  });

  await Report.updateMany(
    { targetType: "comment", targetId: commentDoc._id, status: "open" },
    {
      $set: {
        status: "resolved",
        resolvedBy: resolvedById,
        resolvedAt: new Date()
      }
    }
  );
}

module.exports = {
  deletePostCascade,
  deleteCommentCascade
};
