import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import "./HomepageSections.css";

function HomepageSections({ products = [], language = "EN" }) {
  const [sections, setSections] = useState([]);

  useEffect(() => {
    loadPublishedSections();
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

  function getSectionProducts(config) {
    let selected = [...products];

    if (config.product_ids?.length) {
      selected = selected.filter((product) =>
        config.product_ids.includes(product.id)
      );
    }

    switch (config.section_type) {
      case "new_arrivals":
        selected.reverse();
        break;

      case "sale_products":
        selected = selected.filter(
          (product) =>
            Number(product.sale_price) > 0 &&
            Number(product.sale_price) < Number(product.price)
        );
        break;

      default:
        break;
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