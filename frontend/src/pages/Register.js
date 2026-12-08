import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Stethoscope,
  UserCheck
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

const SPECIALTY_OPTIONS = [
  "Menstrual Health",
  "Mental Wellness",
  "Nutrition & Body Image",
  "Adolescent Health",
  "General Wellness",
  "Other"
];

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [roleTab, setRoleTab] = useState("user");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    specialty: "Menstrual Health",
    customSpecialty: "",
    qualifications: "",
    expertiseTags: "",
    experience: "",
    bio: ""
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Name, email, and password are required.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const finalSpecialty =
      form.specialty === "Other" ? form.customSpecialty.trim() : form.specialty;

    if (roleTab === "expert") {
      if (!finalSpecialty || !form.qualifications.trim() || !form.bio.trim()) {
        setError("Health experts must provide specialty, qualifications, and a short bio.");
        return;
      }
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: roleTab
    };

    if (roleTab === "expert") {
      payload.specialty = finalSpecialty;
      payload.qualifications = form.qualifications.trim();
      payload.expertiseTags = form.expertiseTags;
      payload.experience = form.experience.trim();
      payload.bio = form.bio.trim();
    }

    try {
      setSubmitting(true);
      const createdUser = await register(payload);

      if (createdUser.role === "expert") {
        toast.success("Expert application submitted! Awaiting admin approval.");
        navigate("/expert", { replace: true });
      } else {
        toast.success("Welcome to HerCircle! Your anonymous profile is ready.");
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-4 py-10 sm:py-14">
        <div className="hc-card p-6 sm:p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Join HerCircle</h1>
            <p className="text-sm text-gray-500 mt-1">
              Choose how you would like to participate in our community
            </p>
          </div>

          {/* Two-tab switcher */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#FAF8F9] border border-[#EFE7EB] mb-6">
            <button
              type="button"
              onClick={() => {
                setRoleTab("user");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition ${
                roleTab === "user"
                  ? "bg-white text-plum-700 shadow-sm border border-[#EFE7EB]"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Member (Anonymous)
            </button>

            <button
              type="button"
              onClick={() => {
                setRoleTab("expert");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition ${
                roleTab === "expert"
                  ? "bg-white text-expert-700 shadow-sm border border-expert-100"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <Stethoscope className="w-4 h-4" />
              Health Expert
            </button>
          </div>

          {/* Role Callout */}
          {roleTab === "user" ? (
            <div className="mb-5 p-3.5 rounded-xl bg-plum-50 border border-plum-100 flex items-start gap-2.5 text-xs sm:text-sm text-plum-900">
              <ShieldCheck className="w-4 h-4 text-plum-700 shrink-0 mt-0.5" />
              <span>
                Your real name is never shown on posts or comments—only{" "}
                <strong>&apos;Anonymous&apos;</strong> is visible to the community.
              </span>
            </div>
          ) : (
            <div className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
              <UserCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                Expert accounts require Administrator approval before posting verified
                responses.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder={roleTab === "expert" ? "Dr. Ananya Sharma" : "Your name (private)"}
                  className="hc-input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="hc-input"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="At least 6 characters"
                    className="hc-input pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  className="hc-input"
                  required
                />
              </div>
            </div>

            {roleTab === "expert" && (
              <div className="pt-3 border-t border-[#EFE7EB] space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Primary Specialty *
                    </label>
                    <select
                      name="specialty"
                      value={form.specialty}
                      onChange={handleChange}
                      className="hc-input"
                    >
                      {SPECIALTY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Qualifications *
                    </label>
                    <input
                      type="text"
                      name="qualifications"
                      value={form.qualifications}
                      onChange={handleChange}
                      placeholder="e.g., MBBS, MD (OB-GYN)"
                      className="hc-input"
                      required
                    />
                  </div>
                </div>

                {form.specialty === "Other" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Custom Specialty *
                    </label>
                    <input
                      type="text"
                      name="customSpecialty"
                      value={form.customSpecialty}
                      onChange={handleChange}
                      placeholder="Enter your health specialty"
                      className="hc-input"
                      required
                    />
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Expertise Tags
                    </label>
                    <input
                      type="text"
                      name="expertiseTags"
                      value={form.expertiseTags}
                      onChange={handleChange}
                      placeholder="pcos, cramps, irregular cycles"
                      className="hc-input"
                    />
                    <p className="text-[11px] text-gray-400 mt-1">
                      Comma-separated keywords for matching questions
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Experience
                    </label>
                    <input
                      type="text"
                      name="experience"
                      value={form.experience}
                      onChange={handleChange}
                      placeholder="e.g., 6 years clinical practice"
                      className="hc-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Professional Bio *
                  </label>
                  <textarea
                    name="bio"
                    rows={3}
                    value={form.bio}
                    onChange={handleChange}
                    placeholder="Briefly describe your background and areas you support..."
                    className="hc-input resize-none"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3 rounded-xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-60 ${
                roleTab === "expert"
                  ? "bg-expert-700 hover:bg-expert-800"
                  : "bg-plum-700 hover:bg-plum-800"
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account...
                </>
              ) : roleTab === "expert" ? (
                "Submit Expert Application"
              ) : (
                "Create Anonymous Account"
              )}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-plum-700 font-semibold hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}

export default Register;
