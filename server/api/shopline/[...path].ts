// server/api/shopline/[...path].ts
// 前端用的 SHOPLINE 轉發，只開放設計器需要的端點，避免商家 token 被拿去呼叫其他 API
const ALLOWED_ENDPOINTS: Record<string, string[]> = {
  "products/search": ["GET", "POST"],
  "merchants/generate_express_link": ["POST"],
};

export default defineEventHandler(async (event): Promise<unknown> => {
  const path = String(event.context.params?.path || "").replace(/^\/+|\/+$/g, "");
  const method = getMethod(event);

  if (!ALLOWED_ENDPOINTS[path]?.includes(method)) {
    throw createError({ statusCode: 404, statusMessage: "Not Found" });
  }

  try {
    const body = method === "GET" ? undefined : await readBody(event);
    return await callShoplineAPI(path, {
      method,
      body,
      query: getQuery(event),
    });
  } catch (err: any) {
    console.error("Shopline API 錯誤:", path, err?.data || err?.message);
    throw createError({
      statusCode: err?.response?.status || err?.statusCode || 500,
      statusMessage: "Shopline API Bridge Error",
    });
  }
});
