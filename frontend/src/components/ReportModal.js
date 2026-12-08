import { useState } from "react";
import { Flag, Loader2, X } from "lucide-react";
import { toast } from "react-toastify";
import API from "../services/api";

const REPORT_REASONS = [
  "Harmful or dangerous medical misinformation",
  "Harassment, bullying, or judgmental language",
  "Self-harm or urgent crisis concern",
  "Personally identifying information exposed",
  "Spam or off-topic promotion",
  "Other"
];

function ReportModal({ isOpen, onClose, targetType, targetId }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      await API.post("/reports", {
        targetType,
        targetId,
        reason,
        details: details.trim()
      });

      toast.success("Report submitted. Thank you for keeping HerCircle safe.");
      setDetails("");
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not submit report.");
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
        className="hc-card w-full max-w-md p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-2">
          <span className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center">
            <Flag className="w-4 h-4" />
          </span>
          <h3 className="text-lg font-bold text-gray-900">
            Report {targetType === "comment" ? "Comment" : "Post"}
          </h3>
        </div>

        <p className="text-xs text-gray-500 mb-4">
          Reports are reviewed confidentially by HerCircle administrators.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="hc-input"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Additional Details (Optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide any context for the moderation team..."
              className="hc-input resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button type="button" onClick={onClose} className="hc-btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 inline-flex items-center gap-2 transition disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Report"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReportModal;
