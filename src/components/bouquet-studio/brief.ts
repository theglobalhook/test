import { api } from "@/components/store";
import { budgetBands, exactBudget } from "@/lib/bouquet-budget";
export const newDraft = {
  shape: "",
  note: "",
  band: "",
  exact: "",
  name: "",
  email: "",
  phone: "",
  occasion: "",
  date: "",
  quantity: "1",
};
export type Draft = typeof newDraft;
export function budgetOf(d: Draft) {
  if (d.band === "exact") return exactBudget(d.exact);
  return budgetBands.find((label) => label === d.band) ?? "";
}
export async function sendBrief(
  d: Draft,
  photos: File[],
  piece: string,
  requestKey: string,
) {
  const body = new FormData();
  const fields = {
    bouquetType: d.shape,
    instructions: d.note.trim(),
    budget: budgetOf(d),
    name: d.name.trim(),
    email: d.email.trim(),
    phone: d.phone.trim(),
    date: d.date,
    quantity: d.quantity,
    requestKey,
  };
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  if (d.occasion) body.set("occasion", d.occasion);
  if (piece) body.set("startingPiece", piece);
  for (const photo of photos) body.append("images", photo, photo.name);
  const receipt = await api<{ id: string }>("custom/create", body);
  if (!receipt?.id)
    throw Error(
      "The store could not confirm your request. Try again to check the same brief.",
    );
  return receipt;
}
