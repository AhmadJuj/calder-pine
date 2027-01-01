export const STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled", "returned"] as const;
export type Status = (typeof STATUSES)[number];
export const PAYMENT_STATUSES = ["unpaid", "paid", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type PaymentMethod = "cod" | "transfer";

export const STATUS_LABEL: Record<Status, string> = {
  new: "New", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned",
};
export const METHOD_LABEL: Record<PaymentMethod, string> = { cod: "Cash on delivery", transfer: "Transfer" };

export type OrderItem = { name: string; unit_price: number; qty: number; product_id: number | null };
export type OrderEvent = { id: number; created_at: string; actor: string | null; message: string };
export type Order = {
  id: string; number: number; created_at: string; updated_at: string | null;
  status: Status; payment_method: PaymentMethod; payment_status: PaymentStatus;
  customer_name: string; email: string; phone: string | null;
  address: string; city: string; postal_code: string | null; country: string; notes: string | null;
  subtotal: number; shipping: number; total: number;
  receipt_at?: string | null;
  courier: string | null; tracking_number: string | null; admin_note: string | null;
  order_items: OrderItem[];
};

export const ORDER_SELECT = "*, order_items(name, unit_price, qty, product_id)";

export const toOrder = (o: Order): Order => ({
  ...o,
  subtotal: Number(o.subtotal), shipping: Number(o.shipping), total: Number(o.total),
  payment_method: o.payment_method ?? "cod", payment_status: o.payment_status ?? "unpaid",
  order_items: (o.order_items ?? []).map((i) => ({ ...i, unit_price: Number(i.unit_price) })),
});

export const itemCount = (o: Order) => o.order_items.reduce((n, i) => n + i.qty, 0);
export const counts = (o: Order) => o.status !== "cancelled" && o.status !== "returned";

export const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Downloads rows as a CSV file that opens cleanly in Excel / Google Sheets. */
export function downloadCsv(filename: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheets running text as a formula
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
