import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowBigUp,
  ArrowLeft,
  BadgeCheck,
  Clock,
  Edit3,
  Flag,
  Loader2,
  MessageCircle,
  Send,
  Shield,
  Sparkles,
  Stethoscope,
  Trash2
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import ReportModal from "../components/ReportModal";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import { timeAgo } from "../utils/timeAgo";

function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [upvoting, setUpvoting] = useState(false);
  const [togglingAttention, setTogglingAttention] = useState(false);

  // Edit post state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirmation state
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);

  // Comment composer state
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState(null);

  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      setNotFound(false);
      const res = await API.get(`/posts/${id}`);
      const loadedPost = res.data?.post;
      setPost(loadedPost);
      setComments(Array.isArray(res.data?.comments) ? res.data.comments : []);
      if (loadedPost) {
        setEditTitle(loadedPost.title || "");
        setEditContent(loadedPost.content || "");
      }
    } catch (err) {
      if (err?.response?.status === 404 || err?.response?.status === 400) {
        setNotFound(true);
      } else {
        toast.error(err?.response?.data?.message || "Failed to load post.");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleUpvote = async () => {
    if (!user) {
      toast.info("Sign in to mark posts as helpful.");
      navigate("/login");
      return;
    }

    try {
      setUpvoting(true);
      const res = await API.patch(`/posts/${id}/upvote`);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              upvoteCount: res.data.upvoteCount,
              hasUpvoted: res.data.hasUpvoted
            }
          : prev
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update upvote.");
    } finally {
      setUpvoting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) {
      toast.warning("Title and content cannot be empty.");
      return;
    }

    try {
      setSavingEdit(true);
      const res = await API.put(`/posts/${id}`, {
        title: editTitle.trim(),
        content: editContent.trim()
      });
      setPost(res.data.post);
      setEditing(false);
      toast.success("Post updated and re-analyzed.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update post.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePost = async () => {
    try {
      setDeletingPost(true);
      await API.delete(`/posts/${id}`);
      toast.success("Post deleted.");
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete post.");
      setDeletingPost(false);
    }
  };

  const handleToggleExpertAttention = async () => {
    try {
      setTogglingAttention(true);
      const nextVal = !post.needsExpertAttention;
      const res = await API.patch(`/posts/${id}/request-expert`, {
        needsExpertAttention: nextVal
      });
      setPost(res.data.post);
      toast.success(
        nextVal
          ? "Verified expert attention requested."
          : "Expert attention request removed."
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update expert attention.");
    } finally {
      setTogglingAttention(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) {
      toast.warning("Please write a reply first.");
      return;
    }

    try {
      setPostingComment(true);
      const res = await API.post(`/posts/${id}/comments`, {
        content: commentText.trim()
      });
      const newComment = res.data.comment;

      // Keep verified expert comments pinned at the top
      setComments((prev) => {
        const updated = [...prev, newComment];
        updated.sort((a, b) => {
          if (a.isExpertComment !== b.isExpertComment) {
            return a.isExpertComment ? -1 : 1;
          }
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        });
        return updated;
      });

      setPost((prev) =>
        prev
          ? {
              ...prev,
              commentCount: (prev.commentCount || 0) + 1,
              hasExpertReply: prev.hasExpertReply || Boolean(newComment.isExpertComment)
            }
          : prev
      );

      setCommentText("");
      toast.success(
        newComment.isExpertComment
          ? "Verified guidance posted."
          : "Reply posted anonymously."
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to post reply.");
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      setDeletingCommentId(commentId);
      await API.delete(`/posts/${id}/comments/${commentId}`);
      const remaining = comments.filter((c) => c._id !== commentId);
      setComments(remaining);
      setPost((prev) =>
        prev
          ? {
              ...prev,
              commentCount: remaining.length,
              hasExpertReply: remaining.some((c) => c.isExpertComment)
            }
          : prev
      );
      toast.success("Comment deleted.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete comment.");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const expertComments = comments.filter((c) => c.isExpertComment);
  const communityComments = comments.filter((c) => !c.isExpertComment);

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-plum-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Community Feed
        </Link>

        {loading ? (
          <div className="hc-card p-8 animate-pulse space-y-4">
            <div className="h-5 w-36 bg-gray-200 rounded-full" />
            <div className="h-8 w-3/4 bg-gray-200 rounded-lg" />
            <div className="space-y-2 pt-2">
              <div className="h-4 w-full bg-gray-100 rounded" />
              <div className="h-4 w-5/6 bg-gray-100 rounded" />
              <div className="h-4 w-2/3 bg-gray-100 rounded" />
            </div>
          </div>
        ) : notFound || !post ? (
          <div className="hc-card p-10 text-center space-y-3">
            <h1 className="text-xl font-bold text-gray-900">Discussion not found</h1>
            <p className="text-sm text-gray-500">
              This post may have been removed by its author or an administrator.
            </p>
            <Link to="/" className="hc-btn-primary inline-flex">
              Return to Feed
            </Link>
          </div>
        ) : (
          <>
            {/* MAIN POST CARD */}
            <article className="hc-card p-6 sm:p-7 space-y-5">
              {/* Top Meta Badges */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold">
                    {post.category || "General Wellness"}
                  </span>

                  <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600">
                    <Shield className="w-3.5 h-3.5 text-gray-400" />
                    {post.authorDisplay || "Anonymous"}
                  </span>

                  <span className="text-gray-300 text-xs">·</span>

                  <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    {timeAgo(post.createdAt)}
                  </span>

                  {post.hasExpertReply && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-expert-50 text-expert-700 border border-expert-100 text-xs font-semibold">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      Expert Replied
                    </span>
                  )}

                  {post.needsExpertAttention && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium">
                      <Sparkles className="w-3.5 h-3.5" />
                      Expert Attention Requested
                    </span>
                  )}
                </div>

                {user && (
                  <button
                    type="button"
                    onClick={() => setReportTarget({ type: "post", id: post._id })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 hover:text-rose-600 transition"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report
                  </button>
                )}
              </div>

              {/* Post Body or Inline Edit Form */}
              {editing ? (
                <form onSubmit={handleSaveEdit} className="space-y-3 pt-1">
                  <input
                    type="text"
                    maxLength={200}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="hc-input font-semibold"
                    required
                  />
                  <textarea
                    rows={5}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="hc-input resize-none"
                    required
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        setEditTitle(post.title);
                        setEditContent(post.content);
                      }}
                      className="hc-btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" disabled={savingEdit} className="hc-btn-primary">
                      {savingEdit ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <h1 className="text-2xl font-bold text-gray-900 leading-snug">
                    {post.title}
                  </h1>
                  <p className="text-gray-700 text-sm sm:text-base whitespace-pre-line leading-relaxed">
                    {post.content}
                  </p>
                </div>
              )}

              {/* Actions & Owner Controls */}
              <div className="pt-4 border-t border-[#EFE7EB] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={upvoting}
                    onClick={handleUpvote}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                      post.hasUpvoted
                        ? "bg-plum-700 text-white border-plum-700 shadow-sm"
                        : "bg-[#FAF8F9] text-gray-700 border-[#EFE7EB] hover:border-plum-200 hover:text-plum-700 hover:bg-plum-50"
                    }`}
                  >
                    <ArrowBigUp className={`w-4 h-4 ${post.hasUpvoted ? "fill-current" : ""}`} />
                    <span>{post.upvoteCount ?? 0} Helpful</span>
                  </button>

                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#FAF8F9] text-gray-600 border border-[#EFE7EB]">
                    <MessageCircle className="w-4 h-4" />
                    {post.commentCount ?? comments.length}{" "}
                    {(post.commentCount ?? comments.length) === 1 ? "Reply" : "Replies"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {post.isOwner && !editing && (
                    <>
                      <button
                        type="button"
                        disabled={togglingAttention}
                        onClick={handleToggleExpertAttention}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                          post.needsExpertAttention
                            ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                            : "bg-white text-gray-700 border-[#EFE7EB] hover:border-plum-200 hover:text-plum-700"
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {post.needsExpertAttention
                          ? "Expert Attention Requested"
                          : "Request Expert Attention"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="hc-btn-secondary py-2 px-3 text-xs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </>
                  )}

                  {(post.isOwner || user?.role === "admin") && (
                    <>
                      {confirmDeletePost ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingPost}
                            onClick={handleDeletePost}
                            className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                          >
                            {deletingPost ? "Deleting..." : "Confirm Delete"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePost(false)}
                            className="hc-btn-secondary py-2 px-3 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePost(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-rose-200 text-rose-700 bg-rose-50/70 hover:bg-rose-100 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </article>

            {/* RECOMMENDED VERIFIED EXPERTS STRIP */}
            {Array.isArray(post.recommendedExperts) && post.recommendedExperts.length > 0 && (
              <section className="hc-card p-5 space-y-3 border-expert-100 bg-expert-50/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="w-4 h-4 text-expert-700" />
                    <h2 className="text-sm font-bold text-gray-900">
                      Recommended Verified Experts for This Topic
                    </h2>
                  </div>
                  <span className="text-[11px] font-medium text-expert-700">
                    Matched locally by specialty
                  </span>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {post.recommendedExperts.map((item) => (
                    <div
                      key={item._id}
                      className="p-3.5 rounded-xl bg-white border border-expert-100 shadow-sm space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-gray-900 leading-tight">
                          {item.name}
                        </p>
                        <span className="px-2 py-0.5 rounded-full bg-expert-50 text-expert-700 border border-expert-100 text-[11px] font-bold shrink-0">
                          {Math.round((item.score || 0) * 100)}% match
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-expert-700">{item.specialty}</p>
                      {item.qualifications && (
                        <p className="text-[11px] text-gray-500">{item.qualifications}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* COMMENTS SECTION */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-gray-900">
                Responses ({comments.length})
              </h2>

              {/* Composer */}
              <div className="hc-card p-5">
                {!user ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Sign in to join anonymously
                      </p>
                      <p className="text-xs text-gray-500">
                        Members comment as &quot;Anonymous&quot;. Verified experts share educational
                        guidance publicly.
                      </p>
                    </div>
                    <Link to="/login" className="hc-btn-primary shrink-0">
                      Sign In
                    </Link>
                  </div>
                ) : user.role === "expert" && user.approvalStatus !== "approved" ? (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-sm text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Your expert account is awaiting administrator approval before you can post
                      verified guidance.
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleAddComment} className="space-y-3">
                    {user.role === "expert" ? (
                      <div className="p-3 rounded-xl bg-expert-50 border border-expert-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-expert-800">
                        <span className="font-semibold inline-flex items-center gap-1.5">
                          <BadgeCheck className="w-4 h-4 text-expert-700" />
                          Commenting publicly as Verified Expert ({user.name} · {user.specialty})
                        </span>
                        <span className="text-[11px] text-expert-700">
                          General educational guidance only
                        </span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-plum-700 bg-plum-50 px-3 py-1.5 rounded-full border border-plum-100">
                        <Shield className="w-3.5 h-3.5" />
                        Commenting anonymously as Anonymous
                      </div>
                    )}

                    <textarea
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={
                        user.role === "expert"
                          ? "Share calm, supportive educational guidance..."
                          : "Write a supportive, anonymous reply..."
                      }
                      className="hc-input resize-none"
                      required
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={postingComment}
                        className={
                          user.role === "expert"
                            ? "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-expert-700 text-white text-sm font-semibold hover:bg-expert-800 transition disabled:opacity-60"
                            : "hc-btn-primary"
                        }
                      >
                        {postingComment ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Posting...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            {user.role === "expert" ? "Post Verified Reply" : "Post Reply"}
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Pinned Verified Expert Comments */}
              {expertComments.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-expert-700 px-1">
                    Pinned Verified Expert Guidance
                  </p>
                  {expertComments.map((comment) => (
                    <div
                      key={comment._id}
                      className="rounded-2xl border border-[#CCFBF1] bg-[#F0FDFA]/60 p-5 shadow-sm space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-expert-700 text-white text-xs font-semibold">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            Verified Expert
                          </span>
                          <span className="text-sm font-bold text-gray-900">
                            {comment.authorDisplay}
                          </span>
                          {comment.expertSpecialty && (
                            <span className="text-xs font-medium text-expert-700">
                              · {comment.expertSpecialty}
                            </span>
                          )}
                          <span className="text-xs text-gray-400">
                            · {timeAgo(comment.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {user && (
                            <button
                              type="button"
                              onClick={() =>
                                setReportTarget({ type: "comment", id: comment._id })
                              }
                              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-rose-600"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              Report
                            </button>
                          )}

                          {(comment.isOwner || user?.role === "admin") && (
                            <button
                              type="button"
                              disabled={deletingCommentId === comment._id}
                              onClick={() => handleDeleteComment(comment._id)}
                              className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-800 font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-gray-800 whitespace-pre-line leading-relaxed">
                        {comment.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Anonymous Community Comments */}
              {communityComments.length > 0 ? (
                <div className="space-y-3">
                  {expertComments.length > 0 && (
                    <p className="text-xs font-bold uppercase tracking-wider text-gray-400 px-1 pt-1">
                      Community Replies
                    </p>
                  )}
                  {communityComments.map((comment) => (
                    <div key={comment._id} className="hc-card p-4 sm:p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                            <Shield className="w-3.5 h-3.5 text-gray-400" />
                            {comment.authorDisplay || "Anonymous"}
                          </span>
                          <span>·</span>
                          <span>{timeAgo(comment.createdAt)}</span>
                        </div>

                        <div className="flex items-center gap-3">
                          {user && (
                            <button
                              type="button"
                              onClick={() =>
                                setReportTarget({ type: "comment", id: comment._id })
                              }
                              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-rose-600"
                            >
                              <Flag className="w-3.5 h-3.5" />
                              Report
                            </button>
                          )}

                          {(comment.isOwner || user?.role === "admin") && (
                            <button
                              type="button"
                              disabled={deletingCommentId === comment._id}
                              onClick={() => handleDeleteComment(comment._id)}
                              className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-800 font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-gray-700 whitespace-pre-line leading-relaxed">
                        {comment.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                expertComments.length === 0 && (
                  <div className="hc-card p-8 text-center text-sm text-gray-500">
                    No replies yet. Start the conversation kindly!
                  </div>
                )
              )}
            </section>
          </>
        )}
      </div>

      <ReportModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.type || "post"}
        targetId={reportTarget?.id || ""}
      />
    </Layout>
  );
}

export default PostDetail;
