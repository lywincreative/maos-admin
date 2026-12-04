// server/api/cart/add.post.ts
// 把設計好的商品加入「指定顧客」自己的 SHOPLINE 購物車
// 1. GET  /carts/find?owner_id=<user_id>&owner_type=User  取得（或建立）購物車 ID
// 2. POST /carts/{cart_id}/items                            加入商品
// 文件：https://open-api.docs.shoplineapp.com/reference/get_carts-find
//       https://open-api.docs.shoplineapp.com/reference/post_carts-id-items

type CartItemInput = { product_id: string; variation_id?: string; quantity: number };

const isId = (value: unknown) => typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(value);

export default defineEventHandler(async (event) => {
  const body = await readBody<{ customerId?: string; sig?: string; items?: CartItemInput[] }>(event);
  const customerId = String(body?.customerId || "");

  if (!isId(customerId)) {
    throw createError({ statusCode: 400, statusMessage: "缺少或錯誤的顧客 ID" });
  }
  if (!verifyCustomerSignature(customerId, body?.sig)) {
    throw createError({ statusCode: 403, statusMessage: "顧客連結驗證失敗" });
  }

  const items = (Array.isArray(body?.items) ? body.items : [])
    .filter((item) => isId(item?.product_id) && (!item.variation_id || isId(item.variation_id)))
    .map((item) => ({
      product_id: item.product_id,
      ...(item.variation_id ? { variation_id: item.variation_id } : {}),
      quantity: Math.min(Math.max(Math.floor(Number(item.quantity) || 1), 1), 99),
    }));

  if (!items.length || items.length !== body?.items?.length || items.length > 50) {
    throw createError({ statusCode: 400, statusMessage: "商品資料錯誤" });
  }

  try {
    const findResponse = await callShoplineAPI("carts/find", {
      method: "GET",
      query: { owner_id: customerId, owner_type: "User" },
    });
    const cartId = extractCartId(findResponse);
    if (!cartId) {
      console.error("carts/find 沒有回傳 cart_id:", findResponse);
      throw createError({ statusCode: 502, statusMessage: "找不到顧客購物車" });
    }

    await callShoplineAPI(`carts/${encodeURIComponent(cartId)}/items`, {
      method: "POST",
      body: { items },
    });

    const config = useRuntimeConfig();
    const shopUrl = String(config.public.shoplineShopUrl || "").replace(/\/+$/, "");
    return { ok: true, cartId, cartUrl: shopUrl ? `${shopUrl}/cart` : "" };
  } catch (err: any) {
    if (err?.statusCode && !err?.response) throw err;
    console.error("加入顧客購物車失敗:", err?.data || err?.message);
    throw createError({
      statusCode: err?.response?.status || 500,
      statusMessage: "加入購物車失敗",
      data: { shopline: err?.data?.message || err?.data?.error || undefined },
    });
  }
});
