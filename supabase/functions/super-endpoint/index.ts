// @ts-ignore Deno resolves this remote module at runtime.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: any;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PAYMENT_PROOF_BUCKET = "payment-proofs";
const MAX_PAYMENT_PROOF_SIZE = 7 * 1024 * 1024;

const ALLOWED_PROOF_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function response(data: object, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[char];
  });
}

// ==================================
// TURNSTILE VERIFICATION
// ==================================

async function verifyTurnstile(token: unknown): Promise<boolean> {
  if (!token || typeof token !== "string") {
    return false;
  }

  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");

  if (!secret) {
    throw new Error("Turnstile secret is missing");
  }

  const verification = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        secret,
        response: token,
      }),
    }
  );

  if (!verification.ok) {
    return false;
  }

  const result = await verification.json();

  return result.success === true;
}

// ==================================
// FLASH SALE PRICE
// ==================================

function getProductPrice(product: any) {
  const originalPrice = Number(product.price);
  const salePrice = Number(product.sale_price);

  const saleEndTime = product.sale_end_at
    ? new Date(product.sale_end_at).getTime()
    : 0;

  const isActiveSale =
    Number.isFinite(salePrice) &&
    salePrice > 0 &&
    salePrice < originalPrice &&
    saleEndTime > Date.now();

  return {
    originalPrice,
    finalPrice: isActiveSale ? salePrice : originalPrice,
    hasActiveSale: isActiveSale,
  };
}

// ==================================
// SALES CAMPAIGN CALCULATION
// ==================================

function calculateCampaign(
  campaigns: any[],
  items: any[],
  shippingFee: number
) {
  const now = Date.now();

  const candidates = (campaigns || [])
    .filter((campaign) => {
      if (!campaign.is_active) return false;

      const start = campaign.start_at
        ? new Date(campaign.start_at).getTime()
        : 0;

      const end = campaign.end_at
        ? new Date(campaign.end_at).getTime()
        : Infinity;

      return (
        Number.isFinite(start) &&
        (end === Infinity || Number.isFinite(end)) &&
        start <= now &&
        end > now
      );
    })
    .map((campaign) => {
      const eligibleItems = items.filter((item) => {
        if (campaign.target_type === "all") return true;

        if (campaign.target_type === "category") {
          return (
            String(item.category || "").trim().toLowerCase() ===
            String(campaign.target_value || "").trim().toLowerCase()
          );
        }

        if (campaign.target_type === "product") {
          return (
            String(item.product_id) ===
            String(campaign.target_value)
          );
        }

        return false;
      });

      const eligibleSubtotal = roundMoney(
        eligibleItems.reduce(
          (sum, item) => sum + Number(item.price) * Number(item.quantity),
          0
        )
      );

      let discountAmount = 0;
      let shippingDiscount = 0;

      const value = Number(campaign.discount_value);

      if (eligibleItems.length === 0) {
        return {
          campaign,
          discountAmount: 0,
          shippingDiscount: 0,
          totalSavings: 0,
        };
      }

      if (campaign.discount_type === "free_shipping") {
        shippingDiscount = roundMoney(shippingFee);
      } else if (
        !Number.isFinite(value) ||
        value <= 0
      ) {
        return {
          campaign,
          discountAmount: 0,
          shippingDiscount: 0,
          totalSavings: 0,
        };
      } else if (campaign.discount_type === "percentage") {
        const percentage = Math.min(value, 100);

        discountAmount = roundMoney(
          Math.min(
            eligibleSubtotal,
            (eligibleSubtotal * percentage) / 100
          )
        );
      } else if (campaign.discount_type === "fixed") {
        discountAmount = roundMoney(
          Math.min(value, eligibleSubtotal)
        );
      }

      return {
        campaign,
        discountAmount,
        shippingDiscount,
        totalSavings: roundMoney(
          discountAmount + shippingDiscount
        ),
      };
    })
    .filter((item) => item.totalSavings > 0);

  candidates.sort((a, b) => {
    if (b.totalSavings !== a.totalSavings) {
      return b.totalSavings - a.totalSavings;
    }

    return (
      new Date(b.campaign.created_at || 0).getTime() -
      new Date(a.campaign.created_at || 0).getTime()
    );
  });

  const selected = candidates[0];

  return {
    campaign: selected?.campaign || null,
    campaignDiscountAmount: selected?.discountAmount || 0,
    campaignShippingDiscount: selected?.shippingDiscount || 0,
  };
}

// ==================================
// ORDER EMAIL
// ==================================

async function sendOrderEmail(
  order: any,
  customer: any,
  items: any[],
  subtotal: number,
  flashSaleDiscount: number,
  campaignName: string | null,
  campaignDiscountType: string | null,
  _campaignDiscountValue: number,
  campaignDiscountAmount: number,
  campaignShippingDiscount: number,
  discountPercent: number,
  discountAmount: number,
  couponCode: string | null,
  couponDiscountPercent: number,
  couponDiscountAmount: number,
  shippingFee: number,
  total: number
) {
  const apiKey = Deno.env.get("RESEND_API_KEY");

  if (!apiKey) {
    console.error("RESEND_API_KEY is missing");
    return;
  }

  const itemsHtml = items
    .map((item) => {
      const hasFlashSale =
        Number(item.original_price) > Number(item.price);

      return `
        <tr>
          <td style="padding:12px;border-bottom:1px solid #333;">
            ${escapeHtml(item.product_name)}
          </td>

          <td style="padding:12px;border-bottom:1px solid #333;">
            ${escapeHtml(item.size)}
          </td>

          <td style="padding:12px;border-bottom:1px solid #333;">
            ${escapeHtml(item.color)}
          </td>

          <td style="padding:12px;border-bottom:1px solid #333;">
            ${item.quantity}
          </td>

          <td style="padding:12px;border-bottom:1px solid #333;">
            ${
              hasFlashSale
                ? `
                  <span style="text-decoration:line-through;color:#999;">
                    EGP ${(item.original_price * item.quantity).toFixed(2)}
                  </span>
                  <br>
                  <strong style="color:#ff5252;">
                    EGP ${(item.price * item.quantity).toFixed(2)}
                  </strong>
                `
                : `EGP ${(item.price * item.quantity).toFixed(2)}`
            }
          </td>
        </tr>
      `;
    })
    .join("");

  const flashSaleHtml =
    flashSaleDiscount > 0
      ? `
        <p style="margin:8px 0;color:#ff5252;">
          Flash Sale Savings:
          - EGP ${flashSaleDiscount.toFixed(2)}
        </p>
      `
      : "";

  const campaignHtml =
    campaignName &&
    (campaignDiscountAmount > 0 || campaignShippingDiscount > 0)
      ? `
        <p style="margin:8px 0;color:#4ade80;">
          Campaign (${escapeHtml(campaignName)}):
          ${
            campaignDiscountAmount > 0
              ? `- EGP ${campaignDiscountAmount.toFixed(2)}`
              : ""
          }
          ${
            campaignShippingDiscount > 0
              ? ` Free Shipping: - EGP ${campaignShippingDiscount.toFixed(2)}`
              : ""
          }
        </p>
      `
      : "";

  const discountHtml =
    discountPercent > 0
      ? `
        <p style="margin:8px 0;color:#4ade80;">
          Bundle Discount (${discountPercent}%):
          - EGP ${discountAmount.toFixed(2)}
        </p>
      `
      : "";

  const couponHtml =
    couponCode && couponDiscountPercent > 0
      ? `
        <p style="margin:8px 0;color:#4ade80;">
          Coupon (${escapeHtml(couponCode)}) - ${couponDiscountPercent}%:
          - EGP ${couponDiscountAmount.toFixed(2)}
        </p>
      `
      : "";

  const shippingHtml = `
    <p style="margin:8px 0;text-align:right;">
      Shipping Fee: EGP ${shippingFee.toFixed(2)}
    </p>
  `;

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="margin:0;padding:30px;background:#111;color:#fff;font-family:Arial,sans-serif;">

      <div style="max-width:650px;margin:auto;background:#1b1b1b;padding:30px;border-radius:12px;">

        <h1 style="text-align:center;letter-spacing:4px;">
          ALTMAX CLUB
        </h1>

        <p style="text-align:center;color:#aaa;">
          NEW ORDER RECEIVED
        </p>

        <div style="background:#252525;padding:20px;border-radius:8px;margin:25px 0;">
          <h2 style="margin:0 0 10px;">New Order!</h2>
          <p style="color:#ccc;margin:0;">
            Order ID: ${escapeHtml(order.id)}
          </p>
        </div>

        <h3>Customer Information</h3>

        <p><strong>Name:</strong> ${escapeHtml(customer.name)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(customer.phone)}</p>
        <p><strong>Email:</strong> ${escapeHtml(customer.email || "Not provided")}</p>
        <p><strong>Country:</strong> ${escapeHtml(customer.country)}</p>
        <p><strong>Governorate:</strong> ${escapeHtml(customer.governorate)}</p>
        <p><strong>Area:</strong> ${escapeHtml(customer.area)}</p>
        <p><strong>Address:</strong> ${escapeHtml(customer.address)}</p>
        <p><strong>Payment:</strong> ${escapeHtml(customer.payment)}</p>

        ${
          ["Mobile Wallet", "InstaPay"].includes(customer.payment)
            ? `
              <p style="color:#facc15;">
                Payment proof uploaded — awaiting admin verification.
              </p>
            `
            : ""
        }

        <h3 style="margin-top:30px;">Order Items</h3>

        <table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">
          <thead>
            <tr style="background:#303030;">
              <th style="padding:12px;">Product</th>
              <th style="padding:12px;">Size</th>
              <th style="padding:12px;">Color</th>
              <th style="padding:12px;">Qty</th>
              <th style="padding:12px;">Price</th>
            </tr>
          </thead>

          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="margin-top:25px;padding:20px;background:#252525;border-radius:8px;">

          <p style="margin:8px 0;text-align:right;">
            Subtotal: EGP ${subtotal.toFixed(2)}
          </p>

          ${flashSaleHtml}
          ${campaignHtml}
          ${discountHtml}
          ${couponHtml}
          ${shippingHtml}

          <h2 style="margin:12px 0 0;text-align:right;">
            Total: EGP ${total.toFixed(2)}
          </h2>

        </div>

        <p style="text-align:center;color:#777;margin-top:35px;font-size:12px;">
          ALTMAX CLUB — WEAR THE DIFFERENCE.
        </p>

      </div>
    </body>
    </html>
  `;

  const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "ALTMAX CLUB <onboarding@resend.dev>",
      to: ["horusmasr2@gmail.com"],
      subject: `New ALTMAX Order - ${order.id}`,
      html,
    }),
  });

  if (!emailResponse.ok) {
    const errorText = await emailResponse.text();
    console.error("Resend email error:", errorText);
    return;
  }

  console.log("Order notification email sent successfully");
}

// ==================================
// PAYMENT PROOF VALIDATION
// ==================================

async function validatePaymentProof(
  supabase: any,
  paymentProofPath: unknown
) {
  if (
    typeof paymentProofPath !== "string" ||
    !/^pending\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i.test(
      paymentProofPath
    )
  ) {
    return {
      valid: false,
      error: "Please upload a valid payment receipt.",
    };
  }

  const extension = paymentProofPath.split(".").pop()?.toLowerCase();

  const { data: proofBlob, error: downloadError } =
    await supabase.storage
      .from(PAYMENT_PROOF_BUCKET)
      .download(paymentProofPath);

  if (downloadError || !proofBlob) {
    console.error("Payment proof download error:", downloadError);

    return {
      valid: false,
      error: "Payment receipt was not found. Please upload it again.",
    };
  }

  // Check actual file size
  if (
    proofBlob.size <= 0 ||
    proofBlob.size > MAX_PAYMENT_PROOF_SIZE
  ) {
    return {
      valid: false,
      error: `Payment receipt size is ${(proofBlob.size / 1024 / 1024).toFixed(2)} MB. Maximum allowed is 7 MB.`,
    };
  }

  const bytes = new Uint8Array(await proofBlob.arrayBuffer());

  const isJpeg =
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;

  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const isWebp =
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  const actualExtension = isJpeg
    ? "jpg"
    : isPng
      ? "png"
      : isWebp
        ? "webp"
        : null;

  if (!actualExtension || actualExtension !== extension) {
    return {
      valid: false,
      error: "The uploaded file is not a valid JPG, PNG, or WEBP image.",
    };
  }

  return {
    valid: true,
    extension,
  };
}
// ==================================
// MAIN EDGE FUNCTION
// ==================================

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return response({ error: "Method not allowed" }, 405);
  }

  let supabase: any = null;
  let redeemedCouponCode: string | null = null;

  try {
    supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // ==================================
    // AUTHENTICATION
    // ==================================

    let authenticatedUser: any = null;

    const authHeader = req.headers.get("Authorization");
    const projectApiKey = req.headers.get("apikey");

    if (authHeader) {
      const tokenMatch = authHeader.match(/^Bearer\s+(.+)$/i);

      if (!tokenMatch) {
        return response(
          { error: "Invalid authorization token." },
          401
        );
      }

      const token = tokenMatch[1];

      if (token !== projectApiKey) {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser(token);

        if (authError || !user) {
          return response(
            { error: "Invalid or expired session." },
            401
          );
        }

        authenticatedUser = user;
      }
    }

    // ==================================
    // REQUEST BODY
    // ==================================

    const body = await req.json();

    const {
      customer,
      items,
      turnstileToken,
      couponCode: requestedCouponCode,
      action,
      fileName,
      fileType,
      fileSize,
      paymentProofPath,
    } = body;

    // ==================================
    // TURNSTILE SECURITY
    // ==================================

    let turnstileValid = false;

    try {
      turnstileValid = await verifyTurnstile(turnstileToken);
    } catch (turnstileError) {
      console.error("Turnstile configuration error:", turnstileError);

      return response(
        { error: "Security configuration error." },
        500
      );
    }

    if (!turnstileValid) {
      return response(
        { error: "Security verification failed. Please try again." },
        403
      );
    }

    // ==================================
    // CREATE PAYMENT UPLOAD URL
    // ==================================

    if (action === "create-payment-upload") {
      const extension =
        typeof fileType === "string"
          ? ALLOWED_PROOF_TYPES[fileType]
          : null;

      if (!extension) {
        return response(
          {
            error: "Only JPG, PNG and WEBP images are allowed.",
          },
          400
        );
      }

      if (
        typeof fileSize !== "number" ||
        !Number.isFinite(fileSize) ||
        fileSize <= 0 ||
        fileSize > MAX_PAYMENT_PROOF_SIZE
      ) {
        return response(
          {
            error: "Image size must not exceed 7 MB.",
          },
          400
        );
      }

      if (
        typeof fileName !== "string" ||
        !fileName.trim() ||
        fileName.length > 255
      ) {
        return response(
          { error: "Invalid image file." },
          400
        );
      }

      const proofPath =
        `pending/${crypto.randomUUID()}.${extension}`;

      const { data: uploadData, error: uploadError } =
        await supabase.storage
          .from(PAYMENT_PROOF_BUCKET)
          .createSignedUploadUrl(proofPath);

      if (uploadError || !uploadData) {
        console.error(
          "Payment upload URL error:",
          uploadError
        );

        return response(
          { error: "Unable to prepare image upload." },
          500
        );
      }

      return response({
        success: true,
        path: uploadData.path,
        token: uploadData.token,
      });
    }

    // ==================================
    // CUSTOMER VALIDATION
    // ==================================

    if (
      !customer ||
      typeof customer !== "object" ||
      Array.isArray(customer)
    ) {
      return response(
        { error: "Customer information is missing." },
        400
      );
    }

    if (
      typeof customer.name !== "string" ||
      !customer.name.trim() ||
      customer.name.length > 100
    ) {
      return response(
        { error: "Invalid customer name." },
        400
      );
    }

    if (
      typeof customer.phone !== "string" ||
      !customer.phone.trim() ||
      customer.phone.length > 30
    ) {
      return response(
        { error: "Invalid phone number." },
        400
      );
    }

    if (
      typeof customer.country !== "string" ||
      customer.country.trim() !== "Egypt"
    ) {
      return response(
        { error: "Shipping is currently available in Egypt only." },
        400
      );
    }

    if (
      typeof customer.city !== "string" ||
      !customer.city.trim()
    ) {
      return response(
        { error: "City is missing." },
        400
      );
    }

    if (
      typeof customer.address !== "string" ||
      !customer.address.trim() ||
      customer.address.length > 500
    ) {
      return response(
        { error: "Invalid address." },
        400
      );
    }

    // ==================================
    // EMAIL VALIDATION
    // ==================================

    let customerEmail: string | null = null;

    if (
      customer.email !== undefined &&
      customer.email !== null &&
      customer.email !== ""
    ) {
      if (
        typeof customer.email !== "string" ||
        customer.email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())
      ) {
        return response(
          { error: "Invalid email." },
          400
        );
      }

      customerEmail = customer.email.trim().toLowerCase();
    }

    // ==================================
    // SMART SHIPPING VALIDATION
    // ==================================

    if (
      typeof customer.governorate !== "string" ||
      !customer.governorate.trim() ||
      typeof customer.area !== "string" ||
      !customer.area.trim()
    ) {
      return response(
        { error: "Please select a valid governorate and area." },
        400
      );
    }

    const shippingGovernorate = customer.governorate.trim();
    const shippingArea = customer.area.trim();

    const { data: shippingZone, error: shippingZoneError } =
      await supabase
        .from("shipping_zones")
        .select("governorate, area, shipping_fee")
        .eq("governorate", shippingGovernorate)
        .eq("area", shippingArea)
        .eq("is_active", true)
        .maybeSingle();

    if (shippingZoneError) {
      console.error(
        "Shipping zone lookup error:",
        shippingZoneError
      );

      throw new Error("Shipping zone lookup failed");
    }

    if (!shippingZone) {
      return response(
        {
          error: "The selected shipping area is unavailable. Please select another area.",
        },
        400
      );
    }

    const shippingFee = roundMoney(
      Number(shippingZone.shipping_fee)
    );

    if (
      !Number.isFinite(shippingFee) ||
      shippingFee < 0
    ) {
      throw new Error("Invalid shipping fee");
    }

    const verifiedCustomer = {
      ...customer,
      country: "Egypt",
      city: shippingArea,
      email: customerEmail,
      governorate: shippingGovernorate,
      area: shippingArea,
    };

    // ==================================
 // ITEMS VALIDATION - DEBUG

if (
  !Array.isArray(items) ||
  items.length === 0 ||
  items.length > 30
) {
  return response(
    {
      error: "Invalid cart items.",
      debug: {
        itemsType: typeof items,
        isArray: Array.isArray(items),
        itemsLength: Array.isArray(items) ? items.length : null,
        bodyKeys: Object.keys(body || {}),
        actionValue: action,
        actionType: typeof action,
      },
    },
    400
  );
}
    // ==================================
    // PAYMENT VALIDATION
    // ==================================

   const allowedPayments = [
  "Cash on Delivery",
  "Vodafone Cash",
  "Orange Cash",
  "Etisalat Cash",
  "WE Pay",
  "Bank Transfer",
  "Mobile Wallet",
  "InstaPay",
];

    if (!allowedPayments.includes(customer.payment)) {
      return response(
        { error: "Invalid payment method." },
        400
      );
    }

    let verifiedPaymentProofPath: string | null = null;

    if (["Mobile Wallet", "InstaPay"].includes(customer.payment)) {
      const proofValidation = await validatePaymentProof(
        supabase,
        paymentProofPath
      );

      if (!proofValidation.valid) {
        return response(
          {
            error:
              proofValidation.error ||
              "Invalid payment receipt.",
          },
          400
        );
      }

      verifiedPaymentProofPath = paymentProofPath;
    } else if (paymentProofPath) {
      return response(
        {
          error: "Payment receipt is only accepted for Mobile Wallet payments.",
        },
        400
      );
    }

    // ==================================
    // COUPON VALIDATION
    // ==================================

    let couponCode: string | null = null;

    if (
      requestedCouponCode !== undefined &&
      requestedCouponCode !== null &&
      requestedCouponCode !== ""
    ) {
      if (
        typeof requestedCouponCode !== "string" ||
        requestedCouponCode.trim().length > 50
      ) {
        return response(
          { error: "Invalid coupon code." },
          400
        );
      }

      couponCode = requestedCouponCode.trim().toUpperCase();
    }

    // ==================================
    // PRODUCT IDS VALIDATION
    // ==================================

    if (
      items.some(
        (item: any) =>
          !item ||
          typeof item !== "object" ||
          Array.isArray(item)
      )
    ) {
      return response(
        { error: "Invalid cart item information." },
        400
      );
    }

    const productIds = items.map(
      (item: any) => Number(item.product_id)
    );

    if (
      productIds.some(
        (id: number) => !Number.isSafeInteger(id) || id <= 0
      )
    ) {
      return response(
        { error: "Invalid product ID." },
        400
      );
    }

    // ==================================
    // QUANTITY AND OPTIONS VALIDATION
    // ==================================

    for (const item of items) {
      if (
        typeof item.size !== "string" ||
        typeof item.color !== "string"
      ) {
        return response(
          { error: "Invalid product options." },
          400
        );
      }

      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 10
      ) {
        return response(
          { error: "Invalid quantity." },
          400
        );
      }
    }

    // ==================================
    // FETCH PRODUCTS
    // ==================================

    const uniqueIds = [...new Set(productIds)];

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(
        "id, name, category, price, sale_price, sale_end_at, sizes, colors, stock, is_active"
      )
      .in("id", uniqueIds)
      .eq("is_active", true);

    if (productsError) {
      console.error(productsError);
      throw new Error("Product lookup failed");
    }

    const productMap = new Map(
      (products || []).map((product: any) => [
        String(product.id),
        product,
      ])
    );

    const stockNeeded = new Map<number, number>();
    const orderItems: any[] = [];

    let itemCount = 0;

    // ==================================
    // PROCESS ORDER ITEMS
    // ==================================
        for (const item of items) {
      const product: any = productMap.get(
        String(Number(item.product_id))
      );

      if (
        !product ||
        !product.sizes?.includes(item.size) ||
        !product.colors?.includes(item.color)
      ) {
        return response(
          { error: "Invalid product, size or color." },
          400
        );
      }

      const quantity = Number(item.quantity);

      itemCount += quantity;

      stockNeeded.set(
        Number(product.id),
        (stockNeeded.get(Number(product.id)) || 0) + quantity
      );

      const {
        originalPrice,
        finalPrice,
      } = getProductPrice(product);

      if (
        !Number.isFinite(originalPrice) ||
        originalPrice < 0 ||
        !Number.isFinite(finalPrice) ||
        finalPrice < 0
      ) {
        throw new Error("Invalid product price");
      }

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        size: item.size,
        color: item.color,
        quantity,
        price: finalPrice,
        original_price: originalPrice,
      });
    }

    // ==================================
    // STOCK VALIDATION
    // ==================================

    for (const [productId, quantity] of stockNeeded) {
      const product: any = productMap.get(String(productId));

      const availableStock = Number(product?.stock);

      if (
        !Number.isFinite(availableStock) ||
        availableStock < 0 ||
        quantity > availableStock
      ) {
        return response(
          {
            error: `Insufficient stock for ${product.name}.`,
          },
          400
        );
      }
    }

    // ==================================
    // SUBTOTAL AFTER FLASH SALE
    // ==================================

    const subtotal = roundMoney(
      orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      )
    );

    // ==================================
    // FLASH SALE SAVINGS
    // ==================================

    const flashSaleDiscount = roundMoney(
      orderItems.reduce(
        (sum, item) =>
          sum +
          Math.max(0, item.original_price - item.price) *
            item.quantity,
        0
      )
    );

    // ==================================
    // SALES CAMPAIGNS
    // ==================================

    const { data: campaigns, error: campaignsError } = await supabase
      .from("sales_campaigns")
      .select(
        "id, name, is_active, discount_type, discount_value, target_type, target_value, start_at, end_at, created_at"
      )
      .eq("is_active", true);

    if (campaignsError) {
      console.error("Campaign lookup error:", campaignsError);
      throw new Error("Campaign lookup failed");
    }

    const campaignResult = calculateCampaign(
      campaigns || [],
      orderItems,
      shippingFee
    );

    const selectedCampaign = campaignResult.campaign;

    const campaignDiscountAmount = roundMoney(
      campaignResult.campaignDiscountAmount
    );

    const campaignShippingDiscount = roundMoney(
      campaignResult.campaignShippingDiscount
    );

    // ==================================
    // BUNDLE OFFERS
    // ==================================

    const { data: offers, error: offersError } = await supabase
      .from("bundle_offers")
      .select("min_items, discount_percent")
      .eq("is_active", true)
      .order("min_items", { ascending: false });

    if (offersError) {
      console.error("Bundle offers lookup error:", offersError);
      throw new Error("Bundle offers lookup failed");
    }

    const applicableOffer = (offers || []).find(
      (offer: any) => itemCount >= Number(offer.min_items)
    );

    const discountPercent = applicableOffer
      ? Number(applicableOffer.discount_percent)
      : 0;

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 100
    ) {
      throw new Error("Invalid bundle discount configuration");
    }

    const subtotalAfterCampaign = roundMoney(
      Math.max(0, subtotal - campaignDiscountAmount)
    );

    const discountAmount = roundMoney(
      (subtotalAfterCampaign * discountPercent) / 100
    );

    const totalAfterBundle = roundMoney(
      Math.max(
        0,
        subtotal -
          campaignDiscountAmount -
          discountAmount
      )
    );

    // ==================================
    // COUPON REDEMPTION
    // ==================================

    let couponDiscountPercent = 0;
    let couponDiscountAmount = 0;

    if (couponCode) {
      const { data: couponPercent, error: couponError } =
        await supabase.rpc("redeem_coupon", {
          p_code: couponCode,
        });

      if (couponError) {
        console.error("Coupon validation error:", couponError);

        const message = couponError.message || "";

        let userMessage = "Invalid or unavailable coupon code.";

        if (message.includes("expired")) {
          userMessage = "This coupon has expired.";
        } else if (message.includes("inactive")) {
          userMessage = "This coupon is inactive.";
        } else if (message.includes("usage limit")) {
          userMessage = "Coupon usage limit reached.";
        }

        return response(
          { error: userMessage },
          400
        );
      }

      // The RPC has reserved one use. Mark it immediately so the catch
      // handler can release it if any later validation fails.
      redeemedCouponCode = couponCode;
      couponDiscountPercent = Number(couponPercent);

      if (
        !Number.isFinite(couponDiscountPercent) ||
        couponDiscountPercent <= 0 ||
        couponDiscountPercent > 100
      ) {
        throw new Error("Invalid coupon discount");
      }

      couponDiscountAmount = roundMoney(
        (totalAfterBundle * couponDiscountPercent) / 100
      );
    }

    // ==================================
    // FINAL TOTAL INCLUDING SHIPPING
    // ==================================

    const totalBeforeShipping = roundMoney(
      Math.max(
        0,
        totalAfterBundle - couponDiscountAmount
      )
    );

    const finalShippingFee = roundMoney(
      Math.max(0, shippingFee - campaignShippingDiscount)
    );

    const total = roundMoney(
      totalBeforeShipping + finalShippingFee
    );

    // ==================================
    // CREATE ORDER
    // ==================================

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: authenticatedUser?.id ?? null,

        customer_name: verifiedCustomer.name.trim(),
        phone: verifiedCustomer.phone.trim(),
        email: verifiedCustomer.email?.trim() || null,
        country: verifiedCustomer.country,
        city: verifiedCustomer.area,
        governorate: shippingGovernorate,
        area: shippingArea,
        shipping_fee: finalShippingFee,
        address: verifiedCustomer.address.trim(),
        payment_method: verifiedCustomer.payment,

        subtotal,

        flash_sale_discount: flashSaleDiscount,

        campaign_id: selectedCampaign
          ? String(selectedCampaign.id)
          : null,

        campaign_name: selectedCampaign?.name || null,

        campaign_discount_type:
          selectedCampaign?.discount_type || null,

        campaign_discount_value: Number(
          selectedCampaign?.discount_value || 0
        ),

        campaign_discount_amount: campaignDiscountAmount,

        campaign_shipping_discount: campaignShippingDiscount,

        discount_percent: discountPercent,
        discount_amount: discountAmount,

        coupon_code: couponCode,
        coupon_discount_percent: couponDiscountPercent,
        coupon_discount_amount: couponDiscountAmount,

        payment_proof_url: null,

        payment_proof_status:
          verifiedPaymentProofPath ? "pending" : "not_submitted",

        total,
        status: "pending",
        payment_status: "pending",
      })
      .select("id")
      .single();

    if (orderError) {
      console.error("Order creation error:", orderError);
      throw new Error("Order creation failed");
    }

    // ==================================
    // SAVE ORDER ITEMS
    // ==================================

    const itemsWithOrderId = orderItems.map((item) => ({
      product_id: item.product_id,
      product_name: item.product_name,
      size: item.size,
      color: item.color,
      quantity: item.quantity,
      price: item.price,
      original_price: item.original_price,
      order_id: order.id,
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(itemsWithOrderId);

    if (itemsError) {
      console.error("Order items creation error:", itemsError);

      await supabase
        .from("orders")
        .delete()
        .eq("id", order.id);

      throw new Error("Order items creation failed");
    }

    // ==================================
    // MOVE PAYMENT PROOF TO ORDER FOLDER
    // ==================================

    let finalPaymentProofPath: string | null = null;

    if (verifiedPaymentProofPath) {
      const extension =
        verifiedPaymentProofPath.split(".").pop()?.toLowerCase();

      const destinationPath =
        `orders/${order.id}/${crypto.randomUUID()}.${extension}`;

      const { error: moveError } = await supabase.storage
        .from(PAYMENT_PROOF_BUCKET)
        .move(
          verifiedPaymentProofPath,
          destinationPath
        );

      if (moveError) {
        console.error("Payment proof move error:", moveError);

        await supabase
          .from("order_items")
          .delete()
          .eq("order_id", order.id);

        await supabase
          .from("orders")
          .delete()
          .eq("id", order.id);

        throw new Error("Payment proof could not be attached to order");
      }

      finalPaymentProofPath = destinationPath;

      const { error: proofUpdateError } = await supabase
        .from("orders")
        .update({
          payment_proof_url: finalPaymentProofPath,
          payment_proof_status: "pending",
        })
        .eq("id", order.id);

      if (proofUpdateError) {
        console.error(
          "Payment proof database update error:",
          proofUpdateError
        );

        await supabase.storage
          .from(PAYMENT_PROOF_BUCKET)
          .move(
            destinationPath,
            verifiedPaymentProofPath
          );

        await supabase
          .from("order_items")
          .delete()
          .eq("order_id", order.id);

        await supabase
          .from("orders")
          .delete()
          .eq("id", order.id);

        throw new Error("Payment proof could not be saved");
      }
    }

    // ==================================
    // ORDER SUCCESSFULLY SAVED
    // ==================================

    redeemedCouponCode = null;

    // ==================================
    // SEND ORDER EMAIL
    // ==================================

    try {
      await sendOrderEmail(
        order,
        verifiedCustomer,
        orderItems,
        subtotal,
        flashSaleDiscount,
        selectedCampaign?.name || null,
        selectedCampaign?.discount_type || null,
        Number(selectedCampaign?.discount_value || 0),
        campaignDiscountAmount,
        campaignShippingDiscount,
        discountPercent,
        discountAmount,
        couponCode,
        couponDiscountPercent,
        couponDiscountAmount,
        finalShippingFee,
        total
      );
    } catch (emailError) {
      console.error(
        "Email notification failed:",
        emailError
      );
    }

    // ==================================
    // SUCCESS RESPONSE
    // ==================================

    return response(
      {
        success: true,
        order_id: order.id,
        item_count: itemCount,

        subtotal,

        flash_sale_discount: flashSaleDiscount,

        campaign_id: selectedCampaign
          ? String(selectedCampaign.id)
          : null,

        campaign_name: selectedCampaign?.name || null,

        campaign_discount_type:
          selectedCampaign?.discount_type || null,

        campaign_discount_value: Number(
          selectedCampaign?.discount_value || 0
        ),

        campaign_discount_amount: campaignDiscountAmount,

        campaign_shipping_discount: campaignShippingDiscount,

        discount_percent: discountPercent,
        discount_amount: discountAmount,

        coupon_code: couponCode,
        coupon_discount_percent: couponDiscountPercent,
        coupon_discount_amount: couponDiscountAmount,

        governorate: shippingGovernorate,
        area: shippingArea,
        shipping_fee: finalShippingFee,

        payment_proof_status:
          verifiedPaymentProofPath ? "pending" : "not_submitted",

        total,
      },
      201
    );

  } catch (error) {
    console.error("Order error:", error);

    // ==================================
    // RELEASE COUPON IF ORDER FAILED
    // ==================================

    if (redeemedCouponCode && supabase) {
      const { error: releaseError } = await supabase.rpc(
        "release_coupon",
        {
          p_code: redeemedCouponCode,
        }
      );

      if (releaseError) {
        console.error(
          "Coupon release error:",
          releaseError
        );
      }
    }


   console.error("SUPER ENDPOINT ERROR:", error);

return response(
  {
    error: "Unable to place your order. Please try again.",
    debug: {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : null,
    },
  },
  500
);
  }
});