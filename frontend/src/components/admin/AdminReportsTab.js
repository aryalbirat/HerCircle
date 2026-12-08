import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ExternalLink, Flag, Loader2, Trash2, XCircle } from "lucide-react";
import { toast } from "react-toastify";
import API from "../../services/api";
import { timeAgo } from "../../utils/timeAgo";

const REPORT_STATUSES = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "dismissed", label: "Dismissed" }
];

function AdminReportsTab({ onStatsChange }) {
  const [statusFilter, setStatusFilter] = useState("open");
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/reports", {
        params: { status: statusFilter }
      });
      setReports(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load reports.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleAction = async (reportId, action) => {
    try {
      setActingId(reportId);
      const res = await API.patch(`/admin/reports/${reportId}`, { action });
      toast.success(res.data?.message || "Report updated.");
      setConfirmDeleteId(null);
      await fetchReports();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to process report.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Reports &amp; Moderation</h2>
          <p className="text-sm text-gray-500">
            Review flagged posts and comments to keep HerCircle safe and supportive.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-[#EFE7EB] self-start">
          {REPORT_STATUSES.map((rs) => (
            <button
              key={rs.key}
              type="button"
              onClick={() => {
                setStatusFilter(rs.key);
                setConfirmDeleteId(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === rs.key
                  ? "bg-plum-700 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {rs.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="hc-card p-6 animate-pulse space-y-3">
              <div className="h-5 w-40 bg-gray-200 rounded" />
              <div className="h-16 w-full bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="hc-card p-10 text-center space-y-2">
          <Flag className="w-9 h-9 text-plum-700 mx-auto opacity-80" />
          <h3 className="text-base font-bold text-gray-900">
            No {statusFilter} reports
          </h3>
          <p className="text-sm text-gray-500">
            Flagged community content will appear here for review.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const threadId =
              report.targetType === "post"
                ? report.targetId
                : report.targetPreview?.postId;

            return (
              <div key={report._id} className="hc-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold uppercase">
                      {report.targetType}
                    </span>
                    <span className="text-xs text-gray-500">
                      Reported by{" "}
                      <strong className="capitalize">{report.reporterRole}</strong> ·{" "}
                      {timeAgo(report.createdAt)}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        report.status === "open"
                          ? "bg-amber-100 text-amber-800"
                          : report.status === "resolved"
                          ? "bg-expert-50 text-expert-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {report.status}
                    </span>
                  </div>

                  {report.targetExists && threadId && (
                    <Link
                      to={`/post/${threadId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-plum-700 hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Thread
                    </Link>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-bold text-gray-900">
                    Reason: {report.reason}
                  </p>
                  {report.details && (
                    <p className="text-xs text-gray-600">Details: {report.details}</p>
                  )}
                </div>

                {/* Target Preview */}
                {report.targetExists && report.targetPreview ? (
                  <div className="p-4 rounded-xl bg-[#FAF8F9] border border-[#EFE7EB] space-y-1.5">
                    {report.targetType === "post" ? (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full bg-plum-50 text-plum-700 text-[11px] font-semibold">
                            {report.targetPreview.category}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-gray-900">
                          {report.targetPreview.title}
                        </p>
                        <p className="text-xs text-gray-600 line-clamp-3">
                          {report.targetPreview.content}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[11px] font-semibold text-gray-500">
                          Comment by {report.targetPreview.authorDisplay}
                        </p>
                        <p className="text-xs text-gray-700 whitespace-pre-line">
                          {report.targetPreview.content}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-[#EFE7EB] text-xs text-gray-500 italic">
                    Content already deleted
                  </div>
                )}

                {/* Moderation Actions for Open Reports */}
                {report.status === "open" && (
                  <div className="pt-2 border-t border-[#EFE7EB] flex flex-wrap items-center gap-2">
                    {report.targetExists &&
                      (confirmDeleteId === report._id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={actingId === report._id}
                            onClick={() => handleAction(report._id, "delete_content")}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                          >
                            {actingId === report._id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            Confirm Delete Content
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="hc-btn-secondary py-2 px-3 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(report._id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Content &amp; Resolve
                        </button>
                      ))}

                    <button
                      type="button"
                      disabled={actingId === report._id}
                      onClick={() => handleAction(report._id, "resolve")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-expert-700 text-white text-xs font-semibold hover:bg-expert-800 transition disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>

                    <button
                      type="button"
                      disabled={actingId === report._id}
                      onClick={() => handleAction(report._id, "dismiss")}
                      className="hc-btn-secondary py-2 px-3.5 text-xs"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Dismiss Report
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminReportsTab;
