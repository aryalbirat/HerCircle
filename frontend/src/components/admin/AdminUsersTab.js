import { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, CheckCircle2, Search, Trash2, Users, X } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import API from "../../services/api";
import { formatDate } from "../../utils/timeAgo";

const ROLE_FILTERS = [
  { key: "", label: "All" },
  { key: "user", label: "Members" },
  { key: "expert", label: "Experts" },
  { key: "admin", label: "Admins" }
];

function AdminUsersTab({ onStatsChange }) {
  const { user: currentUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (roleFilter) params.role = roleFilter;
      const res = await API.get("/admin/users", { params });
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.username || "").toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleToggleSuspend = async (targetUser) => {
    try {
      setActingId(targetUser._id);
      const res = await API.patch(`/admin/users/${targetUser._id}/suspend`);
      toast.success(res.data?.message || "Account status updated.");
      await fetchUsers();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed.");
    } finally {
      setActingId(null);
    }
  };

  const handleDeleteUser = async (targetId) => {
    try {
      setActingId(targetId);
      await API.delete(`/admin/users/${targetId}`);
      toast.success("Account deleted.");
      setConfirmDeleteId(null);
      await fetchUsers();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to delete account.");
    } finally {
      setActingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Users &amp; Experts</h2>
        <p className="text-sm text-gray-500">
          Manage member, expert, and administrator accounts across HerCircle.
        </p>
      </div>

      {/* Filters */}
      <div className="hc-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[#FAF8F9] border border-[#EFE7EB] self-start">
          {ROLE_FILTERS.map((rf) => (
            <button
              key={rf.key || "all"}
              type="button"
              onClick={() => setRoleFilter(rf.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                roleFilter === rf.key
                  ? "bg-plum-700 text-white"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {rf.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, username..."
            className="hc-input pl-9 pr-8 py-2 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="hc-card p-6 animate-pulse space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-10 bg-gray-100 rounded-lg" />
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="hc-card p-10 text-center space-y-2">
          <Users className="w-9 h-9 text-plum-700 mx-auto opacity-80" />
          <h3 className="text-base font-bold text-gray-900">No matching accounts</h3>
          <p className="text-sm text-gray-500">Try adjusting the role filter or search query.</p>
        </div>
      ) : (
        <div className="hc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFE7EB] bg-[#FAF8F9] text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-4">Account</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7EB] text-sm">
                {filteredUsers.map((u) => {
                  const isSelf = currentUser?._id === u._id;
                  return (
                    <tr key={u._id} className="hover:bg-[#FAF8F9]/70 transition">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-gray-900">
                          {u.name}{" "}
                          {isSelf && (
                            <span className="text-[11px] font-medium text-plum-700">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          @{u.username} · {u.email}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                              u.role === "expert"
                                ? "bg-expert-50 text-expert-700 border-expert-100"
                                : u.role === "admin"
                                ? "bg-plum-50 text-plum-700 border-plum-200"
                                : "bg-gray-100 text-gray-700 border-gray-200"
                            }`}
                          >
                            {u.role}
                          </span>

                          {u.role === "expert" && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                                u.approvalStatus === "approved"
                                  ? "bg-expert-50 text-expert-700"
                                  : u.approvalStatus === "rejected"
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {u.approvalStatus}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {u.isSuspended ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-semibold">
                            <Ban className="w-3 h-3" />
                            Suspended
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Active
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(u.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isSelf || actingId === u._id}
                            onClick={() => handleToggleSuspend(u)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                              u.isSuspended
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                            }`}
                          >
                            {u.isSuspended ? "Unsuspend" : "Suspend"}
                          </button>

                          {confirmDeleteId === u._id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={actingId === u._id}
                                onClick={() => handleDeleteUser(u._id)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 rounded-xl bg-gray-100 text-gray-600 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isSelf || actingId === u._id}
                              onClick={() => setConfirmDeleteId(u._id)}
                              aria-label={`Delete ${u.name}`}
                              className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminUsersTab;
