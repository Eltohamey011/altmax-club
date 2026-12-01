import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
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
// ORDER EMAIL
// ==================================

async function sendOrderEmail(
  order: any,
  customer: any,
  items: any[],
  subtotal: number,
  flashSaleDiscount: number,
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
// MAIN EDGE FUNCTION
// ==================================

Deno.serve(async (req) => {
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

    // AUTHENTICATION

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

    // REQUEST BODY

    const body = await req.json();

    const {
      customer,
      items,
      turnstileToken,
      couponCode: requestedCouponCode,
    } = body;

    // TURNSTILE SECURITY

    if (!turnstileToken || typeof turnstileToken !== "string") {
      return response(
        { error: "Please complete the security check." },
        400
      );
    }

    const secret = Deno.env.get("TURNSTILE_SECRET_KEY");

    if (!secret) {
      console.error("Turnstile secret is missing");

      return response(
        { error: "Security configuration error." },
        500
      );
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
          response: turnstileToken,
        }),
      }
    );

    const verificationResult = await verification.json();

    if (!verificationResult.success) {
      return response(
        { error: "Security verification failed." },
        403
      );
    }

    // CUSTOMER VALIDATION

    if (!customer || typeof customer !== "object") {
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

    // Use verified shipping data

    const verifiedCustomer = {
      ...customer,
      country: "Egypt",
      city: shippingArea,
      governorate: shippingGovernorate,
      area: shippingArea,
    };

    // ITEMS VALIDATION

    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 30
    ) {
      return response(
        { error: "Invalid cart items." },
        400
      );
    }

    // PAYMENT VALIDATION

    const allowedPayments = [
      "Cash on Delivery",
      "Vodafone Cash",
      "Orange Cash",
      "Etisalat Cash",
      "WE Pay",
      "Bank Transfer",
    ];

    if (!allowedPayments.includes(customer.payment)) {
      return response(
        { error: "Invalid payment method." },
        400
      );
    }

    // EMAIL VALIDATION

    if (
      customer.email &&
      (
        typeof customer.email !== "string" ||
        customer.email.length > 254
      )
    ) {
      return response(
        { error: "Invalid email." },
        400
      );
    }

    // COUPON VALIDATION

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

    // PRODUCT IDS VALIDATION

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

    // QUANTITY AND OPTIONS VALIDATION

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

    // FETCH PRODUCTS WITH FLASH SALE FIELDS

    const uniqueIds = [...new Set(productIds)];

    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(
        "id, name, price, sale_price, sale_end_at, sizes, colors, stock, is_active"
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
    const orderItems = [];

    let itemCount = 0;

    // PROCESS ORDER ITEMS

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

      // ORIGINAL AND FLASH SALE PRICES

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

      // SAVE BOTH PRICES

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        size: item.size,
        color: item.color,
        quantity,
        price: finalPrice,
        original_price: originalPrice,
      });
    }

    // STOCK VALIDATION

    for (const [productId, quantity] of stockNeeded) {
      const product: any = productMap.get(String(productId));

      if (quantity > Number(product.stock)) {
        return response(
          {
            error: `Insufficient stock for ${product.name}.`,
          },
          400
        );
      }
    }

    // SUBTOTAL AFTER FLASH SALE

    const subtotal = roundMoney(
      orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      )
    );

    // TOTAL FLASH SALE SAVINGS

    const flashSaleDiscount = roundMoney(
      orderItems.reduce(
        (sum, item) =>
          sum +
          Math.max(0, item.original_price - item.price) *
            item.quantity,
        0
      )
    );

    // BUNDLE OFFERS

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

    const discountAmount = roundMoney(
      (subtotal * discountPercent) / 100
    );

    // TOTAL AFTER BUNDLE DISCOUNT

    const totalAfterBundle = roundMoney(
      subtotal - discountAmount
    );

    // COUPON REDEMPTION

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

      couponDiscountPercent = Number(couponPercent);

      if (
        !Number.isFinite(couponDiscountPercent) ||
        couponDiscountPercent <= 0 ||
        couponDiscountPercent > 100
      ) {
        throw new Error("Invalid coupon discount");
      }

      redeemedCouponCode = couponCode;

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

    const total = roundMoney(
      totalBeforeShipping + shippingFee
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
        shipping_fee: shippingFee,
        address: verifiedCustomer.address.trim(),
        payment_method: verifiedCustomer.payment,

        subtotal,

        flash_sale_discount: flashSaleDiscount,

        discount_percent: discountPercent,
        discount_amount: discountAmount,

        coupon_code: couponCode,
        coupon_discount_percent: couponDiscountPercent,
        coupon_discount_amount: couponDiscountAmount,

        total,
        status: "pending",
        payment_status: "pending",
      })
      .select("id")
      .single();

    if (orderError) {
      console.error(orderError);
      throw new Error("Order creation failed");
    }

    // SAVE ORDER ITEMS

    const itemsWithOrderId = orderItems.map((item) => ({
      ...item,
      order_id: order.id,
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(itemsWithOrderId);

    if (itemsError) {
      console.error(itemsError);

      await supabase
        .from("orders")
        .delete()
        .eq("id", order.id);

      throw new Error("Order items creation failed");
    }

    // ORDER SUCCESSFULLY SAVED

    redeemedCouponCode = null;

    // SEND ORDER EMAIL

    try {
      await sendOrderEmail(
        order,
        verifiedCustomer,
        orderItems,
        subtotal,
        flashSaleDiscount,
        discountPercent,
        discountAmount,
        couponCode,
        couponDiscountPercent,
        couponDiscountAmount,
        shippingFee,
        total
      );
    } catch (emailError) {
      console.error(
        "Email notification failed:",
        emailError
      );
    }

    // SUCCESS RESPONSE

    return response(
      {
        success: true,
        order_id: order.id,
        item_count: itemCount,

        subtotal,

        flash_sale_discount: flashSaleDiscount,

        discount_percent: discountPercent,
        discount_amount: discountAmount,

        coupon_code: couponCode,
        coupon_discount_percent: couponDiscountPercent,
        coupon_discount_amount: couponDiscountAmount,

        governorate: shippingGovernorate,
        area: shippingArea,
        shipping_fee: shippingFee,

        total,
      },
      201
    );

  } catch (error) {
    console.error("Order error:", error);

    // RELEASE COUPON IF ORDER CREATION FAILED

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

    return response(
      {
        error: "Unable to place your order. Please try again.",
      },
      500
    );
  }
});