import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  BookOpen,
  Flag,
  FolderHeart,
  LayoutDashboard,
  Shield,
  Users
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import AdminOverviewTab from "../components/admin/AdminOverviewTab";
import AdminExpertsTab from "../components/admin/AdminExpertsTab";
import AdminReportsTab from "../components/admin/AdminReportsTab";
import AdminCategoriesTab from "../components/admin/AdminCategoriesTab";
import AdminResourcesTab from "../components/admin/AdminResourcesTab";
import AdminUsersTab from "../components/admin/AdminUsersTab";
import API from "../services/api";

const INITIAL_STATS = {
  totalUsers: 0,
  approvedExperts: 0,
  pendingExperts: 0,
  rejectedExperts: 0,
  resources: 0,
  totalPosts: 0,
  totalComments: 0,
  openReports: 0,
  categories: 0
};

function AdminConsole() {
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState(INITIAL_STATS);
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const res = await API.get("/admin/stats");
      if (res.data) {
        setStats(res.data);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load admin statistics.");
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const navItems = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    {
      key: "experts",
      label: "Expert Approvals",
      icon: BadgeCheck,
      badge: stats.pendingExperts,
      badgeTone: "bg-amber-100 text-amber-800"
    },
    {
      key: "reports",
      label: "Reports & Moderation",
      icon: Flag,
      badge: stats.openReports,
      badgeTone: "bg-rose-100 text-rose-700"
    },
    { key: "categories", label: "Categories", icon: FolderHeart },
    { key: "resources", label: "Health Resources", icon: BookOpen },
    { key: "users", label: "Users & Experts", icon: Users }
  ];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Admin Sidebar / Mobile Tabs */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-4">
            <div className="hc-card p-5 space-y-1">
              <div className="flex items-center gap-2.5 pb-3 mb-2 border-b border-[#EFE7EB]">
                <span className="w-9 h-9 rounded-xl bg-plum-50 text-plum-700 border border-plum-100 flex items-center justify-center">
                  <Shield className="w-5 h-5" />
                </span>
                <div>
                  <h1 className="text-base font-bold text-gray-900 leading-tight">
                    Admin Console
                  </h1>
                  <p className="text-[11px] text-gray-400">HerCircle Operations</p>
                </div>
              </div>

              <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveTab(item.key)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition shrink-0 lg:w-full ${
                        active
                          ? "bg-plum-700 text-white shadow-sm font-semibold"
                          : "text-gray-600 hover:bg-plum-50 hover:text-plum-700"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>

                      {item.badge > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            active ? "bg-white text-plum-700" : item.badgeTone
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Main Tab Content */}
          <section className="lg:col-span-9">
            {activeTab === "overview" && (
              <AdminOverviewTab
                stats={stats}
                loading={loadingStats}
                onSelectTab={setActiveTab}
              />
            )}

            {activeTab === "experts" && (
              <AdminExpertsTab onStatsChange={fetchStats} />
            )}

            {activeTab === "reports" && (
              <AdminReportsTab onStatsChange={fetchStats} />
            )}

            {activeTab === "categories" && (
              <AdminCategoriesTab onStatsChange={fetchStats} />
            )}

            {activeTab === "resources" && (
              <AdminResourcesTab onStatsChange={fetchStats} />
            )}

            {activeTab === "users" && (
              <AdminUsersTab onStatsChange={fetchStats} />
            )}
          </section>
        </div>
      </div>
    </Layout>
  );
}

export default AdminConsole;
