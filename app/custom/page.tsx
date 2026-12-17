import { CustomStudio } from "@/components/custom";
export const metadata = {
  title: "Custom flower studio",
  description:
    "Share your occasion and a short design brief with The Global Hook custom flower studio.",
  alternates: { canonical: "/custom" },
};
export default async function Custom({
  searchParams,
}: {
  searchParams: Promise<{ piece?: string }>;
}) {
  const q = await searchParams;
  return <CustomStudio piece={String(q.piece || "").slice(0, 160)} />;
}
