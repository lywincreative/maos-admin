
// Get image data as blob and convert to object URL for preview
export async function GetImage(url: string) {
  try {
    // 呼叫我們寫好的 Server API Proxy
    const response = await $fetch.raw(url, {
      method: 'GET',
    })

    // const cookies = response.headers.getSetCookie()
    // console.log('获取到的外部域名 Cookie:', cookies)

    const blob = response._data as Blob;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err: any) {
    console.error('Store fetchPatterns Error:', err)
  } finally {
  }
}

export async function AddToCart(addData: any) {
  const config = useRuntimeConfig()
  const merchantId = config.public.shoplineMerchantId
  try {
    const response = await $fetch<any>('/api/shopline/merchants/generate_express_link', {
      method: 'POST',
      body: { "affiliate_campaign_id": merchantId, "products": addData }
    })
    // console.log('获取到的外部域名 response:', response)
    // const cookies = response.headers.getSetCookie()
    // console.log('获取到的外部域名 Cookie:', cookies)
    return response;
  } catch (err: any) {
    console.error('AddToCart Error:', err);
    throw err;
  }
}

// 加入指定顧客自己的 SHOPLINE 購物車（伺服器端呼叫 carts/find + carts/{id}/items）
export async function AddToCustomerCart(
  customerId: string,
  sig: string | null | undefined,
  items: Array<{ product_id: string; variation_id?: string; quantity: number }>,
) {
  return await $fetch<{ ok: boolean; cartId: string; cartUrl: string }>('/api/cart/add', {
    method: 'POST',
    body: { customerId, sig: sig || undefined, items },
  })
}
