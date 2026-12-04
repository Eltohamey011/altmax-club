import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import "./HomepageBuilder.css";

const SECTION_TYPES = [
  { value: "featured_products", label: "Featured Products" },
  { value: "new_arrivals", label: "New Arrivals" },
  { value: "best_sellers", label: "Best Sellers" },
  { value: "trending_now", label: "Trending Now" },
  { value: "category_showcase", label: "Category Showcase" },
  { value: "sale_products", label: "Sale Products" },
  { value: "custom_collection", label: "Custom Collection" },
  { value: "announcement", label: "Announcement" },
];

const DEFAULT_CONFIG = {
  title: "New Section",
  description: "",
  enabled: true,
  layout: "grid",
  columns: 4,
  background: "#080808",
  text_color: "#ffffff",
  button_text: "SHOP NOW",
  button_link: "",
  product_ids: [],
};

function HomepageBuilder() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(DEFAULT_CONFIG);
  const [sectionType, setSectionType] = useState("featured_products");

  useEffect(() => {
    loadSections();
  }, []);

  async function loadSections() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("homepage_sections")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      setError(error.message);
      setSections([]);
    } else {
      setSections(data || []);
    }

    setLoading(false);
  }

  function notify(message) {
    setSuccess(message);
    setTimeout(() => setSuccess(""), 3000);
  }

  function resetForm() {
    setEditingId(null);
    setSectionType("featured_products");
    setForm(DEFAULT_CONFIG);
  }

  function editSection(section) {
    setEditingId(section.id);
    setSectionType(section.section_type);
    setForm({
      ...DEFAULT_CONFIG,
      ...(section.draft_config || {}),
    });

    document
      .getElementById("homepage-builder-editor")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  async function saveSection() {
    if (!form.title.trim()) {
      setError("Please enter a section title.");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      section_type: sectionType,
      draft_config: form,
      updated_at: new Date().toISOString(),
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("homepage_sections")
        .update(payload)
        .eq("id", editingId);
    } else {
      result = await supabase
        .from("homepage_sections")
        .insert({
          ...payload,
          sort_order: sections.length,
        });
    }

    if (result.error) {
      setError(result.error.message);
    } else {
      notify("Draft saved successfully.");
      resetForm();
      await loadSections();
    }

    setSaving(false);
  }

  async function publishSection(section) {
    const { error } = await supabase
      .from("homepage_sections")
      .update({
        published_config: section.draft_config,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", section.id);

    if (error) {
      setError(error.message);
      return;
    }

    notify("Section published successfully.");
    await loadSections();
  }

  async function unpublishSection(section) {
    const { error } = await supabase
      .from("homepage_sections")
      .update({
        published_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", section.id);

    if (error) {
      setError(error.message);
      return;
    }

    notify("Section unpublished.");
    await loadSections();
  }

  async function deleteSection(id) {
    if (!window.confirm("Delete this homepage section permanently?")) {
      return;
    }

    const { error } = await supabase
      .from("homepage_sections")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    notify("Section deleted.");
    await loadSections();
  }

  async function duplicateSection(section) {
    const { error } = await supabase
      .from("homepage_sections")
      .insert({
        section_type: section.section_type,
        draft_config: {
          ...section.draft_config,
          title: `${section.draft_config?.title || "Section"} Copy`,
        },
        sort_order: sections.length,
      });

    if (error) {
      setError(error.message);
      return;
    }

    notify("Section duplicated as a draft.");
    await loadSections();
  }

  async function moveSection(index, direction) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= sections.length) {
      return;
    }

    const updated = [...sections];
    [updated[index], updated[targetIndex]] = [
      updated[targetIndex],
      updated[index],
    ];

    const updates = updated.map((section, position) => ({
      id: section.id,
      sort_order: position,
    }));

    setSections(updated);

    for (const item of updates) {
      const { error } = await supabase
        .from("homepage_sections")
        .update({ sort_order: item.sort_order })
        .eq("id", item.id);

      if (error) {
        setError(error.message);
        await loadSections();
        return;
      }
    }

    notify("Section order updated.");
  }

  const updateForm = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  return (
    <div className="homepage-builder">

      <div className="homepage-builder-header">
        <div>
          <span className="homepage-builder-eyebrow">
            ALTMAX CLUB / STORE DESIGN
          </span>

          <h1>Homepage Builder</h1>

          <p>
            Build, customize and manage your storefront homepage.
          </p>
        </div>

        <div className="homepage-builder-count">
          <strong>{sections.length}</strong>
          <span>SECTIONS</span>
        </div>
      </div>

      {error && (
        <div className="homepage-builder-message error">
          {error}
        </div>
      )}

      {success && (
        <div className="homepage-builder-message success">
          {success}
        </div>
      )}

      <div className="homepage-builder-content">

        <section className="homepage-builder-panel">
          <div className="homepage-builder-panel-heading">
            <div>
              <h2>Homepage Sections</h2>
              <p>Manage the order and publishing status of your sections.</p>
            </div>

            <button
              className="homepage-builder-primary"
              onClick={resetForm}
            >
              + ADD SECTION
            </button>
          </div>

          {loading ? (
            <div className="homepage-builder-empty">
              Loading homepage sections...
            </div>
          ) : sections.length === 0 ? (
            <div className="homepage-builder-empty">
              <h3>No sections created yet</h3>
              <p>Create your first homepage section to get started.</p>
            </div>
          ) : (
            <div className="homepage-builder-list">
              {sections.map((section, index) => {
                const config = section.draft_config || {};
                const isPublished = Boolean(section.published_at);

                return (
                  <div
                    className="homepage-builder-section-card"
                    key={section.id}
                  >
                    <div className="homepage-builder-order">
                      <button
                        onClick={() => moveSection(index, -1)}
                        disabled={index === 0}
                        title="Move up"
                      >
                        ↑
                      </button>

                      <span>{index + 1}</span>

                      <button
                        onClick={() => moveSection(index, 1)}
                        disabled={index === sections.length - 1}
                        title="Move down"
                      >
                        ↓
                      </button>
                    </div>

                    <div className="homepage-builder-section-info">
                      <span className="homepage-builder-type">
                        {section.section_type.replaceAll("_", " ")}
                      </span>

                      <h3>{config.title || "Untitled Section"}</h3>

                      <p>
                        {config.description || "No description"}
                      </p>

                      <div className="homepage-builder-statuses">
                        <span className={isPublished ? "published" : "draft"}>
                          {isPublished ? "PUBLISHED" : "DRAFT"}
                        </span>

                        <span className={config.enabled ? "enabled" : "disabled"}>
                          {config.enabled ? "ENABLED" : "DISABLED"}
                        </span>
                      </div>
                    </div>

                    <div className="homepage-builder-actions">
                      <button onClick={() => editSection(section)}>
                        EDIT
                      </button>

                      <button onClick={() => duplicateSection(section)}>
                        DUPLICATE
                      </button>

                      {isPublished ? (
                        <button
                          className="unpublish"
                          onClick={() => unpublishSection(section)}
                        >
                          UNPUBLISH
                        </button>
                      ) : (
                        <button
                          className="publish"
                          onClick={() => publishSection(section)}
                        >
                          PUBLISH
                        </button>
                      )}

                      <button
                        className="delete"
                        onClick={() => deleteSection(section.id)}
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section
          className="homepage-builder-panel"
          id="homepage-builder-editor"
        >
          <div className="homepage-builder-panel-heading">
            <div>
              <h2>
                {editingId ? "Edit Section" : "Create New Section"}
              </h2>

              <p>
                Changes are saved as drafts until published.
              </p>
            </div>

            {editingId && (
              <button
                className="homepage-builder-secondary"
                onClick={resetForm}
              >
                CANCEL
              </button>
            )}
          </div>

          <div className="homepage-builder-form">

            <label>
              Section Type

              <select
                value={sectionType}
                onChange={(e) => setSectionType(e.target.value)}
              >
                {SECTION_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Section Title

              <input
                value={form.title}
                onChange={(e) => updateForm("title", e.target.value)}
                placeholder="Enter section title"
              />
            </label>

            <label>
              Description

              <textarea
                value={form.description}
                onChange={(e) => updateForm("description", e.target.value)}
                placeholder="Enter section description"
                rows={3}
              />
            </label>

            <div className="homepage-builder-form-grid">

              <label>
                Layout

                <select
                  value={form.layout}
                  onChange={(e) => updateForm("layout", e.target.value)}
                >
                  <option value="grid">Grid</option>
                  <option value="carousel">Carousel</option>
                  <option value="banner">Banner</option>
                  <option value="list">List</option>
                </select>
              </label>

              <label>
                Grid Columns

                <select
                  value={form.columns}
                  onChange={(e) =>
                    updateForm("columns", Number(e.target.value))
                  }
                >
                  <option value={2}>2 Columns</option>
                  <option value={3}>3 Columns</option>
                  <option value={4}>4 Columns</option>
                  <option value={5}>5 Columns</option>
                </select>
              </label>

              <label>
                Background Color

                <input
                  type="color"
                  value={form.background}
                  onChange={(e) =>
                    updateForm("background", e.target.value)
                  }
                />
              </label>

              <label>
                Text Color

                <input
                  type="color"
                  value={form.text_color}
                  onChange={(e) =>
                    updateForm("text_color", e.target.value)
                  }
                />
              </label>

            </div>

            <label>
              Button Text

              <input
                value={form.button_text}
                onChange={(e) =>
                  updateForm("button_text", e.target.value)
                }
                placeholder="SHOP NOW"
              />
            </label>

            <label>
              Button Link

              <input
                value={form.button_link}
                onChange={(e) =>
                  updateForm("button_link", e.target.value)
                }
                placeholder="/shop"
              />
            </label>

            <label className="homepage-builder-toggle">
              <input
                type="checkbox"
                checked={Boolean(form.enabled)}
                onChange={(e) =>
                  updateForm("enabled", e.target.checked)
                }
              />

              <span>Enable this section</span>
            </label>

            <div className="homepage-builder-form-actions">
              <button
                className="homepage-builder-primary"
                onClick={saveSection}
                disabled={saving}
              >
                {saving ? "SAVING..." : "SAVE DRAFT"}
              </button>

              <button
                className="homepage-builder-secondary"
                onClick={resetForm}
              >
                RESET
              </button>
            </div>

          </div>
        </section>

      </div>
    </div>
  );
}

export default HomepageBuilder;