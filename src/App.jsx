import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { Turnstile } from "@marsidev/react-turnstile";
import Admin from "./Admin";
import HomepageSections from "./HomepageSections";
import "./App.css";

// حساب سعر Flash Sale والتحقق من صلاحية العرض
function getActiveSalePrice(product, currentTime = Date.now()) {
  const originalPrice = Number(product?.price);
  const salePrice = Number(product?.sale_price);

  const saleEnd = product?.sale_end_at
    ? new Date(product.sale_end_at).getTime()
    : 0;

  if (
    Number.isFinite(salePrice) &&
    salePrice > 0 &&
    salePrice < originalPrice &&
    saleEnd > currentTime
  ) {
    return salePrice;
  }

  return originalPrice;
}

// توحيد صيغة القسم للمقارنة
function normalizeCategoryKey(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
}

function getPaymentMethodValue(method) {
  if (method?.code === "mobile_wallet") return "Mobile Wallet";
  if (method?.code === "instapay") return "InstaPay";
  return method?.name_en || method?.code || "";
}

function App() {
  const [language, setLanguage] = useState("EN");
  const [supportOpen, setSupportOpen] = useState(false);
  const [activePage, setActivePage] = useState("home");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  // الأقسام وطرق الدفع
  const [categories, setCategories] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000);

    return () => clearInterval(timer);
  }, []);

  const [selectedProductImages, setSelectedProductImages] = useState({});
  const [imagePreview, setImagePreview] = useState(null);

  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [accountOpen, setAccountOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);

  const [bundleOffers, setBundleOffers] = useState([]);
const [campaigns, setCampaigns] = useState([]);

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedOptions, setSelectedOptions] = useState({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderId, setOrderId] = useState("");

  // MOBILE WALLET PAYMENT PROOF
  const [paymentProofFile, setPaymentProofFile] = useState(null);
  const [paymentProofPreview, setPaymentProofPreview] = useState("");
  const [paymentProofPath, setPaymentProofPath] = useState("");

  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponDiscountPercent, setCouponDiscountPercent] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  const isArabic = language === "AR";

  const t = {
    home: isArabic ? "الرئيسية" : "HOME",
    shop: isArabic ? "تسوق" : "SHOP",
    offers: isArabic ? "العروض" : "OFFERS",
    about: isArabic ? "من نحن" : "ABOUT",
    cart: isArabic ? "السلة" : "CART",
    account: isArabic ? "حسابي" : "MY ACCOUNT",

    support: isArabic ? "الدعم والتواصل" : "SUPPORT",
    whatsapp: isArabic ? "تواصل عبر واتساب" : "CHAT WITH US",
    instagram: isArabic ? "تابعنا على إنستجرام" : "FOLLOW US",

    login: isArabic ? "تسجيل الدخول" : "SIGN IN",
    signup: isArabic ? "إنشاء حساب جديد" : "CREATE ACCOUNT",
    logout: isArabic ? "تسجيل الخروج" : "SIGN OUT",
    email: isArabic ? "البريد الإلكتروني" : "EMAIL ADDRESS",
    password: isArabic ? "كلمة المرور" : "PASSWORD",
    myOrders: isArabic ? "طلباتي" : "MY ORDERS",
    noOrders: isArabic ? "لا توجد طلبات حتى الآن." : "NO ORDERS YET.",
    orderStatus: isArabic ? "حالة الطلب" : "ORDER STATUS",
    paymentStatus: isArabic ? "حالة الدفع" : "PAYMENT STATUS",
    orderDate: isArabic ? "تاريخ الطلب" : "ORDER DATE",
    orderTotal: isArabic ? "إجمالي الطلب" : "ORDER TOTAL",
    close: isArabic ? "إغلاق" : "CLOSE",
    admin: isArabic ? "الإدارة" : "ADMIN",

    cancelOrder: isArabic ? "إلغاء الطلب" : "CANCEL ORDER",
    cancelling: isArabic ? "جاري الإلغاء..." : "CANCELLING...",
    cancelConfirm: isArabic
      ? "هل أنت متأكد أنك تريد إلغاء هذا الطلب؟"
      : "Are you sure you want to cancel this order?",
    cancelSuccess: isArabic
      ? "تم إلغاء الطلب بنجاح."
      : "Your order has been cancelled successfully.",
    cancelError: isArabic
      ? "تعذر إلغاء الطلب."
      : "Unable to cancel this order.",

    heroSubtitle: isArabic
      ? "ملابس ستريت وير مميزة — منذ 2026"
      : "PREMIUM STREETWEAR — EST. 2026",

    heroDescription: isArabic
      ? "أسلوبك. قواعدك. هويتك."
      : "YOUR STYLE. YOUR RULES. YOUR IDENTITY.",

    explore: isArabic ? "اكتشف المجموعة ←" : "EXPLORE COLLECTION →",
    collection: isArabic ? "المجموعة" : "THE COLLECTION",
    findStyle: isArabic ? "اكتشف أسلوبك." : "FIND YOUR STYLE.",

    shopByCategory: isArabic ? "تسوق حسب القسم" : "SHOP BY CATEGORY",
    exploreCategory: isArabic ? "اكتشف القسم ←" : "EXPLORE CATEGORY →",
    allCategories: isArabic ? "كل المنتجات" : "ALL PRODUCTS",
    categoryProducts: isArabic ? "منتج" : "PRODUCTS",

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
    campaignDiscount: isArabic ? "خصم الحملة" : "CAMPAIGN DISCOUNT",
    bundleDiscount: isArabic ? "خصم العروض" : "BUNDLE DISCOUNT",
    couponDiscount: isArabic ? "خصم الكوبون" : "COUPON DISCOUNT",
    total: isArabic ? "الإجمالي النهائي" : "TOTAL",

    couponTitle: isArabic ? "لديك كود خصم؟" : "HAVE A PROMO CODE?",
    couponPlaceholder: isArabic ? "أدخل كود الخصم" : "ENTER PROMO CODE",
    applyCoupon: isArabic ? "تطبيق" : "APPLY",
    removeCoupon: isArabic ? "إزالة الكوبون" : "REMOVE COUPON",
    applyingCoupon: isArabic ? "جاري التحقق..." : "CHECKING...",
    couponApplied: isArabic ? "تم تطبيق الكوبون بنجاح!" : "COUPON APPLIED SUCCESSFULLY!",
    couponEmpty: isArabic ? "أدخل كود الخصم أولاً." : "PLEASE ENTER A COUPON CODE.",
    couponInvalid: isArabic ? "كود الخصم غير صحيح." : "Invalid coupon code.",
    couponInactive: isArabic ? "كود الخصم غير نشط." : "This coupon is inactive.",
    couponExpired: isArabic ? "انتهت صلاحية الكوبون." : "This coupon has expired.",
    couponLimit: isArabic ? "تم الوصول إلى الحد الأقصى لاستخدام الكوبون." : "Coupon usage limit reached.",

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
    payment: "Mobile Wallet",
  });

  const selectedPaymentMethod = paymentMethods.find(
    (method) => getPaymentMethodValue(method) === customer.payment
  );
  const requiresPaymentProof = Boolean(selectedPaymentMethod?.requires_proof);
// SMART SHIPPING
const [shippingZones, setShippingZones] = useState([]);
const [selectedGovernorate, setSelectedGovernorate] = useState("");
const [selectedShippingArea, setSelectedShippingArea] = useState("");
  useEffect(() => {
    async function fetchStoreData() {
      try {
        setLoading(true);
        setProductsError("");

        const [
  productsResult,
  offersResult,
  categoriesResult,
  campaignsResult,
  paymentMethodsResult,
] = await Promise.all([
          supabase
            .from("products")
            .select("*")
           .eq("is_active", true)
           .order("sort_order", { ascending: true })
           .order("id", { ascending: true }),
          supabase
            .from("bundle_offers")
            .select("*")
            .eq("is_active", true)
            .order("min_items", { ascending: false }),

          supabase
            .from("categories")
            .select("*")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true }),
       supabase
  .from("sales_campaigns")
  .select("*")
  .eq("is_active", true)
  .order("created_at", { ascending: false }),
          supabase
            .from("payment_methods")
            .select("*")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true }),
        ]);

        if (productsResult.error) {
          throw productsResult.error;
        }

        if (categoriesResult.error) {
          console.error(
            "Categories loading error:",
            categoriesResult.error
          );
          setCategories([]);
        } else {
          setCategories(categoriesResult.data || []);
        }

        if (paymentMethodsResult.error) {
          console.error("Payment methods loading error:", paymentMethodsResult.error);
          setPaymentMethods([]);
        } else {
          const activeMethods = paymentMethodsResult.data || [];
          setPaymentMethods(activeMethods);
          setCustomer((current) => {
            const currentPaymentIsActive = activeMethods.some(
              (method) => getPaymentMethodValue(method) === current.payment
            );
            return currentPaymentIsActive
              ? current
              : {
                  ...current,
                  payment: activeMethods.length
                    ? getPaymentMethodValue(activeMethods[0])
                    : "",
                };
          });
        }

        if (offersResult.error) {
          console.error(
            "Bundle offers loading error:",
            offersResult.error
          );
          setBundleOffers([]);
        } else {
          setBundleOffers(offersResult.data || []);
        }
        if (campaignsResult.error) {
  console.error("Campaigns loading error:", campaignsResult.error);
  setCampaigns([]);
} else {
  setCampaigns(campaignsResult.data || []);
}

        const formattedProducts = (productsResult.data || []).map(
          (product) => {
            const imageUrls =
              Array.isArray(product.image_urls) &&
              product.image_urls.length > 0
                ? product.image_urls.filter(Boolean)
                : product.image_url
                  ? [product.image_url]
                  : [];

            const mainImage = product.image_url || imageUrls[0] || "";

            const galleryImages = mainImage
              ? [
                  mainImage,
                  ...imageUrls.filter((url) => url !== mainImage),
                ]
              : imageUrls;

            return {
              ...product,
              image: mainImage,
              image_urls: galleryImages,
              sizes: product.sizes || [],
              colors: product.colors || [],
            };
          }
        );

        setProducts(formattedProducts);
      } catch (error) {
        console.error("Store loading error:", error);
        setProductsError(
          "Unable to load products. Please refresh the page."
        );
      } finally {
      // LOAD ACTIVE SHIPPING ZONES
const { data: shippingData, error: shippingError } = await supabase
  .from("shipping_zones")
  .select("*")
  .eq("is_active", true)
  .order("governorate")
  .order("area");

if (shippingError) {
  console.error("Shipping zones error:", shippingError);
  setShippingZones([]);
} else {
  setShippingZones(shippingData || []);
}

setLoading(false);
        setPaymentMethodsLoading(false);
      }
    }

    fetchStoreData();
  }, []);

  async function fetchMyOrders(userId) {
    if (!userId) {
      setMyOrders([]);
      return;
    }

    try {
      setOrdersLoading(true);

      const { data: orders, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const orderIds = (orders || []).map((order) => order.id);

      let items = [];

      if (orderIds.length > 0) {
        const { data: orderItems, error: itemsError } = await supabase
          .from("order_items")
          .select("*")
          .in("order_id", orderIds);

        if (itemsError) throw itemsError;

        items = orderItems || [];
      }

      const completeOrders = (orders || []).map((order) => ({
        ...order,
        items: items.filter((item) => item.order_id === order.id),
      }));

      setMyOrders(completeOrders);
    } catch (error) {
      console.error("Loading customer orders failed:", error);

      setAuthMessage(
        isArabic
          ? "تعذر تحميل الطلبات."
          : "Unable to load your orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }

  async function cancelCustomerOrder(orderId) {
    if (!user || cancellingOrderId) return;

    const confirmed = window.confirm(t.cancelConfirm);

    if (!confirmed) return;

    try {
      setCancellingOrderId(orderId);
      setAuthMessage("");

      const { data, error } = await supabase.rpc(
        "cancel_customer_order",
        {
          p_order_id: orderId,
        }
      );

      if (error) {
        throw error;
      }

      if (!data?.success) {
        throw new Error(data?.message || t.cancelError);
      }

      await fetchMyOrders(user.id);

      setAuthMessage(t.cancelSuccess);
    } catch (error) {
      console.error("Cancel order error:", error);

      setAuthMessage(
        error.message || t.cancelError
      );
    } finally {
      setCancellingOrderId(null);
    }
  }

  useEffect(() => {
    let mounted = true;

    async function checkUser(session) {
      const currentUser = session?.user || null;

      if (!mounted) return;

      setUser(currentUser);

      if (!currentUser) {
        setIsAdmin(false);
        setMyOrders([]);
        return;
      }

      const { data, error } = await supabase
        .from("admins")
        .select("user_id")
        .eq("user_id", currentUser.id)
        .maybeSingle();

      if (!mounted) return;

      setIsAdmin(!error && !!data);

      fetchMyOrders(currentUser.id);
    }

    supabase.auth.getSession().then(({ data }) => {
      checkUser(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      checkUser(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleAuth(e) {
    e.preventDefault();

    if (authLoading) return;

    try {
      setAuthLoading(true);
      setAuthMessage("");

      const email = authEmail.trim().toLowerCase();

      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: authPassword,
        });

        if (error) throw error;

        if (data.session) {
          setAuthMessage(
            isArabic
              ? "تم إنشاء الحساب بنجاح."
              : "Your account has been created successfully."
          );
        } else {
          setAuthMessage(
            isArabic
              ? "تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيده ثم سجل الدخول."
              : "Account created. Check your email to confirm it, then sign in."
          );

          setAuthMode("login");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password: authPassword,
        });

        if (error) throw error;

        setAuthMessage(
          isArabic
            ? "تم تسجيل الدخول بنجاح."
            : "Signed in successfully."
        );
      }
    } catch (error) {
      console.error("Authentication error:", error);

      setAuthMessage(
        error.message ||
          (isArabic ? "حدث خطأ." : "Something went wrong.")
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setMyOrders([]);
    setAuthMessage("");
    setAccountOpen(false);
    setAuthPassword("");
  }

  async function openAccount() {
    setAccountOpen(true);
    setAuthMessage("");

    const { data } = await supabase.auth.getSession();

    if (data.session?.user) {
      fetchMyOrders(data.session.user.id);
    }
  }

  useEffect(() => {
    function handleEscape(e) {
      if (e.key === "Escape") {
        setAccountOpen(false);
        setImagePreview(null);
        setSupportOpen(false);
        setCartOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // فلترة المنتجات حسب القسم المختار
  const filteredProducts =
    selectedCategory === "ALL"
      ? products
      : products.filter(
          (product) =>
            normalizeCategoryKey(product.category) ===
            normalizeCategoryKey(selectedCategory)
        );

  // عدد المنتجات داخل كل قسم
  function getCategoryProductCount(categoryKey) {
    return products.filter(
      (product) =>
        normalizeCategoryKey(product.category) ===
        normalizeCategoryKey(categoryKey)
    ).length;
  }

  // اختيار قسم والانتقال لقائمة المنتجات
  function selectCategory(categoryKey) {
    setSelectedCategory(categoryKey);

    setTimeout(() => {
      document
        .getElementById("shop")
        ?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
    }, 50);
  }

  const displayOffers = [...bundleOffers].sort(
    (a, b) => Number(a.min_items) - Number(b.min_items)
  );

  const itemCount = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 1),
    0
  );

  const subtotal = Number(
    cart
      .reduce(
        (sum, item) =>
          sum +
          getActiveSalePrice(item, currentTime) *
            Number(item.quantity || 1),
        0
      )
      .toFixed(2)
  );

  // SMART SHIPPING CALCULATIONS
  const governorates = [
    ...new Set(shippingZones.map((zone) => zone.governorate)),
  ];

  const availableShippingAreas = shippingZones.filter(
    (zone) => zone.governorate === selectedGovernorate
  );

  const selectedShippingZone = shippingZones.find(
    (zone) =>
      zone.governorate === selectedGovernorate &&
      zone.area === selectedShippingArea
  );

  const shippingFee = selectedShippingZone
    ? Number(selectedShippingZone.shipping_fee || 0)
    : 0;

  // ACTIVE SALES CAMPAIGNS
  const activeCampaigns = campaigns.filter((campaign) => {
    const startsAt = campaign.start_at
      ? new Date(campaign.start_at).getTime()
      : 0;
    const endsAt = campaign.end_at
      ? new Date(campaign.end_at).getTime()
      : Infinity;

    return campaign.is_active && startsAt <= currentTime && endsAt >= currentTime;
  });

  // CALCULATE THE SAVING FOR EACH ELIGIBLE CAMPAIGN
  const campaignCandidates = activeCampaigns
    .map((campaign) => {
      const eligibleItems = cart.filter((item) => {
        if (campaign.target_type === "all") {
          return true;
        }

        if (campaign.target_type === "category") {
          return (
            normalizeCategoryKey(item.category) ===
            normalizeCategoryKey(campaign.target_value)
          );
        }

        if (campaign.target_type === "product") {
          return String(item.id) === String(campaign.target_value);
        }

        return false;
      });

      const eligibleSubtotal = Number(
        eligibleItems
          .reduce(
            (sum, item) =>
              sum +
              getActiveSalePrice(item, currentTime) *
                Number(item.quantity || 1),
            0
          )
          .toFixed(2)
      );

      if (eligibleSubtotal <= 0) return null;

      let campaignDiscountAmount = 0;
      let campaignShippingDiscount = 0;

      if (campaign.discount_type === "percentage") {
        campaignDiscountAmount = Number(
          Math.min(
            eligibleSubtotal,
            (eligibleSubtotal * Number(campaign.discount_value)) / 100
          ).toFixed(2)
        );
      } else if (campaign.discount_type === "fixed") {
        campaignDiscountAmount = Number(
          Math.min(eligibleSubtotal, Number(campaign.discount_value)).toFixed(2)
        );
      } else if (campaign.discount_type === "free_shipping") {
        campaignShippingDiscount = shippingFee;
      }

      return {
        campaign,
        campaignDiscountAmount,
        campaignShippingDiscount,
        totalSavings: Number(
          (campaignDiscountAmount + campaignShippingDiscount).toFixed(2)
        ),
      };
    })
    .filter(Boolean);

  // USE ONE CAMPAIGN ONLY: THE ONE WITH THE HIGHEST CUSTOMER SAVING
  const selectedCampaign = campaignCandidates.reduce((best, candidate) => {
    if (!best) return candidate;

    if (candidate.totalSavings > best.totalSavings) return candidate;

    if (candidate.totalSavings === best.totalSavings) {
      const candidateDate = new Date(
        candidate.campaign.created_at || 0
      ).getTime();
      const bestDate = new Date(best.campaign.created_at || 0).getTime();

      if (candidateDate > bestDate) return candidate;
    }

    return best;
  }, null);

  const activeCampaign = selectedCampaign?.campaign || null;
  const campaignDiscountAmount =
    selectedCampaign?.campaignDiscountAmount || 0;
  const campaignShippingDiscount =
    selectedCampaign?.campaignShippingDiscount || 0;

  const finalShippingFee = Number(
    Math.max(0, shippingFee - campaignShippingDiscount).toFixed(2)
  );

  // APPLY SALES CAMPAIGN BEFORE BUNDLE AND COUPON DISCOUNTS
  const totalAfterCampaign = Number(
    Math.max(0, subtotal - campaignDiscountAmount).toFixed(2)
  );

  // BUNDLE DISCOUNT
  const applicableOffer = bundleOffers.find(
    (offer) => itemCount >= Number(offer.min_items)
  );

  const discountPercent = applicableOffer
    ? Number(applicableOffer.discount_percent)
    : 0;

  const discountAmount = Number(
    ((totalAfterCampaign * discountPercent) / 100).toFixed(2)
  );

  const totalAfterBundle = Number(
    (totalAfterCampaign - discountAmount).toFixed(2)
  );

  // COUPON DISCOUNT
  const couponDiscountAmount = appliedCouponCode
    ? Number(
        (
          (totalAfterBundle * couponDiscountPercent) /
          100
        ).toFixed(2)
      )
    : 0;

  const total = Number(
    Math.max(0, totalAfterBundle - couponDiscountAmount).toFixed(2)
  );

  // FINAL TOTAL INCLUDING CAMPAIGN SHIPPING DISCOUNT
  const grandTotal = Number((total + finalShippingFee).toFixed(2));
  async function applyCoupon() {
    const code = couponInput.trim().toUpperCase();

    if (!code) {
      setCouponMessage(t.couponEmpty);
      return;
    }

    if (couponLoading) return;

    try {
      setCouponLoading(true);
      setCouponMessage("");

      const { data, error } = await supabase.rpc(
        "check_coupon",
        {
          p_code: code,
        }
      );

      if (error) {
        throw error;
      }

      const percentage = Number(data);

      if (
        !Number.isFinite(percentage) ||
        percentage <= 0 ||
        percentage > 100
      ) {
        throw new Error(t.couponInvalid);
      }

      setAppliedCouponCode(code);
      setCouponDiscountPercent(percentage);
      setCouponInput(code);
      setCouponMessage(
        `${t.couponApplied} ${percentage}%`
      );
    } catch (error) {
      console.error("Coupon validation error:", error);

      const message = error.message || "";

      if (message.toLowerCase().includes("inactive")) {
        setCouponMessage(t.couponInactive);
      } else if (message.toLowerCase().includes("expired")) {
        setCouponMessage(t.couponExpired);
      } else if (message.toLowerCase().includes("limit")) {
        setCouponMessage(t.couponLimit);
      } else {
        setCouponMessage(t.couponInvalid);
      }

      setAppliedCouponCode("");
      setCouponDiscountPercent(0);
    } finally {
      setCouponLoading(false);
    }
  }

  function removeCoupon() {
    setAppliedCouponCode("");
    setCouponDiscountPercent(0);
    setCouponInput("");
    setCouponMessage("");
  }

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
    setCartOpen(true);

    alert(
      isArabic
        ? "تمت إضافة المنتج إلى السلة!"
        : "Product added to cart!"
    );
  }

  function updateCartQuantity(cartId, change) {
    setCart((current) =>
      current.map((item) => {
        if (item.cartId !== cartId) return item;

        const currentQuantity = Number(item.quantity || 1);
        return {
          ...item,
          quantity: Math.max(1, currentQuantity + change),
        };
      })
    );
  }

  function removeFromCart(cartId) {
    setCart((current) =>
      current.filter((item) => item.cartId !== cartId)
    );
  }

  function updateCustomer(e) {
    const { name, value } = e.target;

    setCustomer((current) => ({
      ...current,
      [name]: value,
    }));

    if (name === "payment" && value !== customer.payment) {
      setPaymentProofFile(null);
      setPaymentProofPath("");
      setPaymentProofPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return "";
      });
    }
  }

  function handlePaymentProofChange(e) {
    const file = e.target.files?.[0] || null;

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxSize = 7 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      alert(
        isArabic
          ? "صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP."
          : "Unsupported image format. Please use JPG, PNG, or WEBP."
      );
      e.target.value = "";
      return;
    }

    if (file.size > maxSize) {
      alert(
        isArabic
          ? "حجم الصورة يجب ألا يتجاوز 7 ميجابايت."
          : "The image must not exceed 7 MB."
      );
      e.target.value = "";
      return;
    }

    setPaymentProofFile(file);
    setPaymentProofPath("");
    setPaymentProofPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function resetTurnstile() {
    setTurnstileToken("");
    setTurnstileKey((current) => current + 1);
  }

  async function submitOrder(e) {
    e.preventDefault();

    if (isSubmitting) return;

    if (cart.length === 0) {
      alert(isArabic ? "السلة فارغة." : "Your cart is empty.");
      return;
    }

    if (!selectedPaymentMethod) {
      alert(
        isArabic
          ? "لا توجد طريقة دفع متاحة حاليًا. يرجى المحاولة لاحقًا."
          : "No payment method is currently available. Please try again later."
      );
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

    if (requiresPaymentProof && !paymentProofFile && !paymentProofPath) {
      alert(
        isArabic
          ? "من فضلك اختر صورة إيصال التحويل أولاً."
          : "Please select your transfer receipt image first."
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
if (!selectedGovernorate || !selectedShippingArea || !selectedShippingZone) {
  alert(
    isArabic
      ? "من فضلك اختر المحافظة والمنطقة أولاً."
      : "Please select your governorate and area."
  );
  return;
}

      // The upload action consumes its own Turnstile token. After the image
      // uploads, the customer completes a fresh verification before placing
      // the order, because Turnstile tokens are single-use.
      if (requiresPaymentProof && !paymentProofPath) {
        const { data: uploadData, error: uploadError } = await supabase.functions.invoke(
          "super-endpoint",
          {
           body: {
  action: "create-payment-upload",

  customer: {
    name: customer.name.trim(),
    phone: String(customer.phone || "").trim(),
    email: customer.email.trim() || user?.email || "",
    country: customer.country,
    city: selectedShippingArea,
    governorate: selectedGovernorate,
    area: selectedShippingArea,
    shipping_fee: shippingFee,
    address: customer.address.trim(),
    payment: customer.payment,
  },

  fileName: paymentProofFile.name,
  fileType: paymentProofFile.type,
  fileSize: paymentProofFile.size,
  turnstileToken,
}
          }
        );

        if (uploadError) {
          let details = uploadError.message || "Unable to prepare receipt upload.";
          if (uploadError.context instanceof Response) {
            const responseBody = await uploadError.context.clone().text();
            details += ` | HTTP ${uploadError.context.status}: ${responseBody}`;
          }
          throw new Error(details);
        }

        if (!uploadData?.success || !uploadData.path || !uploadData.token) {
          throw new Error(uploadData?.error || "Unable to prepare receipt upload.");
        }

        const { error: storageError } = await supabase.storage
          .from("payment-proofs")
          .uploadToSignedUrl(uploadData.path, uploadData.token, paymentProofFile, {
            contentType: paymentProofFile.type,
            upsert: false,
          });

        if (storageError) throw storageError;

        setPaymentProofPath(uploadData.path);
        alert(
          isArabic
            ? "تم رفع صورة الإيصال بنجاح. أكمل التحقق الأمني مرة أخرى، ثم اضغط تأكيد الطلب."
            : "Receipt uploaded successfully. Complete the security verification again, then press Place Order."
        );
        return;
      }
console.log("ORDER CUSTOMER DEBUG:", customer);
      const { data, error } = await supabase.functions.invoke(
        "super-endpoint",
        {
          body: {
           customer: {
  name: customer.name.trim(),
  phone: String(customer.phone || "").trim(),
  email: customer.email.trim() || user?.email || "",
  country: customer.country,
  city: selectedShippingArea,
  governorate: selectedGovernorate,
  area: selectedShippingArea,
  shipping_fee: shippingFee,
  address: customer.address.trim(),
  payment: customer.payment,
},
            items: orderItems,
            turnstileToken,
            couponCode: appliedCouponCode || null,
            paymentProofPath: requiresPaymentProof ? paymentProofPath : null,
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
      setPaymentProofFile(null);
      setPaymentProofPath("");
      setPaymentProofPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return "";
      });

      removeCoupon();

      if (user) {
        fetchMyOrders(user.id);
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert(error.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
      resetTurnstile();
    }
  }

  function statusLabel(status) {
    const labels = {
      pending: isArabic ? "قيد المراجعة" : "Pending",
      processing: isArabic ? "جاري التجهيز" : "Processing",
      shipped: isArabic ? "تم الشحن" : "Shipped",
      delivered: isArabic ? "تم التسليم" : "Delivered",
      cancelled: isArabic ? "ملغي" : "Cancelled",
    };

    return labels[status] || status;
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

          {/* SUPPORT MENU */}
          <div className="support-menu-wrapper nav-support-wrapper">
            <button
              type="button"
              className={`support-toggle nav-support-toggle ${supportOpen ? "active" : ""}`}
              onClick={() => setSupportOpen((current) => !current)}
              aria-expanded={supportOpen}
              aria-haspopup="true"
            >
              {t.support}

              <span className="support-arrow">
                {supportOpen ? "−" : "+"}
              </span>
            </button>

            {supportOpen && (
              <div className="support-dropdown">
                <a
                  href="https://wa.me/201505309230"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSupportOpen(false)}
                >
                  <span className="support-link-icon">◉</span>

                  <span>
                    <strong>WhatsApp</strong>
                    <small>{t.whatsapp}</small>
                  </span>

                  <span className="support-external">↗</span>
                </a>

                <a
                  href="https://www.instagram.com/altmax.club/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setSupportOpen(false)}
                >
                  <span className="support-link-icon">◎</span>

                  <span>
                    <strong>Instagram</strong>
                    <small>@altmax.club</small>
                  </span>

                  <span className="support-external">↗</span>
                </a>
              </div>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          <button
            onClick={() => setLanguage(isArabic ? "EN" : "AR")}
          >
            {language}
          </button>

          <button
            type="button"
            className="cart nav-cart-button"
            onClick={() => setCartOpen(true)}
            aria-label={isArabic ? `فتح السلة، ${itemCount} قطعة` : `Open cart, ${itemCount} items`}
            aria-expanded={cartOpen}
          >
            <span className="nav-cart-icon" aria-hidden="true">♧</span>
            <span>{t.cart}</span>
            <span className="nav-cart-count">{itemCount}</span>
          </button>

          <button
            className="account-nav-button"
            onClick={openAccount}
          >
            <span>♙</span>
            {t.account}
          </button>

          {isAdmin && (
            <a href="#admin" className="cart">
              {t.admin}
            </a>
          )}
        </div>
      </header>

      {/* PREMIUM ACCOUNT MODAL */}
      {accountOpen && (
        <div
          className="account-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setAccountOpen(false);
            }
          }}
        >
          <section
            className="account-modal"
            dir={isArabic ? "rtl" : "ltr"}
          >
            <button
              className="account-close"
              onClick={() => setAccountOpen(false)}
              aria-label="Close"
            >
              ✕
            </button>

            <div className="account-brand">
              <span>ALTMAX CLUB</span>
              <small>WEAR THE DIFFERENCE.</small>
            </div>

            {!user ? (
              <div className="account-auth">

                <div className="account-heading">
                  <p>YOUR ALTMAX EXPERIENCE</p>

                  <h2>
                    {authMode === "login"
                      ? (isArabic ? "أهلاً بعودتك." : "WELCOME BACK.")
                      : (isArabic ? "انضم إلينا." : "JOIN THE CLUB.")}
                  </h2>

                  <span>
                    {authMode === "login"
                      ? (isArabic
                          ? "سجل الدخول لمتابعة طلباتك."
                          : "Sign in to manage and track your orders.")
                      : (isArabic
                          ? "أنشئ حسابك وابدأ تجربتك."
                          : "Create your account and enjoy the experience.")}
                  </span>
                </div>

                <div className="account-tabs">
                  <button
                    className={authMode === "login" ? "active" : ""}
                    onClick={() => {
                      setAuthMode("login");
                      setAuthMessage("");
                    }}
                  >
                    {t.login}
                  </button>

                  <button
                    className={authMode === "signup" ? "active" : ""}
                    onClick={() => {
                      setAuthMode("signup");
                      setAuthMessage("");
                    }}
                  >
                    {t.signup}
                  </button>
                </div>

                <form className="account-form" onSubmit={handleAuth}>
                  <label>
                    {t.email}

                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="name@example.com"
                      required
                      autoComplete="email"
                    />
                  </label>

                  <label>
                    {t.password}

                    <div className="password-field">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        minLength={6}
                        autoComplete={
                          authMode === "login"
                            ? "current-password"
                            : "new-password"
                        }
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword
                          ? (isArabic ? "إخفاء" : "HIDE")
                          : (isArabic ? "إظهار" : "SHOW")}
                      </button>
                    </div>
                  </label>

                  <button
                    type="submit"
                    className="account-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? (isArabic ? "جاري التحميل..." : "PLEASE WAIT...")
                      : authMode === "login"
                        ? t.login
                        : t.signup}
                  </button>
                </form>

                {authMessage && (
                  <div className="account-message">
                    {authMessage}
                  </div>
                )}

                <p className="account-footer-text">
                  ALTMAX CLUB — NOT MADE TO BLEND IN.
                </p>
              </div>
            ) : (
              <div className="account-dashboard">

                <div className="account-welcome">
                  <p>YOUR ACCOUNT</p>

                  <h2>
                    {isArabic ? "مرحباً بك." : "WELCOME."}
                  </h2>

                  <span>{user.email}</span>
                </div>

                {isAdmin && (
                  <div className="admin-account-badge">
                    ✓{" "}
                    {isArabic
                      ? "تم تسجيل الدخول بحساب الإدارة"
                      : "ADMINISTRATOR ACCOUNT"}
                  </div>
                )}

                <div className="orders-heading">
                  <h3>{t.myOrders}</h3>

                  <button
                    onClick={() => fetchMyOrders(user.id)}
                    disabled={ordersLoading}
                  >
                    ↻ {isArabic ? "تحديث" : "REFRESH"}
                  </button>
                </div>

                {authMessage && (
                  <div className="account-message">
                    {authMessage}
                  </div>
                )}

                {ordersLoading ? (
                  <div className="account-empty">
                    {isArabic
                      ? "جاري تحميل الطلبات..."
                      : "LOADING ORDERS..."}
                  </div>
                ) : myOrders.length === 0 ? (
                  <div className="account-empty">
                    <span>◇</span>
                    <h4>{t.noOrders}</h4>
                    <p>
                      {isArabic
                        ? "عندما تقوم بطلب منتجاتك ستظهر هنا."
                        : "Your orders will appear here when you shop."}
                    </p>
                  </div>
                ) : (
                  <div className="account-orders">
                    {myOrders.map((order) => (
                      <div
                        className="account-order-card"
                        key={order.id}
                      >
                        <div className="account-order-top">
                          <span>
                            ORDER #
                            {String(order.id)
                              .slice(0, 8)
                              .toUpperCase()}
                          </span>

                          <span
                            className={`order-status status-${order.status}`}
                          >
                            {statusLabel(order.status)}
                          </span>
                        </div>

                        <div className="account-order-details">
                          <div>
                            <small>{t.orderDate}</small>

                            <strong>
                              {new Date(
                                order.created_at
                              ).toLocaleDateString(
                                isArabic ? "ar-EG" : "en-GB"
                              )}
                            </strong>
                          </div>

                          <div>
                            <small>{t.orderTotal}</small>

                            <strong>
                              EGP{" "}
                              {Number(order.total).toLocaleString("en-EG")}
                            </strong>
                          </div>

                          <div>
                            <small>{t.paymentStatus}</small>

                            <strong>
                              {order.payment_status}
                            </strong>
                          </div>
                        </div>

                        {Number(order.discount_amount) > 0 && (
                          <div className="account-order-discount">
                            {t.bundleDiscount}: - EGP{" "}
                            {Number(
                              order.discount_amount
                            ).toLocaleString("en-EG")}
                          </div>
                        )}
{Number(order.campaign_discount_amount) > 0 && (
  <div className="account-order-discount">
    {t.campaignDiscount}
    {order.campaign_name ? ` (${order.campaign_name})` : ""}
    : - EGP{" "}
    {Number(order.campaign_discount_amount).toLocaleString("en-EG")}
  </div>
)}

{Number(order.campaign_shipping_discount) > 0 && (
  <div className="account-order-discount">
    {isArabic ? "خصم الشحن" : "SHIPPING DISCOUNT"}: - EGP{" "}
    {Number(order.campaign_shipping_discount).toLocaleString("en-EG")}
  </div>
)}
                        {Number(order.coupon_discount_amount) > 0 && (
                          <div className="account-order-discount">
                            {t.couponDiscount}
                            {order.coupon_code
                              ? ` (${order.coupon_code})`
                              : ""}
                            : - EGP{" "}
                            {Number(
                              order.coupon_discount_amount
                            ).toLocaleString("en-EG")}
                          </div>
                        )}

                        {order.items?.length > 0 && (
                          <div className="account-order-items">
                            {order.items.map((item) => (
                              <p key={item.id}>
                                {item.product_name} — {item.size} —{" "}
                                {item.color} × {item.quantity}
                              </p>
                            ))}
                          </div>
                        )}

                        {order.status === "pending" && (
                          <button
                            type="button"
                            className="customer-cancel-order"
                            onClick={() => cancelCustomerOrder(order.id)}
                            disabled={cancellingOrderId === order.id}
                          >
                            {cancellingOrderId === order.id
                              ? t.cancelling
                              : t.cancelOrder}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {isAdmin && (
                  <button
                    className="account-admin-button"
                    onClick={() => {
                      setAccountOpen(false);

                      setTimeout(() => {
                        document
                          .getElementById("admin")
                          ?.scrollIntoView({
                            behavior: "smooth",
                          });
                      }, 100);
                    }}
                  >
                    {isArabic
                      ? "فتح لوحة التحكم"
                      : "OPEN DASHBOARD"}{" "}
                    →
                  </button>
                )}

                <button
                  className="account-logout"
                  onClick={handleLogout}
                >
                  {t.logout}
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* PRODUCT IMAGE PREVIEW */}
      {imagePreview && (
        <div
          className="product-image-preview"
          onClick={() => setImagePreview(null)}
        >
          <button
            type="button"
            className="product-image-preview-close"
            onClick={() => setImagePreview(null)}
            aria-label="Close image"
          >
            ✕
          </button>

          <img
            src={imagePreview.src}
            alt={imagePreview.name}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <main className={["returns", "terms", "privacy"].includes(activePage) ? "returns-mode" : ""}>
{/* RETURNS & REFUNDS PAGE */}
{activePage === "returns" && (
  <section className="returns-page">
    <div className="returns-container">
      <button
        type="button"
        className="returns-back-button"
        onClick={() => {
  setActivePage("home");
  window.scrollTo({ top: 0, behavior: "smooth" });
}}
      >
        {isArabic ? "← العودة للمتجر" : "← BACK TO STORE"}
      </button>

      <div className="returns-heading">
        <p>ALTMAX CLUB</p>
        <h1>
          {isArabic ? "الاسترجاع والاسترداد" : "RETURNS & REFUNDS"}
        </h1>
        <span>
          {isArabic
            ? "رضاك وثقتك هما أولويتنا."
            : "Your satisfaction and trust matter to us."}
        </span>
      </div>

      <div className="returns-content" dir={isArabic ? "rtl" : "ltr"}>
        <div className="returns-card">
          <h2>{isArabic ? "1. مدة الاسترجاع والاستبدال" : "1. Return & Exchange Period"}</h2>
          <p>
  {isArabic
    ? "يمكنك طلب استرجاع أو استبدال المنتج خلال 14 يومًا من تاريخ استلامه دون إبداء أسباب، مع مراعاة الاستثناءات المنصوص عليها في قانون حماية المستهلك المصري."
    : "You may request a return or exchange within 14 days of receiving the product without giving a reason, subject to the exceptions provided under Egyptian Consumer Protection Law."}
</p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "2. المنتجات المعيبة أو غير المطابقة" : "2. Defective or Incorrect Products"}</h2>
          <p>
            {isArabic
              ? "إذا وصل إليك منتج به عيب أو لا يطابق طلبك، يمكنك التواصل معنا خلال 30 يومًا من الاستلام لمساعدتك في حل المشكلة، وفقًا للقانون."
              : "If you receive a defective product or an item that does not match your order, contact us within 30 days of receipt so we can help resolve the issue in accordance with the law."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "3. كيفية تقديم طلب" : "3. How to Request a Return"}</h2>
          <p>
            {isArabic
              ? "تواصل معنا عبر واتساب أو البريد الإلكتروني، مع توضيح رقم الطلب وسبب طلب الاسترجاع أو الاستبدال. سيقوم فريقنا بمساعدتك في الخطوات التالية."
              : "Contact us through WhatsApp or email with your order number and reason for the return or exchange. Our team will guide you through the next steps."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "4. المبالغ المستردة" : "4. Refunds"}</h2>
         <p>
  {isArabic
    ? "يتم رد المبلغ خلال مدة لا تتجاوز 7 أيام من إعادة المنتج، وبطريقة الدفع الأصلية، ما لم يتم الاتفاق على طريقة أخرى، وذلك وفقًا للقانون المصري."
    : "Refunds will be issued within no more than 7 days after the product is returned, using the original payment method unless another method is agreed upon, in accordance with Egyptian law."}
</p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "5. تواصل معنا" : "5. Contact Us"}</h2>
          <p>
            {isArabic
              ? "لأي استفسار بخصوص الاسترجاع أو الاستبدال، يمكنك التواصل معنا:"
              : "For any questions about returns or exchanges, you can contact us:"}
          </p>

          <a href="https://wa.me/201505309230" target="_blank" rel="noreferrer">
            WhatsApp: +20 150 530 9230
          </a>

          <a href="mailto:horusmasr2@gmail.com">
            Email: horusmasr2@gmail.com
          </a>
        </div>

        <p className="returns-note">
          {isArabic
            ? "تخضع هذه السياسة لقانون حماية المستهلك المصري رقم 181 لسنة 2018 واللوائح المعمول بها."
            : "This policy is subject to Egyptian Consumer Protection Law No. 181 of 2018 and applicable regulations."}
        </p>
      </div>
    </div>
  </section>
)}{/* TERMS & CONDITIONS PAGE */}
{activePage === "terms" && (
  <section className="returns-page">
    <div className="returns-container">
      <button
        type="button"
        className="returns-back-button"
        onClick={() => {
          setActivePage("home");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        {isArabic ? "← العودة للمتجر" : "← BACK TO STORE"}
      </button>

      <div className="returns-heading">
        <p>ALTMAX CLUB</p>
        <h1>
          {isArabic ? "الشروط والأحكام" : "TERMS & CONDITIONS"}
        </h1>
        <span>
          {isArabic
            ? "يرجى قراءة الشروط التالية قبل استخدام المتجر."
            : "Please read these terms before using our store."}
        </span>
      </div>

      <div className="returns-content" dir={isArabic ? "rtl" : "ltr"}>
        <div className="returns-card">
          <h2>{isArabic ? "1. قبول الشروط" : "1. Acceptance of Terms"}</h2>
          <p>
            {isArabic
              ? "باستخدامك لمتجر ALTMAX CLUB أو إتمام عملية شراء من خلاله، فإنك توافق على الالتزام بهذه الشروط والأحكام والقوانين المعمول بها في جمهورية مصر العربية."
              : "By using ALTMAX CLUB or placing an order through our store, you agree to these terms and conditions and the applicable laws of the Arab Republic of Egypt."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "2. المنتجات والأسعار" : "2. Products & Prices"}</h2>
          <p>
            {isArabic
              ? "نسعى إلى عرض المنتجات وأوصافها وأسعارها بدقة. جميع الأسعار موضحة بالجنيه المصري، وقد تتغير الأسعار أو تفاصيل المنتجات دون إشعار مسبق، مع مراعاة الطلبات التي تم تأكيدها."
              : "We aim to display products, descriptions, and prices accurately. All prices are shown in Egyptian Pounds (EGP). Prices and product details may change without prior notice, subject to already confirmed orders."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "3. الطلبات وتأكيد الشراء" : "3. Orders & Confirmation"}</h2>
          <p>
            {isArabic
              ? "يُرجى التأكد من صحة بيانات التواصل وعنوان التوصيل قبل إرسال الطلب. إرسال الطلب لا يعني قبوله نهائيًا، وسيتم تأكيد الطلب وفقًا لإجراءات المتجر."
              : "Please ensure that your contact and delivery details are correct before submitting an order. Submitting an order does not constitute final acceptance. Orders are confirmed according to our store procedures."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "4. الدفع والتوصيل" : "4. Payment & Delivery"}</h2>
          <p>
            {isArabic
              ? "تظهر طرق الدفع المتاحة وتفاصيل التوصيل أثناء إتمام الطلب. قد تختلف مدة التوصيل حسب موقع العميل وظروف الشحن."
              : "Available payment methods and delivery details are displayed during checkout. Delivery times may vary depending on the customer's location and shipping conditions."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "5. الاسترجاع والاستبدال" : "5. Returns & Exchanges"}</h2>
          <p>
            {isArabic
              ? "تخضع طلبات الاسترجاع والاستبدال لسياسة الاسترجاع والاسترداد المنشورة على المتجر، ولحقوق المستهلك المقررة بموجب القانون المصري."
              : "Return and exchange requests are subject to the Returns & Refunds Policy published on our store and to consumer rights under Egyptian law."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "6. الاستخدام المقبول" : "6. Acceptable Use"}</h2>
          <p>
            {isArabic
              ? "يتعهد المستخدم بتقديم بيانات صحيحة وعدم استخدام المتجر لأي غرض غير قانوني أو بطريقة قد تضر بالمتجر أو مستخدميه."
              : "Users agree to provide accurate information and not to use the store for unlawful purposes or in any way that may harm the store or its users."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "7. الملكية الفكرية" : "7. Intellectual Property"}</h2>
          <p>
            {isArabic
              ? "جميع حقوق العلامة التجارية ALTMAX CLUB والمحتوى والتصميمات والعناصر المنشورة على المتجر محفوظة لأصحابها، ولا يجوز استخدامها أو نسخها دون إذن."
              : "All rights to the ALTMAX CLUB brand, content, designs, and materials published on the store are reserved. They may not be used or copied without permission."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "8. التعديلات على الشروط" : "8. Changes to These Terms"}</h2>
          <p>
            {isArabic
              ? "قد نقوم بتحديث هذه الشروط من وقت لآخر. سيتم نشر أي تعديلات على هذه الصفحة، ويُعمل بها من تاريخ نشرها."
              : "We may update these terms from time to time. Any changes will be published on this page and will take effect from the date of publication."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "9. القانون المعمول به" : "9. Governing Law"}</h2>
          <p>
            {isArabic
              ? "تخضع هذه الشروط للقوانين المعمول بها في جمهورية مصر العربية، مع عدم الإخلال بحقوق المستهلك القانونية."
              : "These terms are governed by the applicable laws of the Arab Republic of Egypt, without prejudice to statutory consumer rights."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "10. التواصل معنا" : "10. Contact Us"}</h2>
          <p>
            {isArabic
              ? "لأي استفسارات بخصوص هذه الشروط، يمكنك التواصل معنا:"
              : "For any questions regarding these terms, you can contact us:"}
          </p>

          <a href="https://wa.me/201505309230" target="_blank" rel="noreferrer">
            WhatsApp: +20 150 530 9230
          </a>

          <a href="mailto:horusmasr2@gmail.com">
            Email: horusmasr2@gmail.com
          </a>
        </div>

        <p className="returns-note">
          {isArabic
            ? "تاريخ آخر تحديث: 3 ديسمبر 2026"
            : "Last updated: December 3, 2026"}
        </p>
      </div>
    </div>
  </section>
)}
{/* PRIVACY POLICY PAGE */}
{activePage === "privacy" && (
  <section className="returns-page">
    <div className="returns-container">
      <button
        type="button"
        className="returns-back-button"
        onClick={() => {
          setActivePage("home");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      >
        {isArabic ? "← العودة للمتجر" : "← BACK TO STORE"}
      </button>

      <div className="returns-heading">
        <p>ALTMAX CLUB</p>
        <h1>
          {isArabic ? "سياسة الخصوصية" : "PRIVACY POLICY"}
        </h1>
        <span>
          {isArabic
            ? "خصوصيتك وأمان بياناتك من أولوياتنا."
            : "Your privacy and data security matter to us."}
        </span>
      </div>

      <div className="returns-content" dir={isArabic ? "rtl" : "ltr"}>
        <div className="returns-card">
          <h2>{isArabic ? "1. المعلومات التي نجمعها" : "1. Information We Collect"}</h2>
          <p>
            {isArabic
              ? "عند استخدام المتجر أو إتمام طلب، قد نجمع المعلومات التي تقدمها مثل الاسم ورقم الهاتف والبريد الإلكتروني وعنوان التوصيل وتفاصيل الطلب."
              : "When you use our store or place an order, we may collect information you provide, such as your name, phone number, email address, delivery address, and order details."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "2. كيفية استخدام المعلومات" : "2. How We Use Your Information"}</h2>
          <p>
            {isArabic
              ? "نستخدم بياناتك لمعالجة الطلبات وتوصيل المنتجات والتواصل معك بشأن طلبك والرد على استفساراتك وتحسين خدمات المتجر."
              : "We use your information to process orders, deliver products, communicate with you about your order, respond to inquiries, and improve our store services."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "3. مشاركة المعلومات" : "3. Sharing Information"}</h2>
          <p>
            {isArabic
              ? "قد نشارك المعلومات الضرورية فقط مع شركات الشحن ومقدمي خدمات الدفع والجهات التي تساعدنا في تشغيل المتجر، وذلك بالقدر اللازم لتنفيذ الخدمات أو وفقًا لما يقتضيه القانون."
              : "We may share only necessary information with shipping companies, payment service providers, and parties that help us operate the store, to the extent required to provide services or comply with the law."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "4. حماية البيانات" : "4. Data Security"}</h2>
          <p>
            {isArabic
              ? "نتخذ إجراءات مناسبة للمساعدة في حماية بياناتك من الوصول أو الاستخدام أو الإفصاح غير المصرح به. ومع ذلك، لا يمكن ضمان أمان أي وسيلة نقل أو تخزين إلكتروني بشكل مطلق."
              : "We take appropriate measures to help protect your information against unauthorized access, use, or disclosure. However, no electronic transmission or storage method can be guaranteed to be completely secure."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "5. معلومات الدفع" : "5. Payment Information"}</h2>
          <p>
            {isArabic
              ? "تتم معالجة المدفوعات الإلكترونية من خلال مقدمي خدمات الدفع المعتمدين. لا نطلب منك إرسال كلمات المرور أو بيانات البطاقة السرية عبر واتساب أو البريد الإلكتروني."
              : "Electronic payments are processed through payment service providers. We will never ask you to send passwords or confidential card details through WhatsApp or email."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "6. ملفات تعريف الارتباط" : "6. Cookies"}</h2>
          <p>
            {isArabic
              ? "قد يستخدم المتجر ملفات تعريف الارتباط أو تقنيات مشابهة لتحسين تجربة الاستخدام وتشغيل بعض وظائف الموقع."
              : "Our store may use cookies or similar technologies to improve your browsing experience and support certain website functions."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "7. حقوقك وطلب تعديل البيانات" : "7. Your Rights & Data Requests"}</h2>
          <p>
            {isArabic
              ? "يمكنك التواصل معنا لطلب مراجعة بياناتك أو تصحيحها أو الاستفسار عن كيفية استخدامها، مع مراعاة الالتزامات القانونية المتعلقة بالاحتفاظ بسجلات الطلبات."
              : "You may contact us to request access to or correction of your information, or to ask how it is used, subject to legal obligations regarding order record retention."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "8. التعديلات على السياسة" : "8. Changes to This Policy"}</h2>
          <p>
            {isArabic
              ? "قد نقوم بتحديث سياسة الخصوصية من وقت لآخر، وسيتم نشر أي تعديلات على هذه الصفحة."
              : "We may update this Privacy Policy from time to time. Any changes will be published on this page."}
          </p>
        </div>

        <div className="returns-card">
          <h2>{isArabic ? "9. تواصل معنا" : "9. Contact Us"}</h2>
          <p>
            {isArabic
              ? "إذا كانت لديك أسئلة أو طلبات تتعلق بخصوصية بياناتك، يمكنك التواصل معنا:"
              : "If you have questions or requests regarding your privacy, you can contact us:"}
          </p>

          <a href="https://wa.me/201505309230" target="_blank" rel="noreferrer">
            WhatsApp: +20 150 530 9230
          </a>

          <a href="mailto:horusmasr2@gmail.com">
            Email: horusmasr2@gmail.com
          </a>
        </div>

        <p className="returns-note">
          {isArabic
            ? "تاريخ آخر تحديث: 3 ديسمبر 2026"
            : "Last updated: December 3, 2026"}
        </p>
      </div>
    </div>
  </section>
)}
        {/* HERO */}
        <section className="hero" id="home">
          <p className="subtitle">
            {t.heroSubtitle}
          </p>

          <div className="hero-title-group">
            <h1 className="hero-brand-title">
              ALTMAX CLUB
            </h1>

            <p className="hero-tagline">
              NOT MADE TO BLEND IN.
            </p>
          </div>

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

        {/* DYNAMIC HOMEPAGE SECTIONS — PUBLISHED ONLY */}
        <HomepageSections products={products} language={language} />

        {/* HOMEPAGE OFFERS */}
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

        {/* SHOP BY CATEGORY */}
        {categories.length > 0 && (
          <section className="categories-section" id="categories">
            <div className="section-heading">
              <p>ALTMAX CLUB</p>
              <h2>{t.shopByCategory}</h2>
            </div>

            <div className="categories-grid">
              {categories.map((category) => {
                const categoryName = isArabic
                  ? category.name_ar
                  : category.name_en;

                const productCount = getCategoryProductCount(
                  category.category_key
                );

                return (
                  <button
                    type="button"
                    key={category.id}
                    className={`category-card ${
                      normalizeCategoryKey(selectedCategory) ===
                      normalizeCategoryKey(category.category_key)
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      selectCategory(category.category_key)
                    }
                  >
                    <span className="category-card-number">
                      {String(category.sort_order || 0).padStart(2, "0")}
                    </span>

                    <span className="category-card-name">
                      {categoryName}
                    </span>

                    <span className="category-card-count">
                      {productCount} {t.categoryProducts}
                    </span>

                    <span className="category-card-link">
                      {t.exploreCategory}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="categories-all-button"
              onClick={() => selectCategory("ALL")}
            >
              {t.allCategories}
            </button>
          </section>
        )}
{/* SALES CAMPAIGNS */}
{campaigns.filter((campaign) => {
  const now = new Date();
  const startsAt = campaign.start_at
    ? new Date(campaign.start_at)
    : null;
  const endsAt = campaign.end_at
    ? new Date(campaign.end_at)
    : null;

  return (
    campaign.is_active &&
    (!startsAt || startsAt <= now) &&
    (!endsAt || endsAt >= now)
  );
}).length > 0 && (
  <section className="store-campaigns">
    <div className="section-heading">
      <p>{isArabic ? "عروض ALTMAX الحصرية" : "EXCLUSIVE ALTMAX OFFERS"}</p>
      <h2>{isArabic ? "حملاتنا الحالية" : "CURRENT CAMPAIGNS"}</h2>
    </div>

    <div className="store-campaigns-grid">
      {campaigns
        .filter((campaign) => {
          const now = new Date();
          const startsAt = campaign.start_at
            ? new Date(campaign.start_at)
            : null;
          const endsAt = campaign.end_at
            ? new Date(campaign.end_at)
            : null;

          return (
            campaign.is_active &&
            (!startsAt || startsAt <= now) &&
            (!endsAt || endsAt >= now)
          );
        })
        .map((campaign) => (
          <div className="store-campaign-card" key={campaign.id}>
            {campaign.banner_url && (
              <img
                src={campaign.banner_url}
                alt={campaign.name}
              />
            )}

            <div className="store-campaign-content">
              <h3>{campaign.name}</h3>

              {campaign.description && (
                <p>{campaign.description}</p>
              )}

              <span>
                {campaign.discount_type === "percentage"
                  ? `${campaign.discount_value}% OFF`
                  : campaign.discount_type === "fixed"
                    ? `${campaign.discount_value} EGP OFF`
                    : isArabic
                      ? "شحن مجاني"
                      : "FREE SHIPPING"}
              </span>
            </div>
          </div>
        ))}
    </div>
  </section>
)}
        {/* PRODUCTS */}
        <section className="products-section" id="shop">
          <div className="section-heading">
            <p>{t.collection}</p>
            <h2>{t.findStyle}</h2>
          </div>

          <div className="filter-buttons">
            <button
              className={selectedCategory === "ALL" ? "active" : ""}
              onClick={() => setSelectedCategory("ALL")}
            >
              {isArabic ? "الكل" : "ALL"}
            </button>

            {categories.map((category) => (
              <button
                key={category.category_key}
                className={
                  normalizeCategoryKey(selectedCategory) ===
                  normalizeCategoryKey(category.category_key)
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setSelectedCategory(category.category_key)
                }
              >
                {isArabic ? category.name_ar : category.name_en}
              </button>
            ))}
          </div>

          {loading && (
            <p className="empty-cart">{t.loading}</p>
          )}

          {productsError && (
            <p className="empty-cart">{productsError}</p>
          )}

          {!loading &&
            !productsError &&
            filteredProducts.length === 0 && (
              <p className="empty-cart">{t.noProducts}</p>
            )}

          <div className="products-grid">
            {filteredProducts.map((product) => {
              const productImages = Array.isArray(product.image_urls)
                ? product.image_urls.filter(Boolean)
                : product.image
                  ? [product.image]
                  : [];

              const activeImage =
                selectedProductImages[product.id] ||
                productImages[0] ||
                "";

              const activeSalePrice = getActiveSalePrice(
                product,
                currentTime
              );

              const isOnSale = activeSalePrice < Number(product.price);

              const productCategory = categories.find(
                (category) =>
                  normalizeCategoryKey(category.category_key) ===
                  normalizeCategoryKey(product.category)
              );

              return (
                <div className="product-card" key={product.id}>
                  <div className="product-image">
                    <button
                      type="button"
                      className="product-main-image"
                      onClick={() => {
                        if (activeImage) {
                          setImagePreview({
                            src: activeImage,
                            name: product.name,
                          });
                        }
                      }}
                      aria-label={`View ${product.name} image`}
                    >
                      <img
                        src={activeImage}
                        alt={product.name}
                      />

                      <span className="product-label">
                        ALTMAX CLUB
                      </span>

                      {isOnSale && (
                        <span className="flash-sale-badge">
                          FLASH SALE
                        </span>
                      )}
                    </button>
                  </div>

                  {productImages.length > 1 && (
                    <div className="product-thumbnails">
                      {productImages.map((image, index) => (
                        <button
                          type="button"
                          key={`${image}-${index}`}
                          className={`product-thumbnail ${
                            activeImage === image ? "active" : ""
                          }`}
                          onClick={() =>
                            setSelectedProductImages((current) => ({
                              ...current,
                              [product.id]: image,
                            }))
                          }
                          aria-label={`View image ${index + 1}`}
                          aria-pressed={activeImage === image}
                        >
                          <img
                            src={image}
                            alt={`${product.name} ${index + 1}`}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="product-info">
                    <p>
                      {productCategory
                        ? isArabic
                          ? productCategory.name_ar
                          : productCategory.name_en
                        : product.category}
                    </p>

                    <h3>{product.name}</h3>

                    <div className="product-price">
                      {isOnSale ? (
                        <div className="flash-sale-prices">
                          <span className="flash-sale-old-price">
                            EGP {Number(product.price).toLocaleString("en-EG")}
                          </span>

                          <strong className="flash-sale-new-price">
                            EGP {activeSalePrice.toLocaleString("en-EG")}
                          </strong>
                        </div>
                      ) : (
                        <span>
                          EGP {Number(product.price).toLocaleString("en-EG")}
                        </span>
                      )}
                    </div>

                    <div className="product-options">
                      <select
                        value={selectedOptions[product.id]?.size || ""}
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
                        value={selectedOptions[product.id]?.color || ""}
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
              );
            })}
          </div>
        </section>

        {/* PREMIUM SIDE CART DRAWER */}
        {cartOpen && (
          <div
            className="cart-drawer-overlay"
            onClick={(event) => {
              if (event.target === event.currentTarget) setCartOpen(false);
            }}
          >
            <section
              className="cart-section cart-drawer"
              id="cart"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cart-drawer-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="cart-drawer-header">
                <div>
                  <span className="cart-drawer-kicker">ALTMAX CLUB / YOUR SELECTION</span>
                  <h2 id="cart-drawer-title">{isArabic ? "سلة التسوق" : "YOUR BAG"}</h2>
                  <p>{itemCount} {isArabic ? "قطعة في السلة" : itemCount === 1 ? "ITEM IN YOUR BAG" : "ITEMS IN YOUR BAG"}</p>
                </div>
                <button
                  type="button"
                  className="cart-drawer-close"
                  onClick={() => setCartOpen(false)}
                  aria-label={isArabic ? "إغلاق السلة" : "Close cart"}
                >
                  ×
                </button>
              </div>

              <div className="cart-drawer-content">
                <div className="section-heading cart-drawer-section-heading">
                  <p>{t.yourSelection}</p>
                  <h2>{t.shoppingCart}</h2>
                </div>

          {cart.length === 0 ? (
            <p className="empty-cart">{t.emptyCart}</p>
          ) : (
            <>
              {cart.map((item) => {
                const currentItemPrice = getActiveSalePrice(
                  item,
                  currentTime
                );

                const itemIsOnSale =
                  currentItemPrice < Number(item.price);

                const itemImage =
                  item.image || item.image_url || item.image_urls?.[0] || "";
                const itemQuantity = Number(item.quantity || 1);

                return (
                  <div className="cart-item" key={item.cartId}>
                    <div className="cart-item-main">
                      <div className="cart-item-image">
                        {itemImage ? (
                          <img src={itemImage} alt={item.name} loading="lazy" />
                        ) : (
                          <span>ALTMAX</span>
                        )}
                      </div>

                      <div className="cart-item-details">
                        <span className="cart-item-eyebrow">
                          ALTMAX CLUB / PRODUCT
                        </span>
                        <h3>{item.name}</h3>

                        <div className="cart-item-variants">
                          <span>{t.size}: <strong>{item.selectedSize}</strong></span>
                          <span>{t.color}: <strong>{item.selectedColor}</strong></span>
                        </div>

                        {itemIsOnSale ? (
                          <div className="flash-sale-prices cart-item-prices">
                            <span className="flash-sale-old-price">
                              EGP {Number(item.price).toLocaleString("en-EG")}
                            </span>
                            <strong className="flash-sale-new-price">
                              EGP {currentItemPrice.toLocaleString("en-EG")}
                            </strong>
                          </div>
                        ) : (
                          <strong className="cart-item-unit-price">
                            EGP {currentItemPrice.toLocaleString("en-EG")}
                          </strong>
                        )}
                      </div>
                    </div>

                    <div className="cart-item-actions">
                      <div className="cart-quantity-control" aria-label={isArabic ? "تغيير الكمية" : "Change quantity"}>
                        <button
                          type="button"
                          className="cart-quantity-button"
                          onClick={() => updateCartQuantity(item.cartId, -1)}
                          disabled={itemQuantity <= 1}
                          aria-label={isArabic ? "تقليل الكمية" : "Decrease quantity"}
                        >
                          −
                        </button>
                        <span>{itemQuantity}</span>
                        <button
                          type="button"
                          className="cart-quantity-button"
                          onClick={() => updateCartQuantity(item.cartId, 1)}
                          aria-label={isArabic ? "زيادة الكمية" : "Increase quantity"}
                        >
                          +
                        </button>
                      </div>

                      <strong className="cart-item-line-total">
                        EGP {(currentItemPrice * itemQuantity).toLocaleString("en-EG")}
                      </strong>

                      <button
                        type="button"
                        className="cart-remove-button"
                        onClick={() => removeFromCart(item.cartId)}
                      >
                        {t.remove}
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="cart-total">
                <h3>
                  {t.subtotal}: EGP {subtotal.toLocaleString("en-EG")}
                </h3>

                {activeCampaign && campaignDiscountAmount > 0 && (
                  <p>
                    {t.campaignDiscount} ({activeCampaign.name}): - EGP{" "}
                    {campaignDiscountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                {activeCampaign?.discount_type === "free_shipping" && (
                  <p>
                    {isArabic ? "حملة شحن مجاني" : "FREE SHIPPING CAMPAIGN"}
                    {campaignShippingDiscount > 0
                      ? `: - EGP ${campaignShippingDiscount.toLocaleString("en-EG")}`
                      : isArabic
                        ? " — سيتم تطبيقها بعد اختيار منطقة الشحن"
                        : " — applied after selecting your shipping area"}
                  </p>
                )}

                {discountPercent > 0 && (
                  <p>
                    {t.bundleDiscount} ({discountPercent}%): - EGP{" "}
                    {discountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                <div className="coupon-box">
                  <h3>{t.couponTitle}</h3>

                  {!appliedCouponCode ? (
                    <div className="coupon-input-row">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value.toUpperCase());
                          setCouponMessage("");
                        }}
                        placeholder={t.couponPlaceholder}
                        maxLength={50}
                        disabled={couponLoading}
                      />

                      <button
                        type="button"
                        onClick={applyCoupon}
                        disabled={couponLoading}
                      >
                        {couponLoading
                          ? t.applyingCoupon
                          : t.applyCoupon}
                      </button>
                    </div>
                  ) : (
                    <div className="coupon-applied">
                      <div>
                        <strong>{appliedCouponCode}</strong>
                        <span>
                          {couponDiscountPercent}% {t.discount}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={removeCoupon}
                      >
                        {t.removeCoupon}
                      </button>
                    </div>
                  )}

                  {couponMessage && (
                    <p className="coupon-message">
                      {couponMessage}
                    </p>
                  )}
                </div>

                {appliedCouponCode && (
                  <p>
                    {t.couponDiscount} ({couponDiscountPercent}%): - EGP{" "}
                    {couponDiscountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                <h3>
                  {t.total}: EGP {total.toLocaleString("en-EG")}
                </h3>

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
                    setCartOpen(false);
                    setCheckoutOpen(true);
                    setTimeout(() => {
                      document.getElementById("checkout")?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }, 100);
                  }}
                >
                  {t.checkout}
                </button>
              </div>
            </>
          )}
              </div>
            </section>
          </div>
        )}

        {/* CHECKOUT */}
        {checkoutOpen && (
          <section className="checkout-section" id="checkout">
            <div className="section-heading">
              <p>{t.almostThere}</p>
              <h2>{t.completeOrder}</h2>
            </div>

            <form onSubmit={submitOrder} className="checkout-form">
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
            {isArabic ? "العنوان بالتفصيل" : "Full Address"}

            <input
              type="text"
              name="address"
              value={customer.address}
              onChange={updateCustomer}
              placeholder={
                isArabic
                  ? "اسم الشارع ورقم العقار"
                  : "Street name and building number"
              }
              required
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
  {isArabic ? "المحافظة" : "Governorate"}

  <select
    value={selectedGovernorate}
    onChange={(e) => {
      setSelectedGovernorate(e.target.value);
      setSelectedShippingArea("");
    }}
    required
  >
    <option value="">
      {isArabic ? "اختر المحافظة" : "Select Governorate"}
    </option>

    {governorates.map((governorate) => (
      <option key={governorate} value={governorate}>
        {governorate}
      </option>
    ))}
  </select>
</label>

<label>
  {isArabic ? "المنطقة" : "Area"}

  <select
    value={selectedShippingArea}
    onChange={(e) => setSelectedShippingArea(e.target.value)}
    disabled={!selectedGovernorate}
    required
  >
    <option value="">
      {isArabic ? "اختر المنطقة" : "Select Area"}
    </option>

    {availableShippingAreas.map((zone) => (
      <option key={zone.id} value={zone.area}>
        {zone.area}
      </option>
    ))}
  </select>
</label>
              <label>
                {t.payment}

                <select
                  name="payment"
                  value={customer.payment}
                  onChange={updateCustomer}
                  required
                  disabled={paymentMethodsLoading || paymentMethods.length === 0}
                >
                  {paymentMethodsLoading ? (
                    <option value="">{isArabic ? "جاري تحميل طرق الدفع..." : "Loading payment methods..."}</option>
                  ) : paymentMethods.length === 0 ? (
                    <option value="">{isArabic ? "لا توجد طرق دفع متاحة حاليًا" : "No payment methods available"}</option>
                  ) : (
                    paymentMethods.map((method) => (
                      <option key={method.id} value={getPaymentMethodValue(method)}>
                        {isArabic ? method.name_ar : method.name_en}
                      </option>
                    ))
                  )}
                </select>
              </label>

              {selectedPaymentMethod && (
                <div
                  className="mobile-wallet-payment-box"
                  style={{
                    gridColumn: "1 / -1",
                    padding: "22px",
                    border: "1px solid rgba(255,255,255,0.16)",
                    borderRadius: "14px",
                    background: "rgba(255,255,255,0.035)",
                    display: "grid",
                    gap: "14px",
                  }}
                >
                  <div>
                    <h3 style={{ margin: "0 0 8px" }}>
                      {isArabic ? selectedPaymentMethod.name_ar : selectedPaymentMethod.name_en}
                    </h3>
                    {requiresPaymentProof && (
                      <p style={{ margin: "0 0 8px", lineHeight: 1.7 }}>
                        {isArabic
                          ? "حوّل إجمالي الطلب باستخدام طريقة الدفع المحددة، ثم ارفع صورة واضحة لإيصال التحويل."
                          : "Transfer your order total using the selected payment method, then upload a clear image of the transfer receipt."}
                      </p>
                    )}
                  </div>

                  {(isArabic ? selectedPaymentMethod.details_ar : selectedPaymentMethod.details_en) && (
                    <div style={{ lineHeight: 1.9, whiteSpace: "pre-line" }}>
                      {isArabic
                        ? selectedPaymentMethod.details_ar
                        : selectedPaymentMethod.details_en}
                    </div>
                  )}

                  {requiresPaymentProof && (
                    <>
                      <p style={{ margin: "0", fontSize: "1.05rem" }}>
                        <strong>{isArabic ? "المبلغ المطلوب:" : "Amount to transfer:"}</strong>{" "}
                        <bdi dir="ltr">EGP {grandTotal.toLocaleString("en-EG")}</bdi>
                      </p>

                      <label style={{ display: "grid", gap: "8px" }}>
                        {isArabic ? "صورة إيصال التحويل" : "TRANSFER RECEIPT IMAGE"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                          onChange={handlePaymentProofChange}
                          required={!paymentProofPath}
                          disabled={isSubmitting}
                        />
                        <small style={{ opacity: 0.75, lineHeight: 1.6 }}>
                          {isArabic
                            ? "الصيغ المسموحة: JPG وPNG وWEBP — الحد الأقصى 7 ميجابايت."
                            : "Allowed formats: JPG, PNG, WEBP — maximum size 7 MB."}
                        </small>
                      </label>

                      {paymentProofPreview && (
                        <div style={{ display: "grid", gap: "8px" }}>
                          <img
                            src={paymentProofPreview}
                            alt={isArabic ? "معاينة إيصال التحويل" : "Transfer receipt preview"}
                            style={{
                              display: "block",
                              width: "100%",
                              maxWidth: "320px",
                              maxHeight: "320px",
                              objectFit: "contain",
                              borderRadius: "10px",
                              border: "1px solid rgba(255,255,255,0.2)",
                            }}
                          />
                          <span style={{ fontSize: "0.85rem", opacity: 0.8 }}>
                            {paymentProofFile?.name}
                          </span>
                        </div>
                      )}

                      {paymentProofPath && (
                        <p role="status" style={{ margin: 0, color: "#8ee6a5" }}>
                          ✓ {isArabic
                            ? "تم رفع الإيصال. أكمل التحقق الأمني مرة أخرى ثم أكد الطلب."
                            : "Receipt uploaded. Complete security verification again, then place your order."}
                        </p>
                      )}

                      <small style={{ opacity: 0.75, lineHeight: 1.6 }}>
                        {isArabic
                          ? "سيظل الدفع قيد المراجعة حتى نتحقق من الإيصال يدويًا. رفع الصورة لا يعني تأكيد استلام المبلغ."
                          : "Payment stays pending until we manually review the receipt. Uploading an image does not confirm that payment was received."}
                      </small>
                    </>
                  )}
                </div>
              )}

              <div className="turnstile-container">
                <p>{t.security}</p>

                {turnstileSiteKey ? (
                  <Turnstile
                    key={turnstileKey}
                    siteKey={turnstileSiteKey}
                    onSuccess={(token) => setTurnstileToken(token)}
                    onExpire={() => setTurnstileToken("")}
                    onError={() => setTurnstileToken("")}
                  />
                ) : (
                  <p>Security verification is not configured.</p>
                )}
              </div>

              <div className="checkout-summary">
                <h3>{t.summary}</h3>
                <p>{t.products}: {itemCount}</p>

                <p>
                  {t.subtotal}: EGP {subtotal.toLocaleString("en-EG")}
                </p>

                {activeCampaign && campaignDiscountAmount > 0 && (
                  <p>
                    {t.campaignDiscount} ({activeCampaign.name}): - EGP{" "}
                    {campaignDiscountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                {discountPercent > 0 && (
                  <p>
                    {t.bundleDiscount} ({discountPercent}%): - EGP{" "}
                    {discountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                {appliedCouponCode && (
                  <p>
                    {t.couponDiscount} ({appliedCouponCode} - {couponDiscountPercent}%): - EGP{" "}
                    {couponDiscountAmount.toLocaleString("en-EG")}
                  </p>
                )}

                <div className="checkout-shipping-summary">
                  <p>
  {isArabic ? "تكلفة الشحن" : "Shipping Fee"}: EGP{" "}
  {shippingFee.toLocaleString("en-EG")}
</p>

{campaignShippingDiscount > 0 && (
  <p>
    {isArabic ? "خصم شحن الحملة" : "CAMPAIGN SHIPPING DISCOUNT"}: - EGP{" "}
    {campaignShippingDiscount.toLocaleString("en-EG")}
  </p>
)}

<p>
  {isArabic ? "الشحن بعد الخصم" : "SHIPPING AFTER DISCOUNT"}: EGP{" "}
  {finalShippingFee.toLocaleString("en-EG")}
</p>

<h2>
  {t.total}: EGP {grandTotal.toLocaleString("en-EG")}
</h2>
                </div>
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
                {isSubmitting ? t.processing : t.placeOrder}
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
            <p>ORDER ID: {orderId}</p>

            {user && (
              <p>
                {isArabic
                  ? "يمكنك متابعة طلبك من حسابك."
                  : "You can track your order from your account."}
              </p>
            )}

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
        {isAdmin && (
          <section id="admin">
            <Admin />
          </section>
        )}
      </main>

     {/* FOOTER */}
<footer>
  <div className="logo">ALTMAX CLUB.</div>

  <div className="footer-links">
    <button
      type="button"
      onClick={() => {
        setActivePage("home");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    >
      {isArabic ? "الرئيسية" : "HOME"}
    </button>

    <button
      type="button"
      onClick={() => {
        setActivePage("returns");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
    >
      {isArabic ? "سياسة الاسترجاع والاسترداد" : "RETURNS & REFUNDS"}
    </button>
    <button
  type="button"
  onClick={() => {
    setActivePage("terms");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }}
>
  {isArabic ? "الشروط والأحكام" : "TERMS & CONDITIONS"}
</button>
<button
  type="button"
  onClick={() => {
    setActivePage("privacy");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }}
>
  {isArabic ? "سياسة الخصوصية" : "PRIVACY POLICY"}
</button>
  </div>

  <div className="footer-contact">
  <p>
    {isArabic
      ? "دقادوس، ميت غمر، محافظة الدقهلية، مصر"
      : "Daqadous, Mit Ghamr, Dakahlia, Egypt"}
  </p>
    <a href="https://wa.me/201505309230" target="_blank" rel="noreferrer">
      +20 150 530 9230
    </a>

    <a href="mailto:horusmasr2@gmail.com">
      horusmasr2@gmail.com
    </a>
  </div>

  <p>© 2026 ALTMAX CLUB. ALL RIGHTS RESERVED.</p>
</footer>
    </div>
  );
}

export default App;