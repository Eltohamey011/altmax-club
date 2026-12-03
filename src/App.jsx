import { useState, useEffect } from "react";
import { supabase } from "./supabase";
import { Turnstile } from "@marsidev/react-turnstile";
import Admin from "./Admin";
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

function App() {
  const [language, setLanguage] = useState("EN");
  const [supportOpen, setSupportOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  // الأقسام
  const [categories, setCategories] = useState([]);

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
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedOptions, setSelectedOptions] = useState({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderId, setOrderId] = useState("");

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
    payment: "Cash on Delivery",
  });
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
] = await Promise.all([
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
  .order("created_at", { ascending: false }), ]);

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
        setLoading(false);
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

    alert(
      isArabic
        ? "تمت إضافة المنتج إلى السلة!"
        : "Product added to cart!"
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
if (!selectedGovernorate || !selectedShippingArea || !selectedShippingZone) {
  alert(
    isArabic
      ? "من فضلك اختر المحافظة والمنطقة أولاً."
      : "Please select your governorate and area."
  );
  return;
}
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

          <a href="#cart" className="cart">
            {t.cart} ({itemCount})
          </a>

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

      <main>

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

        {/* CART */}
        <section className="cart-section" id="cart">
          <div className="section-heading">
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

                return (
                  <div className="cart-item" key={item.cartId}>
                    <div>
                      <h3>{item.name}</h3>

                      <p>
                        {t.size}: {item.selectedSize} | {t.color}:{" "}
                        {item.selectedColor}
                      </p>

                      {itemIsOnSale ? (
                        <div className="flash-sale-prices">
                          <span className="flash-sale-old-price">
                            EGP {Number(item.price).toLocaleString("en-EG")}
                          </span>

                          <strong className="flash-sale-new-price">
                            EGP {currentItemPrice.toLocaleString("en-EG")}
                          </strong>
                        </div>
                      ) : (
                        <strong>
                          EGP {currentItemPrice.toLocaleString("en-EG")}
                        </strong>
                      )}
                    </div>

                    <button
                      onClick={() => removeFromCart(item.cartId)}
                    >
                      {t.remove}
                    </button>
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
                >
                  <option value="Cash on Delivery">Cash on Delivery</option>
                  <option value="Vodafone Cash">Vodafone Cash</option>
                  <option value="Orange Cash">Orange Cash</option>
                  <option value="Etisalat Cash">Etisalat Cash</option>
                  <option value="WE Pay">WE Pay</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </label>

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

        <p>
          © 2026 ALTMAX CLUB. ALL RIGHTS RESERVED.
        </p>
      </footer>
    </div>
  );
}

export default App;