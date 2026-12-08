import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowUpWideNarrow,
  BookOpen,
  Clock,
  Flame,
  FolderHeart,
  MessageSquarePlus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  X
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import PostCard from "../components/PostCard";
import CreatePostModal from "../components/CreatePostModal";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";

const SORT_OPTIONS = [
  { key: "trending", label: "Trending", icon: Flame },
  { key: "latest", label: "Latest", icon: Clock },
  { key: "top", label: "Most Upvoted", icon: ArrowUpWideNarrow }
];

function CommunityFeed() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [experts, setExperts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [upvotingId, setUpvotingId] = useState(null);

  const [sort, setSort] = useState("trending");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);

  // Open modal automatically when navigated via /?compose=1
  useEffect(() => {
    if (searchParams.get("compose") === "1" && user?.role === "user") {
      setComposeOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("compose");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, user]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load categories and verified experts once
  useEffect(() => {
    let active = true;
    Promise.all([API.get("/categories"), API.get("/users/experts")])
      .then(([catRes, expRes]) => {
        if (!active) return;
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        setExperts(Array.isArray(expRes.data) ? expRes.data : []);
      })
      .catch(() => {
        // Non-blocking sidebar metadata
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchPosts = useCallback(async () => {
    try {
      setLoadingPosts(true);
      const params = { sort };
      if (selectedCategory) params.category = selectedCategory;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await API.get("/posts", { params });
      setPosts(Array.isArray(res.data?.posts) ? res.data.posts : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load discussions.");
    } finally {
      setLoadingPosts(false);
    }
  }, [sort, selectedCategory, debouncedSearch]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleAskAction = () => {
    if (!user) {
      toast.info("Sign in as a member to ask anonymously.");
      navigate("/login");
      return;
    }
    if (user.role !== "user") {
      toast.info("Only community members can create anonymous questions.");
      return;
    }
    setComposeOpen(true);
  };

  const handleToggleUpvote = async (postId) => {
    if (!user) {
      toast.info("Sign in to mark posts as helpful.");
      navigate("/login");
      return;
    }

    try {
      setUpvotingId(postId);
      const res = await API.patch(`/posts/${postId}/upvote`);
      const { upvoteCount, hasUpvoted } = res.data;
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, upvoteCount, hasUpvoted } : p))
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update upvote.");
    } finally {
      setUpvotingId(null);
    }
  };

  return (
    <Layout onOpenCreatePost={handleAskAction}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT SIDEBAR */}
          <aside className="hidden lg:block lg:col-span-3 space-y-5 sticky top-24">
            {/* Sort Navigation */}
            <div className="hc-card p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 px-2 mb-2.5">
                Feed Sort
              </p>
              <div className="space-y-1">
                {SORT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = sort === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSort(opt.key)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
                        active
                          ? "bg-plum-50 text-plum-700 font-semibold"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categories Filter */}
            <div className="hc-card p-4">
              <div className="flex items-center gap-2 px-2 mb-2.5">
                <FolderHeart className="w-4 h-4 text-plum-700" />
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Topics
                </p>
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("")}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm transition ${
                    selectedCategory === ""
                      ? "bg-plum-700 text-white font-semibold"
                      : "text-gray-600 hover:bg-plum-50 hover:text-plum-700"
                  }`}
                >
                  All Discussions
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.slug)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-sm transition ${
                      selectedCategory === cat.slug
                        ? "bg-plum-700 text-white font-semibold"
                        : "text-gray-600 hover:bg-plum-50 hover:text-plum-700"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Library Link & Privacy Promise */}
            <div className="hc-card p-4 space-y-3">
              <Link
                to="/resources"
                className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F9] border border-[#EFE7EB] hover:border-plum-200 hover:bg-plum-50/50 transition group"
              >
                <div className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-plum-700" />
                  <div>
                    <p className="text-sm font-semibold text-gray-900 group-hover:text-plum-700">
                      Health Library
                    </p>
                    <p className="text-[11px] text-gray-500">Curated guides &amp; videos</p>
                  </div>
                </div>
                <span className="text-plum-700 text-sm font-semibold">→</span>
              </Link>

              <div className="p-3 rounded-xl bg-plum-50 border border-plum-100 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-plum-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-plum-900">Privacy Promise</p>
                  <p className="text-[11px] text-plum-800/80 leading-relaxed mt-0.5">
                    Member identities are stripped at the API layer—only &quot;Anonymous&quot; is
                    shared.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* CENTER COLUMN */}
          <section className="lg:col-span-6 space-y-4">
            {/* Search & Ask Bar */}
            <div className="hc-card p-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search questions, symptoms, or topics..."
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

                {(!user || user.role === "user") && (
                  <button onClick={handleAskAction} className="hc-btn-primary shrink-0">
                    <Plus className="w-4 h-4" />
                    Ask Anonymously
                  </button>
                )}
              </div>

              {/* Mobile Sort & Category Controls */}
              <div className="lg:hidden space-y-2.5 pt-2 border-t border-[#EFE7EB]">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {SORT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setSort(opt.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
                          sort === opt.key
                            ? "bg-plum-700 text-white"
                            : "bg-[#FAF8F9] text-gray-600 border border-[#EFE7EB]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("")}
                    className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 ${
                      selectedCategory === ""
                        ? "bg-plum-100 text-plum-800 font-semibold"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    All Topics
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.slug)}
                      className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 ${
                        selectedCategory === cat.slug
                          ? "bg-plum-100 text-plum-800 font-semibold"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active Filter Pill */}
            {(selectedCategory || debouncedSearch) && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-gray-500">
                <span>
                  Showing {posts.length} {posts.length === 1 ? "discussion" : "discussions"}
                  {selectedCategory ? ` in "${selectedCategory}"` : ""}
                  {debouncedSearch ? ` matching "${debouncedSearch}"` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("");
                    setSearchInput("");
                  }}
                  className="text-plum-700 font-semibold hover:underline"
                >
                  Reset filters
                </button>
              </div>
            )}

            {/* Feed List */}
            {loadingPosts ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="hc-card p-5 animate-pulse space-y-3">
                    <div className="flex gap-2">
                      <div className="h-5 w-28 bg-gray-200 rounded-full" />
                      <div className="h-5 w-20 bg-gray-100 rounded-full" />
                    </div>
                    <div className="h-6 w-3/4 bg-gray-200 rounded-lg" />
                    <div className="space-y-2">
                      <div className="h-4 w-full bg-gray-100 rounded" />
                      <div className="h-4 w-5/6 bg-gray-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="hc-card p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-plum-50 text-plum-700 flex items-center justify-center mx-auto">
                  <MessageSquarePlus className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">No discussions found</h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">
                  {debouncedSearch || selectedCategory
                    ? "Try clearing your search or choosing another topic."
                    : "Be the first to start a safe, anonymous conversation in HerCircle."}
                </p>
                {(!user || user.role === "user") && (
                  <button onClick={handleAskAction} className="hc-btn-primary mt-2">
                    <Plus className="w-4 h-4" />
                    Ask Anonymously
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard
                    key={post._id}
                    post={post}
                    activeSort={sort}
                    upvoting={upvotingId === post._id}
                    onToggleUpvote={handleToggleUpvote}
                  />
                ))}
              </div>
            )}
          </section>

          {/* RIGHT SIDEBAR */}
          <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24">
            {/* Community Guidelines */}
            <div className="hc-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-plum-700" />
                <h3 className="font-bold text-sm text-gray-900">Community Guidelines</h3>
              </div>
              <ul className="text-xs text-gray-600 space-y-2 leading-relaxed">
                <li>• Be compassionate, respectful, and judgment-free.</li>
                <li>• Never ask for or share personally identifying details.</li>
                <li>• Flag harmful or misleading advice using Report.</li>
              </ul>
              <p className="text-[11px] text-gray-400 pt-2 border-t border-[#EFE7EB] leading-relaxed">
                Educational awareness only—seek urgent medical care for emergencies.
              </p>
            </div>

            {/* Verified Female Experts */}
            <div className="hc-card p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-expert-700" />
                  <h3 className="font-bold text-sm text-gray-900">Verified Experts</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-expert-50 text-expert-700 border border-expert-100 text-[11px] font-semibold">
                  {experts.length}
                </span>
              </div>

              {experts.length === 0 ? (
                <p className="text-xs text-gray-500">
                  Verified health professionals will appear here once approved.
                </p>
              ) : (
                <div className="space-y-3">
                  {experts.slice(0, 5).map((exp) => (
                    <div
                      key={exp._id}
                      className="p-3 rounded-xl bg-expert-50/50 border border-expert-100 space-y-1.5"
                    >
                      <p className="text-sm font-semibold text-gray-900">{exp.name}</p>
                      <p className="text-xs font-medium text-expert-700">{exp.specialty}</p>
                      {Array.isArray(exp.expertiseTags) && exp.expertiseTags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {exp.expertiseTags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full bg-white text-[10px] font-medium text-expert-800 border border-expert-100"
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
          </aside>
        </div>
      </div>

      <CreatePostModal isOpen={composeOpen} onClose={() => setComposeOpen(false)} />
    </Layout>
  );
}

export default CommunityFeed;
