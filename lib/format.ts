export const formatPrice = (n: number) => {
  const v = Math.round(n * 100) / 100;
  return Number.isInteger(v) ? `$${v}` : `$${v.toFixed(2)}`;
};
