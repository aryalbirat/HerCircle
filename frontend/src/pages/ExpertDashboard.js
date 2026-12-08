import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowBigUp,
  ArrowUpWideNarrow,
  BadgeCheck,
  Clock,
  Flame,
  History,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Stethoscope,
  X
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import { timeAgo } from "../utils/timeAgo";

const SORT_OPTIONS = [
  { key: "trending", label: "Trending", icon: Flame },
  { key: "latest", label: "Latest", icon: Clock },
  { key: "top", label: "Most Upvoted", icon: ArrowUpWideNarrow }
];

function ExpertDashboard() {
  const { user, refreshUser } = useAuth();
  const isApproved = user?.approvalStatus === "approved";

  const [checkingStatus, setCheckingStatus] = useState(false);
  const [activeTab, setActiveTab] = useState("attention");

  // Attention Requests state
  const [attentionFilter, setAttentionFilter] = useState("all");
  const [attentionPosts, setAttentionPosts] = useState([]);
  const [loadingAttention, setLoadingAttention] = useState(false);

  // Contributions state
  const [contributions, setContributions] = useState([]);
  const [loadingContributions, setLoadingContributions] = useState(false);

  // Summary counts
  const [counts, setCounts] = useState({
    attention: 0,
    recommended: 0,
    contributions: 0
  });

  // Embedded Community Feed state
  const [feedPosts, setFeedPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [feedSort, setFeedSort] = useState("trending");
  const [feedCategory, setFeedCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [upvotingId, setUpvotingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleCheckApproval = async () => {
    try {
      setCheckingStatus(true);
      const updated = await refreshUser();
      if (updated?.approvalStatus === "approved") {
        toast.success("Congratulations! Your expert account is now approved.");
      } else if (updated?.approvalStatus === "rejected") {
        toast.error("Your expert application was not approved.");
      } else {
        toast.info("Your application is still pending administrator review.");
      }
    } finally {
      setCheckingStatus(false);
    }
  };

  // Fetch initial summary counts & categories ONLY when approved
  useEffect(() => {
    if (!isApproved) return;
    let active = true;

    Promise.all([
      API.get("/posts/expert/attention-requests", { params: { filter: "all" } }),
      API.get("/posts/expert/contributions"),
      API.get("/categories")
    ])
      .then(([attRes, contribRes, catRes]) => {
        if (!active) return;
        const attList = Array.isArray(attRes.data?.posts) ? attRes.data.posts : [];
        const contribList = Array.isArray(contribRes.data?.contributions)
          ? contribRes.data.contributions
          : [];
        setAttentionPosts(attList);
        setContributions(contribList);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        setCounts({
          attention: attList.length,
          recommended: attList.filter((p) => p.isRecommendedForMe).length,
          contributions: contribList.length
        });
      })
      .catch(() => {
        // Handled per-tab when active
      });

    return () => {
      active = false;
    };
  }, [isApproved]);

  // Fetch attention requests on filter/tab change (strictly guarded)
  const fetchAttentionRequests = useCallback(async () => {
    if (!isApproved) return;
    try {
      setLoadingAttention(true);
      const res = await API.get("/posts/expert/attention-requests", {
        params: { filter: attentionFilter }
      });
      const list = Array.isArray(res.data?.posts) ? res.data.posts : [];
      setAttentionPosts(list);
      if (attentionFilter === "all") {
        setCounts((prev) => ({
          ...prev,
          attention: list.length,
          recommended: list.filter((p) => p.isRecommendedForMe).length
        }));
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load attention requests.");
    } finally {
      setLoadingAttention(false);
    }
  }, [isApproved, attentionFilter]);

  useEffect(() => {
    if (isApproved && activeTab === "attention") {
      fetchAttentionRequests();
    }
  }, [isApproved, activeTab, fetchAttentionRequests]);

  // Fetch contributions when contributions tab active
  const fetchContributions = useCallback(async () => {
    if (!isApproved) return;
    try {
      setLoadingContributions(true);
      const res = await API.get("/posts/expert/contributions");
      const list = Array.isArray(res.data?.contributions)
        ? res.data.contributions
        : [];
      setContributions(list);
      setCounts((prev) => ({ ...prev, contributions: list.length }));
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load contribution history.");
    } finally {
      setLoadingContributions(false);
    }
  }, [isApproved]);

  useEffect(() => {
    if (isApproved && activeTab === "contributions") {
      fetchContributions();
    }
  }, [isApproved, activeTab, fetchContributions]);

  // Fetch embedded community feed when community tab active
  const fetchFeed = useCallback(async () => {
    if (!isApproved) return;
    try {
      setLoadingFeed(true);
      const params = { sort: feedSort };
      if (feedCategory) params.category = feedCategory;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await API.get("/posts", { params });
      setFeedPosts(Array.isArray(res.data?.posts) ? res.data.posts : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load community feed.");
    } finally {
      setLoadingFeed(false);
    }
  }, [isApproved, feedSort, feedCategory, debouncedSearch]);

  useEffect(() => {
    if (isApproved && activeTab === "community") {
      fetchFeed();
    }
  }, [isApproved, activeTab, fetchFeed]);

  const handleToggleUpvote = async (postId) => {
    try {
      setUpvotingId(postId);
      const res = await API.patch(`/posts/${postId}/upvote`);
      const { upvoteCount, hasUpvoted } = res.data;
      setFeedPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, upvoteCount, hasUpvoted } : p))
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update upvote.");
    } finally {
      setUpvotingId(null);
    }
  };

  // ================= APPROVAL GATE: PENDING =================
  if (user?.approvalStatus === "pending") {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <div className="hc-card p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold mb-2">
                  Pending Administrator Approval
                </span>
                <h1 className="text-2xl font-bold text-gray-900">
                  Your Expert Application is Under Review
                </h1>
                <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                  To protect our adolescent community, an administrator verifies every health
                  professional&apos;s credentials before granting Verified Expert reply access.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF8F9] border border-[#EFE7EB] space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Submitted Credentials
              </p>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-gray-400 block">Specialty</span>
                  <span className="font-semibold text-gray-900">
                    {user.specialty || "Not specified"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-400 block">Qualifications</span>
                  <span className="font-semibold text-gray-900">
                    {user.qualifications || "Not specified"}
                  </span>
                </div>
                {user.experience && (
                  <div>
                    <span className="text-xs text-gray-400 block">Experience</span>
                    <span className="font-medium text-gray-800">{user.experience}</span>
                  </div>
                )}
              </div>

              {Array.isArray(user.expertiseTags) && user.expertiseTags.length > 0 && (
                <div>
                  <span className="text-xs text-gray-400 block mb-1.5">Expertise Tags</span>
                  <div className="flex flex-wrap gap-1.5">
                    {user.expertiseTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-[#EFE7EB] text-xs font-medium text-gray-700"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {user.bio && (
                <div>
                  <span className="text-xs text-gray-400 block mb-1">Bio</span>
                  <p className="text-sm text-gray-700 leading-relaxed">{user.bio}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCheckApproval}
                disabled={checkingStatus}
                className="hc-btn-primary"
              >
                {checkingStatus ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Check Approval Status
                  </>
                )}
              </button>

              <Link to="/profile" className="hc-btn-secondary">
                Edit Profile
              </Link>

              <Link to="/" className="hc-btn-secondary">
                Browse Community (Read-Only)
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // ================= APPROVAL GATE: REJECTED =================
  if (user?.approvalStatus === "rejected") {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
          <div className="hc-card p-6 sm:p-8 space-y-5 border-rose-200">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold mb-2">
                  Application Not Approved
                </span>
                <h1 className="text-2xl font-bold text-gray-900">
                  Expert Verification Declined
                </h1>
                <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                  Your current expert application was not approved by an administrator. You may
                  update your credentials in your profile or explore our Health Education Library.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/profile" className="hc-btn-primary">
                Update Profile Details
              </Link>
              <Link to="/resources" className="hc-btn-secondary">
                Browse Health Library
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // ================= APPROVED EXPERT DASHBOARD =================
  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Top Expert Banner */}
        <div className="hc-card p-6 sm:p-7 border-expert-100 bg-gradient-to-br from-white via-white to-expert-50/70">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-expert-700 text-white text-xs font-semibold">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Verified Expert
                </span>
                <span className="text-xs font-semibold text-expert-700">
                  {user?.specialty}
                </span>
                {user?.qualifications && (
                  <span className="text-xs text-gray-500">· {user.qualifications}</span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Welcome, {user?.name}
              </h1>

              {Array.isArray(user?.expertiseTags) && user.expertiseTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {user.expertiseTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-expert-100 text-xs font-medium text-expert-800"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs text-gray-500 leading-relaxed pt-1">
                Educational guidance reminder: your verified replies provide supportive health
                awareness and do not constitute formal medical diagnosis or emergency care.
              </p>
            </div>

            {/* Summary KPI Chips */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="p-3.5 rounded-2xl bg-white border border-[#EFE7EB] text-center min-w-[100px]">
                <p className="text-2xl font-bold text-gray-900">{counts.attention}</p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  Attention Requests
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-expert-50 border border-expert-100 text-center min-w-[100px]">
                <p className="text-2xl font-bold text-expert-700">{counts.recommended}</p>
                <p className="text-[11px] font-medium text-expert-800 mt-0.5">
                  Recommended
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-[#EFE7EB] text-center min-w-[100px]">
                <p className="text-2xl font-bold text-plum-700">{counts.contributions}</p>
                <p className="text-[11px] font-medium text-gray-500 mt-0.5">
                  My Replies
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#EFE7EB] pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("attention")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "attention"
                ? "bg-expert-700 text-white shadow-sm"
                : "bg-white text-gray-600 border border-[#EFE7EB] hover:bg-expert-50 hover:text-expert-700"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Attention Requests
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === "attention"
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {counts.attention}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("community")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "community"
                ? "bg-expert-700 text-white shadow-sm"
                : "bg-white text-gray-600 border border-[#EFE7EB] hover:bg-expert-50 hover:text-expert-700"
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            Community Feed
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("contributions")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === "contributions"
                ? "bg-expert-700 text-white shadow-sm"
                : "bg-white text-gray-600 border border-[#EFE7EB] hover:bg-expert-50 hover:text-expert-700"
            }`}
          >
            <History className="w-4 h-4" />
            My Contribution History
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === "contributions"
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {counts.contributions}
            </span>
          </button>
        </div>

        {/* TAB 1: ATTENTION REQUESTS */}
        {activeTab === "attention" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-white border border-[#EFE7EB]">
                <button
                  type="button"
                  onClick={() => setAttentionFilter("all")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    attentionFilter === "all"
                      ? "bg-expert-700 text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  All Requests
                </button>
                <button
                  type="button"
                  onClick={() => setAttentionFilter("recommended")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    attentionFilter === "recommended"
                      ? "bg-expert-700 text-white"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Recommended for Me (Cosine Match)
                </button>
              </div>

              <button
                type="button"
                onClick={fetchAttentionRequests}
                className="hc-btn-secondary py-1.5 px-3 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh
              </button>
            </div>

            {loadingAttention ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="hc-card p-6 animate-pulse space-y-3">
                    <div className="h-5 w-40 bg-gray-200 rounded-full" />
                    <div className="h-6 w-2/3 bg-gray-200 rounded-lg" />
                    <div className="h-12 w-full bg-gray-100 rounded" />
                  </div>
                ))}
              </div>
            ) : attentionPosts.length === 0 ? (
              <div className="hc-card p-10 text-center space-y-2">
                <Sparkles className="w-9 h-9 text-expert-700 mx-auto opacity-80" />
                <h2 className="text-lg font-bold text-gray-900">
                  {attentionFilter === "recommended"
                    ? "No specialty-matched attention requests right now"
                    : "No open expert attention requests"}
                </h2>
                <p className="text-sm text-gray-500">
                  {attentionFilter === "recommended"
                    ? "Switch to All Requests or browse the Community Feed to assist other members."
                    : "Members who request verified expert guidance will appear here."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {attentionPosts.map((post) => (
                  <article
                    key={post._id}
                    className={`hc-card p-5 sm:p-6 space-y-3 transition ${
                      post.isRecommendedForMe ? "border-expert-200 bg-expert-50/20" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold">
                        {post.category || "General Wellness"}
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                        <Shield className="w-3.5 h-3.5 text-gray-400" />
                        {post.authorDisplay || "Anonymous"}
                      </span>

                      <span className="text-xs text-gray-400">
                        · {timeAgo(post.attentionRequestedAt || post.createdAt)}
                      </span>

                      {post.isRecommendedForMe && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-expert-700 text-white text-xs font-semibold">
                          <Sparkles className="w-3 h-3" />
                          Recommended ({Math.round((post.matchScore || 0) * 100)}% match)
                        </span>
                      )}

                      {post.hasExpertReply && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-expert-50 text-expert-700 border border-expert-100 text-xs font-semibold">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          Expert Replied
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-gray-900">{post.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                      {post.content}
                    </p>

                    <div className="pt-3 border-t border-[#EFE7EB] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4 text-xs text-gray-500 font-medium">
                        <span className="inline-flex items-center gap-1">
                          <ArrowBigUp className="w-4 h-4 text-plum-700" />
                          {post.upvoteCount ?? 0} Helpful
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5" />
                          {post.commentCount ?? 0} Replies
                        </span>
                      </div>

                      <Link
                        to={`/post/${post._id}`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-expert-700 text-white text-xs font-semibold hover:bg-expert-800 transition"
                      >
                        <BadgeCheck className="w-4 h-4" />
                        Respond as Verified Expert
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: EMBEDDED COMMUNITY FEED */}
        {activeTab === "community" && (
          <div className="space-y-4">
            <div className="hc-card p-4 space-y-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search community discussions..."
                    className="hc-input pl-10 pr-9"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput("")}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {SORT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setFeedSort(opt.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                          feedSort === opt.key
                            ? "bg-plum-700 text-white border-plum-700"
                            : "bg-white text-gray-600 border-[#EFE7EB] hover:bg-plum-50"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EFE7EB]">
                <button
                  type="button"
                  onClick={() => setFeedCategory("")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    feedCategory === ""
                      ? "bg-gray-900 text-white"
                      : "bg-[#FAF8F9] text-gray-600 border border-[#EFE7EB]"
                  }`}
                >
                  All Topics
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setFeedCategory(cat.slug)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      feedCategory === cat.slug
                        ? "bg-gray-900 text-white"
                        : "bg-[#FAF8F9] text-gray-600 border border-[#EFE7EB]"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {loadingFeed ? (
              <div className="space-y-3">
                {[1, 2].map((n) => (
                  <div key={n} className="hc-card p-6 animate-pulse space-y-3">
                    <div className="h-5 w-32 bg-gray-200 rounded-full" />
                    <div className="h-6 w-3/4 bg-gray-200 rounded-lg" />
                    <div className="h-12 w-full bg-gray-100 rounded" />
                  </div>
                ))}
              </div>
            ) : feedPosts.length === 0 ? (
              <div className="hc-card p-10 text-center text-sm text-gray-500">
                No discussions match your current filters.
              </div>
            ) : (
              <div className="space-y-4">
                {feedPosts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    activeSort={feedSort}
                    upvoting={upvotingId === post._id}
                    onToggleUpvote={handleToggleUpvote}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MY CONTRIBUTION HISTORY */}
        {activeTab === "contributions" && (
          <div className="space-y-4">
            {loadingContributions ? (
              <div className="space-y-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="hc-card p-6 animate-pulse space-y-3">
                    <div className="h-5 w-48 bg-gray-200 rounded" />
                    <div className="h-12 w-full bg-gray-100 rounded" />
                  </div>
                ))}
              </div>
            ) : contributions.length === 0 ? (
              <div className="hc-card p-10 text-center space-y-2">
                <History className="w-9 h-9 text-expert-700 mx-auto opacity-80" />
                <h2 className="text-lg font-bold text-gray-900">
                  No verified contributions yet
                </h2>
                <p className="text-sm text-gray-500">
                  Your public Verified Expert responses will be logged here for easy follow-up.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {contributions.map(({ comment, post }) => (
                  <div key={comment._id} className="hc-card p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-expert-50 text-expert-700 border border-expert-100 text-xs font-semibold">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          Your Reply
                        </span>
                        {post?.category && (
                          <span className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold">
                            {post.category}
                          </span>
                        )}
                        <span className="text-xs text-gray-400">
                          {timeAgo(comment.createdAt)}
                        </span>
                      </div>

                      {post?._id && (
                        <Link
                          to={`/post/${post._id}`}
                          className="text-xs font-semibold text-expert-700 hover:underline"
                        >
                          View Thread →
                        </Link>
                      )}
                    </div>

                    <p className="text-sm font-bold text-gray-900">
                      {post ? post.title : "Original post unavailable"}
                    </p>

                    <div className="p-3.5 rounded-xl bg-expert-50/60 border border-expert-100 text-sm text-gray-800 whitespace-pre-line leading-relaxed">
                      {comment.content}
                    </div>

                    {post && (
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <ArrowBigUp className="w-4 h-4 text-plum-700" />
                          {post.upvoteCount ?? 0} Helpful
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5" />
                          {post.commentCount ?? 0} Replies
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}

export default ExpertDashboard;
