"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { save } from "./actions";
import type { Row } from "./entries";
import { uploadFile } from "./uploads";

export default function GalleryUpload({
  rows,
  sessions,
}: {
  rows: Row[];
  sessions: { id: string; title: string }[];
}) {
  const [busy, work] = useState(false),
    [message, show] = useState("");
  const router = useRouter();
  if (!sessions.length)
    return (
      <p className="blank">
        Photos belong to a session. Add the session first, then come back here.
      </p>
    );
  return (
    <form
      className="gallery-upload"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const values = new FormData(form);
        const files = values
          .getAll("photos")
          .filter((v): v is File => v instanceof File && !!v.size);
        if (!files.length || files.length > 20)
          return show("Choose between 1 and 20 images.");
        const session_id = String(values.get("parent"));
        let order = Math.max(
          0,
          ...rows
            .filter((r) => r.session_id === session_id)
            .map((r) => Number(r.display_order)),
        );
        work(true);
        const failed: string[] = [];
        for (const [i, file] of files.entries()) {
          show("Uploading " + (i + 1) + " of " + files.length + "…");
          try {
            const fileData = await uploadFile(file, "image_url", "photos");
            const error = await save(
              "photos",
              {
                id: crypto.randomUUID(),
                session_id,
                image_url: fileData.secure_url,
                public_id: fileData.public_id,
                display_order: ++order,
              },
              "create",
            );
            if (error) failed.push(file.name);
          } catch {
            failed.push(file.name);
          }
        }
        const saved = files.length - failed.length;
        show(
          (saved
            ? saved + (saved === 1 ? " photo" : " photos") + " added."
            : "No photo was added.") +
            (failed.length
              ? " Try these again: " + failed.join(", ") + "."
              : ""),
        );
        form.reset();
        work(false);
        router.refresh();
      }}
    >
      <h2>Upload photos</h2>
      <fieldset disabled={busy}>
        <label>
          Session
          <select required name="parent">
            <option value="">Choose a session</option>
            {sessions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Photos (up to 20)
          <input
            name="photos"
            type="file"
            multiple
            required
            accept="image/jpeg,image/webp,image/png,image/avif"
          />
        </label>
        <button className="btn primary">
          {busy ? "Uploading…" : "Upload photos"}
        </button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}
