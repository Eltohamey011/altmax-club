import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import "./Admin.css";
import HomepageBuilder from "./HomepageBuilder";

function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adminError, setError] = useState("");

  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [products, setProducts] = useState([]);
 const [homepageAnalytics, setHomepageAnalytics] = useState({
  totalViews: 0,
  totalClicks: 0,
  overallCTR: 0,
  sections: [],
});

const [homepageAnalyticsLoading, setHomepageAnalyticsLoading] =
  useState(false);

const [homepageAnalyticsError, setHomepageAnalyticsError] = useState("");
  const [categories, setCategories] = useState([]);
  const [categoryForm, setCategoryForm] = useState({ name_en: "", name_ar: "", sort_order: 0, is_active: true });
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categorySaving, setCategorySaving] = useState(false);

  const [deletingOrderId, setDeletingOrderId] = useState(null);
  const [deletingProductId, setDeletingProductId] = useState(null);

  const [bundleOffers, setBundleOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [offersSaving, setOffersSaving] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);

  const [coupons, setCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [couponsSaving, setCouponsSaving] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);

  const [couponForm, setCouponForm] = useState({
    code: "",
    discount_percent: 10,
    max_uses: "",
    expires_at: "",
    is_active: true,
  });

  const [offerForm, setOfferForm] = useState({
    min_items: 2,
    discount_percent: 10,
    is_active: true,
  });

  const [section, setSection] = useState("dashboard");
  const [editingProduct, setEditingProduct] = useState(null);

  const [flashSaleDrafts, setFlashSaleDrafts] = useState({});
  const [flashSaleSavingId, setFlashSaleSavingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [newOrdersOnly, setNewOrdersOnly] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // PRODUCT IMAGE MANAGEMENT
  const [productImages, setProductImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [draggingImageIndex, setDraggingImageIndex] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [orderImagePreview, setOrderImagePreview] = useState(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const emptyProduct = {
    name: "",
    description: "",
    price: "",
    category: "HOODIES",
    image_url: "",
    image_urls: [],
    sizes: "M, L, XL, XXL",
    colors: "Black, White",
    stock: 0,
    is_active: true,
  };

  const [productForm, setProductForm] = useState(emptyProduct);

  useEffect(() => {
    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setUser(null);
        setIsAdmin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAdmin) return;

    const channel = supabase
      .channel("altmax-new-orders")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
        },
        (payload) => {
          const newOrder = payload.new;

          setOrders((current) => {
            if (current.some((order) => order.id === newOrder.id)) {
              return current;
            }

            return [newOrder, ...current];
          });

          setNotifications((current) => [
            {
              id: newOrder.id,
              name: newOrder.customer_name,
              total: newOrder.total,
              created_at: newOrder.created_at,
            },
            ...current,
          ]);

          if (
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification("ALTMAX CLUB - New Order!", {
              body: `New order from ${newOrder.customer_name} | EGP ${newOrder.total}`,
            });
          }

          loadOrderItems();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin]);
  // LOAD SALES CAMPAIGNS

useEffect(() => {
  if (!isAdmin) return;

  loadCampaigns();
}, [isAdmin]);
// SHIPPING ZONES

const [shippingZones, setShippingZones] = useState([]);
const [shippingLoading, setShippingLoading] = useState(false);
const [shippingSaving, setShippingSaving] = useState(false);
const [editingShippingZone, setEditingShippingZone] = useState(null);

const [shippingForm, setShippingForm] = useState({
  governorate: "",
  area: "",
  shipping_fee: 0,
  is_active: true,
});
// PAYMENT METHODS

const [paymentMethods, setPaymentMethods] = useState([]);
const [paymentMethodsLoading, setPaymentMethodsLoading] = useState(false);
const [paymentMethodsSaving, setPaymentMethodsSaving] = useState(false);
const [editingPaymentMethod, setEditingPaymentMethod] = useState(null);

const [paymentForm, setPaymentForm] = useState({
  code: "",
  name_en: "",
  name_ar: "",
  details_en: "",
  details_ar: "",
  is_active: true,
  requires_proof: false,
  sort_order: 0,
});
// SALES CAMPAIGNS

const [campaigns, setCampaigns] = useState([]);
const [campaignsLoading, setCampaignsLoading] = useState(false);
const [campaignsSaving, setCampaignsSaving] = useState(false);
const [editingCampaign, setEditingCampaign] = useState(null);
const [campaignBannerUploading, setCampaignBannerUploading] = useState(false);
const [campaignForm, setCampaignForm] = useState({
  name: "",
  description: "",
  banner_url: "",
  discount_type: "percentage",
  discount_value: 0,
  target_type: "all",
  target_value: "",
  start_at: "",
  end_at: "",
  is_active: true,
});
  // AUTHENTICATION

  async function checkSession() {
    setLoading(true);

    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session?.user) {
      setUser(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    const currentUser = data.session.user;

    const { data: admin, error: adminError } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (adminError) console.error(adminError);

    setUser(currentUser);
    setIsAdmin(!!admin);

  if (admin) {
  await Promise.all([
    loadOrders(),
    loadProducts(),
    loadCategories(),
    loadOrderItems(),
    loadBundleOffers(),
    loadCoupons(),
    loadShippingZones(),
    loadPaymentMethods(),
  ]);
}

setLoading(false);
}

async function login(e) {
  e.preventDefault();
  setError("");
  setLoading(true);

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    setError("Email or password is incorrect.");
    setLoading(false);
    return;
  }

  await checkSession();
}
  async function logout() {
    await supabase.auth.signOut();

    setUser(null);
    setIsAdmin(false);
    setOrders([]);
    setProducts([]);
    setCategories([]);
    setOrderItems([]);
    setBundleOffers([]);
    setCoupons([]);
    setNotifications([]);
    setProductImages([]);
    setPreviewImage(null);
  }

  // DATA LOADING

  async function loadOrders() {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    setOrders(data || []);
  }

  async function loadOrderItems() {
    const { data, error } = await supabase
      .from("order_items")
      .select("*")
      .order("id", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    setOrderItems(data || []);
  }

  async function loadProducts() {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      console.error(error);
      return;
    }

    setProducts(data || []);
  }
  async function moveProduct(productId, direction) {
  const currentIndex = products.findIndex(
    (product) => product.id === productId
  );

  const newIndex = currentIndex + direction;

  if (currentIndex < 0 || newIndex < 0 || newIndex >= products.length) {
    return;
  }

  const reorderedProducts = [...products];

  [reorderedProducts[currentIndex], reorderedProducts[newIndex]] = [
    reorderedProducts[newIndex],
    reorderedProducts[currentIndex],
  ];

  setProducts(
    reorderedProducts.map((product, index) => ({
      ...product,
      sort_order: index,
    }))
  );

  const updates = await Promise.all(
    reorderedProducts.map((product, index) =>
      supabase
        .from("products")
        .update({ sort_order: index })
        .eq("id", product.id)
    )
  );

  const failedUpdate = updates.find((result) => result.error);

  if (failedUpdate) {
    alert("Unable to save product order: " + failedUpdate.error.message);
    await loadProducts();
  }
}
async function loadHomepageAnalytics() {
  setHomepageAnalyticsLoading(true);
  setHomepageAnalyticsError("");

  try {
    const { data, error } = await supabase
      .from("homepage_section_analytics")
      .select("section_id, event_type");

    if (error) throw error;

    const { data: homepageSections, error: sectionsError } =
      await supabase
        .from("homepage_sections")
        .select("id, section_type, published_config, draft_config");

    if (sectionsError) throw sectionsError;

    const sectionDetails = {};

    (homepageSections || []).forEach((section) => {
      sectionDetails[String(section.id)] = {
        title:
          section.published_config?.title ||
          section.draft_config?.title ||
          (section.section_type || "Section").replaceAll("_", " "),
        type: section.section_type || "",
      };
    });

    const sectionMap = {};

    (data || []).forEach((event) => {
      const id = String(event.section_id);

      if (!sectionMap[id]) {
        const details = sectionDetails[id];

        sectionMap[id] = {
          sectionId: id,
          title: details?.title || `Section ${id}`,
          type: details?.type || "unknown",
          views: 0,
          clicks: 0,
          ctr: 0,
        };
      }

      if (event.event_type === "view") {
        sectionMap[id].views += 1;
      } else if (event.event_type === "click") {
        sectionMap[id].clicks += 1;
      }
    });

    const sections = Object.values(sectionMap).map((item) => ({
      ...item,
      ctr: item.views
        ? (item.clicks / item.views) * 100
        : 0,
    }));

  sections.sort((a, b) => b.ctr - a.ctr);
    const totalViews = sections.reduce(
      (sum, item) => sum + item.views,
      0
    );

    const totalClicks = sections.reduce(
      (sum, item) => sum + item.clicks,
      0
    );

    setHomepageAnalytics({
      totalViews,
      totalClicks,
      overallCTR: totalViews
        ? (totalClicks / totalViews) * 100
        : 0,
      sections,
    });
  } catch (error) {
    console.error("Homepage analytics error:", error);
    setHomepageAnalyticsError(error.message);
  } finally {
    setHomepageAnalyticsLoading(false);
  }
}
  // CATEGORY MANAGEMENT

  async function loadCategories() {
    setCategoriesLoading(true);
    const { data, error } = await supabase
      .from("categories")
      .select("id, category_key, name_en, name_ar, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });

    if (error) {
      console.error("Unable to load categories:", error);
      alert("Unable to load categories: " + error.message);
      setCategoriesLoading(false);
      return;
    }

    setCategories(data || []);
    setCategoriesLoading(false);
  }

  function resetCategoryForm() {
    setCategoryForm({ name_en: "", name_ar: "", sort_order: 0, is_active: true });
    setEditingCategoryId(null);
  }

  function editCategory(category) {
    setEditingCategoryId(category.id);
    setCategoryForm({
      name_en: category.name_en || "",
      name_ar: category.name_ar || "",
      sort_order: category.sort_order ?? 0,
      is_active: category.is_active !== false,
    });
    setSection("categories");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveCategory(e) {
    e.preventDefault();
    const nameEn = categoryForm.name_en.trim();
    const nameAr = categoryForm.name_ar.trim();
    if (!nameEn || !nameAr) {
      alert("Please enter the category name in both English and Arabic.");
      return;
    }

    const wasEditing = !!editingCategoryId;
    setCategorySaving(true);
    const payload = {
      name_en: nameEn,
      name_ar: nameAr,
      sort_order: Number(categoryForm.sort_order) || 0,
      is_active: !!categoryForm.is_active,
    };

    let query = supabase.from("categories");
    const result = editingCategoryId
      ? await query.update(payload).eq("id", editingCategoryId)
      : await query.insert({
          ...payload,
          category_key: nameEn.toUpperCase().trim().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, ""),
        });

    if (result.error) {
      console.error(result.error);
      alert("Unable to save category: " + result.error.message);
      setCategorySaving(false);
      return;
    }

    await loadCategories();
    resetCategoryForm();
    setCategorySaving(false);
    alert(wasEditing ? "Category updated successfully." : "Category added successfully.");
  }

  async function toggleCategory(category) {
    const { error } = await supabase
      .from("categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id);

    if (error) {
      alert("Unable to update category: " + error.message);
      return;
    }
    await loadCategories();
  }
// LOAD SHIPPING ZONES

async function loadShippingZones() {
  setShippingLoading(true);

  const { data, error } = await supabase
    .from("shipping_zones")
    .select("*")
    .order("governorate")
    .order("area");

  if (error) {
    console.error("Shipping zones error:", error);
    setError("Failed to load shipping zones.");
    setShippingZones([]);
  } else {
    setShippingZones(data || []);
  }

  setShippingLoading(false);
}

// LOAD PAYMENT METHODS

async function loadPaymentMethods() {
  setPaymentMethodsLoading(true);

  const { data, error } = await supabase
    .from("payment_methods")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    console.error("Payment methods error:", error);
    setError("Failed to load payment methods.");
    setPaymentMethods([]);
  } else {
    setPaymentMethods(data || []);
  }

  setPaymentMethodsLoading(false);
}

// SHIPPING ZONES MANAGEMENT
function startNewShippingZone() {
  setEditingShippingZone(null);

  setShippingForm({
    governorate: "",
    area: "",
    shipping_fee: 0,
    is_active: true,
  });
}

function editShippingZone(zone) {
  setEditingShippingZone(zone);

  setShippingForm({
    governorate: zone.governorate || "",
    area: zone.area || "",
    shipping_fee: zone.shipping_fee ?? 0,
    is_active: zone.is_active,
  });
}

async function saveShippingZone(e) {
  e.preventDefault();

  const governorate = shippingForm.governorate.trim();
  const area = shippingForm.area.trim();
  const shippingFee = Number(shippingForm.shipping_fee);

  if (!governorate || !area) {
    setError("Please enter governorate and area.");
    return;
  }

  if (!Number.isFinite(shippingFee) || shippingFee < 0) {
    setError("Please enter a valid shipping fee.");
    return;
  }

  setShippingSaving(true);
  setError("");

  try {
    const zoneData = {
      governorate,
      area,
      shipping_fee: shippingFee,
      is_active: shippingForm.is_active,
    };

    const result = editingShippingZone
      ? await supabase
          .from("shipping_zones")
          .update(zoneData)
          .eq("id", editingShippingZone.id)
      : await supabase
          .from("shipping_zones")
          .insert([zoneData]);

    if (result.error) {
      console.error(result.error);
      setError(result.error.message);
      return;
    }

    startNewShippingZone();
    await loadShippingZones();

  } catch (error) {
    console.error(error);
    setError(error.message || "Something went wrong.");

  } finally {
    setShippingSaving(false);
  }
}
async function toggleShippingZone(zone) {
  const { error } = await supabase
    .from("shipping_zones")
    .update({ is_active: !zone.is_active })
    .eq("id", zone.id);

  if (error) {
    setError(error.message);
    return;
  }

  await loadShippingZones();
}

async function deleteShippingZone(zone) {
  const confirmed = window.confirm(
    `Are you sure you want to delete ${zone.area} - ${zone.governorate}?`
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("shipping_zones")
    .delete()
    .eq("id", zone.id);

  if (error) {
    setError(error.message);
    return;
  }

  await loadShippingZones();
}
// PAYMENT METHODS MANAGEMENT

function startNewPaymentMethod() {
  setEditingPaymentMethod(null);

  setPaymentForm({
    code: "",
    name_en: "",
    name_ar: "",
    details_en: "",
    details_ar: "",
    is_active: true,
    requires_proof: false,
    sort_order: paymentMethods.length + 1,
  });
}

function editPaymentMethod(method) {
  setEditingPaymentMethod(method);

  setPaymentForm({
    code: method.code || "",
    name_en: method.name_en || "",
    name_ar: method.name_ar || "",
    details_en: method.details_en || "",
    details_ar: method.details_ar || "",
    is_active: method.is_active,
    requires_proof: method.requires_proof,
    sort_order: method.sort_order ?? 0,
  });
}

async function savePaymentMethod(e) {
  e.preventDefault();

  if (
    !paymentForm.code.trim() ||
    !paymentForm.name_en.trim() ||
    !paymentForm.name_ar.trim()
  ) {
    setError("Please enter the payment code and both names.");
    return;
  }

  setPaymentMethodsSaving(true);
  setError("");

  try {
    const methodData = {
      code: paymentForm.code.trim().toLowerCase(),
      name_en: paymentForm.name_en.trim(),
      name_ar: paymentForm.name_ar.trim(),
      details_en: paymentForm.details_en.trim(),
      details_ar: paymentForm.details_ar.trim(),
      is_active: paymentForm.is_active,
      requires_proof: paymentForm.requires_proof,
      sort_order: Number(paymentForm.sort_order) || 0,
      updated_at: new Date().toISOString(),
    };

    const result = editingPaymentMethod
      ? await supabase
          .from("payment_methods")
          .update(methodData)
          .eq("id", editingPaymentMethod.id)
      : await supabase
          .from("payment_methods")
          .insert([methodData]);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    startNewPaymentMethod();
    await loadPaymentMethods();

  } catch (error) {
    console.error(error);
    setError(error.message || "Something went wrong.");

  } finally {
    setPaymentMethodsSaving(false);
  }
}

async function togglePaymentMethod(method) {
  const { error } = await supabase
    .from("payment_methods")
    .update({
      is_active: !method.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq("id", method.id);

  if (error) {
    setError(error.message);
    return;
  }

  await loadPaymentMethods();
}

async function deletePaymentMethod(method) {
  const confirmed = window.confirm(
    `Are you sure you want to delete ${method.name_en}?`
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("payment_methods")
    .delete()
    .eq("id", method.id);

  if (error) {
    setError(error.message);
    return;
  }

  if (editingPaymentMethod?.id === method.id) {
    startNewPaymentMethod();
  }

  await loadPaymentMethods();
}
// LOAD SALES CAMPAIGNS

async function loadCampaigns() {
  setCampaignsLoading(true);

  const { data, error } = await supabase
    .from("sales_campaigns")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Sales campaigns error:", error);
    setError("Failed to load sales campaigns.");
    setCampaigns([]);
  } else {
    setCampaigns(data || []);
  }

  setCampaignsLoading(false);
}
// SALES CAMPAIGNS MANAGEMENT

function startNewCampaign() {
  setEditingCampaign(null);

  setCampaignForm({
    name: "",
    description: "",
    banner_url: "",
    discount_type: "percentage",
    discount_value: 0,
    target_type: "all",
    target_value: "",
    start_at: "",
    end_at: "",
    is_active: true,
  });
}

function editCampaign(campaign) {
  setEditingCampaign(campaign);

  setCampaignForm({
    name: campaign.name || "",
    description: campaign.description || "",
    banner_url: campaign.banner_url || "",
    discount_type: campaign.discount_type || "percentage",
    discount_value: campaign.discount_value ?? 0,
    target_type: campaign.target_type || "all",
    target_value: campaign.target_value || "",
    start_at: campaign.start_at
      ? new Date(campaign.start_at).toISOString().slice(0, 16)
      : "",
    end_at: campaign.end_at
      ? new Date(campaign.end_at).toISOString().slice(0, 16)
      : "",
    is_active: campaign.is_active,
  });
}
// UPLOAD CAMPAIGN BANNER

async function uploadCampaignBanner(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    setError("Please select a valid image.");
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setError("Image size must be less than 5MB.");
    return;
  }

  setCampaignBannerUploading(true);
  setError("");

  try {
    const fileExt = file.name.split(".").pop();
    const fileName = `campaigns/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(fileName);

    setCampaignForm((prev) => ({
      ...prev,
      banner_url: data.publicUrl,
    }));

  } catch (error) {
    console.error("Campaign banner upload error:", error);
    setError(error.message || "Failed to upload campaign banner.");
  } finally {
    setCampaignBannerUploading(false);
  }
}
// SAVE SALES CAMPAIGN

async function saveCampaign(e) {
  e.preventDefault();

  const name = campaignForm.name.trim();
  const discountValue = Number(campaignForm.discount_value);

  if (!name) {
    setError("Please enter campaign name.");
    return;
  }

  if (!campaignForm.start_at || !campaignForm.end_at) {
    setError("Please select campaign start and end dates.");
    return;
  }

  if (new Date(campaignForm.end_at) <= new Date(campaignForm.start_at)) {
    setError("Campaign end date must be after start date.");
    return;
  }

  if (!Number.isFinite(discountValue) || discountValue < 0) {
    setError("Please enter a valid discount value.");
    return;
  }

  if (campaignForm.discount_type === "percentage" && discountValue > 100) {
    setError("Percentage discount cannot exceed 100%.");
    return;
  }

  if (campaignForm.target_type !== "all" && !campaignForm.target_value.trim()) {
    setError("Please enter the campaign target.");
    return;
  }

  setCampaignsSaving(true);
  setError("");

  const campaignData = {
    name,
    description: campaignForm.description.trim(),
    banner_url: campaignForm.banner_url.trim() || null,
    discount_type: campaignForm.discount_type,
    discount_value: discountValue,
    target_type: campaignForm.target_type,
    target_value:
      campaignForm.target_type === "all"
        ? null
        : campaignForm.target_value.trim(),
    start_at: new Date(campaignForm.start_at).toISOString(),
    end_at: new Date(campaignForm.end_at).toISOString(),
    is_active: campaignForm.is_active,
  };

  let result;

  if (editingCampaign) {
    result = await supabase
      .from("sales_campaigns")
      .update(campaignData)
      .eq("id", editingCampaign.id);
  } else {
    result = await supabase
      .from("sales_campaigns")
      .insert([campaignData]);
  }

  if (result.error) {
    console.error("Save campaign error:", result.error);
    setError(result.error.message);
  } else {
    startNewCampaign();
    await loadCampaigns();
  }

  setCampaignsSaving(false);
}
// TOGGLE CAMPAIGN STATUS

async function toggleCampaign(campaign) {
  const { error } = await supabase
    .from("sales_campaigns")
    .update({ is_active: !campaign.is_active })
    .eq("id", campaign.id);

  if (error) {
    setError(error.message);
    return;
  }

  await loadCampaigns();
}

// DELETE CAMPAIGN

async function deleteCampaign(campaign) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${campaign.name}"?`
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("sales_campaigns")
    .delete()
    .eq("id", campaign.id);

  if (error) {
    setError(error.message);
    return;
  }

  await loadCampaigns();
}
  // BUNDLE OFFERS

  async function loadBundleOffers() {
    setOffersLoading(true);

    const { data, error } = await supabase
      .from("bundle_offers")
      .select("*")
      .order("min_items", { ascending: true });

    if (error) {
      console.error(error);
      alert("Unable to load bundle offers: " + error.message);
      setOffersLoading(false);
      return;
    }

    setBundleOffers(data || []);
    setOffersLoading(false);
  }

  function startNewOffer() {
    setEditingOffer(null);

    setOfferForm({
      min_items: 2,
      discount_percent: 10,
      is_active: true,
    });
  }

  function editOffer(offer) {
    setEditingOffer(offer.id);

    setOfferForm({
      min_items: offer.min_items,
      discount_percent: offer.discount_percent,
      is_active: offer.is_active,
    });

    document.getElementById("bundle-offer-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function updateOfferForm(e) {
    const { name, value, type, checked } = e.target;

    setOfferForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveBundleOffer(e) {
    e.preventDefault();

    if (offersSaving) return;

    const minItems = Number(offerForm.min_items);
    const discountPercent = Number(offerForm.discount_percent);

    if (!Number.isInteger(minItems) || minItems < 2) {
      alert("Minimum items must be a whole number of at least 2.");
      return;
    }

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent <= 0 ||
      discountPercent > 100
    ) {
      alert("Discount must be greater than 0 and no more than 100.");
      return;
    }

    setOffersSaving(true);

    const offerData = {
      min_items: minItems,
      discount_percent: discountPercent,
      is_active: offerForm.is_active,
    };

    let result;

    if (editingOffer) {
      result = await supabase
        .from("bundle_offers")
        .update(offerData)
        .eq("id", editingOffer);
    } else {
      result = await supabase
        .from("bundle_offers")
        .insert([offerData]);
    }

    if (result.error) {
      console.error(result.error);

      if (result.error.code === "23505") {
        alert("An offer with this minimum number of items already exists.");
      } else {
        alert("Unable to save offer: " + result.error.message);
      }

      setOffersSaving(false);
      return;
    }

    startNewOffer();
    await loadBundleOffers();

    setOffersSaving(false);
    alert("Bundle offer saved successfully.");
  }

  async function toggleBundleOffer(offer) {
    const { error } = await supabase
      .from("bundle_offers")
      .update({ is_active: !offer.is_active })
      .eq("id", offer.id);

    if (error) {
      alert("Unable to update offer: " + error.message);
      return;
    }

    await loadBundleOffers();
  }

  async function deleteBundleOffer(offer) {
    if (
      !window.confirm(
        `Are you sure you want to delete the ${offer.min_items}-item offer?`
      )
    ) {
      return;
    }

    const { error } = await supabase
      .from("bundle_offers")
      .delete()
      .eq("id", offer.id);

    if (error) {
      alert("Unable to delete offer: " + error.message);
      return;
    }

    if (editingOffer === offer.id) startNewOffer();

    await loadBundleOffers();
  }

  // COUPONS

  async function loadCoupons() {
    setCouponsLoading(true);

    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      alert("Unable to load coupons: " + error.message);
      setCouponsLoading(false);
      return;
    }

    setCoupons(data || []);
    setCouponsLoading(false);
  }

  function startNewCoupon() {
    setEditingCoupon(null);

    setCouponForm({
      code: "",
      discount_percent: 10,
      max_uses: "",
      expires_at: "",
      is_active: true,
    });

    document.getElementById("coupon-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function editCoupon(coupon) {
    setEditingCoupon(coupon.id);

    let localExpiry = "";

    if (coupon.expires_at) {
      const date = new Date(coupon.expires_at);
      const offset = date.getTimezoneOffset() * 60000;

      localExpiry = new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 16);
    }

    setCouponForm({
      code: coupon.code || "",
      discount_percent: coupon.discount_percent,
      max_uses: coupon.max_uses ?? "",
      expires_at: localExpiry,
      is_active: coupon.is_active,
    });

    document.getElementById("coupon-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function updateCouponForm(e) {
    const { name, value, type, checked } = e.target;

    setCouponForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveCoupon(e) {
    e.preventDefault();

    if (couponsSaving) return;

    const code = couponForm.code.trim().toUpperCase();
    const discountPercent = Number(couponForm.discount_percent);
    const maxUses =
      couponForm.max_uses === "" ? null : Number(couponForm.max_uses);

    if (!/^[A-Z0-9_-]{3,50}$/.test(code)) {
      alert("Coupon code must contain 3-50 English letters, numbers, - or _.");
      return;
    }

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent <= 0 ||
      discountPercent > 100
    ) {
      alert("Discount must be greater than 0 and no more than 100.");
      return;
    }

    if (
      maxUses !== null &&
      (!Number.isInteger(maxUses) || maxUses < 1)
    ) {
      alert("Maximum uses must be a whole number greater than 0.");
      return;
    }

    let expiresAt = null;

    if (couponForm.expires_at) {
      const expiryDate = new Date(couponForm.expires_at);

      if (Number.isNaN(expiryDate.getTime())) {
        alert("Please enter a valid expiration date.");
        return;
      }

      if (expiryDate.getTime() <= Date.now()) {
        alert("Expiration date must be in the future.");
        return;
      }

      expiresAt = expiryDate.toISOString();
    }

    setCouponsSaving(true);

    const couponData = {
      code,
      discount_percent: discountPercent,
      max_uses: maxUses,
      expires_at: expiresAt,
      is_active: couponForm.is_active,
    };

    let result;

    if (editingCoupon) {
      result = await supabase
        .from("coupons")
        .update(couponData)
        .eq("id", editingCoupon);
    } else {
      result = await supabase
        .from("coupons")
        .insert([couponData]);
    }

    if (result.error) {
      if (result.error.code === "23505") {
        alert("This coupon code already exists.");
      } else {
        alert("Unable to save coupon: " + result.error.message);
      }

      setCouponsSaving(false);
      return;
    }

    startNewCoupon();
    await loadCoupons();

    setCouponsSaving(false);
    alert("Coupon saved successfully.");
  }

  async function toggleCoupon(coupon) {
    const { error } = await supabase
      .from("coupons")
      .update({ is_active: !coupon.is_active })
      .eq("id", coupon.id);

    if (error) {
      alert("Unable to update coupon: " + error.message);
      return;
    }

    await loadCoupons();
  }

  async function deleteCoupon(coupon) {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;

    const { error } = await supabase
      .from("coupons")
      .delete()
      .eq("id", coupon.id);

    if (error) {
      alert("Unable to delete coupon: " + error.message);
      return;
    }

    if (editingCoupon === coupon.id) startNewCoupon();

    await loadCoupons();
  }

  // HELPERS

  function getOrderItemImage(item) {
    const product = products.find(
      (p) =>
        (item.product_id != null && String(p.id) === String(item.product_id)) ||
        (p.name || "").trim().toLowerCase() ===
          (item.product_name || "").trim().toLowerCase()
    );

    const itemImages = Array.isArray(item.image_urls)
      ? item.image_urls
      : [];

    return (
      item.image_url ||
      item.product_image ||
      item.image ||
      itemImages[0] ||
      product?.image_urls?.[0] ||
      product?.image_url ||
      ""
    );
  }

  function getPaymentProofValue(order) {
    return (
      order.payment_proof_url ||
      order.payment_proof_path ||
      order.transfer_proof_url ||
      order.transfer_receipt_url ||
      order.receipt_url ||
      order.proof_url ||
      order.payment_proof ||
      ""
    );
  }

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatMoney = (amount) =>
    `EGP ${Number(amount || 0).toLocaleString("en-EG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

 // ORDER PRICING

function getOrderPricing(order, items) {
  const calculatedSubtotal = items.reduce(
    (sum, item) =>
      sum + Number(item.price) * Number(item.quantity),
    0
  );

  const originalSubtotal = items.reduce((sum, item) => {
    const originalPrice =
      item.original_price !== null &&
      item.original_price !== undefined
        ? Number(item.original_price)
        : Number(item.price);

    return sum + originalPrice * Number(item.quantity);
  }, 0);

  const calculatedFlashSaleDiscount = items.reduce((sum, item) => {
    const originalPrice =
      item.original_price !== null &&
      item.original_price !== undefined
        ? Number(item.original_price)
        : Number(item.price);

    return (
      sum +
      Math.max(0, originalPrice - Number(item.price)) *
        Number(item.quantity)
    );
  }, 0);

  const subtotal =
    order.subtotal !== null && order.subtotal !== undefined
      ? Number(order.subtotal)
      : calculatedSubtotal;

  const flashSaleDiscount =
    order.flash_sale_discount !== null &&
    order.flash_sale_discount !== undefined
      ? Number(order.flash_sale_discount)
      : calculatedFlashSaleDiscount;

  const campaignDiscount = Number(
    order.campaign_discount_amount || 0
  );

  const campaignShippingDiscount = Number(
    order.campaign_shipping_discount || 0
  );

  const campaignName = order.campaign_name || "";

  const total = Number(order.total) || 0;

  const discountAmount =
    order.discount_amount !== null &&
    order.discount_amount !== undefined
      ? Number(order.discount_amount)
      : Math.max(0, subtotal - total);

  const discountPercent =
    order.discount_percent !== null &&
    order.discount_percent !== undefined
      ? Number(order.discount_percent)
      : subtotal > 0
      ? (discountAmount / subtotal) * 100
      : 0;

  return {
    originalSubtotal,
    subtotal,
    flashSaleDiscount,
    campaignDiscount,
    campaignShippingDiscount,
    campaignName,
    discountPercent,
    discountAmount,
    total,
  };
}
  // DASHBOARD ANALYTICS

  const deliveredOrders = orders.filter(
    (order) => order.status === "delivered"
  );

  const dashboardStats = {
    totalOrders: orders.length,
    pendingOrders: orders.filter(
      (order) => order.status === "pending"
    ).length,
    processingOrders: orders.filter(
      (order) => order.status === "processing"
    ).length,
    deliveredOrders: deliveredOrders.length,
    cancelledOrders: orders.filter(
      (order) => order.status === "cancelled"
    ).length,
    totalRevenue: deliveredOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0
    ),
    totalProducts: products.length,
    activeProducts: products.filter(
      (product) => product.is_active
    ).length,
    totalStock: products.reduce(
      (sum, product) => sum + Number(product.stock || 0),
      0
    ),
  };

  const lastSevenDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    const nextDate = new Date(date);
    nextDate.setDate(nextDate.getDate() + 1);

    const dayOrders = deliveredOrders.filter((order) => {
      const orderDate = new Date(order.created_at);
      return orderDate >= date && orderDate < nextDate;
    });

    return {
      label: date.toLocaleDateString("en", { weekday: "short" }),
      revenue: dayOrders.reduce(
        (sum, order) => sum + Number(order.total || 0),
        0
      ),
      orders: dayOrders.length,
    };
  });

  const maxDailyRevenue = Math.max(
    ...lastSevenDays.map((day) => day.revenue),
    1
  );

  const bestSellingProducts = Object.values(
    orderItems
      .filter((item) =>
        deliveredOrders.some((order) => order.id === item.order_id)
      )
      .reduce((result, item) => {
        const name = item.product_name || "Unknown Product";

        if (!result[name]) {
          result[name] = {
            name,
            quantity: 0,
            revenue: 0,
          };
        }

        result[name].quantity += Number(item.quantity || 0);
        result[name].revenue +=
          Number(item.price || 0) * Number(item.quantity || 0);

        return result;
      }, {})
  )
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // PRINT INVOICE

  function printInvoice(order, items) {
    const printWindow = window.open("", "_blank", "width=900,height=700");

    if (!printWindow) {
      alert("Please allow pop-ups to print the invoice.");
      return;
    }

    const pricing = getOrderPricing(order, items);

    const escapeHTML = (value) =>
      String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]);

    const itemsHTML = items.length
      ? items.map((item) => `
        <tr>
          <td>${escapeHTML(item.product_name)}</td>
          <td>${escapeHTML(item.size)}</td>
          <td>${escapeHTML(item.color)}</td>
          <td>${Number(item.quantity)}</td>
          <td>EGP ${Number(item.price).toLocaleString("en-EG")}</td>
          <td>EGP ${(Number(item.price) * Number(item.quantity)).toLocaleString("en-EG")}</td>
        </tr>
      `).join("")
      : `<tr><td colspan="6">No item details available.</td></tr>`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>ALTMAX CLUB - Invoice</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Arial, sans-serif;
            color: #111;
            padding: 35px;
            max-width: 900px;
            margin: auto;
          }
          .header {
            display: flex;
            justify-content: space-between;
            border-bottom: 3px solid #111;
            padding-bottom: 20px;
          }
          .logo {
            font-size: 30px;
            font-weight: 900;
            letter-spacing: 2px;
          }
          .logo span { color: #777; }
          .tagline {
            font-size: 10px;
            letter-spacing: 2px;
            margin-top: 6px;
          }
          .invoice-title { text-align: right; }
          .invoice-title h1 { margin: 0; font-size: 27px; }
          .invoice-title p { font-size: 12px; }
          .details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 25px;
            margin: 30px 0;
          }
          .details h3 {
            font-size: 12px;
            border-bottom: 1px solid #ddd;
            padding-bottom: 8px;
          }
          .details p {
            font-size: 13px;
            line-height: 1.7;
            overflow-wrap: anywhere;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
            font-size: 12px;
          }
          th {
            background: #111;
            color: white;
            text-align: left;
            padding: 12px 8px;
          }
          td {
            padding: 12px 8px;
            border-bottom: 1px solid #ddd;
          }
          .price-summary {
            margin-top: 25px;
            margin-left: auto;
            width: 320px;
            font-size: 14px;
          }
          .price-row {
            display: flex;
            justify-content: space-between;
            gap: 15px;
            margin-bottom: 12px;
          }
          .discount-row { color: #16803c; }
          .final-total {
            display: flex;
            justify-content: space-between;
            border-top: 2px solid #111;
            padding-top: 12px;
            font-size: 21px;
            font-weight: bold;
          }
          .footer {
            margin-top: 60px;
            padding-top: 15px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 11px;
          }
          @media print {
            body { padding: 10px; }
            @page { size: A4; margin: 15mm; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">ALTMAX<span>.</span></div>
            <div class="tagline">WEAR THE DIFFERENCE.</div>
          </div>
          <div class="invoice-title">
            <h1>INVOICE</h1>
            <p>ORDER #${escapeHTML(String(order.id).slice(0, 8).toUpperCase())}</p>
            <p>${escapeHTML(formatDate(order.created_at))}</p>
          </div>
        </div>

        <div class="details">
          <div>
            <h3>CUSTOMER DETAILS</h3>
            <p><strong>${escapeHTML(order.customer_name)}</strong></p>
            <p>${escapeHTML(order.phone)}</p>
            <p>${escapeHTML(order.email || "—")}</p>
          </div>
          <div>
  <h3>DELIVERY DETAILS</h3>
  <p>${escapeHTML(order.address || "—")}</p>
  <p>${escapeHTML([order.area, order.governorate, order.country].filter(Boolean).join(", ") || "—")}</p>
  <p><strong>Shipping Fee:</strong> EGP ${Number(order.shipping_fee || 0).toLocaleString("en-EG")}</p>
</div>

        <h3>ORDER ITEMS</h3>
        <table>
          <thead>
            <tr>
              <th>PRODUCT</th>
              <th>SIZE</th>
              <th>COLOR</th>
              <th>QTY</th>
              <th>PRICE</th>
              <th>SUBTOTAL</th>
            </tr>
          </thead>
          <tbody>${itemsHTML}</tbody>
        </table>

        <div class="details">
          <div>
            <h3>PAYMENT INFORMATION</h3>
            <p>Method: ${escapeHTML(order.payment_method)}</p>
            <p>Payment Status: ${escapeHTML(order.payment_status || "pending")}</p>
            <p>Order Status: ${escapeHTML(order.status || "pending")}</p>
          </div>
        </div>

        <div class="price-summary">
          <div class="price-row">
            <span>Original Subtotal</span>
            <strong>EGP ${pricing.originalSubtotal.toFixed(2)}</strong>
          </div>
          ${pricing.flashSaleDiscount > 0 ? `<div class="price-row discount-row"><span>Flash Sale Savings</span><strong>- EGP ${pricing.flashSaleDiscount.toFixed(2)}</strong></div>` : ""}
          <div class="price-row">
            <span>Subtotal After Flash Sale</span>
            <strong>EGP ${pricing.subtotal.toFixed(2)}</strong>
          </div>
          ${
  pricing.campaignDiscount > 0
    ? `<div class="price-row discount-row">
        <span>Campaign Discount${pricing.campaignName ? " (" + escapeHTML(pricing.campaignName) + ")" : ""}</span>
        <strong>- EGP ${pricing.campaignDiscount.toFixed(2)}</strong>
      </div>`
    : ""
}
${
  pricing.campaignShippingDiscount > 0
    ? `<div class="price-row discount-row">
        <span>Campaign Free Shipping</span>
        <strong>- EGP ${pricing.campaignShippingDiscount.toFixed(2)}</strong>
      </div>`
    : ""
}
          <div class="price-row discount-row">
            <span>Bundle Discount (${pricing.discountPercent.toFixed(2)}%)</span>
            <strong>- EGP ${pricing.discountAmount.toFixed(2)}</strong>
          </div>
          ${
            Number(order.coupon_discount_amount) > 0
              ? `<div class="price-row discount-row">
                  <span>Coupon (${escapeHTML(order.coupon_code || "")})</span>
                  <strong>- EGP ${Number(order.coupon_discount_amount).toFixed(2)}</strong>
                </div>`
              : ""
          }
          <div class="final-total">
            <span>FINAL TOTAL</span>
            <span>EGP ${pricing.total.toFixed(2)}</span>
          </div>
        </div>

        <div class="footer">
          ALTMAX CLUB — NOT MADE TO BLEND IN.
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `);

    printWindow.document.close();
  }

 // DOWNLOAD PDF

async function downloadInvoice(order, items) {
  try {
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const fontResponse = await fetch("/fonts/NotoSansArabic-Regular.ttf");

    if (!fontResponse.ok) {
      throw new Error("Arabic font could not be loaded.");
    }

    const fontBytes = new Uint8Array(await fontResponse.arrayBuffer());

    let fontBinary = "";

    for (let i = 0; i < fontBytes.length; i++) {
      fontBinary += String.fromCharCode(fontBytes[i]);
    }

    doc.addFileToVFS(
      "NotoSansArabic-Regular.ttf",
      btoa(fontBinary)
    );

    doc.addFont(
      "NotoSansArabic-Regular.ttf",
      "NotoSansArabic",
      "normal"
    );

    const pageWidth = doc.internal.pageSize.getWidth();
    const orderNumber = String(order.id).slice(0, 8).toUpperCase();
    const pricing = getOrderPricing(order, items);

    const arabicText = (value) => {
      const text = String(value ?? "—");

      if (typeof doc.processArabic === "function") {
        return doc.processArabic(text);
      }

      return text;
    };

    // HEADER

    doc.setFont("helvetica", "bold");
    doc.setFontSize(25);
    doc.text("ALTMAX CLUB", 14, 22);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("WEAR THE DIFFERENCE.", 14, 29);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("INVOICE", pageWidth - 14, 22, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text(`ORDER #${orderNumber}`, pageWidth - 14, 29, {
      align: "right",
    });

    doc.text(
      `Date: ${formatDate(order.created_at)}`,
      pageWidth - 14,
      35,
      { align: "right" }
    );

    doc.setLineWidth(0.7);
    doc.line(14, 42, pageWidth - 14, 42);

    // CUSTOMER DETAILS

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("CUSTOMER DETAILS", 14, 53);
    doc.text("DELIVERY DETAILS", 110, 53);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text("Name:", 14, 61);
    doc.text(`Phone: ${String(order.phone || "—")}`, 14, 75);
    doc.text(`Email: ${String(order.email || "—")}`, 14, 82);

    doc.setFont("NotoSansArabic", "normal");
    doc.setFontSize(10);

    doc.text(arabicText(order.customer_name || "—"), 99, 61, {
      align: "right",
      maxWidth: 85,
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text("Address:", 110, 61);
    doc.text("City:", 110, 75);
    doc.text("Country:", 110, 89);

    doc.setFont("NotoSansArabic", "normal");
    doc.setFontSize(10);

    doc.text(arabicText(order.address || "—"), pageWidth - 14, 61, {
      align: "right",
      maxWidth: 85,
    });

    doc.text(arabicText(order.city || "—"), pageWidth - 14, 75, {
      align: "right",
      maxWidth: 85,
    });

    doc.text(arabicText(order.country || "—"), pageWidth - 14, 89, {
      align: "right",
      maxWidth: 85,
    });

    // ORDER ITEMS

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("ORDER ITEMS", 14, 105);

    const tableRows = items.map((item) => [
      String(item.product_name || "—"),
      String(item.size || "—"),
      String(item.color || "—"),
      String(item.quantity || 0),
      `EGP ${Number(item.price).toLocaleString("en-EG")}`,
      `EGP ${(Number(item.price) * Number(item.quantity)).toLocaleString("en-EG")}`,
    ]);

    autoTable(doc, {
      startY: 111,
      head: [[
        "PRODUCT",
        "SIZE",
        "COLOR",
        "QTY",
        "PRICE",
        "SUBTOTAL",
      ]],
      body: tableRows.length
        ? tableRows
        : [["No items", "—", "—", "—", "—", "—"]],
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: [17, 17, 17],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      columnStyles: {
        0: { cellWidth: 48 },
        1: { cellWidth: 20 },
        2: { cellWidth: 25 },
        3: { cellWidth: 15 },
        4: { cellWidth: 32 },
        5: { cellWidth: 35 },
      },
      margin: { left: 14, right: 14 },
    });

    let finalY = doc.lastAutoTable.finalY + 15;

    if (finalY > 190) {
      doc.addPage();
      finalY = 25;
    }

    // PAYMENT INFORMATION

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("PAYMENT INFORMATION", 14, finalY);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text(
      `Method: ${String(order.payment_method || "—")}`,
      14,
      finalY + 8
    );

    doc.text(
      `Payment Status: ${String(order.payment_status || "pending")}`,
      14,
      finalY + 15
    );

    doc.text(
      `Order Status: ${String(order.status || "pending")}`,
      14,
      finalY + 22
    );

    // PRICE SUMMARY

    let summaryY = finalY + 8;

    const addSummaryLine = (label, color = [0, 0, 0]) => {
      doc.setTextColor(...color);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);

      doc.text(label, pageWidth - 14, summaryY, {
        align: "right",
      });

      summaryY += 8;
    };

    addSummaryLine(
      `Original Subtotal: EGP ${pricing.originalSubtotal.toFixed(2)}`
    );

    if (pricing.flashSaleDiscount > 0) {
      addSummaryLine(
        `Flash Sale Savings: - EGP ${pricing.flashSaleDiscount.toFixed(2)}`,
        [220, 38, 38]
      );
    }

    addSummaryLine(
      `Subtotal After Flash Sale: EGP ${pricing.subtotal.toFixed(2)}`
    );

    if (pricing.campaignDiscount > 0) {
      const campaignLabel = pricing.campaignName
        ? `Campaign (${pricing.campaignName})`
        : "Campaign Discount";

      addSummaryLine(
        `${campaignLabel}: - EGP ${pricing.campaignDiscount.toFixed(2)}`,
        [22, 128, 60]
      );
    }

    if (pricing.campaignShippingDiscount > 0) {
      addSummaryLine(
        `Campaign Free Shipping: - EGP ${pricing.campaignShippingDiscount.toFixed(2)}`,
        [22, 128, 60]
      );
    }

    addSummaryLine(
      `Bundle Discount (${pricing.discountPercent.toFixed(2)}%): - EGP ${pricing.discountAmount.toFixed(2)}`,
      [22, 128, 60]
    );

    if (Number(order.coupon_discount_amount) > 0) {
      addSummaryLine(
        `Coupon (${String(order.coupon_code || "")}): - EGP ${Number(order.coupon_discount_amount).toFixed(2)}`,
        [22, 128, 60]
      );
    }

    addSummaryLine(
      `Shipping Fee: EGP ${Number(order.shipping_fee || 0).toFixed(2)}`
    );

    // FINAL TOTAL

    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);

    doc.text(
      `FINAL TOTAL: EGP ${pricing.total.toFixed(2)}`,
      pageWidth - 14,
      summaryY + 4,
      { align: "right" }
    );

    // FOOTER

    const pageCount = doc.internal.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);

      doc.text(
        "ALTMAX CLUB - NOT MADE TO BLEND IN.",
        pageWidth / 2,
        285,
        { align: "center" }
      );

      doc.text(`Page ${i} of ${pageCount}`, pageWidth - 14, 285, {
        align: "right",
      });
    }

    doc.save(`ALTMAX-INVOICE-${orderNumber}.pdf`);

  } catch (error) {
    console.error(error);
    alert("Unable to generate PDF invoice. Please try again.");
  }
}
  // ORDER STATUS AND STOCK

  async function updateOrderStatus(id, status) {
    const { error } = await supabase.rpc(
      "update_order_status_with_stock",
      {
        p_order_id: id,
        p_new_status: status,
      }
    );

    if (error) {
      alert("Unable to update order status:\n" + error.message);
      await loadOrders();
      await loadProducts();
      return;
    }

    await Promise.all([loadOrders(), loadProducts()]);
  }

  // DELETE ORDER

  async function deleteOrder(orderId) {
    if (deletingOrderId) return;

    const confirmed = window.confirm(
      "WARNING!\n\nAre you sure you want to permanently delete this order?\n\n" +
      "This action cannot be undone.\n" +
      "If stock was deducted, the quantities will be returned automatically."
    );

    if (!confirmed) return;

    setDeletingOrderId(orderId);

    try {
      const { error } = await supabase.rpc(
        "delete_order_with_stock",
        {
          p_order_id: orderId,
        }
      );

      if (error) {
        console.error("Delete order error:", error);
        alert("Unable to delete order:\n" + error.message);
        return;
      }

      setOrders((current) =>
        current.filter((order) => order.id !== orderId)
      );

      setOrderItems((current) =>
        current.filter((item) => item.order_id !== orderId)
      );

      await Promise.all([
        loadProducts(),
        loadOrders(),
        loadOrderItems(),
      ]);

      setNotifications((current) =>
        current.filter((notification) => notification.id !== orderId)
      );

      alert("Order deleted successfully.");
    } catch (error) {
      console.error(error);
      alert("An unexpected error occurred while deleting the order.");
    } finally {
      setDeletingOrderId(null);
    }
  }

  async function updatePaymentStatus(id, payment_status) {
    const { error } = await supabase
      .from("orders")
      .update({ payment_status })
      .eq("id", id);

    if (error) {
      alert("Unable to update payment status.");
      return;
    }

    await loadOrders();
  }

  // MOBILE WALLET PAYMENT PROOF REVIEW

  async function viewPaymentProof(proofPath) {
    if (!proofPath) return;

    // Some uploads store a complete public/signed URL; others store a path
    // inside the payment-proofs bucket.
    const proofUrl = String(proofPath);
    if (/^https?:\/\//i.test(proofUrl)) {
      window.open(proofUrl, "_blank", "noopener,noreferrer");
      return;
    }

    let storagePath = proofUrl.replace(/^\/+/, "");
    const bucketMarker = "payment-proofs/";
    const markerIndex = storagePath.indexOf(bucketMarker);
    if (markerIndex >= 0) {
      storagePath = storagePath.slice(markerIndex + bucketMarker.length);
    }

    const { data, error } = await supabase.storage
      .from("payment-proofs")
      .createSignedUrl(storagePath, 300);

    if (error || !data?.signedUrl) {
      console.error("Payment proof URL error:", error, { proofPath, storagePath });
      alert("Unable to open payment proof. Please check the payment-proofs storage bucket and file path.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function reviewPaymentProof(orderId, approved) {
    const confirmed = window.confirm(
      approved
        ? "Confirm that you verified the transfer and mark this order as PAID?"
        : "Reject this payment proof and mark the payment as FAILED?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("orders")
      .update({
        payment_proof_status: approved ? "approved" : "rejected",
        payment_status: approved ? "paid" : "failed",
      })
      .eq("id", orderId);

    if (error) {
      console.error("Payment proof review error:", error);
      alert("Unable to update payment proof status: " + error.message);
      return;
    }

    await loadOrders();
    alert(approved ? "Payment approved successfully." : "Payment proof rejected.");
  }

  async function enableBrowserNotifications() {
    if (!("Notification" in window)) {
      alert("Your browser does not support notifications.");
      return;
    }

    if (Notification.permission === "granted") {
      alert("Browser notifications are already enabled.");
      return;
    }

    if (Notification.permission === "denied") {
      alert("Notifications are blocked. Allow them from browser settings.");
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      alert("Browser notifications enabled successfully.");
    } else {
      alert("Notification permission was not granted.");
    }
  }

  // PRODUCTS

  function updateProductForm(e) {
    const { name, value, type, checked } = e.target;

    setProductForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function startNewProduct() {
    setEditingProduct(null);
    setProductForm(emptyProduct);
    setProductImages([]);
    setUploadProgress(0);
    setPreviewImage(null);
  }

  function editProduct(product) {
    setEditingProduct(product.id);

    const images =
      Array.isArray(product.image_urls) && product.image_urls.length
        ? product.image_urls
        : product.image_url
        ? [product.image_url]
        : [];

    setProductImages(images);

    setProductForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      category: product.category || "HOODIES",
      image_url: images[0] || "",
      image_urls: images,
      sizes: (product.sizes || []).join(", "),
      colors: (product.colors || []).join(", "),
      stock: product.stock ?? 0,
      is_active: product.is_active ?? true,
    });

    document.getElementById("product-form")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  // UPLOAD IMAGES

  async function uploadProductImages(e) {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    const remainingSlots = 20 - productImages.length;

    if (remainingSlots <= 0) {
      alert("You can add a maximum of 20 images per product.");
      e.target.value = "";
      return;
    }

    if (files.length > remainingSlots) {
      alert(`You can add only ${remainingSlots} more image(s).`);
      e.target.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) => !file.type.startsWith("image/")
    );

    if (invalidFile) {
      alert(`${invalidFile.name} is not a valid image.`);
      e.target.value = "";
      return;
    }

    const oversizedFile = files.find(
      (file) => file.size > 5 * 1024 * 1024
    );

    if (oversizedFile) {
      alert(`${oversizedFile.name} is larger than 5 MB.`);
      e.target.value = "";
      return;
    }

    setUploadingImages(true);
    setUploadProgress(0);

    try {
      const uploadedUrls = [];

      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        const extension =
          file.name.split(".").pop()?.toLowerCase() || "jpg";

        const filePath = `${crypto.randomUUID()}.${extension}`;

        const { error } = await supabase.storage
          .from("product-images")
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
          });

        if (error) throw error;

        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);

        uploadedUrls.push(data.publicUrl);

        setUploadProgress(
          Math.round(((index + 1) / files.length) * 100)
        );
      }

      setProductImages((current) => [
        ...current,
        ...uploadedUrls,
      ]);
    } catch (error) {
      console.error(error);
      alert("Unable to upload images: " + error.message);
    } finally {
      setUploadingImages(false);
      e.target.value = "";
    }
  }

  function handleImageDrop(e) {
    e.preventDefault();
    setIsDraggingFiles(false);

    const files = Array.from(e.dataTransfer.files || []);

    if (!files.length) return;

    uploadProductImages({
      target: {
        files,
        value: "",
      },
    });
  }

  // IMAGE REORDERING

  function moveProductImage(fromIndex, toIndex) {
    if (
      fromIndex === null ||
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= productImages.length ||
      toIndex >= productImages.length
    ) {
      return;
    }

    setProductImages((current) => {
      const updated = [...current];
      const [movedImage] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, movedImage);
      return updated;
    });

    setDraggingImageIndex(null);
  }

  function setMainProductImage(index) {
    if (index <= 0 || index >= productImages.length) return;

    setProductImages((current) => {
      const updated = [...current];
      const [selectedImage] = updated.splice(index, 1);
      updated.unshift(selectedImage);
      return updated;
    });
  }

  function removeProductImage(imageUrl) {
    setProductImages((current) =>
      current.filter((url) => url !== imageUrl)
    );

    if (previewImage === imageUrl) {
      setPreviewImage(null);
    }
  }

  async function saveProduct(e) {
    e.preventDefault();

    if (saving || uploadingImages) return;

    if (!productForm.name.trim()) {
      alert("Product name is required.");
      return;
    }

    if (
      productForm.price === "" ||
      !Number.isFinite(Number(productForm.price)) ||
      Number(productForm.price) < 0
    ) {
      alert("Please enter a valid product price.");
      return;
    }

    if (
      !Number.isFinite(Number(productForm.stock)) ||
      Number(productForm.stock) < 0
    ) {
      alert("Please enter a valid stock quantity.");
      return;
    }

    setSaving(true);

    const productData = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      price: Number(productForm.price),
      category: productForm.category,
      image_urls: productImages,
      image_url: productImages[0] || "",
      sizes: productForm.sizes
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      colors: productForm.colors
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      stock: Number(productForm.stock),
      is_active: productForm.is_active,
    };

    let result;

    if (editingProduct) {
      result = await supabase
        .from("products")
        .update(productData)
        .eq("id", editingProduct);
    } else {
     result = await supabase
  .from("products")
  .insert([
    {
      ...productData,
      sort_order: products.length
        ? Math.max(...products.map((p) => Number(p.sort_order) || 0)) + 1
        : 0,
    },
  ]);
    }

    if (result.error) {
      console.error(result.error);
      alert("Unable to save product: " + result.error.message);
      setSaving(false);
      return;
    }

    setProductForm(emptyProduct);
    setProductImages([]);
    setEditingProduct(null);
    setPreviewImage(null);

    await loadProducts();

    setSaving(false);
    alert("Product saved successfully.");
  }

  async function hideProduct(product) {
    if (!window.confirm(`Hide ${product.name} from the store?`)) return;

    const { error } = await supabase
      .from("products")
      .update({ is_active: false })
      .eq("id", product.id);

    if (error) {
      alert("Unable to hide product.");
      return;
    }

    await loadProducts();
  }

  async function showProduct(product) {
    const { error } = await supabase
      .from("products")
      .update({ is_active: true })
      .eq("id", product.id);

    if (error) {
      alert("Unable to activate product.");
      return;
    }

    await loadProducts();
  }

  async function deleteProduct(product) {
    if (deletingProductId) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?\n\nThe product will be permanently deleted if it is not linked to previous orders. If it is linked to an order, it will be hidden from the store and kept in your records.`
    );

    if (!confirmed) return;

    setDeletingProductId(product.id);

    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (deleteError) {
      console.error("Delete product error:", deleteError);

      // Preserve products referenced by previous orders: archive them instead.
      const isForeignKeyError =
        deleteError.code === "23503" ||
        String(deleteError.message || "").toLowerCase().includes("foreign key constraint");

      if (isForeignKeyError) {
        const { error: hideError } = await supabase
          .from("products")
          .update({ is_active: false })
          .eq("id", product.id);

        if (hideError) {
          console.error("Archive product error:", hideError);
          alert(
            "The product is linked to previous orders, so it cannot be permanently deleted. It also could not be hidden: " +
              hideError.message
          );
          setDeletingProductId(null);
          return;
        }

        setProducts((current) =>
          current.map((item) =>
            item.id === product.id ? { ...item, is_active: false } : item
          )
        );

        if (editingProduct === product.id) {
          setEditingProduct(null);
          setProductForm(emptyProduct);
          setProductImages([]);
          setPreviewImage(null);
        }

        setDeletingProductId(null);
        alert(
          `"${product.name}" is linked to previous orders, so it was hidden from the store instead of being deleted. Existing orders and invoices will remain intact.`
        );
        return;
      }

      alert("Unable to delete this product: " + deleteError.message);
      setDeletingProductId(null);
      return;
    }

    setProducts((current) =>
      current.filter((item) => item.id !== product.id)
    );

    if (editingProduct === product.id) {
      startNewProduct();
    }

    setDeletingProductId(null);
    alert("Product deleted successfully.");
  }

  // FLASH SALE MANAGEMENT

  function getFlashSaleDraft(product) {
    if (flashSaleDrafts[product.id]) return flashSaleDrafts[product.id];

    let localEnd = "";
    if (product.sale_end_at) {
      const date = new Date(product.sale_end_at);
      if (!Number.isNaN(date.getTime())) {
        const offset = date.getTimezoneOffset() * 60000;
        localEnd = new Date(date.getTime() - offset).toISOString().slice(0, 16);
      }
    }

    return {
      sale_price: product.sale_price ?? "",
      sale_end_at: localEnd,
    };
  }

  function updateFlashSaleDraft(productId, field, value) {
    setFlashSaleDrafts((current) => ({
      ...current,
      [productId]: {
        ...(current[productId] || {}),
        [field]: value,
      },
    }));
  }

  async function saveFlashSale(product) {
    const draft = getFlashSaleDraft(product);
    const salePrice = Number(draft.sale_price);
    const originalPrice = Number(product.price);
    const endDate = new Date(draft.sale_end_at);

    if (!draft.sale_price || !Number.isFinite(salePrice) || salePrice <= 0) {
      alert("Please enter a valid Flash Sale price greater than 0.");
      return;
    }

    if (salePrice >= originalPrice) {
      alert("Flash Sale price must be lower than the original product price.");
      return;
    }

    if (!draft.sale_end_at || Number.isNaN(endDate.getTime()) || endDate.getTime() <= Date.now()) {
      alert("Please choose a valid expiration date and time in the future.");
      return;
    }

    setFlashSaleSavingId(product.id);

    const { error } = await supabase
      .from("products")
      .update({
        sale_price: salePrice,
        sale_end_at: endDate.toISOString(),
      })
      .eq("id", product.id);

    if (error) {
      console.error(error);
      alert("Unable to save Flash Sale: " + error.message);
      setFlashSaleSavingId(null);
      return;
    }

    setFlashSaleDrafts((current) => {
      const updated = { ...current };
      delete updated[product.id];
      return updated;
    });

    await loadProducts();
    setFlashSaleSavingId(null);
    alert("Flash Sale saved successfully.");
  }

  async function removeFlashSale(product) {
    if (!window.confirm(`Remove the Flash Sale from ${product.name}?`)) return;

    setFlashSaleSavingId(product.id);

    const { error } = await supabase
      .from("products")
      .update({ sale_price: null, sale_end_at: null })
      .eq("id", product.id);

    if (error) {
      console.error(error);
      alert("Unable to remove Flash Sale: " + error.message);
      setFlashSaleSavingId(null);
      return;
    }

    setFlashSaleDrafts((current) => {
      const updated = { ...current };
      delete updated[product.id];
      return updated;
    });

    await loadProducts();
    setFlashSaleSavingId(null);
    alert("Flash Sale removed.");
  }

  // FILTERS

  const filteredOrders = orders.filter((order) => {
    const term = search.toLowerCase().trim();

    const matchesSearch =
      String(order.id).toLowerCase().includes(term) ||
      (order.customer_name || "").toLowerCase().includes(term) ||
      (order.phone || "").toLowerCase().includes(term);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    const matchesNewOrders =
      !newOrdersOnly || order.status === "pending";

    return matchesSearch && matchesStatus && matchesNewOrders;
  });

  const filteredProducts = products.filter((product) =>
    (product.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const filteredOffers = bundleOffers.filter((offer) => {
    const term = search.toLowerCase().trim();

    return (
      String(offer.min_items).includes(term) ||
      String(offer.discount_percent).includes(term)
    );
  });

  const filteredFlashSaleProducts = products.filter((product) =>
    (product.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const activeFlashSaleCount = products.filter(
    (product) =>
      Number(product.sale_price) > 0 &&
      product.sale_end_at &&
      new Date(product.sale_end_at).getTime() > Date.now()
  ).length;

  const filteredCoupons = coupons.filter((coupon) => {
    const term = search.toLowerCase().trim();

    return (
      (coupon.code || "").toLowerCase().includes(term) ||
      String(coupon.discount_percent).includes(term)
    );
  });

  // LOADING

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-loader"></div>
        <p>ALTMAX CLUB</p>
        <span>LOADING DASHBOARD</span>
      </div>
    );
  }

  // LOGIN

  if (!user) {
    return (
      <section className="admin-login-page">
        <div className="admin-login-box">
          <div className="admin-login-logo">
            ALTMAX<span>.</span>
          </div>
          <div className="admin-login-label">PRIVATE ACCESS</div>
          <h1>Welcome Back.</h1>
          <p>Sign in to manage your store.</p>

          <form onSubmit={login}>
            <label>EMAIL ADDRESS</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label>PASSWORD</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {adminError && <div className="admin-error">{adminError}</div>}

            <button className="admin-primary-btn" type="submit">
              SIGN IN <span>→</span>
            </button>
          </form>

          <div className="admin-login-footer">
            ALTMAX CLUB © {new Date().getFullYear()}
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="admin-login-page">
        <div className="admin-login-box">
          <div className="admin-login-logo">
            ALTMAX<span>.</span>
          </div>
          <h1>Access Denied</h1>
          <p>This account is not authorized to access the dashboard.</p>
          <button className="admin-primary-btn" onClick={logout}>
            LOG OUT
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="altmax-dashboard">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          ALTMAX<span>.</span>
          <small>CONTROL CENTER</small>
        </div>

        <div className="admin-side-label">MAIN MENU</div>

        <button
          className={`admin-side-link ${section === "dashboard" ? "selected" : ""}`}
          onClick={() => {
            setSection("dashboard");
            setSearch("");
          }}
        >
          <span>▦</span> Dashboard
        </button>

        <button
          className={`admin-side-link ${section === "orders" ? "selected" : ""}`}
          onClick={() => {
            setSection("orders");
            setSearch("");
          }}
        >
          <span>▤</span> Orders
          <b>{orders.length}</b>
        </button>

        <button
          className={`admin-side-link ${section === "products" ? "selected" : ""}`}
          onClick={() => {
            setSection("products");
            setSearch("");
          }}
        >
          <span>□</span> Products
          <b>{products.length}</b>
        </button>

        <button
          className={`admin-side-link ${section === "offers" ? "selected" : ""}`}
          onClick={() => {
            setSection("offers");
            setSearch("");
          }}
        >
          <span>％</span> Bundle Offers
          <b>{bundleOffers.length}</b>
        </button>

        <button
          className={`admin-side-link ${section === "coupons" ? "selected" : ""}`}
          onClick={() => {
            setSection("coupons");
            setSearch("");
          }}
        >
          <span>％</span> Coupons
          <b>{coupons.length}</b>
        </button>
<button
  className={`admin-side-link ${section === "campaigns" ? "selected" : ""}`}
  onClick={() => {
    setSection("campaigns");
    setSearch("");
  }}
>
  <span>⚡</span> Campaigns
</button>
        <button
          className={`admin-side-link ${section === "categories" ? "selected" : ""}`}
          onClick={() => {
            setSection("categories");
            setSearch("");
          }}
        >
          <span>▧</span> Categories
          <b>{categories.length}</b>
        </button>

               <button
          className={`admin-side-link ${section === "flash-sale" ? "selected" : ""}`}
          onClick={() => {
            setSection("flash-sale");
            setSearch("");
          }}
        >
          <span>⚡</span> Flash Sale
          <b>{activeFlashSaleCount}</b>
        </button>

       <button
  className={`admin-side-link ${section === "shipping" ? "selected" : ""}`}
  onClick={() => {
    setSection("shipping");
    setSearch("");
  }}
>
  <span>🚚</span> Shipping Zones
  <b>{shippingZones.length}</b>
</button>

<button
  className={`admin-side-link ${section === "payments" ? "selected" : ""}`}
  onClick={() => {
    setSection("payments");
    setSearch("");
  }}
>
  <span>💳</span> Payments
  <b>{paymentMethods.length}</b>
</button>
        <button
          className={`admin-side-link ${section === "homepage-builder" ? "selected" : ""}`}
          onClick={() => {
            setSection("homepage-builder");
            setSearch("");
          }}
        >
          <span>▣</span> Homepage Builder
        </button>
<button
  className={`admin-side-link ${
    section === "homepage-analytics" ? "selected" : ""
  }`}
  onClick={() => {
    setSection("homepage-analytics");
    setSearch("");
  }}
>
  <span>▥</span> Homepage Analytics
</button>
        <div className="admin-sidebar-bottom">
                      <div className="admin-profile">
            <div className="admin-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <small>{user.email}</small>
            </div>
          </div>

          <button className="admin-logout" onClick={logout}>
            ↗ LOG OUT
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">ALTMAX CLUB / ADMIN</span>
            <h1>
           {section === "dashboard"
? "Dashboard"
: section === "orders"
? "Orders"
: section === "products"
? "Products"
: section === "offers"
? "Bundle Offers"
: section === "coupons"
? "Coupons"
: section === "campaigns"
? "Campaigns"
: section === "categories"
? "Categories"
: section === "shipping"
? "Shipping Zones"
: section === "payments"
? "Payment Methods"
: section === "homepage-builder"
? "Homepage Builder"
: section === "homepage-analytics"
? "Homepage Analytics"
: "Flash Sale"}
            </h1>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-live-dot"></span>
            STORE MANAGEMENT

            <div className="admin-notification-wrap">
              <button
                type="button"
                className="admin-notification-button"
                onClick={() =>
                  setShowNotifications((current) => !current)
                }
                aria-label="Notifications"
              >
                ♢
                {notifications.length > 0 && (
                  <span className="admin-notification-count">
                    {notifications.length > 99
                      ? "99+"
                      : notifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="admin-notification-dropdown">
                  <div className="admin-notification-heading">
                    <strong>Notifications</strong>
                    <button
                      type="button"
                      onClick={() => setNotifications([])}
                    >
                      CLEAR ALL
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <div className="admin-notification-empty">
                      No new notifications.
                    </div>
                  ) : (
                    notifications.map((notification, index) => (
                      <div
                        className="admin-notification-item"
                        key={`${notification.id}-${index}`}
                      >
                        <span className="admin-notification-dot"></span>
                        <div>
                          <strong>New order received!</strong>
                          <p>
                            {notification.name} — EGP{" "}
                            {Number(notification.total).toLocaleString()}
                          </p>
                          <small>{formatDate(notification.created_at)}</small>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="admin-enable-notifications"
              onClick={enableBrowserNotifications}
            >
              ENABLE ALERTS
            </button>
          </div>
        </header>

        <div className="admin-main-content">

          {section === "homepage-builder" && <HomepageBuilder />}
{/* HOMEPAGE ANALYTICS */}

{section === "homepage-analytics" && (
  <div className="admin-section">
    <div className="admin-section-heading">
      <div>
        <h2>Homepage Performance</h2>
        <p>Track views, clicks and engagement across homepage sections.</p>
      </div>

      <button
        className="admin-primary-button"
        onClick={loadHomepageAnalytics}
        disabled={homepageAnalyticsLoading}
      >
        {homepageAnalyticsLoading ? "LOADING..." : "↻ REFRESH"}
      </button>
    </div>

    {homepageAnalyticsError && (
      <div className="admin-empty">
        Unable to load analytics: {homepageAnalyticsError}
      </div>
    )}

    <div className="admin-stats-grid">
      <div className="admin-stat-box">
        <div className="admin-stat-top">
          <span>TOTAL VIEWS</span>
          <span className="admin-stat-icon">◉</span>
        </div>
        <h2>{homepageAnalytics.totalViews.toLocaleString()}</h2>
        <small>Total homepage section views</small>
      </div>

      <div className="admin-stat-box">
        <div className="admin-stat-top">
          <span>TOTAL CLICKS</span>
          <span className="admin-stat-icon">↗</span>
        </div>
        <h2>{homepageAnalytics.totalClicks.toLocaleString()}</h2>
        <small>Total section button clicks</small>
      </div>

      <div className="admin-stat-box">
        <div className="admin-stat-top">
          <span>OVERALL CTR</span>
          <span className="admin-stat-icon">％</span>
        </div>
        <h2>{homepageAnalytics.overallCTR.toFixed(2)}%</h2>
        <small>Clicks compared to views</small>
      </div>
    </div>

    <div className="admin-section-heading" style={{ marginTop: "35px" }}>
      <div>
        <h2>Section Performance</h2>
        <p>Sections ranked by click-through rate.</p>
      </div>
    </div>

   {homepageAnalyticsLoading ? (
  <div className="admin-empty">
    Loading homepage analytics...
  </div>
) : homepageAnalytics.sections.length === 0 ? (
  <div className="admin-empty">
    No homepage analytics data available yet.
  </div>
) : (
  <div className="admin-table-wrapper">
    <table className="admin-table">
      <thead>
        <tr>
          <th>RANK</th>
          <th>SECTION NAME</th>
          <th>VIEWS</th>
          <th>CLICKS</th>
          <th>CTR</th>
        </tr>
      </thead>

      <tbody>
        {homepageAnalytics.sections.map((item, index) => (
          <tr key={item.sectionId}>
            <td>#{index + 1}</td>

            <td>
              <strong>{item.title}</strong>
              <small
                style={{
                  display: "block",
                  opacity: 0.55,
                  marginTop: "4px",
                  textTransform: "capitalize",
                }}
              >
                {item.type.replaceAll("_", " ")}
              </small>
            </td>

            <td>{item.views.toLocaleString()}</td>
            <td>{item.clicks.toLocaleString()}</td>

            <td>
              <strong>{item.ctr.toFixed(2)}%</strong>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)}
  </div>
)}
          {/* DASHBOARD */}

          {section === "dashboard" && (
            <div className="admin-section">
              <div className="admin-welcome">
                <div>
                  <span>STORE OVERVIEW</span>
                  <h2>Good to see you.</h2>
                  <p>Here's what's happening with ALTMAX CLUB.</p>
                </div>

                <div className="admin-date">
                  {new Date().toLocaleDateString("en-GB", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </div>
              </div>

              <div className="admin-stats-grid">
                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>TOTAL REVENUE</span>
                    <span className="admin-stat-icon">EGP</span>
                  </div>
                  <h2>{formatMoney(dashboardStats.totalRevenue)}</h2>
                  <small>From delivered orders</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>TOTAL ORDERS</span>
                    <span className="admin-stat-icon">▤</span>
                  </div>
                  <h2>{dashboardStats.totalOrders}</h2>
                  <small>All customer orders</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>PENDING ORDERS</span>
                    <span className="admin-stat-icon">◷</span>
                  </div>
                  <h2>{dashboardStats.pendingOrders}</h2>
                  <small>Waiting for processing</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>DELIVERED ORDERS</span>
                    <span className="admin-stat-icon">✓</span>
                  </div>
                  <h2>{dashboardStats.deliveredOrders}</h2>
                  <small>Successfully delivered</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>TOTAL PRODUCTS</span>
                    <span className="admin-stat-icon">□</span>
                  </div>
                  <h2>{dashboardStats.totalProducts}</h2>
                  <small>Products in catalogue</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>TOTAL STOCK</span>
                    <span className="admin-stat-icon">▥</span>
                  </div>
                  <h2>{dashboardStats.totalStock}</h2>
                  <small>Units currently available</small>
                </div>
              </div>

              <div className="admin-section-heading" style={{ marginTop: "35px" }}>
                <div>
                  <h2>Order Status</h2>
                  <p>Overview of all your orders.</p>
                </div>
              </div>

              <div className="admin-stats-grid">
                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>PROCESSING</span>
                    <span className="admin-stat-icon">↻</span>
                  </div>
                  <h2>{dashboardStats.processingOrders}</h2>
                  <small>Orders being prepared</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>CANCELLED</span>
                    <span className="admin-stat-icon">×</span>
                  </div>
                  <h2>{dashboardStats.cancelledOrders}</h2>
                  <small>Cancelled orders</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>ACTIVE PRODUCTS</span>
                    <span className="admin-stat-icon">✓</span>
                  </div>
                  <h2>{dashboardStats.activeProducts}</h2>
                  <small>Visible in your store</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>ACTIVE OFFERS</span>
                    <span className="admin-stat-icon">％</span>
                  </div>
                  <h2>{bundleOffers.filter((offer) => offer.is_active).length}</h2>
                  <small>Available bundle offers</small>
                </div>

                <div className="admin-stat-box">
                  <div className="admin-stat-top">
                    <span>ACTIVE COUPONS</span>
                    <span className="admin-stat-icon">％</span>
                  </div>
                  <h2>{coupons.filter((coupon) => coupon.is_active).length}</h2>
                  <small>Available promo codes</small>
                </div>
              </div>

              {/* REVENUE CHART */}

              <div className="admin-product-form" style={{ marginTop: "30px" }}>
                <div className="admin-form-heading">
                  <div>
                    <span>PERFORMANCE</span>
                    <h3>Revenue — Last 7 Days</h3>
                  </div>
                  <strong>DELIVERED ORDERS</strong>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                    gap: "12px",
                    alignItems: "end",
                    minHeight: "230px",
                    padding: "20px 5px",
                  }}
                >
                  {lastSevenDays.map((day, index) => (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "10px",
                        height: "100%",
                        justifyContent: "flex-end",
                      }}
                    >
                      <strong style={{ fontSize: "11px", textAlign: "center" }}>
                        {day.revenue > 0
                          ? Number(day.revenue).toLocaleString("en-EG")
                          : "—"}
                      </strong>

                      <div
                        title={`${day.label}: ${formatMoney(day.revenue)}`}
                        style={{
                          width: "100%",
                          maxWidth: "55px",
                          height: `${Math.max(
                            5,
                            (day.revenue / maxDailyRevenue) * 130
                          )}px`,
                          background: "#111",
                          borderRadius: "5px 5px 0 0",
                          transition: "height 0.3s ease",
                        }}
                      />

                      <span style={{ fontSize: "11px", fontWeight: "700" }}>
                        {day.label}
                      </span>

                      <small style={{ color: "#777" }}>
                        {day.orders} orders
                      </small>
                    </div>
                  ))}
                </div>
              </div>

              {/* BEST SELLING PRODUCTS */}

              <div className="admin-product-form" style={{ marginTop: "25px" }}>
                <div className="admin-form-heading">
                  <div>
                    <span>PRODUCT PERFORMANCE</span>
                    <h3>Best Selling Products</h3>
                  </div>
                  <strong>TOP 5</strong>
                </div>

                {bestSellingProducts.length === 0 ? (
                  <div className="admin-empty">
                    <h3>No sales data yet</h3>
                    <p>Delivered orders will appear here.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table
                      style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        textAlign: "left",
                        minWidth: "400px",
                      }}
                    >
                      <thead>
                        <tr style={{ borderBottom: "1px solid #ddd" }}>
                          <th style={{ padding: "15px 10px" }}>PRODUCT</th>
                          <th style={{ padding: "15px 10px" }}>UNITS SOLD</th>
                          <th style={{ padding: "15px 10px" }}>REVENUE</th>
                        </tr>
                      </thead>

                      <tbody>
                        {bestSellingProducts.map((product, index) => (
                          <tr
                            key={product.name}
                            style={{ borderBottom: "1px solid #eee" }}
                          >
                            <td style={{ padding: "15px 10px", fontWeight: "700" }}>
                              <span style={{ marginRight: "10px", color: "#888" }}>
                                0{index + 1}
                              </span>
                              {product.name}
                            </td>
                            <td style={{ padding: "15px 10px" }}>
                              {product.quantity}
                            </td>
                            <td style={{ padding: "15px 10px", fontWeight: "700" }}>
                              {formatMoney(product.revenue)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* RECENT ORDERS */}

              <div className="admin-section-heading" style={{ marginTop: "35px" }}>
                <div>
                  <h2>Recent Orders</h2>
                  <p>Latest customer activity.</p>
                </div>

                <button
                  className="admin-add-btn"
                  onClick={() => setSection("orders")}
                >
                  VIEW ALL ORDERS →
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="admin-empty">
                  <h3>No orders yet</h3>
                  <p>New customer orders will appear here.</p>
                </div>
              ) : (
                <div className="admin-orders-list">
                  {orders.slice(0, 5).map((order) => (
                    <article className="admin-order-card" key={order.id}>
                      <div className="admin-order-heading">
                        <div>
                          <span className="admin-order-number">
                            ORDER #{String(order.id).slice(0, 8)}
                          </span>
                          <h3>{order.customer_name}</h3>
                          <small>{formatDate(order.created_at)}</small>
                        </div>

                        <strong className="admin-order-total">
                          {formatMoney(order.total)}
                        </strong>
                      </div>

                      <div className="admin-order-info">
                        <div>
                          <span>PHONE</span>
                          <strong>{order.phone}</strong>
                        </div>

                        <div>
                          <span>PAYMENT</span>
                          <strong>{order.payment_method}</strong>
                        </div>

                        <div>
                          <span>STATUS</span>
                          <strong>{String(order.status || "pending").toUpperCase()}</strong>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ORDERS */}

          {section === "orders" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>{newOrdersOnly ? "New Orders Only" : "Recent Orders"}</h2>
                  <p>
                    {newOrdersOnly
                      ? "Showing pending orders only."
                      : "View and manage customer orders."}
                  </p>
                </div>

                <span>{filteredOrders.length} ORDERS</span>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="admin-empty">
                  <div>▤</div>
                  <h3>No orders found</h3>
                  <p>Try another search or change the status filter.</p>
                </div>
              ) : (
                <div className="admin-orders-list">
                  {filteredOrders.map((order) => {
                  const items = orderItems.filter(
  (item) => String(item.order_id) === String(order.id)
);

console.log("ORDER ID:", order.id);
console.log("MATCHED ITEMS:", items);
                    const pricing = getOrderPricing(order, items);

                    return (
                      <article className="admin-order-card" key={order.id}>
                        <div className="admin-order-heading">
                          <div>
                            <span className="admin-order-number">
                              ORDER #{String(order.id).slice(0, 8)}
                            </span>
                            <h3>{order.customer_name}</h3>
                            <small>{formatDate(order.created_at)}</small>
                          </div>

                          <strong className="admin-order-total">
                            {formatMoney(pricing.total)}
                          </strong>
                        </div>

                        <div className="admin-order-info">
                          <div>
                            <span>PHONE</span>
                            <strong>{order.phone}</strong>
                          </div>

                          <div>
                            <span>EMAIL</span>
                            <strong>{order.email || "—"}</strong>
                          </div>

                          <div>
                            <span>LOCATION</span>
                            <strong>
                              {[order.city, order.country].filter(Boolean).join(", ") || "—"}
                            </strong>
                          </div>

                          <div>
                            <span>PAYMENT</span>
                            <strong>{order.payment_method}</strong>
                          </div>
                        </div>

                        <div className="admin-order-address">
                          <span>DELIVERY ADDRESS</span>
                          <p>{order.address || "No address provided"}</p>
                        </div>

                        {(
                          /wallet|vodafone|orange|etisalat|we pay|bank|transfer/i.test(
                            String(order.payment_method || "")
                          ) ||
                          getPaymentProofValue(order)
                        ) && (
                          <div
                            className="admin-payment-proof"
                            style={{
                              marginTop: "18px",
                              padding: "18px",
                              border: "1px solid #333",
                              borderRadius: "10px",
                              background: "#111",
                              color: "#fff",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
                              <strong>MOBILE WALLET PAYMENT PROOF</strong>
                              <span style={{ fontSize: "12px", textTransform: "uppercase", color: order.payment_proof_status === "approved" ? "#4ade80" : order.payment_proof_status === "rejected" ? "#f87171" : "#fbbf24" }}>
                                {(order.payment_proof_status || "not_submitted").replaceAll("_", " ")}
                              </span>
                            </div>

                            {getPaymentProofValue(order) ? (
                              <>
                                <p style={{ margin: "10px 0", color: "#bbb", fontSize: "13px" }}>
                                  Review the customer's uploaded transfer receipt before approving payment.
                                </p>
                                <button
                                  type="button"
                                  className="admin-primary-btn"
                                  onClick={() => viewPaymentProof(getPaymentProofValue(order))}
                                >
                                  VIEW TRANSFER RECEIPT ↗
                                </button>
                                {order.payment_proof_status !== "approved" && (
                                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "14px" }}>
                                    <button
                                      type="button"
                                      className="admin-primary-btn"
                                      style={{ background: "#166534", borderColor: "#166534" }}
                                      onClick={() => reviewPaymentProof(order.id, true)}
                                    >
                                      APPROVE PAYMENT
                                    </button>
                                    {order.payment_proof_status !== "rejected" && (
                                      <button
                                        type="button"
                                        className="admin-delete-order-btn"
                                        onClick={() => reviewPaymentProof(order.id, false)}
                                      >
                                        REJECT PROOF
                                      </button>
                                    )}
                                  </div>
                                )}
                              </>
                            ) : (
                              <p style={{ marginTop: "10px", color: "#fbbf24" }}>Customer has not uploaded a transfer receipt yet.</p>
                            )}
                          </div>
                        )}

                        <div className="admin-order-items">
                          <span>ORDER ITEMS</span>
                          {items.length === 0 ? (
                            <p>No item details available.</p>
                          ) : (
                            items.map((item) => {
                              const imageUrl = getOrderItemImage(item);
                              const hasFlashSale = item.original_price != null && Number(item.original_price) > Number(item.price);
                              return (
                                <div className="admin-item-row" key={item.id}>
                                  {imageUrl ? (
                                    <button
                                      type="button"
                                      onClick={() => setOrderImagePreview({
                                        url: imageUrl,
                                        title: item.product_name || "Order product",
                                      })}
                                      aria-label={`View image of ${item.product_name || "product"}`}
                                      title="Click to view product image"
                                      style={{
                                        display: "block",
                                        padding: 0,
                                        border: 0,
                                        background: "transparent",
                                        cursor: "zoom-in",
                                        flex: "0 0 auto",
                                      }}
                                    >
                                      <img
                                        className="admin-order-product-image"
                                        src={imageUrl}
                                        alt={item.product_name}
                                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                                      />
                                    </button>
                                  ) : (
                                    <div className="admin-order-product-placeholder">ALTMAX</div>
                                  )}
                                  <strong>{item.product_name}</strong>
                                  <span>{item.size} / {item.color}</span>
                                  <span>× {item.quantity}</span>
                                  <div className="admin-item-prices">
                                    {hasFlashSale && <del>{formatMoney(item.original_price)}</del>}
                                    <b>{formatMoney(item.price)}</b>
                                    {hasFlashSale && <small>FLASH SALE</small>}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div
                          style={{
                            marginTop: "20px",
                            padding: "18px",
                            background: "#f5f5f5",
                            borderRadius: "8px",
                            color: "#111",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                            <span>Original Subtotal</span>
                            <strong>{formatMoney(pricing.originalSubtotal)}</strong>
                          </div>
                          {pricing.flashSaleDiscount > 0 && (
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", color: "#dc2626" }}>
                              <span>Flash Sale Savings</span>
                              <strong>- {formatMoney(pricing.flashSaleDiscount)}</strong>
                            </div>
                          )}
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                            <span>Subtotal After Flash Sale</span>
                            <strong>{formatMoney(pricing.subtotal)}</strong>
                          </div>
{pricing.campaignDiscount > 0 && (
  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", color: "#16803c" }}>
    <span>
      Campaign Discount
      {pricing.campaignName ? ` (${pricing.campaignName})` : ""}
    </span>
    <strong>- {formatMoney(pricing.campaignDiscount)}</strong>
  </div>
)}

{pricing.campaignShippingDiscount > 0 && (
  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", color: "#16803c" }}>
    <span>Campaign Free Shipping</span>
    <strong>- {formatMoney(pricing.campaignShippingDiscount)}</strong>
  </div>
)}
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", color: "#16803c" }}>
                            <span>Bundle Discount ({pricing.discountPercent.toFixed(2)}%)</span>
                            <strong>- {formatMoney(pricing.discountAmount)}</strong>
                          </div>

                          {Number(order.coupon_discount_amount) > 0 && (
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", color: "#16803c" }}>
                              <span>Coupon Discount ({order.coupon_code})</span>
                              <strong>- {formatMoney(order.coupon_discount_amount)}</strong>
                            </div>
                          )}

                          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #ddd", paddingTop: "12px", fontSize: "18px" }}>
                            <strong>Final Total</strong>
                            <strong>{formatMoney(pricing.total)}</strong>
                          </div>
                        </div>

                        <div className="admin-invoice-action">
                          <button
                            type="button"
                            className="admin-print-invoice-btn"
                            onClick={() => printInvoice(order, items)}
                          >
                            PRINT INVOICE ↗
                          </button>

                          <button
                            type="button"
                            className="admin-download-invoice-btn"
                            onClick={() => downloadInvoice(order, items)}
                          >
                            DOWNLOAD PDF ↓
                          </button>

                          <button
                            type="button"
                            className="admin-delete-order-btn"
                            onClick={() => deleteOrder(order.id)}
                            disabled={deletingOrderId === order.id}
                          >
                            {deletingOrderId === order.id
                              ? "DELETING..."
                              : "DELETE ORDER"}
                          </button>
                        </div>

                        <div className="admin-order-controls">
                          <label>
                            ORDER STATUS
                            <select
                              value={order.status || "pending"}
                              onChange={(e) =>
                                updateOrderStatus(order.id, e.target.value)
                              }
                            >
                              <option value="pending">Pending</option>
                              <option value="processing">Processing</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </label>

                          <label>
                            PAYMENT STATUS
                            <select
                              value={order.payment_status || "pending"}
                              onChange={(e) =>
                                updatePaymentStatus(order.id, e.target.value)
                              }
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                              <option value="failed">Failed</option>
                              <option value="refunded">Refunded</option>
                            </select>
                          </label>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PRODUCTS */}

          {section === "products" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Product Catalogue</h2>
                  <p>Manage your store inventory and products.</p>
                </div>

                <button className="admin-add-btn" onClick={startNewProduct}>
                  + ADD PRODUCT
                </button>
              </div>

              <form
                id="product-form"
                className="admin-product-form"
                onSubmit={saveProduct}
              >
                <div className="admin-form-heading">
                  <div>
                    <span>PRODUCT EDITOR</span>
                    <h3>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
                  </div>

                  {editingProduct && (
                    <button type="button" onClick={startNewProduct}>
                      CANCEL
                    </button>
                  )}
                </div>

                <div className="admin-form-grid">
                  <label>
                    PRODUCT NAME
                    <input
                      name="name"
                      value={productForm.name}
                      onChange={updateProductForm}
                      placeholder="e.g. Essential Hoodie"
                      required
                    />
                  </label>

                  <label>
                    PRICE (EGP)
                    <input
                      type="number"
                      name="price"
                      min="0"
                      step="0.01"
                      value={productForm.price}
                      onChange={updateProductForm}
                      required
                    />
                  </label>

                  <label>
                    CATEGORY
                    <select
                      name="category"
                      value={productForm.category}
                      onChange={updateProductForm}
                    >
                      {(categories.length
                        ? categories
                        : [
                            { category_key: "HOODIES", name_en: "HOODIES" },
                            { category_key: "SWEATPANTS", name_en: "SWEATPANTS" },
                            { category_key: "OVERSIZED", name_en: "OVERSIZED" },
                          ]
                      ).map((category) => (
                        <option
                          key={category.id || category.category_key}
                          value={category.category_key}
                        >
                          {category.name_en || category.category_key}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    STOCK QUANTITY
                    <input
                      type="number"
                      name="stock"
                      min="0"
                      value={productForm.stock}
                      onChange={updateProductForm}
                      required
                    />
                  </label>

                  {/* PROFESSIONAL MULTIPLE IMAGE MANAGER */}

                  <div className="admin-form-full admin-multiple-images">
                    <div className="admin-images-header">
                      <div>
                        <label>PRODUCT GALLERY</label>
                        <p>
                          Upload and organize your product photos. The first
                          image is displayed as the main product image.
                        </p>
                      </div>

                      <span className="admin-images-count">
                        {productImages.length} / 20 IMAGES
                      </span>
                    </div>

                    <div
                      className={`admin-image-dropzone ${isDraggingFiles ? "is-dragging" : ""}`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingFiles(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDraggingFiles(false);
                      }}
                      onDrop={handleImageDrop}
                    >
                      <div className="admin-dropzone-icon">↑</div>
                      <strong>DROP YOUR IMAGES HERE</strong>
                      <span>or choose images from your device</span>

                      <label
                        className="admin-choose-images-btn"
                        htmlFor="product-image-upload"
                      >
                        BROWSE IMAGES
                      </label>

                      <input
                        id="product-image-upload"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={uploadProductImages}
                        disabled={uploadingImages}
                        hidden
                      />

                      <small>JPG, PNG, WEBP · MAX 5 MB EACH · UP TO 20 IMAGES</small>
                    </div>

                    {uploadingImages && (
                      <div className="admin-image-upload-progress">
                        <div className="admin-upload-progress-info">
                          <span>UPLOADING IMAGES...</span>
                          <strong>{uploadProgress}%</strong>
                        </div>
                        <div className="admin-upload-progress-track">
                          <div
                            className="admin-upload-progress-bar"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {productImages.length > 0 && (
                      <>
                        <div className="admin-gallery-toolbar">
                          <span>YOUR PRODUCT IMAGES</span>
                          <small>
                            Drag images to reorder · Click an image to preview
                          </small>
                        </div>

                        <div className="admin-multiple-images-grid">
                          {productImages.map((url, index) => (
                            <div
                              className={`admin-multiple-image-item ${index === 0 ? "is-main-image" : ""} ${draggingImageIndex === index ? "is-image-dragging" : ""}`}
                              key={`${url}-${index}`}
                              draggable={!uploadingImages && !saving}
                              onDragStart={(e) => {
                                setDraggingImageIndex(index);
                                e.dataTransfer.effectAllowed = "move";
                                e.dataTransfer.setData("text/plain", String(index));
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                const fromIndex = Number(
                                  e.dataTransfer.getData("text/plain")
                                );
                                moveProductImage(fromIndex, index);
                              }}
                              onDragEnd={() => setDraggingImageIndex(null)}
                            >
                              <button
                                type="button"
                                className="admin-image-preview-trigger"
                                onClick={() => setPreviewImage(url)}
                                aria-label={`Preview image ${index + 1}`}
                              >
                                <img
                                  src={url}
                                  alt={`Product image ${index + 1}`}
                                />
                              </button>

                              <div className="admin-image-number">
                                {String(index + 1).padStart(2, "0")}
                              </div>

                              {index === 0 ? (
                                <span className="admin-main-image-label">
                                  MAIN IMAGE
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="admin-set-main-image"
                                  onClick={() => setMainProductImage(index)}
                                  disabled={uploadingImages || saving}
                                >
                                  SET AS MAIN
                                </button>
                              )}

                              <button
                                type="button"
                                className="admin-remove-image"
                                onClick={() => removeProductImage(url)}
                                aria-label={`Remove image ${index + 1}`}
                                disabled={uploadingImages || saving}
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="admin-gallery-tip">
                          <strong>PRO TIP</strong>
                          <span>
                            The first image is your main product photo. Move
                            your best product shot to the first position.
                          </span>
                        </div>
                      </>
                    )}

                    {productImages.length === 0 && (
                      <div className="admin-no-product-images">
                        <span>▧</span>
                        <strong>YOUR GALLERY IS EMPTY</strong>
                        <p>Upload product photos to build your gallery.</p>
                      </div>
                    )}
                  </div>

                  <label className="admin-form-full">
                    DESCRIPTION
                    <textarea
                      name="description"
                      rows="3"
                      value={productForm.description}
                      onChange={updateProductForm}
                      placeholder="Describe your product..."
                    />
                  </label>

                  <label>
                    AVAILABLE SIZES
                    <input
                      name="sizes"
                      value={productForm.sizes}
                      onChange={updateProductForm}
                      placeholder="M, L, XL, XXL"
                    />
                  </label>

                  <label>
                    AVAILABLE COLORS
                    <input
                      name="colors"
                      value={productForm.colors}
                      onChange={updateProductForm}
                      placeholder="Black, White, Grey"
                    />
                  </label>
                </div>

                <div className="admin-form-bottom">
                  <label className="admin-active-toggle">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={productForm.is_active}
                      onChange={updateProductForm}
                    />
                    <span></span>
                    <div>
                      <strong>Product is active</strong>
                      <small>Visible to customers in your store</small>
                    </div>
                  </label>

                  <button
                    className="admin-primary-btn admin-save-btn"
                    type="submit"
                    disabled={saving || uploadingImages}
                  >
                    {uploadingImages
                      ? "UPLOADING IMAGES..."
                      : saving
                      ? "SAVING..."
                      : editingProduct
                      ? "SAVE CHANGES →"
                      : "ADD PRODUCT →"}
                  </button>
                </div>
              </form>

              <div className="admin-products-heading">
                <h3>All Products</h3>
                <span>{filteredProducts.length} PRODUCTS</span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="admin-empty">
                  <h3>No products found</h3>
                  <p>Try another search or add a product.</p>
                </div>
              ) : (
                <div className="admin-products-grid">
                  {filteredProducts.map((product) => {
                    const mainImage =
                      product.image_urls?.[0] || product.image_url;

                    return (
                      <article className="admin-product-card" key={product.id}>
                        <div className="admin-product-image">
                          {mainImage ? (
                            <img
                              src={mainImage}
                              alt={product.name}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="admin-no-image">ALTMAX.</div>
                          )}

                          <span className={product.is_active ? "product-status active" : "product-status hidden"}>
                            {product.is_active ? "ACTIVE" : "HIDDEN"}
                          </span>
                        </div>

                        <div className="admin-product-details">
                          <span>{product.category}</span>
                          <h3>{product.name}</h3>
                          <strong>{formatMoney(product.price)}</strong>
                          <p>Stock: {product.stock} units</p>
                          <p>
                            {Array.isArray(product.image_urls)
                              ? product.image_urls.length
                              : product.image_url
                              ? 1
                              : 0}{" "}
                            product images
                          </p>

                         <div className="admin-product-actions">
  <button onClick={() => editProduct(product)}>
    EDIT
  </button>

  <button
    type="button"
    onClick={() => moveProduct(product.id, -1)}
    disabled={
      search.trim() !== "" ||
      products.findIndex((p) => p.id === product.id) === 0
    }
    title="Move Up"
  >
    ↑
  </button>

  <button
    type="button"
    onClick={() => moveProduct(product.id, 1)}
    disabled={
      search.trim() !== "" ||
      products.findIndex((p) => p.id === product.id) === products.length - 1
    }
    title="Move Down"
  >
    ↓
  </button>

  {product.is_active ? (
    <button className="danger" onClick={() => hideProduct(product)}>
      HIDE
    </button>
  ) : (
    <button className="success" onClick={() => showProduct(product)}>
      PUBLISH
    </button>
  )}

  <button
    className="danger"
    onClick={() => deleteProduct(product)}
    disabled={deletingProductId === product.id || deletingProductId !== null}
  >
    {deletingProductId === product.id ? "DELETING..." : "DELETE"}
  </button>
</div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* BUNDLE OFFERS */}

          {section === "offers" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Bundle Offers</h2>
                  <p>Create and manage automatic discounts for multiple items.</p>
                </div>

                <button className="admin-add-btn" onClick={startNewOffer}>
                  + NEW OFFER
                </button>
              </div>

              <form
                id="bundle-offer-form"
                className="admin-product-form"
                onSubmit={saveBundleOffer}
              >
                <div className="admin-form-heading">
                  <div>
                    <span>OFFER EDITOR</span>
                    <h3>{editingOffer ? "Edit Bundle Offer" : "Create Bundle Offer"}</h3>
                  </div>

                  {editingOffer && (
                    <button type="button" onClick={startNewOffer}>
                      CANCEL
                    </button>
                  )}
                </div>

                <div className="admin-form-grid">
                  <label>
                    MINIMUM NUMBER OF ITEMS
                    <input
                      type="number"
                      name="min_items"
                      min="2"
                      step="1"
                      value={offerForm.min_items}
                      onChange={updateOfferForm}
                      required
                    />
                  </label>

                  <label>
                    DISCOUNT PERCENTAGE (%)
                    <input
                      type="number"
                      name="discount_percent"
                      min="0.01"
                      max="100"
                      step="0.01"
                      value={offerForm.discount_percent}
                      onChange={updateOfferForm}
                      required
                    />
                  </label>
                </div>

                <div className="admin-form-bottom">
                  <label className="admin-active-toggle">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={offerForm.is_active}
                      onChange={updateOfferForm}
                    />
                    <span></span>
                    <div>
                      <strong>Offer is active</strong>
                      <small>Active offers can be applied in the store.</small>
                    </div>
                  </label>

                  <button
                    className="admin-primary-btn admin-save-btn"
                    type="submit"
                    disabled={offersSaving}
                  >
                    {offersSaving ? "SAVING..." : editingOffer ? "SAVE CHANGES →" : "CREATE OFFER →"}
                  </button>
                </div>
              </form>

              <div className="admin-products-heading">
                <h3>All Bundle Offers</h3>
                <span>{filteredOffers.length} OFFERS</span>
              </div>

              {offersLoading ? (
                <div className="admin-empty">
                  <h3>Loading offers...</h3>
                </div>
              ) : filteredOffers.length === 0 ? (
                <div className="admin-empty">
                  <h3>No offers found</h3>
                  <p>Create a new bundle offer to get started.</p>
                </div>
              ) : (
                <div className="admin-products-grid">
                  {filteredOffers.map((offer) => (
                    <article className="admin-product-card" key={offer.id}>
                      <div className="admin-product-details" style={{ padding: "25px" }}>
                        <span>BUNDLE OFFER</span>
                        <h3 style={{ fontSize: "42px", margin: "12px 0" }}>
                          {Number(offer.discount_percent)}% OFF
                        </h3>
                        <strong>Buy {offer.min_items} or more items</strong>

                        <p style={{ marginTop: "12px" }}>
                          Status: <strong>{offer.is_active ? "ACTIVE" : "INACTIVE"}</strong>
                        </p>

                        <div className="admin-product-actions" style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "20px" }}>
                          <button type="button" onClick={() => editOffer(offer)}>EDIT</button>

                          <button
                            type="button"
                            className={offer.is_active ? "danger" : "success"}
                            onClick={() => toggleBundleOffer(offer)}
                          >
                            {offer.is_active ? "DISABLE" : "ACTIVATE"}
                          </button>

                          <button
                            type="button"
                            className="danger"
                            onClick={() => deleteBundleOffer(offer)}
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              <div style={{ marginTop: "25px", padding: "20px", background: "#f4f4f4", borderRadius: "8px", color: "#333" }}>
                <strong>How bundle offers work</strong>
                <p style={{ marginTop: "8px", lineHeight: 1.7 }}>
                  The store should apply the highest active offer whose minimum item quantity is reached. Item quantities are counted across the entire cart.
                </p>
              </div>
            </div>
          )}

          {/* COUPONS */}

          {section === "coupons" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Promo Coupons</h2>
                  <p>Create and manage discount codes for your customers.</p>
                </div>

                <button className="admin-add-btn" onClick={startNewCoupon}>
                  + NEW COUPON
                </button>
              </div>

              <form
                id="coupon-form"
                className="admin-product-form"
                onSubmit={saveCoupon}
              >
                <div className="admin-form-heading">
                  <div>
                    <span>COUPON EDITOR</span>
                    <h3>{editingCoupon ? "Edit Coupon" : "Create New Coupon"}</h3>
                  </div>

                  {editingCoupon && (
                    <button type="button" onClick={startNewCoupon}>
                      CANCEL
                    </button>
                  )}
                </div>

                <div className="admin-form-grid">
                  <label>
                    COUPON CODE
                    <input
                      type="text"
                      name="code"
                      value={couponForm.code}
                      onChange={updateCouponForm}
                      placeholder="e.g. ALTMAX20"
                      maxLength="50"
                      required
                    />
                  </label>

                  <label>
                    DISCOUNT PERCENTAGE (%)
                    <input
                      type="number"
                      name="discount_percent"
                      min="0.01"
                      max="100"
                      step="0.01"
                      value={couponForm.discount_percent}
                      onChange={updateCouponForm}
                      required
                    />
                  </label>

                  <label>
                    MAXIMUM USES
                    <input
                      type="number"
                      name="max_uses"
                      min="1"
                      step="1"
                      value={couponForm.max_uses}
                      onChange={updateCouponForm}
                      placeholder="Unlimited"
                    />
                    <small>Leave empty for unlimited uses.</small>
                  </label>

                  <label>
                    EXPIRATION DATE
                    <input
                      type="datetime-local"
                      name="expires_at"
                      value={couponForm.expires_at}
                      onChange={updateCouponForm}
                    />
                    <small>Leave empty if the coupon does not expire.</small>
                  </label>
                </div>

                <div className="admin-form-bottom">
                  <label className="admin-active-toggle">
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={couponForm.is_active}
                      onChange={updateCouponForm}
                    />
                    <span></span>
                    <div>
                      <strong>Coupon is active</strong>
                      <small>Active coupons can be used by customers.</small>
                    </div>
                  </label>

                  <button
                    className="admin-primary-btn admin-save-btn"
                    type="submit"
                    disabled={couponsSaving}
                  >
                    {couponsSaving ? "SAVING..." : editingCoupon ? "SAVE CHANGES →" : "CREATE COUPON →"}
                  </button>
                </div>
              </form>

              <div className="admin-products-heading">
                <h3>All Coupons</h3>
                <span>{filteredCoupons.length} COUPONS</span>
              </div>

              {couponsLoading ? (
                <div className="admin-empty">
                  <h3>Loading coupons...</h3>
                </div>
              ) : filteredCoupons.length === 0 ? (
                <div className="admin-empty">
                  <h3>No coupons found</h3>
                  <p>Create your first promo code to get started.</p>
                </div>
              ) : (
                <div className="admin-products-grid">
                  {filteredCoupons.map((coupon) => {
                    const expired =
                      coupon.expires_at &&
                      new Date(coupon.expires_at).getTime() <= Date.now();

                    const usageLimitReached =
                      coupon.max_uses !== null &&
                      coupon.max_uses !== undefined &&
                      Number(coupon.used_count) >= Number(coupon.max_uses);

                    return (
                      <article className="admin-product-card" key={coupon.id}>
                        <div className="admin-product-details" style={{ padding: "25px" }}>
                          <span>PROMO CODE</span>

                          <h3 style={{ fontSize: "32px", margin: "12px 0", letterSpacing: "2px", overflowWrap: "anywhere" }}>
                            {coupon.code}
                          </h3>

                          <strong style={{ fontSize: "25px", display: "block", marginBottom: "15px" }}>
                            {Number(coupon.discount_percent)}% OFF
                          </strong>

                          <p>Uses: {coupon.used_count || 0} / {coupon.max_uses ?? "Unlimited"}</p>

                          <p style={{ marginTop: "8px" }}>
                            Expires: {coupon.expires_at ? formatDate(coupon.expires_at) : "Never"}
                          </p>

                          <p style={{ marginTop: "12px" }}>
                            Status:{" "}
                            <strong>
                              {!coupon.is_active
                                ? "INACTIVE"
                                : expired
                                ? "EXPIRED"
                                : usageLimitReached
                                ? "LIMIT REACHED"
                                : "ACTIVE"}
                            </strong>
                          </p>

                          <div className="admin-product-actions" style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "20px" }}>
                            <button type="button" onClick={() => editCoupon(coupon)}>
                              EDIT
                            </button>

                            <button
                              type="button"
                              className={coupon.is_active ? "danger" : "success"}
                              onClick={() => toggleCoupon(coupon)}
                            >
                              {coupon.is_active ? "DISABLE" : "ACTIVATE"}
                            </button>

                            <button
                              type="button"
                              className="danger"
                              onClick={() => deleteCoupon(coupon)}
                            >
                              DELETE
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <div style={{ marginTop: "25px", padding: "20px", background: "#f4f4f4", borderRadius: "8px", color: "#333" }}>
                <strong>How promo coupons work</strong>
                <p style={{ marginTop: "8px", lineHeight: 1.7 }}>
                  Customers can enter a coupon code during checkout. The coupon discount is calculated after the bundle offer discount. Each coupon is validated again by the server before the order is created.
                </p>
              </div>
            </div>
          )}

          {/* CATEGORIES */}

          {section === "categories" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Category Management</h2>
                  <p>Add and manage the categories shown in product management.</p>
                </div>
                <div style={{ padding: "12px 18px", border: "1px solid #333", borderRadius: "8px" }}>
                  <strong style={{ fontSize: "22px" }}>{categories.length}</strong>
                  <span style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "#999" }}>TOTAL CATEGORIES</span>
                </div>
              </div>

              <form onSubmit={saveCategory} style={{ background: "#171717", border: "1px solid #333", borderRadius: "10px", padding: "22px", marginBottom: "24px" }}>
                <h3 style={{ marginBottom: "18px" }}>{editingCategoryId ? "Edit Category" : "Add New Category"}</h3>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "14px" }}>
                  <label style={{ display: "grid", gap: "7px" }}>NAME (ENGLISH)
                    <input value={categoryForm.name_en} onChange={(e) => setCategoryForm((v) => ({ ...v, name_en: e.target.value }))} placeholder="e.g. HOODIES" required />
                  </label>
                  <label style={{ display: "grid", gap: "7px" }}>NAME (ARABIC)
                    <input value={categoryForm.name_ar} onChange={(e) => setCategoryForm((v) => ({ ...v, name_ar: e.target.value }))} placeholder="مثال: هوديز" dir="rtl" required />
                  </label>
                  <label style={{ display: "grid", gap: "7px" }}>SORT ORDER
                    <input type="number" value={categoryForm.sort_order} onChange={(e) => setCategoryForm((v) => ({ ...v, sort_order: e.target.value }))} />
                  </label>
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "9px", marginTop: "16px" }}>
                  <input type="checkbox" checked={categoryForm.is_active} onChange={(e) => setCategoryForm((v) => ({ ...v, is_active: e.target.checked }))} style={{ width: "auto" }} />
                  Category is active
                </label>
                <div style={{ display: "flex", gap: "10px", marginTop: "18px", flexWrap: "wrap" }}>
                  <button type="submit" className="success" disabled={categorySaving}>{categorySaving ? "SAVING..." : editingCategoryId ? "SAVE CHANGES" : "ADD CATEGORY"}</button>
                  {editingCategoryId && <button type="button" onClick={resetCategoryForm}>CANCEL</button>}
                </div>
              </form>

              {categoriesLoading ? <div className="admin-empty">Loading categories...</div> : categories.length === 0 ? (
                <div className="admin-empty"><h3>No categories yet</h3><p>Add your first category above.</p></div>
              ) : (
                <div style={{ display: "grid", gap: "12px" }}>
                  {categories.map((category) => (
                    <article key={category.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap", padding: "18px 20px", background: "#171717", border: "1px solid #333", borderRadius: "9px" }}>
                      <div>
                        <strong>{category.name_en}</strong>
                        <div dir="rtl" style={{ color: "#aaa", marginTop: "5px" }}>{category.name_ar}</div>
                        <small style={{ color: "#777" }}>KEY: {category.category_key} · ORDER: {category.sort_order}</small>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "9px", flexWrap: "wrap" }}>
                        <span style={{ color: category.is_active ? "#39c879" : "#e6a23c", fontSize: "11px", fontWeight: 800 }}>{category.is_active ? "ACTIVE" : "DISABLED"}</span>
                        <button type="button" onClick={() => editCategory(category)}>EDIT</button>
                        <button type="button" className={category.is_active ? "danger" : "success"} onClick={() => toggleCategory(category)}>{category.is_active ? "DISABLE" : "ACTIVATE"}</button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              <div style={{ marginTop: "22px", padding: "16px 20px", background: "#171717", border: "1px solid #333", borderRadius: "8px", color: "#aaa", lineHeight: 1.7 }}>
                Category keys stay unchanged when you edit display names, so existing products remain linked to their original category.
              </div>
            </div>
          )}

          {/* FLASH SALE */}

          {section === "flash-sale" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Flash Sale Management</h2>
                  <p>Set a special price and expiration time for individual products.</p>
                </div>
                <div style={{ padding: "12px 18px", border: "1px solid #333", borderRadius: "8px" }}>
                  <strong style={{ fontSize: "22px" }}>{activeFlashSaleCount}</strong>
                  <span style={{ display: "block", fontSize: "10px", letterSpacing: "1px", color: "#999" }}>ACTIVE SALES</span>
                </div>
              </div>

              <div style={{ marginBottom: "22px", padding: "16px 20px", background: "#171717", border: "1px solid #333", borderRadius: "8px" }}>
                <strong>How Flash Sale works</strong>
                <p style={{ marginTop: "7px", color: "#aaa", lineHeight: 1.7 }}>
                  The sale price is available until its expiration time. After it expires, the original product price applies automatically. You can update or remove a sale at any time.
                </p>
              </div>

              {filteredFlashSaleProducts.length === 0 ? (
                <div className="admin-empty">
                  <h3>No products found</h3>
                  <p>Try another search term.</p>
                </div>
              ) : (
                <div className="admin-products-grid">
                  {filteredFlashSaleProducts.map((product) => {
                    const draft = getFlashSaleDraft(product);
                    const hasSale = Number(product.sale_price) > 0 && product.sale_end_at;
                    const isActiveSale =
                      hasSale && new Date(product.sale_end_at).getTime() > Date.now();
                    const isExpiredSale =
                      hasSale && new Date(product.sale_end_at).getTime() <= Date.now();
                    const discountPercent = hasSale && Number(product.price) > 0
                      ? Math.round((1 - Number(product.sale_price) / Number(product.price)) * 100)
                      : 0;

                    return (
                      <article className="admin-product-card" key={product.id}>
                        <div style={{ position: "relative", width: "100%", minHeight: "180px", background: "#171717", overflow: "hidden" }}>
                          {(product.image_urls?.[0] || product.image_url) ? (
                            <img
                              src={product.image_urls?.[0] || product.image_url}
                              alt={product.name}
                              style={{ display: "block", width: "100%", height: "220px", objectFit: "cover" }}
                            />
                          ) : (
                            <div style={{ minHeight: "180px", display: "grid", placeItems: "center", background: "#171717", color: "#777" }}>
                              NO IMAGE
                            </div>
                          )}
                          {isActiveSale && (
                            <span style={{ position: "absolute", top: "12px", left: "12px", padding: "6px 9px", background: "#d71920", color: "#fff", fontSize: "10px", fontWeight: 800, letterSpacing: "1px" }}>
                              FLASH SALE
                            </span>
                          )}
                        </div>

                        <div className="admin-product-details" style={{ padding: "20px" }}>
                          <span>PRODUCT #{product.id}</span>
                          <h3 style={{ margin: "8px 0 12px" }}>{product.name}</h3>

                          <p style={{ marginBottom: "8px" }}>
                            Original price: <strong>{formatMoney(product.price)}</strong>
                          </p>

                          <p style={{ marginBottom: "14px" }}>
                            Status:{" "}
                            <strong style={{ color: isActiveSale ? "#39c879" : isExpiredSale ? "#e6a23c" : "#aaa" }}>
                              {isActiveSale ? "ACTIVE" : isExpiredSale ? "EXPIRED" : "NOT RUNNING"}
                            </strong>
                            {isActiveSale && <span style={{ marginLeft: "8px", color: "#39c879" }}>{discountPercent}% OFF</span>}
                          </p>

                          {hasSale && (
                            <p style={{ marginBottom: "14px", fontSize: "12px", color: "#999" }}>
                              Current sale: {formatMoney(product.sale_price)} · Ends: {formatDate(product.sale_end_at)}
                            </p>
                          )}

                          <label style={{ display: "block", marginBottom: "7px", fontSize: "10px", letterSpacing: "1px" }}>
                            FLASH SALE PRICE (EGP)
                          </label>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={draft.sale_price}
                            onChange={(e) => updateFlashSaleDraft(product.id, "sale_price", e.target.value)}
                            placeholder="Enter sale price"
                            style={{ width: "100%", marginBottom: "14px" }}
                          />

                          <label style={{ display: "block", marginBottom: "7px", fontSize: "10px", letterSpacing: "1px" }}>
                            SALE END DATE & TIME
                          </label>
                          <input
                            type="datetime-local"
                            value={draft.sale_end_at}
                            onChange={(e) => updateFlashSaleDraft(product.id, "sale_end_at", e.target.value)}
                            style={{ width: "100%", marginBottom: "16px" }}
                          />

                          <div className="admin-product-actions" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            <button
                              type="button"
                              className="success"
                              disabled={flashSaleSavingId === product.id}
                              onClick={() => saveFlashSale(product)}
                            >
                              {flashSaleSavingId === product.id ? "SAVING..." : hasSale ? "UPDATE SALE" : "START SALE"}
                            </button>

                            {hasSale && (
                              <button
                                type="button"
                                className="danger"
                                disabled={flashSaleSavingId === product.id}
                                onClick={() => removeFlashSale(product)}
                              >
                                REMOVE SALE
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
         {/* SALES CAMPAIGNS */}

{section === "campaigns" && (
  <div className="admin-section campaigns-page">

    {/* HEADER */}

    <div className="campaigns-header">
      <div className="campaigns-header-content">
        <span className="campaigns-eyebrow">ALTMAX CLUB / MARKETING</span>
        <h2>Sales Campaigns</h2>
        <p>
          Create exclusive offers, manage discounts and boost your store sales.
        </p>
      </div>

      <div className="campaigns-header-stats">
        <div className="campaigns-stat">
          <span className="campaigns-stat-number">
            {campaigns.length}
          </span>
          <span className="campaigns-stat-label">TOTAL CAMPAIGNS</span>
        </div>

        <div className="campaigns-stat">
          <span className="campaigns-stat-number">
            {campaigns.filter((campaign) => campaign.is_active).length}
          </span>
          <span className="campaigns-stat-label">ACTIVE CAMPAIGNS</span>
        </div>
      </div>
    </div>

    {/* CAMPAIGN FORM */}

    <div className="campaign-form-panel">

      <div className="campaign-panel-heading">
        <div>
          <span className="campaigns-eyebrow">
            CAMPAIGN CONFIGURATION
          </span>

          <h3>
            {editingCampaign ? "Edit Campaign" : "Create New Campaign"}
          </h3>

          <p>
            Configure your promotion details and choose who can benefit from it.
          </p>
        </div>

        <div className="campaign-form-icon">
          {editingCampaign ? "✎" : "+"}
        </div>
      </div>

      <form onSubmit={saveCampaign}>

        {/* BASIC INFORMATION */}

        <div className="campaign-form-section">
          <h4>01 / Basic Information</h4>

          <div className="campaign-form-grid">

            <div className="campaign-field">
              <label>CAMPAIGN NAME</label>
              <input
                type="text"
                value={campaignForm.name}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    name: e.target.value,
                  })
                }
                placeholder="Example: Winter Sale"
                required
              />
            </div>

           <div className="campaign-field">
  <label>CAMPAIGN BANNER IMAGE</label>

  <label className="campaign-upload-button">
    <input
      type="file"
      accept="image/*"
      hidden
      disabled={campaignBannerUploading}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) uploadCampaignBanner(file);
        e.target.value = "";
      }}
    />

    <span className="campaign-upload-icon">↑</span>

    <span>
      {campaignBannerUploading
        ? "UPLOADING IMAGE..."
        : "CHOOSE IMAGE FROM YOUR PHONE"}
    </span>
  </label>

  {campaignForm.banner_url && (
    <div className="campaign-upload-preview">
      <img
        src={campaignForm.banner_url}
        alt="Campaign banner"
      />

      <button
        type="button"
        onClick={() =>
          setCampaignForm({
            ...campaignForm,
            banner_url: "",
          })
        }
      >
        REMOVE IMAGE ×
      </button>
    </div>
  )}
</div>
          </div>

          {campaignForm.banner_url && (
            <div className="campaign-banner-preview">
              <img
                src={campaignForm.banner_url}
                alt="Campaign banner preview"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
              <span>BANNER PREVIEW</span>
            </div>
          )}

          <div className="campaign-field campaign-description-field">
            <label>CAMPAIGN DESCRIPTION</label>
            <textarea
              value={campaignForm.description}
              onChange={(e) =>
                setCampaignForm({
                  ...campaignForm,
                  description: e.target.value,
                })
              }
              placeholder="Describe your campaign..."
              rows="4"
            />
          </div>
        </div>

        {/* DISCOUNT SETTINGS */}

        <div className="campaign-form-section">
          <h4>02 / Discount Settings</h4>

          <div className="campaign-form-grid">

            <div className="campaign-field">
              <label>DISCOUNT TYPE</label>

              <select
                value={campaignForm.discount_type}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    discount_type: e.target.value,
                  })
                }
              >
                <option value="percentage">
                  Percentage Discount (%)
                </option>

                <option value="fixed">
                  Fixed Discount (EGP)
                </option>

                <option value="free_shipping">
                  Free Shipping
                </option>
              </select>
            </div>

            {campaignForm.discount_type !== "free_shipping" && (
              <div className="campaign-field">
                <label>
                  DISCOUNT VALUE
                  {campaignForm.discount_type === "percentage"
                    ? " (%)"
                    : " (EGP)"}
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  max={
                    campaignForm.discount_type === "percentage"
                      ? "100"
                      : undefined
                  }
                  value={campaignForm.discount_value}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      discount_value: e.target.value,
                    })
                  }
                  required
                />
              </div>
            )}

          </div>

          <div className="campaign-discount-preview">
            <span>SELECTED OFFER</span>

            <strong>
              {campaignForm.discount_type === "percentage"
                ? `${campaignForm.discount_value || 0}% OFF`
                : campaignForm.discount_type === "fixed"
                  ? `${formatMoney(campaignForm.discount_value || 0)} OFF`
                  : "FREE SHIPPING"}
            </strong>
          </div>
        </div>

        {/* TARGET SETTINGS */}

        <div className="campaign-form-section">
          <h4>03 / Target Audience</h4>

          <div className="campaign-form-grid">

            <div className="campaign-field">
              <label>APPLY CAMPAIGN TO</label>

              <select
                value={campaignForm.target_type}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    target_type: e.target.value,
                    target_value: "",
                  })
                }
              >
                <option value="all">All Products</option>
                <option value="category">Specific Category</option>
                <option value="product">Specific Product</option>
              </select>
            </div>

            {campaignForm.target_type !== "all" && (
              <div className="campaign-field">
                <label>
                  {campaignForm.target_type === "category"
                    ? "CATEGORY NAME"
                    : "PRODUCT ID"}
                </label>

                <input
                  type="text"
                  value={campaignForm.target_value}
                  onChange={(e) =>
                    setCampaignForm({
                      ...campaignForm,
                      target_value: e.target.value,
                    })
                  }
                  placeholder={
                    campaignForm.target_type === "category"
                      ? "Example: HOODIES"
                      : "Enter product ID"
                  }
                  required
                />
              </div>
            )}

          </div>
        </div>

        {/* SCHEDULE */}

        <div className="campaign-form-section">
          <h4>04 / Campaign Schedule</h4>

          <div className="campaign-form-grid">

            <div className="campaign-field">
              <label>START DATE & TIME</label>

              <input
                type="datetime-local"
                value={campaignForm.start_at}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    start_at: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="campaign-field">
              <label>END DATE & TIME</label>

              <input
                type="datetime-local"
                value={campaignForm.end_at}
                onChange={(e) =>
                  setCampaignForm({
                    ...campaignForm,
                    end_at: e.target.value,
                  })
                }
                required
              />
            </div>

          </div>
        </div>

        {/* STATUS */}

        <div className="campaign-status-control">
          <div>
            <strong>Campaign Status</strong>
            <p>
              Enable this campaign when you are ready to make it active.
            </p>
          </div>

          <label className="campaign-switch">
            <input
              type="checkbox"
              checked={campaignForm.is_active}
              onChange={(e) =>
                setCampaignForm({
                  ...campaignForm,
                  is_active: e.target.checked,
                })
              }
            />

            <span className="campaign-switch-slider"></span>
          </label>
        </div>

        {/* ACTIONS */}

        <div className="campaign-form-actions">

          <button
            type="submit"
            className="campaign-save-button"
            disabled={campaignsSaving}
          >
            {campaignsSaving
              ? "SAVING..."
              : editingCampaign
                ? "UPDATE CAMPAIGN"
                : "CREATE CAMPAIGN"}

            {!campaignsSaving && <span> →</span>}
          </button>

          {editingCampaign && (
            <button
              type="button"
              className="campaign-cancel-button"
              onClick={startNewCampaign}
            >
              CANCEL EDIT
            </button>
          )}

        </div>

      </form>
    </div>

    {/* CAMPAIGNS LIST */}

    <div className="campaigns-list-heading">
      <div>
        <span className="campaigns-eyebrow">PROMOTION OVERVIEW</span>
        <h3>All Campaigns</h3>
        <p>Manage and monitor all your store promotions.</p>
      </div>

      <span className="campaigns-count">
        {campaigns.length} CAMPAIGNS
      </span>
    </div>

    {campaignsLoading ? (

      <div className="campaigns-empty-state">
        <div className="campaigns-loader"></div>
        <p>Loading campaigns...</p>
      </div>

    ) : campaigns.length === 0 ? (

      <div className="campaigns-empty-state">
        <span className="campaigns-empty-icon">%</span>
        <h3>No Campaigns Yet</h3>
        <p>Create your first campaign to start promoting your products.</p>
      </div>

    ) : (

      <div className="campaigns-grid">

        {campaigns.map((campaign) => (

          <article className="campaign-card" key={campaign.id}>

            {/* BANNER */}

            <div className="campaign-card-banner">

              {campaign.banner_url ? (
                <img
                  src={campaign.banner_url}
                  alt={campaign.name}
                />
              ) : (
                <div className="campaign-no-banner">
                  <span>ALTMAX</span>
                  <small>CAMPAIGN</small>
                </div>
              )}

              <span
                className={`campaign-status-badge ${
                  campaign.is_active ? "is-active" : "is-inactive"
                }`}
              >
                <span></span>
                {campaign.is_active ? "ACTIVE" : "INACTIVE"}
              </span>

            </div>

            {/* DETAILS */}

            <div className="campaign-card-content">

              <div className="campaign-card-id">
                CAMPAIGN #{campaign.id}
              </div>

              <h3>{campaign.name}</h3>

              <p className="campaign-card-description">
                {campaign.description || "No description available."}
              </p>

              {/* DISCOUNT */}

              <div className="campaign-card-discount">
                <span>CAMPAIGN OFFER</span>

                <strong>
                  {campaign.discount_type === "percentage"
                    ? `${campaign.discount_value}% OFF`
                    : campaign.discount_type === "fixed"
                      ? `${formatMoney(campaign.discount_value)} OFF`
                      : "FREE SHIPPING"}
                </strong>
              </div>

              {/* TARGET */}

              <div className="campaign-card-info">
                <span>TARGET</span>

                <strong>
                  {campaign.target_type.toUpperCase()}
                  {campaign.target_value
                    ? ` / ${campaign.target_value}`
                    : ""}
                </strong>
              </div>

              {/* DATES */}

              <div className="campaign-card-dates">

                <div>
                  <span>STARTS</span>
                  <strong>{formatDate(campaign.start_at)}</strong>
                </div>

                <div>
                  <span>ENDS</span>
                  <strong>{formatDate(campaign.end_at)}</strong>
                </div>

              </div>

              {/* ACTIONS */}

              <div className="campaign-card-actions">

                <button
                  type="button"
                  className="campaign-edit-button"
                  onClick={() => editCampaign(campaign)}
                >
                  EDIT
                </button>

                <button
                  type="button"
                  className="campaign-toggle-button"
                  onClick={() => toggleCampaign(campaign)}
                >
                  {campaign.is_active ? "DEACTIVATE" : "ACTIVATE"}
                </button>

                <button
                  type="button"
                  className="campaign-delete-button"
                  onClick={() => deleteCampaign(campaign)}
                >
                  DELETE
                </button>

              </div>

            </div>

          </article>

        ))}

      </div>

    )}

  </div>
)}
{/* SHIPPING ZONES */}

          {section === "shipping" && (
            <div className="admin-section">
              <div className="admin-section-heading">
                <div>
                  <h2>Shipping Zones</h2>
                  <p>Manage governorates, areas and shipping fees.</p>
                </div>

                <button
                  type="button"
                  onClick={startNewShippingZone}
                >
                  + ADD SHIPPING ZONE
                </button>
              </div>

              {/* SHIPPING FORM */}

              <form
                className="admin-product-form"
                onSubmit={saveShippingZone}
              >
                <h3>
                  {editingShippingZone
                    ? "EDIT SHIPPING ZONE"
                    : "ADD NEW SHIPPING ZONE"}
                </h3>

                <div className="admin-form-grid">
                  <div>
                    <label>Governorate</label>
                    <input
                      type="text"
                      value={shippingForm.governorate}
                      onChange={(e) =>
                        setShippingForm({
                          ...shippingForm,
                          governorate: e.target.value,
                        })
                      }
                      placeholder="e.g. Cairo"
                      required
                    />
                  </div>

                  <div>
                    <label>Area</label>
                    <input
                      type="text"
                      value={shippingForm.area}
                      onChange={(e) =>
                        setShippingForm({
                          ...shippingForm,
                          area: e.target.value,
                        })
                      }
                      placeholder="e.g. Nasr City"
                      required
                    />
                  </div>

                  <div>
                    <label>Shipping Fee (EGP)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={shippingForm.shipping_fee}
                      onChange={(e) =>
                        setShippingForm({
                          ...shippingForm,
                          shipping_fee: e.target.value,
                        })
                      }
                      placeholder="0"
                      required
                    />
                  </div>
                </div>

                <label className="admin-checkbox-label">
                  <input
                    type="checkbox"
                    checked={shippingForm.is_active}
                    onChange={(e) =>
                      setShippingForm({
                        ...shippingForm,
                        is_active: e.target.checked,
                      })
                    }
                  />
                  Active
                </label>

                <div className="admin-form-bottom">
                  <button
                    type="submit"
                    disabled={shippingSaving}
                  >
                    {shippingSaving
                      ? "SAVING..."
                      : editingShippingZone
                      ? "UPDATE ZONE"
                      : "ADD ZONE"}
                  </button>

                  {editingShippingZone && (
                    <button
                      type="button"
                      onClick={startNewShippingZone}
                    >
                      CANCEL
                    </button>
                  )}
                </div>
              </form>

              {/* SHIPPING ZONES LIST */}

              <div
                className="admin-section-heading"
                style={{ marginTop: "35px" }}
              >
                <div>
                  <h2>ALL SHIPPING ZONES</h2>
                  <p>
                    {shippingZones.length} zones configured.
                  </p>
                </div>
              </div>

              {shippingLoading ? (
                <div className="admin-empty">
                  Loading shipping zones...
                </div>
              ) : shippingZones.length === 0 ? (
                <div className="admin-empty">
                  No shipping zones added yet.
                </div>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Governorate</th>
                        <th>Area</th>
                        <th>Shipping Fee</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {shippingZones.map((zone) => (
                        <tr key={zone.id}>
                          <td>{zone.governorate}</td>
                          <td>{zone.area}</td>
                          <td>
                            {Number(zone.shipping_fee).toFixed(2)} EGP
                          </td>
                          <td>
                            <span>
                              {zone.is_active ? "ACTIVE" : "INACTIVE"}
                            </span>
                          </td>
                          <td>
                            <div className="admin-product-actions">
                              <button
                                type="button"
                                onClick={() =>
                                  editShippingZone(zone)
                                }
                              >
                                EDIT
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  toggleShippingZone(zone)
                                }
                              >
                                {zone.is_active
                                  ? "DISABLE"
                                  : "ACTIVATE"}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  deleteShippingZone(zone)
                                }
                              >
                                DELETE
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          {/* PAYMENT METHODS */}

{section === "payments" && (
  <div className="admin-section">
    <div className="admin-section-heading">
      <div>
        <h2>Payment Methods</h2>
        <p>Manage the payment options available to customers.</p>
      </div>

      <button type="button" onClick={startNewPaymentMethod}>
        + ADD PAYMENT METHOD
      </button>
    </div>

    <form className="admin-product-form" onSubmit={savePaymentMethod}>
      <h3>
        {editingPaymentMethod
          ? "EDIT PAYMENT METHOD"
          : "ADD NEW PAYMENT METHOD"}
      </h3>

      <div className="admin-form-grid">
        <div>
          <label>Payment Code</label>
          <input
            type="text"
            value={paymentForm.code}
            onChange={(e) =>
              setPaymentForm({ ...paymentForm, code: e.target.value })
            }
            placeholder="e.g. instapay"
            disabled={!!editingPaymentMethod}
            required
          />
        </div>

        <div>
          <label>Name (English)</label>
          <input
            type="text"
            value={paymentForm.name_en}
            onChange={(e) =>
              setPaymentForm({ ...paymentForm, name_en: e.target.value })
            }
            placeholder="e.g. InstaPay"
            required
          />
        </div>

        <div>
          <label>Name (Arabic)</label>
          <input
            type="text"
            value={paymentForm.name_ar}
            onChange={(e) =>
              setPaymentForm({ ...paymentForm, name_ar: e.target.value })
            }
            placeholder="مثال: إنستاباي"
            required
          />
        </div>

        <div>
          <label>Sort Order</label>
          <input
            type="number"
            value={paymentForm.sort_order}
            onChange={(e) =>
              setPaymentForm({ ...paymentForm, sort_order: e.target.value })
            }
          />
        </div>
      </div>

      <div className="admin-form-grid">
        <div>
          <label>Payment Details (English)</label>
          <textarea
            value={paymentForm.details_en}
            onChange={(e) =>
              setPaymentForm({ ...paymentForm, details_en: e.target.value })
            }
            placeholder="Enter payment instructions..."
          />
        </div>

        <div>
          <label>Payment Details (Arabic)</label>
          <textarea
            value={paymentForm.details_ar}
            onChange={(e) =>
              setPaymentForm({ ...paymentForm, details_ar: e.target.value })
            }
            placeholder="أدخل تعليمات الدفع..."
          />
        </div>
      </div>

      <label className="admin-checkbox-label">
        <input
          type="checkbox"
          checked={paymentForm.is_active}
          onChange={(e) =>
            setPaymentForm({ ...paymentForm, is_active: e.target.checked })
          }
        />
        Active
      </label>

      <label className="admin-checkbox-label">
        <input
          type="checkbox"
          checked={paymentForm.requires_proof}
          onChange={(e) =>
            setPaymentForm({
              ...paymentForm,
              requires_proof: e.target.checked,
            })
          }
        />
        Require Payment Proof
      </label>

      <div className="admin-form-bottom">
        <button type="submit" disabled={paymentMethodsSaving}>
          {paymentMethodsSaving
            ? "SAVING..."
            : editingPaymentMethod
            ? "UPDATE METHOD"
            : "ADD METHOD"}
        </button>

        {editingPaymentMethod && (
          <button type="button" onClick={startNewPaymentMethod}>
            CANCEL
          </button>
        )}
      </div>
    </form>

    <div
      className="admin-section-heading"
      style={{ marginTop: "35px" }}
    >
      <div>
        <h2>ALL PAYMENT METHODS</h2>
        <p>{paymentMethods.length} methods configured.</p>
      </div>
    </div>

    {paymentMethodsLoading ? (
      <div className="admin-empty">Loading payment methods...</div>
    ) : paymentMethods.length === 0 ? (
      <div className="admin-empty">No payment methods added yet.</div>
    ) : (
      <div className="admin-table-wrapper">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Details</th>
              <th>Proof Required</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {paymentMethods.map((method) => (
              <tr key={method.id}>
                <td>{method.code}</td>
                <td>
                  {method.name_en}
                  <br />
                  {method.name_ar}
                </td>
                <td>
                  {method.details_en || method.details_ar || "-"}
                </td>
                <td>{method.requires_proof ? "YES" : "NO"}</td>
                <td>{method.is_active ? "ACTIVE" : "INACTIVE"}</td>
                <td>
                  <div className="admin-product-actions">
                    <button
                      type="button"
                      onClick={() => editPaymentMethod(method)}
                    >
                      EDIT
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePaymentMethod(method)}
                    >
                      {method.is_active ? "DISABLE" : "ACTIVATE"}
                    </button>

                    <button
                      type="button"
                      onClick={() => deletePaymentMethod(method)}
                    >
                      DELETE
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
)}
          <footer className="admin-footer">
            <span>ALTMAX CLUB</span>
            <span>WEAR THE DIFFERENCE.</span>
          </footer>
        </div>
      </main>

      {/* IMAGE PREVIEW MODAL */}

      {previewImage && (
        <div
          className="admin-image-preview-modal"
          onClick={() => setPreviewImage(null)}
          role="presentation"
        >
          <button
            type="button"
            className="admin-image-preview-close"
            onClick={() => setPreviewImage(null)}
            aria-label="Close image preview"
          >
            ×
          </button>

          <img
            src={previewImage}
            alt="Product image preview"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {orderImagePreview && (
        <div
          role="presentation"
          onClick={() => setOrderImagePreview(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10050,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "rgba(0, 0, 0, 0.92)",
            backdropFilter: "blur(8px)",
          }}
        >
          <button
            type="button"
            onClick={() => setOrderImagePreview(null)}
            aria-label="Close image preview"
            style={{
              position: "absolute",
              top: "20px",
              right: "24px",
              width: "44px",
              height: "44px",
              border: "1px solid #555",
              borderRadius: "50%",
              background: "#111",
              color: "#fff",
              fontSize: "28px",
              cursor: "pointer",
            }}
          >
            ×
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "min(900px, 95vw)",
              maxHeight: "90vh",
              textAlign: "center",
            }}
          >
            <img
              src={orderImagePreview.url}
              alt={orderImagePreview.title}
              style={{
                display: "block",
                maxWidth: "100%",
                maxHeight: "82vh",
                objectFit: "contain",
                borderRadius: "10px",
                margin: "0 auto",
              }}
            />
            <p style={{ color: "#fff", marginTop: "12px", fontWeight: 700 }}>
              {orderImagePreview.title}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default Admin;