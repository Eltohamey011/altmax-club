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

  const [bundleOffers, setBundleOffers] = useState([]);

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

  const isArabic = language === "AR";

  const t = {
    home: isArabic ? "الرئيسية" : "HOME",
    shop: isArabic ? "تسوق" : "SHOP",
    offers: isArabic ? "العروض" : "OFFERS",
    about: isArabic ? "من نحن" : "ABOUT",
    cart: isArabic ? "السلة" : "CART",
    admin: isArabic ? "الإدارة" : "ADMIN",

    heroSubtitle: isArabic
      ? "ملابس ستريت وير مميزة — منذ 2026"
      : "PREMIUM STREETWEAR — EST. 2026",

    heroDescription: isArabic
      ? "أسلوبك. قواعدك. هويتك."
      : "YOUR STYLE. YOUR RULES. YOUR IDENTITY.",

    explore: isArabic ? "اكتشف المجموعة ←" : "EXPLORE COLLECTION →",
    collection: isArabic ? "المجموعة" : "THE COLLECTION",
    findStyle: isArabic ? "اكتشف أسلوبك." : "FIND YOUR STYLE.",
    availableOffers: isArabic ? "العروض المتاحة" : "AVAILABLE OFFERS",
    exclusiveDeals: isArabic ? "عروض ALTMAX CLUB." : "EXCLUSIVE DEALS.",

    offersDescription: isArabic
      ? "قطع أكثر، توفير أكبر. اختر قطعك واستمتع بخصوماتنا."
      : "MORE PIECES. MORE SAVINGS. SHOP YOUR FAVORITES.",

    buy: isArabic ? "اشترِ" : "BUY",
    pieces: isArabic ? "قطع" : "PIECES",
    get: isArabic ? "واحصل على خصم" : "AND GET",
    discount: isArabic ? "خصم" : "OFF",

    offerHint: isArabic
      ? "أضف القطع إلى سلتك وسيتم تطبيق الخصم تلقائيًا."
      : "Add items to your cart and your discount will be applied automatically.",

    noOffers: isArabic
      ? "لا توجد عروض متاحة حاليًا."
      : "NO ACTIVE OFFERS RIGHT NOW.",

    yourSelection: isArabic ? "اختياراتك" : "YOUR SELECTION",
    shoppingCart: isArabic ? "سلة التسوق." : "SHOPPING CART.",

    emptyCart: isArabic
      ? "سلة التسوق فارغة حاليًا."
      : "YOUR CART IS CURRENTLY EMPTY.",

    subtotal: isArabic ? "المجموع قبل الخصم" : "SUBTOTAL",
    bundleDiscount: isArabic ? "خصم العروض" : "BUNDLE DISCOUNT",
    total: isArabic ? "الإجمالي النهائي" : "TOTAL",

    unlocked: isArabic
      ? "مبروك! حصلت على خصم"
      : "YOU UNLOCKED",

    addMore: isArabic ? "أضف" : "ADD",

    moreItems: isArabic
      ? "قطع أخرى للحصول على الخصم."
      : "MORE ITEM(S) TO UNLOCK A DISCOUNT.",

    checkout: isArabic ? "إتمام الطلب ←" : "PROCEED TO CHECKOUT →",
    remove: isArabic ? "حذف" : "REMOVE",
    size: isArabic ? "المقاس" : "Size",
    color: isArabic ? "اللون" : "Color",
    selectSize: isArabic ? "اختر المقاس" : "SELECT SIZE",
    selectColor: isArabic ? "اختر اللون" : "SELECT COLOR",
    addCart: isArabic ? "أضف إلى السلة +" : "ADD TO CART +",

    loading: isArabic ? "جاري تحميل المنتجات..." : "LOADING PRODUCTS...",
    noProducts: isArabic ? "لا توجد منتجات متاحة." : "NO PRODUCTS AVAILABLE.",

    almostThere: isArabic ? "باقي خطوة واحدة" : "ALMOST THERE",
    completeOrder: isArabic ? "أكمل طلبك." : "COMPLETE YOUR ORDER.",
    fullName: isArabic ? "الاسم بالكامل" : "FULL NAME",
    phone: isArabic ? "رقم الهاتف" : "PHONE NUMBER",
    email: isArabic ? "البريد الإلكتروني" : "EMAIL ADDRESS",
    country: isArabic ? "الدولة" : "COUNTRY",
    city: isArabic ? "المدينة / المحافظة" : "CITY / GOVERNORATE",
    address: isArabic ? "العنوان بالتفصيل" : "FULL ADDRESS",
    payment: isArabic ? "طريقة الدفع" : "PAYMENT METHOD",
    security: isArabic ? "التحقق الأمني" : "SECURITY VERIFICATION",
    summary: isArabic ? "ملخص الطلب" : "ORDER SUMMARY",
    products: isArabic ? "عدد القطع" : "Products",
    placeOrder: isArabic ? "تأكيد الطلب ←" : "PLACE ORDER →",
    processing: isArabic ? "جاري إرسال الطلب..." : "PROCESSING ORDER...",
    backCart: isArabic ? "العودة للسلة" : "BACK TO CART",
    thankYou: isArabic ? "شكرًا لطلبك!" : "THANK YOU FOR YOUR ORDER!",

    received: isArabic
      ? "تم استلام طلبك بنجاح."
      : "Your order has been successfully received.",

    continue: isArabic ? "متابعة التسوق" : "CONTINUE SHOPPING",

    aboutText: isArabic
      ? "ALTMAX CLUB — أكثر من مجرد ملابس."
      : "ALTMAX CLUB — MORE THAN CLOTHING.",

    wearDifference: "WEAR THE DIFFERENCE.",
  };

  const [customer, setCustomer] = useState({
    name: "",
    phone: "",
    email: "",
    country: "Egypt",
    city: "",
    address: "",
    payment: "Cash on Delivery",
  });

  // تحميل المنتجات والعروض من Supabase
  useEffect(() => {
    async function fetchStoreData() {
      try {
        setLoading(true);
        setProductsError("");

        const [productsResult, offersResult] = await Promise.all([
          supabase
            .from("products")
            .select("*")
            .eq("is_active", true)
            .order("id", { ascending: true }),

          supabase
            .from("bundle_offers")
            .select("*")
            .eq("is_active", true)
            .order("min_items", { ascending: false }),
        ]);

        if (productsResult.error) {
          throw productsResult.error;
        }

        if (offersResult.error) {
          console.error("Bundle offers loading error:", offersResult.error);
          setBundleOffers([]);
        } else {
          setBundleOffers(offersResult.data || []);
        }

        const formattedProducts = (productsResult.data || []).map(
          (product) => ({
            ...product,
            image: product.image_url,
            sizes: product.sizes || [],
            colors: product.colors || [],
          })
        );

        setProducts(formattedProducts);
      } catch (error) {
        console.error("Store loading error:", error);

        setProductsError(
          "Unable to load products. Please refresh the page."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchStoreData();
  }, []);

  const filteredProducts =
    selectedCategory === "ALL"
      ? products
      : products.filter(
          (product) => product.category === selectedCategory
        );

  // ترتيب العروض من الأقل إلى الأعلى
  const displayOffers = [...bundleOffers].sort(
    (a, b) => Number(a.min_items) - Number(b.min_items)
  );

  // حساب عدد القطع في السلة
  const itemCount = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  // إجمالي الأسعار قبل الخصم
  const subtotal = Number(
    cart
      .reduce(
        (sum, item) =>
          sum + Number(item.price) * Number(item.quantity || 1),
        0
      )
      .toFixed(2)
  );

  // اختيار أعلى عرض مستحق
  const applicableOffer = bundleOffers.find(
    (offer) => itemCount >= Number(offer.min_items)
  );

  const discountPercent = applicableOffer
    ? Number(applicableOffer.discount_percent)
    : 0;

  // حساب قيمة الخصم
  const discountAmount = Number(
    ((subtotal * discountPercent) / 100).toFixed(2)
  );

  // الإجمالي بعد الخصم
  const total = Number(
    (subtotal - discountAmount).toFixed(2)
  );

  // إضافة منتج للسلة
  function addToCart(product) {
    const options = selectedOptions[product.id] || {};

    if (!options.size || !options.color) {
      alert(
        isArabic
          ? "من فضلك اختر المقاس واللون أولاً."
          : "Please select size and color first."
      );
      return;
    }

    setCart((current) => [
      ...current,
      {
        ...product,
        selectedSize: options.size,
        selectedColor: options.color,
        quantity: 1,
        cartId: Date.now() + Math.random(),
      },
    ]);

    alert(
      isArabic
        ? "تمت إضافة المنتج إلى السلة!"
        : "Product added to cart!"
    );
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
      alert(isArabic ? "السلة فارغة." : "Your cart is empty.");
      return;
    }

    if (!turnstileSiteKey) {
      alert(
        isArabic
          ? "إعدادات الحماية غير مكتملة."
          : "Security configuration is missing."
      );
      return;
    }

    if (!turnstileToken) {
      alert(
        isArabic
          ? "من فضلك أكمل التحقق الأمني."
          : "Please complete the security verification."
      );
      return;
    }

    try {
      setIsSubmitting(true);

      const orderItems = cart.map((item) => ({
        product_id: item.id,
        size: item.selectedSize,
        color: item.selectedColor,
        quantity: Number(item.quantity || 1),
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
          <a href="#home">{t.home}</a>
          <a href="#shop">{t.shop}</a>
          <a href="#offers">{t.offers}</a>
          <a href="#about">{t.about}</a>
        </nav>

        <div className="nav-actions">
          <button
            onClick={() => setLanguage(isArabic ? "EN" : "AR")}
          >
            {language}
          </button>

          <a href="#cart" className="cart">
            {t.cart} ({itemCount})
          </a>

          <a href="#admin" className="cart">
            {t.admin}
          </a>
        </div>
      </header>

      <main>

        {/* HERO */}
        <section className="hero" id="home">
          <p className="subtitle">
            {t.heroSubtitle}
          </p>

          <h1>
            NOT MADE TO
            <br />
            <span>BLEND IN.</span>
          </h1>

          <p className="hero-description">
            {t.heroDescription}
          </p>

          <a href="#shop" className="shop-button">
            {t.explore}
          </a>

          <div className="hero-bottom">
            <span>ALTMAX CLUB.</span>
            <span>WEAR THE DIFFERENCE.</span>
          </div>
        </section>

        {/* HOMEPAGE OFFERS - يظهر مرة واحدة فقط */}
        {displayOffers.length > 0 && (
          <section className="offers-banner" id="offers">
            <div className="section-heading">
              <p>{t.availableOffers}</p>
              <h2>{t.exclusiveDeals}</h2>
            </div>

            <div className="offers-grid">
              {displayOffers.map((offer) => (
                <div className="offer-card" key={offer.id}>
                  <div className="offer-discount">
                    {Number(offer.discount_percent)}%
                  </div>

                  <h3>
                    {t.buy} {offer.min_items} {t.pieces}
                  </h3>

                  <p>
                    {t.get}{" "}
                    <strong>
                      {Number(offer.discount_percent)}% {t.discount}
                    </strong>
                  </p>

                  <span className="offer-condition">
                    {isArabic
                      ? `عند شراء ${offer.min_items} قطع أو أكثر`
                      : `When you buy ${offer.min_items} pieces or more`}
                  </span>
                </div>
              ))}
            </div>

            <p className="offers-hint">
              {t.offerHint}
            </p>

            <a href="#shop" className="shop-button">
              {t.explore}
            </a>
          </section>
        )}

        {/* PRODUCTS */}
        <section className="products-section" id="shop">
          <div className="section-heading">
            <p>{t.collection}</p>
            <h2>{t.findStyle}</h2>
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
              {t.loading}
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
                {t.noProducts}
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
                      <option value="">{t.selectSize}</option>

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
                      <option value="">{t.selectColor}</option>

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
                    {t.addCart}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CART */}
        <section className="cart-section" id="cart">
          <div className="section-heading">
            <p>{t.yourSelection}</p>
            <h2>{t.shoppingCart}</h2>
          </div>

          {cart.length === 0 ? (
            <p className="empty-cart">
              {t.emptyCart}
            </p>
          ) : (
            <>
              {cart.map((item) => (
                <div className="cart-item" key={item.cartId}>
                  <div>
                    <h3>{item.name}</h3>

                    <p>
                      {t.size}: {item.selectedSize} | {t.color}:{" "}
                      {item.selectedColor}
                    </p>

                    <strong>
                      EGP {item.price}
                    </strong>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.cartId)}
                  >
                    {t.remove}
                  </button>
                </div>
              ))}

              <div className="cart-total">
                <h3>
                  {t.subtotal}: EGP {subtotal.toLocaleString("en-EG")}
                </h3>

                {discountPercent > 0 && (
                  <>
                    <p>
                      {t.bundleDiscount} ({discountPercent}%): - EGP{" "}
                      {discountAmount.toLocaleString("en-EG")}
                    </p>

                    <h3>
                      {t.total}: EGP {total.toLocaleString("en-EG")}
                    </h3>
                  </>
                )}

                {discountPercent === 0 && (
                  <h3>
                    {t.total}: EGP {total.toLocaleString("en-EG")}
                  </h3>
                )}

                {bundleOffers.length > 0 && (
                  <p>
                    {applicableOffer
                      ? `${t.unlocked} ${discountPercent}%`
                      : `${t.addMore} ${
                          Math.max(
                            0,
                            Number(
                              bundleOffers[bundleOffers.length - 1].min_items
                            ) - itemCount
                          )
                        } ${t.moreItems}`}
                  </p>
                )}

                <button
                  className="shop-button"
                  onClick={() => {
                    resetTurnstile();
                    setCheckoutOpen(true);
                  }}
                >
                  {t.checkout}
                </button>
              </div>
            </>
          )}
        </section>

        {/* CHECKOUT */}
        {checkoutOpen && (
          <section className="checkout-section" id="checkout">

            <div className="section-heading">
              <p>{t.almostThere}</p>
              <h2>{t.completeOrder}</h2>
            </div>

            <form
              onSubmit={submitOrder}
              className="checkout-form"
            >

              <label>
                {t.fullName}

                <input
                  type="text"
                  name="name"
                  value={customer.name}
                  onChange={updateCustomer}
                  placeholder={t.fullName}
                  required
                />
              </label>

              <label>
                {t.phone}

                <input
                  type="tel"
                  name="phone"
                  value={customer.phone}
                  onChange={updateCustomer}
                  placeholder={t.phone}
                  required
                />
              </label>

              <label>
                {t.email}

                <input
                  type="email"
                  name="email"
                  value={customer.email}
                  onChange={updateCustomer}
                  placeholder={t.email}
                />
              </label>

              <label>
                {t.country}

                <select
                  name="country"
                  value={customer.country}
                  onChange={updateCustomer}
                  required
                >
                  <option value="Egypt">Egypt</option>
                  <option value="Saudi Arabia">Saudi Arabia</option>
                  <option value="United Arab Emirates">
                    United Arab Emirates
                  </option>
                  <option value="Kuwait">Kuwait</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United States">United States</option>
                </select>
              </label>

              <label>
                {t.city}

                <input
                  type="text"
                  name="city"
                  value={customer.city}
                  onChange={updateCustomer}
                  placeholder={t.city}
                  required
                />
              </label>

              <label>
                {t.address}

                <textarea
                  name="address"
                  value={customer.address}
                  onChange={updateCustomer}
                  placeholder={t.address}
                  rows="4"
                  required
                />
              </label>

              <label>
                {t.payment}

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
                <p>{t.security}</p>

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
                <h3>{t.summary}</h3>

                <p>{t.products}: {itemCount}</p>

                <p>
                  {t.subtotal}: EGP {subtotal.toLocaleString("en-EG")}
                </p>

                {discountPercent > 0 && (
                  <p>
                    {t.bundleDiscount} ({discountPercent}%): - EGP{" "}
                    {discountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                <h2>
                  {t.total}: EGP {total.toLocaleString("en-EG")}
                </h2>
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
                  ? t.processing
                  : t.placeOrder}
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
                {t.backCart}
              </button>

            </form>
          </section>
        )}

        {/* ORDER SUCCESS */}
        {orderSubmitted && (
          <section className="order-success">
            <h2>{t.thankYou}</h2>

            <p>{t.received}</p>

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
              {t.continue}
            </button>
          </section>
        )}

        {/* ABOUT */}
        <section className="about" id="about">
          <p>{t.aboutText}</p>
          <h2>{t.wearDifference}</h2>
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