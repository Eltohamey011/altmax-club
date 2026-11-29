import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { Turnstile } from "@marsidev/react-turnstile";
import Admin from "./Admin";
import "./App.css";

function App() {
  const [language, setLanguage] = useState("EN");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [cart, setCart] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedOptions, setSelectedOptions] = useState({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderId, setOrderId] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);

  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    country: "Egypt",
    city: "",
    address: "",
    payment: "Cash on Delivery",
  });

  const isArabic = language === "AR";

  // تحميل المنتجات من Supabase
  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        setProductsError("");

        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("is_active", true)
          .order("id", { ascending: true });

        if (error) throw error;

        const formattedProducts = (data || []).map((product) => ({
          ...product,
          image: product.image_url,
          sizes: product.sizes || [],
          colors: product.colors || [],
        }));

        setProducts(formattedProducts);
      } catch (error) {
        console.error("Products loading error:", error);

        setProductsError(
          "Unable to load products. Please refresh the page."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  const filteredProducts =
    selectedCategory === "ALL"
      ? products
      : products.filter(
          (product) => product.category === selectedCategory
        );

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price),
    0
  );

  // إضافة منتج للسلة
  function addToCart(product) {
    const options = selectedOptions[product.id] || {};

    if (!options.size || !options.color) {
      alert("Please select size and color first.");
      return;
    }

    setCart((current) => [
      ...current,
      {
        ...product,
        selectedSize: options.size,
        selectedColor: options.color,
        cartId: Date.now() + Math.random(),
      },
    ]);

    alert("Product added to cart!");
  }

  // حذف منتج من السلة
  function removeFromCart(cartId) {
    setCart((current) =>
      current.filter((item) => item.cartId !== cartId)
    );
  }

  // تحديث بيانات العميل
  function updateCustomer(e) {
    const { name, value } = e.target;

    setCustomer((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // إعادة تشغيل اختبار الحماية
  function resetTurnstile() {
    setTurnstileToken("");
    setTurnstileKey((current) => current + 1);
  }

  // إرسال الطلب إلى Supabase
  async function submitOrder(e) {
    e.preventDefault();

    if (isSubmitting) return;

    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    if (!turnstileSiteKey) {
      alert("Security configuration is missing.");
      return;
    }

    if (!turnstileToken) {
      alert("Please complete the security verification.");
      return;
    }

    try {
      setIsSubmitting(true);

      const orderItems = cart.map((item) => ({
        product_id: item.id,
        size: item.selectedSize,
        color: item.selectedColor,
        quantity: 1,
      }));

      const { data, error } = await supabase.functions.invoke(
        "super-endpoint",
        {
          body: {
            customer: {
              name: customer.name.trim(),
              phone: customer.phone.trim(),
              email: customer.email.trim(),
              country: customer.country,
              city: customer.city.trim(),
              address: customer.address.trim(),
              payment: customer.payment,
            },
            items: orderItems,
            turnstileToken: turnstileToken,
          },
        }
      );

      if (error) {
        console.error("Order submission error:", error);

        let details = error.message || "Unknown connection error";

        if (error.context instanceof Response) {
          const responseBody = await error.context.clone().text();

          details += ` | HTTP ${error.context.status}: ${responseBody}`;
        }

        throw new Error(details);
      }

      if (!data?.success) {
        throw new Error(
          data?.error || "Unable to place your order."
        );
      }

      setOrderId(data.order_id);
      setOrderSubmitted(true);
      setCart([]);
      setCheckoutOpen(false);

    } catch (error) {
      console.error("Checkout error:", error);

      alert(error.message || "Something went wrong.");

    } finally {
      setIsSubmitting(false);
      resetTurnstile();
    }
  }

  return (
    <div className="app" dir={isArabic ? "rtl" : "ltr"}>

      {/* NAVBAR */}
      <header className="navbar">
        <a href="#home" className="logo">
          ALTMAX CLUB
        </a>

        <nav>
          <a href="#home">HOME</a>
          <a href="#shop">SHOP</a>
          <a href="#about">ABOUT</a>
        </nav>

        <div className="nav-actions">
          <button
            onClick={() => setLanguage(isArabic ? "EN" : "AR")}
          >
            {language}
          </button>

          <a href="#cart" className="cart">
            CART ({cart.length})
          </a>

          <a href="#admin" className="cart">
            ADMIN
          </a>
        </div>
      </header>

      <main>

        {/* HERO */}
        <section className="hero" id="home">
          <p className="subtitle">
            PREMIUM STREETWEAR — EST. 2026
          </p>

          <h1>
            NOT MADE TO
            <br />
            <span>BLEND IN.</span>
          </h1>

          <p className="hero-description">
            YOUR STYLE. YOUR RULES. YOUR IDENTITY.
          </p>

          <a href="#shop" className="shop-button">
            EXPLORE COLLECTION →
          </a>

          <div className="hero-bottom">
            <span>ALTMAX CLUB.</span>
            <span>WEAR THE DIFFERENCE.</span>
          </div>
        </section>

        {/* PRODUCTS */}
        <section className="products-section" id="shop">
          <div className="section-heading">
            <p>THE COLLECTION</p>
            <h2>FIND YOUR STYLE.</h2>
          </div>

          <div className="filter-buttons">
            {["ALL", "HOODIES", "SWEATPANTS", "OVERSIZED"].map(
              (category) => (
                <button
                  key={category}
                  className={
                    selectedCategory === category ? "active" : ""
                  }
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              )
            )}
          </div>

          {loading && (
            <p className="empty-cart">
              LOADING PRODUCTS...
            </p>
          )}

          {productsError && (
            <p className="empty-cart">
              {productsError}
            </p>
          )}

          {!loading &&
            !productsError &&
            products.length === 0 && (
              <p className="empty-cart">
                NO PRODUCTS AVAILABLE.
              </p>
            )}

          <div className="products-grid">
            {filteredProducts.map((product) => (
              <div className="product-card" key={product.id}>

                <div className="product-image">
                  <img
                    src={product.image}
                    alt={product.name}
                  />

                  <span className="product-label">
                    ALTMAX CLUB
                  </span>
                </div>

                <div className="product-info">
                  <p>{product.category}</p>

                  <h3>{product.name}</h3>

                  <div className="product-price">
                    EGP {product.price}
                  </div>

                  <div className="product-options">
                    <select
                      value={
                        selectedOptions[product.id]?.size || ""
                      }
                      onChange={(e) =>
                        setSelectedOptions((current) => ({
                          ...current,
                          [product.id]: {
                            ...current[product.id],
                            size: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="">SELECT SIZE</option>

                      {product.sizes.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>

                    <select
                      value={
                        selectedOptions[product.id]?.color || ""
                      }
                      onChange={(e) =>
                        setSelectedOptions((current) => ({
                          ...current,
                          [product.id]: {
                            ...current[product.id],
                            color: e.target.value,
                          },
                        }))
                      }
                    >
                      <option value="">SELECT COLOR</option>

                      {product.colors.map((color) => (
                        <option key={color} value={color}>
                          {color}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    className="add-cart-button"
                    onClick={() => addToCart(product)}
                  >
                    ADD TO CART +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CART */}
        <section className="cart-section" id="cart">
          <div className="section-heading">
            <p>YOUR SELECTION</p>
            <h2>SHOPPING CART.</h2>
          </div>

          {cart.length === 0 ? (
            <p className="empty-cart">
              YOUR CART IS CURRENTLY EMPTY.
            </p>
          ) : (
            <>
              {cart.map((item) => (
                <div className="cart-item" key={item.cartId}>
                  <div>
                    <h3>{item.name}</h3>

                    <p>
                      Size: {item.selectedSize} | Color:{" "}
                      {item.selectedColor}
                    </p>

                    <strong>EGP {item.price}</strong>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.cartId)}
                  >
                    REMOVE
                  </button>
                </div>
              ))}

              <div className="cart-total">
                <h3>TOTAL: EGP {total}</h3>

                <button
                  className="shop-button"
                  onClick={() => {
                    resetTurnstile();
                    setCheckoutOpen(true);
                  }}
                >
                  PROCEED TO CHECKOUT →
                </button>
              </div>
            </>
          )}
        </section>

        {/* CHECKOUT */}
        {checkoutOpen && (
          <section className="checkout-section" id="checkout">

            <div className="section-heading">
              <p>ALMOST THERE</p>
              <h2>COMPLETE YOUR ORDER.</h2>
            </div>

            <form
              onSubmit={submitOrder}
              className="checkout-form"
            >

              <label>
                FULL NAME

                <input
                  type="text"
                  name="name"
                  value={customer.name}
                  onChange={updateCustomer}
                  placeholder="Your full name"
                  required
                />
              </label>

              <label>
                PHONE NUMBER

                <input
                  type="tel"
                  name="phone"
                  value={customer.phone}
                  onChange={updateCustomer}
                  placeholder="Your phone number"
                  required
                />
              </label>

              <label>
                EMAIL ADDRESS

                <input
                  type="email"
                  name="email"
                  value={customer.email}
                  onChange={updateCustomer}
                  placeholder="Your email"
                />
              </label>

              <label>
                COUNTRY

                <select
                  name="country"
                  value={customer.country}
                  onChange={updateCustomer}
                  required
                >
                  <option value="Egypt">Egypt</option>

                  <option value="Saudi Arabia">
                    Saudi Arabia
                  </option>

                  <option value="United Arab Emirates">
                    United Arab Emirates
                  </option>

                  <option value="Kuwait">Kuwait</option>

                  <option value="United Kingdom">
                    United Kingdom
                  </option>

                  <option value="United States">
                    United States
                  </option>
                </select>
              </label>

              <label>
                CITY / GOVERNORATE

                <input
                  type="text"
                  name="city"
                  value={customer.city}
                  onChange={updateCustomer}
                  placeholder="Your city"
                  required
                />
              </label>

              <label>
                FULL ADDRESS

                <textarea
                  name="address"
                  value={customer.address}
                  onChange={updateCustomer}
                  placeholder="Street, building, apartment..."
                  rows="4"
                  required
                />
              </label>

              <label>
                PAYMENT METHOD

                <select
                  name="payment"
                  value={customer.payment}
                  onChange={updateCustomer}
                  required
                >
                  <option value="Cash on Delivery">
                    Cash on Delivery
                  </option>

                  <option value="Vodafone Cash">
                    Vodafone Cash
                  </option>

                  <option value="Orange Cash">
                    Orange Cash
                  </option>

                  <option value="Etisalat Cash">
                    Etisalat Cash
                  </option>

                  <option value="WE Pay">
                    WE Pay
                  </option>

                  <option value="Bank Transfer">
                    Bank Transfer
                  </option>
                </select>
              </label>

              {/* CLOUDFLARE TURNSTILE */}
              <div className="turnstile-container">
                <p>SECURITY VERIFICATION</p>

                {turnstileSiteKey ? (
                  <Turnstile
                    key={turnstileKey}
                    siteKey={turnstileSiteKey}
                    onSuccess={(token) => {
                      setTurnstileToken(token);
                    }}
                    onExpire={() => {
                      setTurnstileToken("");
                    }}
                    onError={() => {
                      setTurnstileToken("");
                    }}
                  />
                ) : (
                  <p>
                    Security verification is not configured.
                  </p>
                )}
              </div>

              {/* ORDER SUMMARY */}
              <div className="checkout-summary">
                <h3>ORDER SUMMARY</h3>

                <p>Products: {cart.length}</p>

                <h2>TOTAL: EGP {total}</h2>
              </div>

              <button
                type="submit"
                className="shop-button"
                disabled={
                  isSubmitting ||
                  !turnstileToken ||
                  !turnstileSiteKey
                }
              >
                {isSubmitting
                  ? "PROCESSING ORDER..."
                  : "PLACE ORDER →"}
              </button>

              <button
                type="button"
                className="cancel-checkout"
                onClick={() => {
                  setCheckoutOpen(false);
                  resetTurnstile();
                }}
                disabled={isSubmitting}
              >
                BACK TO CART
              </button>

            </form>
          </section>
        )}

        {/* ORDER SUCCESS */}
        {orderSubmitted && (
          <section className="order-success">
            <h2>THANK YOU FOR YOUR ORDER!</h2>

            <p>
              Your order has been successfully received.
            </p>

            <p>
              ORDER ID: {orderId}
            </p>

            <button
              className="shop-button"
              onClick={() => {
                setOrderSubmitted(false);
                setOrderId("");
              }}
            >
              CONTINUE SHOPPING
            </button>
          </section>
        )}

        {/* ABOUT */}
        <section className="about" id="about">
          <p>ALTMAX CLUB — MORE THAN CLOTHING.</p>
          <h2>WEAR THE DIFFERENCE.</h2>
        </section>

        {/* ADMIN DASHBOARD */}
        <section id="admin">
          <Admin />
        </section>

      </main>

      {/* FOOTER */}
      <footer>
        <div className="logo">ALTMAX CLUB.</div>

        <p>
          © 2026 ALTMAX CLUB. ALL RIGHTS RESERVED.
        </p>
      </footer>

    </div>
  );
}

export default App;