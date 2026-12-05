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
  start_at: "",
  end_at: "",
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
  const [, setScheduleTick] = useState(0);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...DEFAULT_CONFIG });
  const [sectionType, setSectionType] = useState("featured_products");

  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [previewVisible, setPreviewVisible] = useState(true);

  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [ordering, setOrdering] = useState(false);

  // PRODUCT SELECTOR
  const [productSearch, setProductSearch] = useState("");

  useEffect(() => {
    loadSections();
    loadProducts();
  }, []);

  // LOAD SECTIONS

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

  // LOAD PRODUCTS

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("id", { ascending: true });

    if (error) {
      console.error("Homepage Builder products:", error);
      return;
    }

    setProducts(data || []);
  }

  // NOTIFICATIONS

  function notify(message) {
    setSuccess(message);
    setTimeout(() => setSuccess(""), 3000);
  }

  // RESET FORM

  function resetForm() {
    setEditingId(null);
    setSectionType("featured_products");
    setForm({ ...DEFAULT_CONFIG });
    setProductSearch("");
  }

  // EDIT SECTION

  function editSection(section) {
    setEditingId(section.id);
    setSectionType(section.section_type);

    setForm({
      ...DEFAULT_CONFIG,
      ...(section.draft_config || {}),
      product_ids: section.draft_config?.product_ids || [],
    });

    setProductSearch("");

    document
      .getElementById("homepage-builder-editor")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  // UPDATE FORM

  function updateForm(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  // PRODUCT SELECTOR

  function toggleProduct(productId) {
    setForm((previous) => {
      const currentIds = previous.product_ids || [];

      const alreadySelected = currentIds.some(
        (id) => String(id) === String(productId)
      );

      return {
        ...previous,
        product_ids: alreadySelected
          ? currentIds.filter(
              (id) => String(id) !== String(productId)
            )
          : [...currentIds, productId],
      };
    });
  }

  function selectAllProducts() {
    const visibleIds = filteredProducts.map((product) => product.id);

    setForm((previous) => {
      const currentIds = previous.product_ids || [];

      const newIds = [...currentIds];

      visibleIds.forEach((id) => {
        if (!newIds.some((existing) => String(existing) === String(id))) {
          newIds.push(id);
        }
      });

      return {
        ...previous,
        product_ids: newIds,
      };
    });
  }

  function clearSelectedProducts() {
    setForm((previous) => ({
      ...previous,
      product_ids: [],
    }));
  }
  function moveSelectedProduct(index, direction) {
  setForm((previous) => {
    const updated = [...(previous.product_ids || [])];
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= updated.length) {
      return previous;
    }

    [updated[index], updated[targetIndex]] = [
      updated[targetIndex],
      updated[index],
    ];

    return {
      ...previous,
      product_ids: updated,
    };
  });
}

  const filteredProducts = products.filter((product) =>
    String(product.name || "")
      .toLowerCase()
      .includes(productSearch.toLowerCase().trim())
  );

  const selectedProductCount = (form.product_ids || []).length;

  function isProductSelected(productId) {
    return (form.product_ids || []).some(
      (id) => String(id) === String(productId)
    );
  }

  // SAVE DRAFT

  async function saveSection() {
    if (!form.title.trim()) {
      setError("Please enter a section title.");
      return;
    }
// VALIDATE SCHEDULING

if (form.start_at && form.end_at) {
  const startDate = new Date(form.start_at);
  const endDate = new Date(form.end_at);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime())
  ) {
    setError("Please enter valid scheduling dates.");
    return;
  }

  if (endDate <= startDate) {
    setError("End date must be later than start date.");
    return;
  }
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

  // PUBLISH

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

  // UNPUBLISH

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

  // DELETE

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

    if (editingId === id) {
      resetForm();
    }

    notify("Section deleted.");
    await loadSections();
  }

  // DUPLICATE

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

  // SAVE SECTION ORDER

  async function saveSectionOrder(updated) {
    setOrdering(true);
    setSections(updated);

    const updates = updated.map((section, index) =>
      supabase
        .from("homepage_sections")
        .update({
          sort_order: index,
        })
        .eq("id", section.id)
    );

    const results = await Promise.all(updates);

    const failed = results.find((result) => result.error);

    if (failed) {
      setError(failed.error.message);
      await loadSections();
    } else {
      notify("Section order updated.");
    }

    setOrdering(false);
  }

  // MOVE SECTION

  async function moveSection(index, direction) {
    if (ordering) return;

    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= sections.length) {
      return;
    }

    const updated = [...sections];

    [updated[index], updated[targetIndex]] = [
      updated[targetIndex],
      updated[index],
    ];

    await saveSectionOrder(updated);
  }

  // DRAG AND DROP

  function handleDragStart(e, id) {
    setDraggedId(id);

    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(id));
  }

  function handleDragOver(e, id) {
    e.preventDefault();

    if (draggedId !== id) {
      setDragOverId(id);
    }
  }

  async function handleDrop(e, targetId) {
    e.preventDefault();

    const sourceId = draggedId;

    setDraggedId(null);
    setDragOverId(null);

    if (
      sourceId === null ||
      sourceId === undefined ||
      String(sourceId) === String(targetId) ||
      ordering
    ) {
      return;
    }

    const updated = [...sections];

    const sourceIndex = updated.findIndex(
      (section) => String(section.id) === String(sourceId)
    );

    const targetIndex = updated.findIndex(
      (section) => String(section.id) === String(targetId)
    );

    if (sourceIndex === -1 || targetIndex === -1) {
      return;
    }

    const [moved] = updated.splice(sourceIndex, 1);

    updated.splice(targetIndex, 0, moved);

    await saveSectionOrder(updated);
  }

  // GET PRODUCT IMAGE

  function getProductImage(product) {
    return (
      product.image ||
      product.image_url ||
      product.image_urls?.[0] ||
      ""
    );
  }

  // GET PREVIEW PRODUCTS

 function getPreviewProducts() {
  let selected = [...products];

  // Preserve manual product order
  if (form.product_ids?.length) {
    selected = form.product_ids
      .map((id) =>
        products.find(
          (product) => String(product.id) === String(id)
        )
      )
      .filter(Boolean);
  } else if (sectionType === "new_arrivals") {
    selected.reverse();
  }

  if (sectionType === "sale_products") {
    selected = selected.filter(
      (product) =>
        Number(product.sale_price) > 0 &&
        Number(product.sale_price) < Number(product.price)
    );
  }

  return selected.slice(0, 8);
}
  const previewProducts = getPreviewProducts();

  // PREVIEW

  function renderPreview() {
    const isAnnouncement = sectionType === "announcement";

    return (
      <div
        className={`homepage-builder-preview-frame ${
          previewDevice === "mobile" ? "mobile-preview" : "desktop-preview"
        }`}
      >
        <div className="homepage-builder-preview-topbar">
          <span>ALTMAX CLUB</span>
          <span>LIVE PREVIEW</span>
        </div>

        <div
          className="homepage-dynamic-section homepage-builder-preview-section"
          style={{
            background: form.background || "#080808",
            color: form.text_color || "#ffffff",
          }}
        >
          <div className="homepage-dynamic-inner">

            {form.title && (
              <h2 className="homepage-dynamic-title">
                {form.title}
              </h2>
            )}

            {form.description && (
              <p className="homepage-dynamic-description">
                {form.description}
              </p>
            )}

            {isAnnouncement ? (
              <div className="homepage-announcement">
                {form.description || form.title}
              </div>
            ) : (
              <div
                className="homepage-dynamic-grid"
                style={{
                  gridTemplateColumns: `repeat(${Math.min(
                    Math.max(Number(form.columns) || 3, 1),
                    4
                  )}, minmax(0, 1fr))`,
                }}
              >
                {previewProducts.length > 0 ? (
                  previewProducts.map((product) => (
                    <article
                      className="homepage-dynamic-product"
                      key={product.id}
                    >
                      {getProductImage(product) ? (
                        <img
                          src={getProductImage(product)}
                          alt={product.name || "ALTMAX Product"}
                        />
                      ) : (
                        <div className="homepage-builder-preview-placeholder">
                          NO IMAGE
                        </div>
                      )}

                      <h3>{product.name}</h3>

                      <p>
                        {Number(product.price || 0).toLocaleString("en-EG")} EGP
                      </p>
                    </article>
                  ))
                ) : (
                  <div className="homepage-builder-preview-empty">
                    <span>PRODUCT PREVIEW</span>
                    <p>
                      {products.length === 0
                        ? "Loading products or no active products found."
                        : "No products available for this section."}
                    </p>
                  </div>
                )}
              </div>
            )}

            {form.button_text && form.button_link && (
              <a
                className="homepage-dynamic-button"
                href={form.button_link}
                onClick={(e) => e.preventDefault()}
              >
                {form.button_text}
              </a>
            )}

          </div>
        </div>

        <div className="homepage-builder-preview-footer">
          <span>PREVIEW ONLY</span>
          <span>Changes are not published yet</span>
        </div>
      </div>
    );
  }

  return (
    <div className="homepage-builder">

      {/* HEADER */}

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

      {/* MESSAGES */}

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

      {/* SECTION MANAGER */}

      <section className="homepage-builder-panel">

        <div className="homepage-builder-panel-heading">
          <div>
            <h2>Homepage Sections</h2>
            <p>
              Drag sections to reorder them or use the arrow buttons.
            </p>
          </div>

          <button
            className="homepage-builder-primary"
            onClick={() => {
              resetForm();

              document
                .getElementById("homepage-builder-editor")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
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
                  className={`homepage-builder-section-card ${
                    draggedId === section.id ? "dragging" : ""
                  } ${
                    dragOverId === section.id ? "drag-over" : ""
                  }`}
                  key={section.id}
                  draggable={!ordering}
                  onDragStart={(e) => handleDragStart(e, section.id)}
                  onDragOver={(e) => handleDragOver(e, section.id)}
                  onDrop={(e) => handleDrop(e, section.id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                >

                  <div className="homepage-builder-order">

                    <span
                      className="homepage-builder-drag-handle"
                      title="Drag to reorder"
                    >
                      ⠿
                    </span>

                    <button
                      onClick={() => moveSection(index, -1)}
                      disabled={index === 0 || ordering}
                      title="Move up"
                    >
                      ↑
                    </button>

                    <span>{index + 1}</span>

                    <button
                      onClick={() => moveSection(index, 1)}
                      disabled={index === sections.length - 1 || ordering}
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

      {/* EDITOR AND LIVE PREVIEW */}

      <div className="homepage-builder-workspace">

        {/* EDITOR */}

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
                Changes appear instantly in the preview.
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
                onChange={(e) =>
                  updateForm("description", e.target.value)
                }
                placeholder="Enter section description"
                rows={3}
              />
            </label>

            {/* PRODUCT SELECTOR */}

            {sectionType !== "announcement" && (
              <div className="homepage-builder-product-selector">

                <div className="homepage-builder-product-selector-heading">
                  <div>
                    <h3>Select Products</h3>
                    <p>
                      Choose which products should appear in this section.
                    </p>
                  </div>

                  <span className="homepage-builder-selected-count">
                    {selectedProductCount} SELECTED
                  </span>
                </div>

                <div className="homepage-builder-product-selector-info">
                  {selectedProductCount === 0
                    ? "No manual selection: all eligible products will be displayed automatically."
                    : `${selectedProductCount} product(s) selected for this section.`}
                </div>

                <input
                  type="text"
                  className="homepage-builder-product-search"
                  placeholder="Search products by name..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />

                <div className="homepage-builder-product-selector-actions">

                  <button
                    type="button"
                    onClick={selectAllProducts}
                    disabled={filteredProducts.length === 0}
                  >
                    SELECT ALL
                  </button>

                  <button
                    type="button"
                    onClick={clearSelectedProducts}
                    disabled={selectedProductCount === 0}
                  >
                    CLEAR SELECTION
                  </button>

                </div>
{selectedProductCount > 0 && (
  <div className="homepage-builder-selected-products">

    <h4>SELECTED PRODUCTS ORDER</h4>

    <p>Use the arrows to change the display order.</p>

    <div className="homepage-builder-selected-list">
      {form.product_ids.map((productId, index) => {
        const product = products.find(
          (item) => String(item.id) === String(productId)
        );

        if (!product) return null;

        return (
          <div
            className="homepage-builder-selected-item"
            key={productId}
          >
            <span className="homepage-builder-selected-number">
              {index + 1}
            </span>

            <strong>{product.name}</strong>

            <div className="homepage-builder-selected-controls">

              <button
                type="button"
                onClick={() => moveSelectedProduct(index, -1)}
                disabled={index === 0}
                title="Move up"
              >
                ↑
              </button>

              <button
                type="button"
                onClick={() => moveSelectedProduct(index, 1)}
                disabled={index === form.product_ids.length - 1}
                title="Move down"
              >
                ↓
              </button>

            </div>
          </div>
        );
      })}
    </div>

  </div>
)}
                <div className="homepage-builder-product-list">

                  {filteredProducts.length === 0 ? (
                    <div className="homepage-builder-products-empty">
                      No products found.
                    </div>
                  ) : (
                    filteredProducts.map((product) => {
                      const selected = isProductSelected(product.id);

                      return (
                        <label
                          key={product.id}
                          className={`homepage-builder-product-option ${
                            selected ? "selected" : ""
                          }`}
                        >

                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleProduct(product.id)}
                          />

                          {getProductImage(product) ? (
                            <img
                              src={getProductImage(product)}
                              alt={product.name || "Product"}
                            />
                          ) : (
                            <div className="homepage-builder-product-no-image">
                              NO IMAGE
                            </div>
                          )}

                          <span className="homepage-builder-product-option-info">
                            <strong>{product.name || "Unnamed Product"}</strong>

                            <small>
                              {Number(product.price || 0).toLocaleString("en-EG")} EGP
                            </small>
                          </span>

                          <span className="homepage-builder-product-check">
                            {selected ? "✓" : "+"}
                          </span>

                        </label>
                      );
                    })
                  )}

                </div>

              </div>
            )}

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
{/* SECTION SCHEDULING */}

<div className="homepage-builder-scheduling">
  <h3>SECTION SCHEDULING</h3>
  <p>Control when this section appears on your store.</p>

  <label>
    Start Date & Time

    <input
      type="datetime-local"
      value={form.start_at || ""}
      onChange={(e) => updateForm("start_at", e.target.value)}
    />
  </label>

  <label>
    End Date & Time

    <input
      type="datetime-local"
      value={form.end_at || ""}
      onChange={(e) => updateForm("end_at", e.target.value)}
    />
  </label>
</div>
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

        {/* LIVE PREVIEW */}

        <section className="homepage-builder-panel homepage-builder-preview-panel">

          <div className="homepage-builder-panel-heading">

            <div>
              <h2>Live Preview</h2>
              <p>
                Preview your section before publishing.
              </p>
            </div>

            <button
              className="homepage-builder-secondary"
              onClick={() => setPreviewVisible(!previewVisible)}
            >
              {previewVisible ? "HIDE PREVIEW" : "SHOW PREVIEW"}
            </button>

          </div>

          {previewVisible && (

            <>

              <div className="homepage-builder-device-switch">

                <button
                  className={previewDevice === "desktop" ? "active" : ""}
                  onClick={() => setPreviewDevice("desktop")}
                >
                  DESKTOP
                </button>

                <button
                  className={previewDevice === "mobile" ? "active" : ""}
                  onClick={() => setPreviewDevice("mobile")}
                >
                  MOBILE
                </button>

              </div>

              <div className="homepage-builder-preview-container">
                {renderPreview()}
              </div>

              <div className="homepage-builder-preview-note">
                <span>●</span>
                LIVE DRAFT PREVIEW
              </div>

            </>

          )}

        </section>

      </div>

    </div>
  );
}

export default HomepageBuilder;