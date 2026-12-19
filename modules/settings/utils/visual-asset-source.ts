import { getCldImageUrl } from "next-cloudinary";

export function visualAssetSource(value: string | null | undefined) {
  const source = value?.trim();
  if (!source || source === "undefined" || source === "null") return undefined;

  // The original upload flow stored paths relative to public/.
  if (source.startsWith("uploads/")) return `/${source}`;
  if (source.startsWith("/") || /^https?:\/\//i.test(source)) return source;

  return getCldImageUrl({ src: source, format: "default", quality: "default" });
}
