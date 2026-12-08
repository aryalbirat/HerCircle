import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Shield, Sparkles, X } from "lucide-react";
import { toast } from "react-toastify";
import API from "../services/api";

function CreatePostModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [needsExpertAttention, setNeedsExpertAttention] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      toast.warning("Please enter both a title and your question.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await API.post("/posts", {
        title: title.trim(),
        content: content.trim(),
        needsExpertAttention
      });

      const createdPost = res.data?.post;
      const assignedCategory =
        res.data?.classification?.category || createdPost?.category || "General Wellness";

      toast.success(`Posted anonymously under ${assignedCategory}`);
      setTitle("");
      setContent("");
      setNeedsExpertAttention(false);
      onClose();

      if (createdPost?._id) {
        navigate(`/post/${createdPost._id}`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create post.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="hc-card w-full max-w-lg p-6 sm:p-7 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-1">
          <span className="w-8 h-8 rounded-xl bg-plum-50 text-plum-700 border border-plum-100 flex items-center justify-center">
            <Shield className="w-4 h-4" />
          </span>
          <h2 className="text-xl font-bold text-gray-900">Ask Anonymously</h2>
        </div>

        <p className="text-xs text-gray-500 mb-5">
          Your identity stays completely private—only &quot;Anonymous&quot; is shown to members and experts.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-gray-700">Question Title</label>
              <span className="text-[11px] text-gray-400">{title.length}/200</span>
            </div>
            <input
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Is it normal for cramps to feel stronger during stress?"
              className="hc-input"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Share what&apos;s on your mind
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Add any helpful context or symptoms you feel comfortable sharing..."
              className="hc-input resize-none"
              required
            />
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FAF8F9] border border-[#EFE7EB] cursor-pointer hover:border-plum-200 transition">
            <input
              type="checkbox"
              checked={needsExpertAttention}
              onChange={(e) => setNeedsExpertAttention(e.target.checked)}
              className="mt-0.5 rounded border-gray-300 text-plum-700 focus:ring-plum-700"
            />
            <div>
              <span className="text-sm font-semibold text-gray-800 block">
                Request Verified Expert Attention
              </span>
              <span className="text-xs text-gray-500">
                Highlights your question in the verified expert review queue.
              </span>
            </div>
          </label>

          <div className="p-3 rounded-xl bg-plum-50/70 border border-plum-100 flex items-start gap-2 text-xs text-plum-900">
            <Sparkles className="w-4 h-4 text-plum-700 shrink-0 mt-0.5" />
            <span>
              Category is assigned automatically based on your question, and matching verified
              experts will be recommended.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="hc-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="hc-btn-primary">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Posting...
                </>
              ) : (
                "Post Anonymously"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreatePostModal;
