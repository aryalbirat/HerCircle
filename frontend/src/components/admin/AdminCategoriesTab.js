import { useCallback, useEffect, useState } from "react";
import { Edit3, FolderHeart, Loader2, Plus, Sparkles, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import API from "../../services/api";

function AdminCategoriesTab({ onStatsChange }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    keywords: ""
  });

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/categories");
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: "", slug: "", description: "", keywords: "" });
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingId(cat._id);
    setForm({
      name: cat.name || "",
      slug: cat.slug || "",
      description: cat.description || "",
      keywords: Array.isArray(cat.keywords) ? cat.keywords.join(", ") : ""
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.warning("Category name is required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      keywords: form.keywords
    };
    if (form.slug.trim()) {
      payload.slug = form.slug.trim();
    }

    try {
      setSaving(true);
      if (editingId) {
        await API.put(`/categories/${editingId}`, payload);
        toast.success("Category updated.");
      } else {
        await API.post("/categories", payload);
        toast.success("Category created.");
      }
      setModalOpen(false);
      await fetchCategories();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/categories/${id}`);
      toast.success("Category deleted.");
      setConfirmDeleteId(null);
      await fetchCategories();
      if (onStatsChange) onStatsChange();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not delete category.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">
            Categories &amp; Classification Keywords
          </h2>
          <p className="text-sm text-gray-500">
            Keywords configured here power Algorithm 1&apos;s automatic post categorization.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="hc-btn-primary self-start">
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="hc-card p-5 animate-pulse space-y-3">
              <div className="h-5 w-36 bg-gray-200 rounded" />
              <div className="h-10 w-full bg-gray-100 rounded" />
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="hc-card p-10 text-center space-y-2">
          <FolderHeart className="w-9 h-9 text-plum-700 mx-auto opacity-80" />
          <h3 className="text-base font-bold text-gray-900">No categories yet</h3>
          <p className="text-sm text-gray-500">
            Create categories with keywords so posts are automatically tagged.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <div key={cat._id} className="hc-card p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">{cat.name}</h3>
                    <span className="text-xs font-mono text-gray-400">/{cat.slug}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      aria-label={`Edit ${cat.name}`}
                      className="p-1.5 rounded-lg text-gray-500 hover:text-plum-700 hover:bg-plum-50 transition"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {confirmDeleteId === cat._id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(cat._id)}
                          className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-gray-100 text-gray-600 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cat._id)}
                        aria-label={`Delete ${cat.name}`}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {cat.description && (
                  <p className="text-xs text-gray-600 leading-relaxed">{cat.description}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#EFE7EB]">
                {Array.isArray(cat.keywords) && cat.keywords.length > 0 ? (
                  cat.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2.5 py-0.5 rounded-full bg-plum-50 text-plum-700 border border-plum-100 text-[11px] font-medium"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] text-gray-400 italic">No keywords defined</span>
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
            className="hc-card w-full max-w-lg p-6 relative space-y-4"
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
              {editingId ? "Edit Category" : "Create Category"}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Menstrual Health"
                    className="hc-input"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="auto-generated if empty"
                    className="hc-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Short topic summary..."
                  className="hc-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Classification Keywords (comma-separated)
                </label>
                <textarea
                  rows={3}
                  value={form.keywords}
                  onChange={(e) => setForm((p) => ({ ...p, keywords: e.target.value }))}
                  placeholder="period, cramps, irregular periods, pcos, cycle"
                  className="hc-input resize-none"
                />
                <p className="text-[11px] text-plum-700 mt-1.5 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  These keywords drive Algorithm 1&apos;s automatic post classification.
                </p>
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
                    "Save Category"
                  ) : (
                    "Create Category"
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

export default AdminCategoriesTab;
