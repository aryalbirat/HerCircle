import { useCallback, useEffect, useState } from "react";
import { BookOpen, Clock, Edit3, ExternalLink, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import API from "../../services/api";

function AdminResourcesTab({ onStatsChange }) {
  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    summary: "",
    content: "",
    category: "General Wellness",
    type: "article",
    readTime: "3 min read",
    link: ""
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [resList, catList] = await Promise.all([
        API.get("/resources"),
        API.get("/categories")
      ]);
      setResources(Array.isArray(resList.data) ? resList.data : []);
      setCategories(Array.isArray(catList.data) ? catList.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load resources.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const categoryOptions = Array.from(
    new Set(["General Wellness", ...categories.map((c) => c.name)])
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      title: "",
      summary: "",
      content: "",
      category: categoryOptions[0] || "General Wellness",
      type: "article",
      readTime: "3 min read",
      link: ""
    });
    setModalOpen(true);
  };

  const openEditModal = (resItem) => {
    setEditingId(resItem._id);
    setForm({
      title: resItem.title || "",
      summary: resItem.summary || "",
      content: resItem.content || "",
      category: resItem.category || "General Wellness",
      type: resItem.type || "article",
      readTime: resItem.readTime || "3 min read",
      link: resItem.link || ""
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.summary.trim()) {
      toast.warning("Title and summary are required.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      summary: form.summary.trim(),
      content: form.content,
      category: form.category,
      type: form.type,
      readTime: form.readTime.trim() || "3 min read",
      link: form.link.trim()
    };

    try {
      setSaving(true);
      if (editingId) {
        await API.put(`/resources/${editingId}`, payload);
        toast.success("Resource updated.");
      } else {
        await API.post("/resources", payload);
        toast.success("Resource published.");
      }
      setModalOpen(false);
      await fetchData();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save resource.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/resources/${id}`);
      toast.success("Resource deleted.");
      setConfirmDeleteId(null);
      await fetchData();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete resource.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Health Education Library</h2>
          <p className="text-sm text-gray-500">
            Publish and maintain educational articles, guides, and videos.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="hc-btn-primary self-start">
          <Plus className="w-4 h-4" />
          Add Resource
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="hc-card p-5 animate-pulse space-y-2">
              <div className="h-5 w-48 bg-gray-200 rounded" />
              <div className="h-10 w-full bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : resources.length === 0 ? (
        <div className="hc-card p-10 text-center space-y-2">
          <BookOpen className="w-9 h-9 text-plum-700 mx-auto opacity-80" />
          <h3 className="text-base font-bold text-gray-900">No resources published yet</h3>
          <p className="text-sm text-gray-500">
            Add educational articles or guides for HerCircle members.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {resources.map((item) => (
            <div
              key={item._id}
              className="hc-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-[11px] font-semibold">
                    {item.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F9] border border-[#EFE7EB] text-[11px] font-medium text-gray-600 capitalize">
                    {item.type}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                    <Clock className="w-3 h-3" />
                    {item.readTime || "3 min read"}
                  </span>
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-expert-700 hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      External Link
                    </a>
                  )}
                </div>

                <h3 className="text-base font-bold text-gray-900">{item.title}</h3>
                <p className="text-xs text-gray-600 line-clamp-2">{item.summary}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="hc-btn-secondary py-1.5 px-3 text-xs"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>

                {confirmDeleteId === item._id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="hc-btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item._id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-gray-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="hc-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-gray-900">
              {editingId ? "Edit Health Resource" : "Add Health Resource"}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Understanding Your Menstrual Cycle"
                  className="hc-input"
                  required
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className="hc-input"
                  >
                    {categoryOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                    className="hc-input"
                  >
                    <option value="article">Article</option>
                    <option value="guide">Guide</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Read Time
                  </label>
                  <input
                    type="text"
                    value={form.readTime}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, readTime: e.target.value }))
                    }
                    placeholder="4 min read"
                    className="hc-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Summary *
                </label>
                <textarea
                  rows={2}
                  value={form.summary}
                  onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                  placeholder="Brief 1-2 sentence overview shown on cards..."
                  className="hc-input resize-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Educational Content
                </label>
                <textarea
                  rows={6}
                  value={form.content}
                  onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                  placeholder="Write the full formatted guide or article body..."
                  className="hc-input resize-y"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  External Reference / Video URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.link}
                  onChange={(e) => setForm((p) => ({ ...p, link: e.target.value }))}
                  placeholder="https://..."
                  className="hc-input"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="hc-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="hc-btn-primary">
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : editingId ? (
                    "Save Resource"
                  ) : (
                    "Publish Resource"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminResourcesTab;
