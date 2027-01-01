export type StoreSettings = {
  store_name: string;
  announcement: string;
  shipping_fee: number;
  free_shipping_at: number;
  cod_enabled: boolean;
  transfer_enabled: boolean;
  transfer_details: string;
  contact_email: string | null;
  contact_phone: string | null;
  whatsapp: string | null;
  low_stock_at: number;
};

/** Used until the store_settings table exists or if Supabase can't be reached. */
export const DEFAULT_SETTINGS: StoreSettings = {
  store_name: "Emerald Belts",
  announcement: "Free shipping over Rs 3,000 · 60-night fit guarantee",
  shipping_fee: 250,
  free_shipping_at: 3000,
  cod_enabled: true,
  transfer_enabled: true,
  transfer_details: "Send the total to our JazzCash / Easypaisa / bank account and WhatsApp us the receipt with your order number.",
  contact_email: null,
  contact_phone: null,
  whatsapp: null,
  low_stock_at: 5,
};

export const SETTINGS_FIELDS = "store_name,announcement,shipping_fee,free_shipping_at,cod_enabled,transfer_enabled,transfer_details,contact_email,contact_phone,whatsapp,low_stock_at";

export const normalizeSettings = (r: Partial<StoreSettings>): StoreSettings => ({
  ...DEFAULT_SETTINGS,
  ...r,
  shipping_fee: Number(r.shipping_fee ?? DEFAULT_SETTINGS.shipping_fee),
  free_shipping_at: Number(r.free_shipping_at ?? DEFAULT_SETTINGS.free_shipping_at),
});

/** Server-side read of the store settings (refreshed at most once a minute, or on demand from the admin panel). */
export async function getSettings(): Promise<StoreSettings> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return DEFAULT_SETTINGS;
  try {
    const res = await fetch(`${url}/rest/v1/store_settings?select=${SETTINGS_FIELDS}&id=eq.1`, {
      headers: { apikey: key },
      next: { revalidate: 60 },
    });
    if (!res.ok) return DEFAULT_SETTINGS;
    const [row] = (await res.json()) as Partial<StoreSettings>[];
    return row ? normalizeSettings(row) : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** wa.me link from a Pakistani or international number ("0300 1234567" → 923001234567). */
export function whatsappLink(phone: string | null | undefined, text?: string) {
  if (!phone) return null;
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = "92" + d.slice(1);
  if (d.length < 10) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
