// server/utils/shopline.ts
// 只在伺服器端使用：Access Token 不會送到瀏覽器
import { createHmac, timingSafeEqual } from "node:crypto";

const getBaseUrl = () => {
  const config = useRuntimeConfig();
  const base = String(config.shoplineApi || "https://open.shopline.io/v1");
  return base.endsWith("/") ? base : `${base}/`;
};

export const callShoplineAPI = async <T = any>(path: string, options: any = {}): Promise<T> => {
  const config = useRuntimeConfig();
  if (!config.shoplineAccessKey) {
    throw createError({ statusCode: 500, statusMessage: "SHOPLINE_ACCESS_KEY is not configured" });
  }

  return (await ($fetch as any)(`${getBaseUrl()}${path.replace(/^\/+/, "")}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${config.shoplineAccessKey}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      // SHOPLINE Open API 必帶的 header
      "User-Agent": String(config.shoplineUserAgent || "Shopline"),
      ...options.headers,
    },
  })) as T;
};

// 驗證商店連結帶來的顧客 ID 簽章：sig = HMAC-SHA256(customer_id, SHOPLINE_CUSTOMER_LINK_SECRET) 的 hex
// 沒設定 secret 時不驗證（方便測試），正式上線請務必設定
export const verifyCustomerSignature = (customerId: string, sig?: string) => {
  const config = useRuntimeConfig();
  const secret = String(config.shoplineCustomerLinkSecret || "");
  if (!secret) return true;
  if (!sig) return false;

  const expected = createHmac("sha256", secret).update(customerId).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(sig).toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
};

// carts/find 的回傳格式文件沒寫，這裡容錯多種可能的欄位
export const extractCartId = (response: any): string => {
  const candidates = [
    response?.cart_id,
    response?.data?.cart_id,
    response?.id,
    response?.data?.id,
    response?.cart?.id,
    response?.data?.cart?.id,
  ];
  return String(candidates.find((value) => typeof value === "string" && value) || "");
};
