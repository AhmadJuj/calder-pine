const group = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Prices are in Pakistani rupees, shown as "Rs 2,499". */
export const formatPrice = (n: number) => `Rs ${group.format(Math.round(n))}`;
