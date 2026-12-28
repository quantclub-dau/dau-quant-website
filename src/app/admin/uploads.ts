import type { Section } from "./sections";
// Each picture or file link, and the field that holds its Cloudinary name.
export const media: Record<string, string> = {
  image_url: "public_id",
  avatar_url: "avatar_public_id",
  cover_image_url: "cover_public_id",
  slides_pdf_url: "slides_pdf_public_id",
  pdf_url: "pdf_public_id",
};
export async function uploadFile(file: File, key: string, section: Section) {
  if (
    key.includes("pdf")
      ? file.type !== "application/pdf"
      : !["image/jpeg", "image/webp", "image/png", "image/avif"].includes(
          file.type,
        )
  )
    throw Error("Unsupported file");
  const folder =
    "dau-quant/" +
    (key.includes("pdf")
      ? "pdfs"
      : section === "research"
        ? "blog"
        : section === "team"
          ? "team"
          : "sessions");
  const res = await fetch("/api/admin/cloudinary-sign", {
    method: "POST",
    body: JSON.stringify({ folder, resource_type: "image" }),
  });
  if (!res.ok) throw Error();
  const config = await res.json(),
    body = new FormData();
  body.set("file", file);
  body.set("api_key", config.apiKey);
  for (const k of ["signature", "timestamp", "folder"]) body.set(k, config[k]);
  const result = await fetch(
    "https://api.cloudinary.com/v1_1/" + config.cloudName + "/image/upload",
    { method: "POST", body },
  );
  if (!result.ok) throw Error();
  const data = await result.json();

  if (typeof data.public_id !== "string" || typeof data.secure_url !== "string")
    throw Error("Missing upload details");
  return data;
}
