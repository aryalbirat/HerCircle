import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Check, Clock, Loader2, X, XCircle } from "lucide-react";
import { toast } from "react-toastify";
import API from "../../services/api";
import { formatDate } from "../../utils/timeAgo";

const STATUS_FILTERS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" }
];

function AdminExpertsTab({ onStatsChange }) {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);

  const fetchExperts = useCallback(async () => {
    try {
      setLoading(true);
      const res =
        statusFilter === "pending"
          ? await API.get("/admin/experts/pending")
          : await API.get("/admin/users", {
              params: { role: "expert", approvalStatus: statusFilter }
            });
      setExperts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load experts.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchExperts();
  }, [fetchExperts]);

  const handleDecision = async (expertId, action) => {
    try {
      setActingId(expertId);
      const res = await API.patch(`/admin/experts/${expertId}/${action}`);
      toast.success(
        res.data?.message ||
          (action === "approve" ? "Expert approved." : "Expert rejected.")
      );
      await fetchExperts();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Expert Approvals</h2>
          <p className="text-sm text-gray-500">
            Verify health professional credentials before enabling Verified Expert replies.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-[#EFE7EB] self-start">
          {STATUS_FILTERS.map((sf) => (
            <button
              key={sf.key}
              type="button"
              onClick={() => setStatusFilter(sf.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === sf.key
                  ? "bg-plum-700 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {sf.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="hc-card p-6 animate-pulse space-y-3">
              <div className="h-5 w-48 bg-gray-200 rounded" />
              <div className="h-14 w-full bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : experts.length === 0 ? (
        <div className="hc-card p-10 text-center space-y-2">
          <BadgeCheck className="w-9 h-9 text-expert-700 mx-auto opacity-80" />
          <h3 className="text-base font-bold text-gray-900">
            No {statusFilter} expert applications
          </h3>
          <p className="text-sm text-gray-500">
            Switch filter tabs to inspect approved or rejected expert records.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {experts.map((exp) => (
            <div key={exp._id} className="hc-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-gray-900">{exp.name}</h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                        exp.approvalStatus === "approved"
                          ? "bg-expert-50 text-expert-700 border-expert-100"
                          : exp.approvalStatus === "rejected"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {exp.approvalStatus === "pending" && <Clock className="w-3 h-3" />}
                      {exp.approvalStatus === "approved" && (
                        <BadgeCheck className="w-3 h-3" />
                      )}
                      {exp.approvalStatus === "rejected" && <XCircle className="w-3 h-3" />}
                      {exp.approvalStatus}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    {exp.email} · Applied {formatDate(exp.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {exp.approvalStatus !== "approved" && (
                    <button
                      type="button"
                      disabled={actingId === exp._id}
                      onClick={() => handleDecision(exp._id, "approve")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-expert-700 text-white text-xs font-semibold hover:bg-expert-800 transition disabled:opacity-60"
                    >
                      {actingId === exp._id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      Approve
                    </button>
                  )}

                  {exp.approvalStatus !== "rejected" && (
                    <button
                      type="button"
                      disabled={actingId === exp._id}
                      onClick={() => handleDecision(exp._id, "reject")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition disabled:opacity-60"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#FAF8F9] border border-[#EFE7EB] text-xs">
                <div>
                  <span className="text-gray-400 block">Specialty</span>
                  <span className="font-semibold text-expert-700">
                    {exp.specialty || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Qualifications</span>
                  <span className="font-semibold text-gray-900">
                    {exp.qualifications || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Experience</span>
                  <span className="font-medium text-gray-700">
                    {exp.experience || "Not specified"}
                  </span>
                </div>
              </div>

              {exp.bio && (
                <p className="text-sm text-gray-600 leading-relaxed">{exp.bio}</p>
              )}

              {Array.isArray(exp.expertiseTags) && exp.expertiseTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {exp.expertiseTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full bg-expert-50 text-expert-800 border border-expert-100 text-[11px] font-medium"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AdminExpertsTab;
