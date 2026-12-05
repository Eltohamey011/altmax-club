import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import "./HomepageSections.css";
function getAnalyticsSessionId() {
  let sessionId = sessionStorage.getItem("altmax_analytics_session");

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem("altmax_analytics_session", sessionId);
  }

  return sessionId;
}
function HomepageSections({ products = [], language = "EN" }) {
  const [sections, setSections] = useState([]);
  const [, setScheduleTick] = useState(0);

  useEffect(() => {
  loadPublishedSections();

  const timer = setInterval(() => {
    setScheduleTick((previous) => previous + 1);
  }, 1000);

  return () => clearInterval(timer);
}, []);

  async function loadPublishedSections() {
    const { data, error } = await supabase
      .from("homepage_sections")
      .select("*")
      .not("published_at", "is", null)
      .not("published_config", "is", null)
      .order("sort_order", { ascending: true });

    if (error) {
      console.error("Homepage sections error:", error);
      return;
    }

    setSections(data || []);
  }
// TRACK SECTION VIEWS

useEffect(() => {
  if (!sections.length) return;

  const observer = new IntersectionObserver(
    async (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;

        const sectionId = entry.target.dataset.sectionId;
        const storageKey = `altmax_section_view_${sectionId}`;

        if (sessionStorage.getItem(storageKey)) continue;

        sessionStorage.setItem(storageKey, "1");

        const { error } = await supabase
          .from("homepage_section_analytics")
          .insert({
            section_id: String(sectionId),
            event_type: "view",
            session_id: getAnalyticsSessionId(),
          });

        if (error) {
          console.error("Section view tracking error:", error);
          sessionStorage.removeItem(storageKey);
        }
      }
    },
    { threshold: 0.5 }
  );

  document
    .querySelectorAll("[data-section-id]")
    .forEach((element) => observer.observe(element));

  return () => observer.disconnect();
}, [sections]);
  function getSectionProducts(config) {
  let selected = [...products];

  // Preserve manual product order
  if (config.product_ids?.length) {
    selected = config.product_ids
      .map((id) =>
        products.find(
          (product) => String(product.id) === String(id)
        )
      )
      .filter(Boolean);
  } else if (config.section_type === "new_arrivals") {
    selected.reverse();
  }

  if (config.section_type === "sale_products") {
    selected = selected.filter(
      (product) =>
        Number(product.sale_price) > 0 &&
        Number(product.sale_price) < Number(product.price)
    );
  }

  return selected;
}
  function getProductImage(product) {
    return (
      product.image ||
      product.image_url ||
      product.image_urls?.[0] ||
      ""
    );
  }

  return (
    <div className="homepage-dynamic-sections">
      {sections.map((section) => {
        const config = section.published_config || {};

        if (config.enabled === false) return null;

        const sectionProducts = getSectionProducts({
          ...config,
          section_type: section.section_type,
        });

        if (
          config.hide_when_empty &&
          sectionProducts.length === 0
        ) {
          return null;
        }

        const isArabic = language === "AR";

        return (
          <section
            key={section.id}
            data-section-id={section.id}
            className="homepage-dynamic-section"
            dir={isArabic ? "rtl" : "ltr"}
            style={{
              background: config.background || "#080808",
              color: config.text_color || "#ffffff",
            }}
          >
            <div className="homepage-dynamic-inner">
              {config.title && (
                <h2 className="homepage-dynamic-title">
                  {config.title}
                </h2>
              )}

              {config.description && (
                <p className="homepage-dynamic-description">
                  {config.description}
                </p>
              )}

              {section.section_type === "announcement" && (
                <div className="homepage-announcement">
                  {config.description || config.title}
                </div>
              )}

              {section.section_type !== "announcement" &&
                sectionProducts.length > 0 && (
                  <div
                    className="homepage-dynamic-grid"
                    style={{
                      gridTemplateColumns: `repeat(${Math.min(
                        Math.max(Number(config.columns) || 3, 1),
                        4
                      )}, minmax(0, 1fr))`,
                    }}
                  >
                    {sectionProducts.map((product) => (
                      <article
                        className="homepage-dynamic-product"
                        key={product.id}
                      >
                        {getProductImage(product) && (
                          <img
                            src={getProductImage(product)}
                            alt={product.name || "ALTMAX Product"}
                            loading="lazy"
                          />
                        )}

                        <h3>{product.name}</h3>

                        <p>
                          {Number(product.price || 0).toLocaleString(
                            isArabic ? "ar-EG" : "en-EG"
                          )}{" "}
                          EGP
                        </p>
                      </article>
                    ))}
                  </div>
                )}

              {config.button_text && config.button_link && (
               <a
  className="homepage-dynamic-button"
  href={config.button_link}
  onClick={async (e) => {
    if (
      e.button !== 0 ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }

    e.preventDefault();

    const destination = e.currentTarget.href;

    const { error } = await supabase
      .from("homepage_section_analytics")
      .insert({
        section_id: String(section.id),
        event_type: "click",
        session_id: getAnalyticsSessionId(),
      });

    if (error) {
      console.error("Section click tracking error:", error);
    }

    window.location.assign(destination);
  }}
>
                  {config.button_text}
                </a>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default HomepageSections;