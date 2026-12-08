import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Clock,
  ExternalLink,
  FileText,
  PlayCircle,
  Search,
  Sparkles,
  X
} from "lucide-react";
import { toast } from "react-toastify";
import Layout from "../components/Layout";
import API from "../services/api";
import { formatDate } from "../utils/timeAgo";

const TYPE_FILTERS = [
  { key: "", label: "All Types" },
  { key: "article", label: "Article" },
  { key: "guide", label: "Guide" },
  { key: "video", label: "Video" }
];

function getTypeMeta(type) {
  if (type === "video") {
    return { label: "Video", icon: PlayCircle, badgeClass: "bg-amber-50 text-amber-800 border-amber-200" };
  }
  if (type === "guide") {
    return { label: "Guide", icon: Sparkles, badgeClass: "bg-expert-50 text-expert-700 border-expert-100" };
  }
  return { label: "Article", icon: FileText, badgeClass: "bg-plum-50 text-plum-700 border-plum-100" };
}

function HealthLibrary() {
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [activeResource, setActiveResource] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    API.get("/categories")
      .then((res) => {
        if (active && Array.isArray(res.data)) {
          setCategories(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedCategory) params.category = selectedCategory;
      if (selectedType) params.type = selectedType;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await API.get("/resources", { params });
      setResources(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load health resources.");
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedType, debouncedSearch]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const categoryNames = Array.from(
    new Set([
      ...categories.map((c) => c.name),
      ...resources.map((r) => r.category).filter(Boolean)
    ])
  );

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Banner */}
        <div className="hc-card p-6 sm:p-8 bg-gradient-to-br from-white to-plum-50/60">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5" />
              Health Education Library
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Trusted Guides for Adolescent &amp; Women&apos;s Health
            </h1>
            <p className="text-sm text-gray-600 leading-relaxed">
              Explore clear, age-appropriate articles, practical guides, and educational videos
              covering menstrual health, mental wellness, nutrition, and body confidence.
            </p>
          </div>

          {/* Search & Type Filters */}
          <div className="mt-6 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search articles, guides, or health topics..."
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
              {TYPE_FILTERS.map((tf) => (
                <button
                  key={tf.key || "all"}
                  type="button"
                  onClick={() => setSelectedType(tf.key)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                    selectedType === tf.key
                      ? "bg-plum-700 text-white border-plum-700"
                      : "bg-white text-gray-600 border-[#EFE7EB] hover:border-plum-200 hover:text-plum-700"
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                selectedCategory === ""
                  ? "bg-gray-900 text-white"
                  : "bg-white text-gray-600 border border-[#EFE7EB] hover:bg-plum-50"
              }`}
            >
              All Categories
            </button>
            {categoryNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedCategory(name)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedCategory === name
                    ? "bg-gray-900 text-white"
                    : "bg-white text-gray-600 border border-[#EFE7EB] hover:bg-plum-50"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Resource Grid */}
        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="hc-card p-6 animate-pulse space-y-3">
                <div className="flex justify-between">
                  <div className="h-5 w-24 bg-gray-200 rounded-full" />
                  <div className="h-5 w-16 bg-gray-100 rounded-full" />
                </div>
                <div className="h-6 w-3/4 bg-gray-200 rounded-lg" />
                <div className="h-16 w-full bg-gray-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : resources.length === 0 ? (
          <div className="hc-card p-12 text-center space-y-2">
            <BookOpen className="w-10 h-10 text-plum-700 mx-auto opacity-80" />
            <h2 className="text-lg font-bold text-gray-900">No resources matched</h2>
            <p className="text-sm text-gray-500">
              Try clearing your search or switching filters to explore all educational topics.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {resources.map((res) => {
              const typeMeta = getTypeMeta(res.type);
              const TypeIcon = typeMeta.icon;
              return (
                <article
                  key={res._id}
                  onClick={() => setActiveResource(res)}
                  className="hc-card p-6 flex flex-col justify-between cursor-pointer hover:border-plum-200 hover:shadow-md transition-all group"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F9] border border-[#EFE7EB] text-[11px] font-semibold text-gray-700">
                        {res.category || "General Wellness"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${typeMeta.badgeClass}`}
                      >
                        <TypeIcon className="w-3 h-3" />
                        {typeMeta.label}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-gray-900 group-hover:text-plum-700 transition leading-snug">
                      {res.title}
                    </h2>

                    <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                      {res.summary}
                    </p>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-[#EFE7EB] flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-gray-400">
                      <Clock className="w-3.5 h-3.5" />
                      {res.readTime || "3 min read"}
                    </span>
                    <span className="font-semibold text-plum-700 group-hover:underline">
                      Read {typeMeta.label.toLowerCase()} →
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Article Reader Modal */}
      {activeResource && (
        <div
          className="fixed inset-0 z-50 bg-gray-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveResource(null)}
        >
          <div
            className="hc-card w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 sm:p-8 relative space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveResource(null)}
              aria-label="Close reader"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-wrap items-center gap-2 pr-8">
              <span className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-xs font-semibold">
                {activeResource.category || "General Wellness"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F9] border border-[#EFE7EB] text-xs font-medium text-gray-600 capitalize">
                {activeResource.type || "article"}
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                <Clock className="w-3.5 h-3.5" />
                {activeResource.readTime || "3 min read"}
              </span>
              {activeResource.createdAt && (
                <span className="text-xs text-gray-400">
                  · {formatDate(activeResource.createdAt)}
                </span>
              )}
            </div>

            <h2 className="text-2xl font-bold text-gray-900 leading-snug">
              {activeResource.title}
            </h2>

            <p className="text-sm font-medium text-gray-600 bg-[#FAF8F9] p-4 rounded-xl border border-[#EFE7EB]">
              {activeResource.summary}
            </p>

            {activeResource.content && (
              <div className="text-sm sm:text-base text-gray-800 whitespace-pre-line leading-relaxed">
                {activeResource.content}
              </div>
            )}

            <div className="pt-4 border-t border-[#EFE7EB] flex flex-wrap items-center justify-between gap-3">
              {activeResource.link ? (
                <a
                  href={activeResource.link}
                  target="_blank"
                  rel="noreferrer"
                  className="hc-btn-primary"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open External Resource
                </a>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={() => setActiveResource(null)}
                className="hc-btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default HealthLibrary;
