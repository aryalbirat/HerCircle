import {
  BadgeCheck,
  BookOpen,
  Clock,
  Flag,
  FolderHeart,
  MessageCircle,
  MessageSquareHeart,
  Users
} from "lucide-react";

function AdminOverviewTab({ stats, loading, onSelectTab }) {
  const cards = [
    {
      label: "Total Members",
      value: stats.totalUsers ?? 0,
      icon: Users,
      tone: "bg-plum-50 text-plum-700 border-plum-100"
    },
    {
      label: "Approved Experts",
      value: stats.approvedExperts ?? 0,
      icon: BadgeCheck,
      tone: "bg-expert-50 text-expert-700 border-expert-100"
    },
    {
      label: "Pending Experts",
      value: stats.pendingExperts ?? 0,
      icon: Clock,
      tone:
        (stats.pendingExperts ?? 0) > 0
          ? "bg-amber-50 text-amber-800 border-amber-200"
          : "bg-gray-50 text-gray-600 border-[#EFE7EB]",
      highlight: (stats.pendingExperts ?? 0) > 0 ? "border-amber-300 bg-amber-50/40" : ""
    },
    {
      label: "Open Reports",
      value: stats.openReports ?? 0,
      icon: Flag,
      tone:
        (stats.openReports ?? 0) > 0
          ? "bg-rose-50 text-rose-700 border-rose-200"
          : "bg-gray-50 text-gray-600 border-[#EFE7EB]",
      highlight: (stats.openReports ?? 0) > 0 ? "border-rose-300 bg-rose-50/40" : ""
    },
    {
      label: "Total Posts",
      value: stats.totalPosts ?? 0,
      icon: MessageSquareHeart,
      tone: "bg-plum-50 text-plum-700 border-plum-100"
    },
    {
      label: "Total Comments",
      value: stats.totalComments ?? 0,
      icon: MessageCircle,
      tone: "bg-gray-50 text-gray-700 border-[#EFE7EB]"
    },
    {
      label: "Health Resources",
      value: stats.resources ?? 0,
      icon: BookOpen,
      tone: "bg-expert-50 text-expert-700 border-expert-100"
    },
    {
      label: "Categories",
      value: stats.categories ?? 0,
      icon: FolderHeart,
      tone: "bg-plum-50 text-plum-700 border-plum-100"
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Platform Overview</h2>
        <p className="text-sm text-gray-500">
          Real-time snapshot of HerCircle community activity, moderation, and content.
        </p>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="hc-card p-5 animate-pulse space-y-3">
              <div className="h-4 w-24 bg-gray-200 rounded" />
              <div className="h-8 w-14 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className={`hc-card p-5 flex items-center justify-between gap-3 ${
                  card.highlight || ""
                }`}
              >
                <div>
                  <p className="text-xs font-medium text-gray-500">{card.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
                </div>
                <span
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  <Icon className="w-5 h-5" />
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Action Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="hc-card p-6 flex flex-col justify-between gap-4 border-amber-200 bg-amber-50/30">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
              <Clock className="w-4 h-4" />
              Expert Verification Queue
            </div>
            <p className="text-sm text-gray-600">
              {stats.pendingExperts > 0
                ? `${stats.pendingExperts} expert application(s) awaiting credential review.`
                : "All expert applications have been reviewed."}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onSelectTab("experts")}
              className="hc-btn-primary"
            >
              Review Expert Approvals →
            </button>
          </div>
        </div>

        <div className="hc-card p-6 flex flex-col justify-between gap-4 border-rose-200 bg-rose-50/30">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
              <Flag className="w-4 h-4" />
              Community Safety &amp; Reports
            </div>
            <p className="text-sm text-gray-600">
              {stats.openReports > 0
                ? `${stats.openReports} open content report(s) need moderation review.`
                : "No open reports at the moment."}
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onSelectTab("reports")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition"
            >
              Open Moderation Queue →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminOverviewTab;
