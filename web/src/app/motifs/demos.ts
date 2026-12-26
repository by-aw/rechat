import { effects } from "@/text/effects";

/** Everything with a page of its own. */
export const demos = [...effects, "glass"] as const;
export type Demo = (typeof demos)[number];

export type TextParams = Promise<{ text?: string | string[] }>;

/** The text to try, from the address. */
export async function readText(searchParams: TextParams) {
  const { text } = await searchParams;
  return (typeof text === "string" && text.trim().slice(0, 60)) || "atelier";
}
