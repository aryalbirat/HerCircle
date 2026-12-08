import { useEffect, useState } from "react";
import {
  BadgeCheck,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  UserCircle
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

function Profile() {
  const { user, updateUserState } = useAuth();

  const [form, setForm] = useState({
    name: "",
    bio: "",
    specialty: "",
    qualifications: "",
    expertiseTags: "",
    experience: ""
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        bio: user.bio || "",
        specialty: user.specialty || "",
        qualifications: user.qualifications || "",
        expertiseTags: Array.isArray(user.expertiseTags)
          ? user.expertiseTags.join(", ")
          : "",
        experience: user.experience || ""
      });
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.warning("Name cannot be empty.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      bio: form.bio.trim()
    };

    if (user?.role === "expert") {
      payload.specialty = form.specialty.trim();
      payload.qualifications = form.qualifications.trim();
      payload.expertiseTags = form.expertiseTags;
      payload.experience = form.experience.trim();
    }

    try {
      setSavingProfile(true);
      const res = await API.put("/users/me", payload);
      if (res.data?.user) {
        updateUserState(res.data.user);
      }
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast.warning("Please fill in both password fields.");
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.warning("New password must be at least 6 characters.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.warning("New passwords do not match.");
      return;
    }

    try {
      setSavingPassword(true);
      await API.put("/users/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      toast.success("Password updated successfully.");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  if (!user) return null;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Account Header Card */}
        <div className="hc-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-plum-50 text-plum-700 border border-plum-100 flex items-center justify-center shrink-0">
              <UserCircle className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{user.name}</h1>
              <p className="text-xs text-gray-500">
                @{user.username} · {user.email}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold capitalize">
                  {user.role}
                </span>

                {user.role === "expert" && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                      user.approvalStatus === "approved"
                        ? "bg-expert-50 text-expert-700 border-expert-100"
                        : user.approvalStatus === "rejected"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-amber-50 text-amber-800 border-amber-200"
                    }`}
                  >
                    <BadgeCheck className="w-3.5 h-3.5" />
                    {user.approvalStatus}
                  </span>
                )}
              </div>
            </div>
          </div>

          {user.role === "user" && (
            <div className="p-3 rounded-xl bg-plum-50 border border-plum-100 flex items-center gap-2 text-xs text-plum-900">
              <ShieldCheck className="w-4 h-4 text-plum-700 shrink-0" />
              <span>Always shown as Anonymous publicly</span>
            </div>
          )}
        </div>

        {/* Profile Edit Form */}
        <form onSubmit={handleProfileSave} className="hc-card p-6 space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Profile Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="hc-input"
              required
            />
          </div>

          {user.role === "expert" && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Specialty
                  </label>
                  <input
                    type="text"
                    value={form.specialty}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, specialty: e.target.value }))
                    }
                    className="hc-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Qualifications
                  </label>
                  <input
                    type="text"
                    value={form.qualifications}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, qualifications: e.target.value }))
                    }
                    className="hc-input"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Expertise Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.expertiseTags}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, expertiseTags: e.target.value }))
                    }
                    placeholder="pcos, cramps, nutrition"
                    className="hc-input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Experience
                  </label>
                  <input
                    type="text"
                    value={form.experience}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, experience: e.target.value }))
                    }
                    className="hc-input"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Bio
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="Optional personal or professional bio..."
              className="hc-input resize-none"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button type="submit" disabled={savingProfile} className="hc-btn-primary">
              {savingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Profile
                </>
              )}
            </button>
          </div>
        </form>

        {/* Change Password Form */}
        <form onSubmit={handlePasswordChange} className="hc-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-plum-700" />
            <h2 className="text-lg font-bold text-gray-900">Change Password</h2>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Current Password
              </label>
              <input
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                }
                className="hc-input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                }
                className="hc-input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Confirm New Password
              </label>
              <input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                }
                className="hc-input"
                required
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button type="submit" disabled={savingPassword} className="hc-btn-secondary">
              {savingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Password"
              )}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
}

export default Profile;
