export const budgetBands = [
  "Under ₹1,000",
  "₹1,000–2,500",
  "₹2,500–5,000",
  "₹5,000–10,000",
  "₹10,000+",
] as const;

export function exactBudget(value: string) {
  const amount = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(amount) || amount <= 0)
    return "";
  return "₹" + amount.toLocaleString("en-IN");
}

// Require the same canonical amount that customers see in the review.
export function isExactBudget(label: string) {
  return (
    label.startsWith("₹") &&
    label === exactBudget(label.slice(1).replaceAll(",", ""))
  );
}
