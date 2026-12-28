"use client";
import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { preview } from "./preview";
const media: Record<string, string> = {
  image_url: "public_id",
  avatar_url: "avatar_public_id",
  cover_image_url: "cover_public_id",
  slides_pdf_url: "slides_pdf_public_id",
  pdf_url: "pdf_public_id",
};
import { save } from "./actions";
import type { Section } from "./sections";
import { readable } from "@/lib/schema";
export type Field = {
  key: string;
  type: string;
  required?: boolean;
  options?: string[];
  choices?: { id: string; title: string }[];
};
type Row = Record<string, unknown>;
type Edit = { data: Row; create: boolean };
async function uploadFile(file: File, key: string, section: Section) {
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
function empty(): Edit {
  return {
    data: {
      id: crypto.randomUUID(),
      status: "pending_review",
      display_order: 100,
    },
    create: true,
  };
}
export default function Editor({
  writer,
  create,
  review,
  section,
  fields,
  rows,
}: {
  writer: boolean;
  create: boolean;
  review: boolean;
  section: Section;
  fields: Field[];
  rows: Row[];
}) {
  const [rendered, render] = useState<{ key: string; node: React.ReactNode }>();
  const [queue, filter] = useState(review),
    [query, search] = useState("");
  const pendingReview = (r: Row) =>
    r.status === "pending_review" || r.submitted === true;
  const matching = rows.filter(
    (r) =>
      (!queue || pendingReview(r)) &&
      [
        r.title,
        r.code,
        r.slug,
        r.name,
        r.message,
        r.caption,
        r.organizer,
        r.public_id,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const [edit, set] = useState<Edit | undefined>(() =>
      create ? empty() : undefined,
    ),
    [message, show] = useState(""),
    [pending, start] = useTransition(),
    [uploading, upload] = useState(false);
  const router = useRouter(),
    busy = pending || uploading;
  useEffect(() => {
    if (!edit) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edit]);
  function mutate(row: Row, mode: "create" | "update" | "delete") {
    if (
      mode === "delete" &&
      !confirm("Delete this entry? Recover it from Activity if needed.")
    )
      return;
    const before = mode === "delete" ? row : edit?.data;
    const replaced = Object.values(media)
      .map((k) =>
        before?.[k] && (mode === "delete" || row[k] !== before[k])
          ? before[k]
          : null,
      )
      .filter(Boolean);
    const clean =
      mode === "update" &&
      !writer &&
      replaced.length > 0 &&
      confirm(
        "Also remove the detached file from Cloudinary if no record still uses it?",
      );
    start(async () => {
      try {
        const error = await save(section, row, mode);
        if (error) return show(error);
        show(mode === "delete" ? "Deleted." : "Saved.");
        if (clean)
          for (const public_id of replaced) {
            const result = await fetch("/api/admin/cloudinary-delete", {
              method: "POST",
              body: JSON.stringify({ public_id, resource_type: "image" }),
            }).catch(() => null);
            if (!result?.ok)
              show(
                "Entry updated. Media retained. Check references and Cloudinary.",
              );
          }
        render(undefined);
        set(undefined);
        router.refresh();
      } catch {
        show("Couldn’t save. Check the connection and retry.");
      }
    });
  }
  function submit(form: FormData) {
    if (!edit) return;
    const row: Row = {
      id: edit.data.id,
      published: false,
      submitted: writer && form.has("submit_review"),
    };
    for (const field of fields) {
      const { key, type } = field,
        v = String(form.get(key) ?? "").trim();
      if (key.endsWith("_at"))
        row[key] = v ? new Date(v + "+05:30").toISOString() : null;
      else if (type === "boolean") row[key] = form.has(key);
      else if (type === "array")
        row[key] = v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      else
        row[key] = !v
          ? null
          : type === "integer" || type === "number"
            ? Number(v)
            : v;
    }
    mutate(row, edit.create ? "create" : "update");
  }
  async function send(file: File, key: string, form: HTMLFormElement) {
    upload(true);
    show("Uploading…");
    try {
      const data = await uploadFile(file, key, section);
      (form.elements.namedItem(key) as HTMLInputElement).value =
        data.secure_url;
      const id = form.elements.namedItem(media[key]) as HTMLInputElement;
      if (id) id.value = data.public_id;
      show("Uploaded. Save this entry to attach the file.");
    } catch {
      show(
        "Upload unavailable. Check the media configuration or paste a hosted URL.",
      );
    } finally {
      upload(false);
    }
  }
  return (
    <div>
      <div className="line mb-5">
        <h2>{readable(section)}</h2>
        {!edit && (
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => {
              show("");
              set(empty());
            }}
          >
            New entry
          </button>
        )}
      </div>
      {!edit && (
        <div className="editor-options">
          <input
            type="search"
            placeholder="Find an entry…"
            aria-label="Find an entry"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {!writer &&
            ["radar", "problems", "resources", "sessions", "research"].includes(
              section,
            ) && (
              <label>
                <input
                  type="checkbox"
                  checked={queue}
                  onChange={(e) => filter(e.target.checked)}
                />
                Pending review only ({rows.filter(pendingReview).length})
              </label>
            )}
        </div>
      )}
      {section === "photos" && !edit && (
        <details className="mb-5">
          <summary>Upload a gallery</summary>
          <form
            className="grid gap-4 py-4"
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
              upload(true);
              const failed: string[] = [];
              for (const [i, file] of files.entries()) {
                show("Uploading " + (i + 1) + " of " + files.length + "…");
                try {
                  const fileData = await uploadFile(
                    file,
                    "image_url",
                    "photos",
                  );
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
              show(
                files.length -
                  failed.length +
                  " saved." +
                  (failed.length
                    ? " Retry these files only — " + failed.join(", ")
                    : ""),
              );
              form.reset();
              upload(false);
              router.refresh();
            }}
          >
            <label>
              Session
              <select required name="parent" disabled={busy}>
                <option value="">Choose a session</option>
                {fields
                  .find((f) => f.key === "session_id")
                  ?.choices?.map((c) => (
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
                disabled={busy}
                accept="image/jpeg,image/webp,image/png,image/avif"
              />
            </label>
            <button className="btn primary" disabled={busy}>
              Upload photos
            </button>
          </form>
        </details>
      )}
      {!edit && <p role="status">{message}</p>}
      {edit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <fieldset className="grid gap-4" disabled={busy}>
            {fields.map(({ key, type, options, required, choices }) => {
              const value = edit.data[key];
              if (key.endsWith("public_id"))
                return (
                  <input
                    key={key}
                    name={key}
                    type="hidden"
                    defaultValue={String(value ?? "")}
                  />
                );
              const v =
                key.endsWith("_at") && value
                  ? new Date(Date.parse(String(value)) + 19800000)
                      .toISOString()
                      .slice(0, 16)
                  : String(value ?? "");
              const props = {
                name: key,
                defaultValue: v,
                required: required && type !== "array",
              };
              return (
                <div key={key}>
                  <label>
                    {readable(key)} {type === "array" && "(comma-separated)"}{" "}
                    {key.endsWith("_at") && "(IST)"}
                    {key === "key" && !edit.create ? (
                      <input {...props} readOnly />
                    ) : choices ? (
                      <select {...props}>
                        {choices.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    ) : options ? (
                      <select {...props}>
                        {options.map((o) => (
                          <option key={o} value={o}>
                            {readable(o)}
                          </option>
                        ))}
                      </select>
                    ) : type === "boolean" ? (
                      <input
                        className="ml-3"
                        name={key}
                        type="checkbox"
                        defaultChecked={!!value}
                      />
                    ) : key.endsWith("_md") || key === "description" ? (
                      <textarea {...props} rows={6} />
                    ) : (
                      <input
                        {...props}
                        onChange={(e) => {
                          if (media[key]) {
                            const hidden = e.target.form?.elements.namedItem(
                              media[key],
                            ) as HTMLInputElement;
                            if (hidden) hidden.value = "";
                          }
                        }}
                        type={
                          key.endsWith("_at")
                            ? "datetime-local"
                            : key.endsWith("_url") &&
                                key !== "link_url" &&
                                key !== "avatar_url"
                              ? "url"
                              : type === "integer"
                                ? "number"
                                : "text"
                        }
                      />
                    )}
                  </label>
                  {key.endsWith("_md") && (
                    <>
                      <button
                        type="button"
                        className="btn small mt-2"
                        onClick={(e) => {
                          const raw = String(
                            new FormData(e.currentTarget.form!).get(key),
                          );
                          start(async () => {
                            try {
                              render({ key, node: await preview(raw) });
                            } catch {
                              show("Preview unavailable.");
                            }
                          });
                        }}
                      >
                        Preview
                      </button>
                      {rendered?.key === key && rendered.node}
                    </>
                  )}
                  {media[key] && !writer && (
                    <input
                      type="file"
                      accept={
                        key.includes("pdf") ? "application/pdf" : "image/*"
                      }
                      aria-label={"Upload " + readable(key)}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) send(f, key, e.target.form!);
                      }}
                    />
                  )}
                </div>
              );
            })}
            {writer && (
              <label>
                <input type="checkbox" name="submit_review" /> Submit this draft
                for review when saved
              </label>
            )}
            {section === "research" && !writer && (
              <p>
                Check Published and set a future date in IST to schedule. Leave
                the date blank for immediate publication. Save unchecked to
                return a draft for edits.
              </p>
            )}
            <p role="status">{message}</p>
            <div className="actions">
              <button className="btn primary">
                {busy ? "Working…" : writer ? "Save draft" : "Save entry"}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  render(undefined);
                  set(undefined);
                  show("");
                }}
              >
                Cancel
              </button>
            </div>
          </fieldset>
        </form>
      ) : matching.length ? (
        matching.map((row, i) => (
          <div className="py-5 border-b border-[var(--line)]" key={i}>
            <strong>
              {String(
                row.title ??
                  row.name ??
                  row.caption ??
                  row.message ??
                  row.key ??
                  row.public_id ??
                  row.step_id,
              )}
            </strong>
            <small>
              {" "}
              {String(
                row.status ??
                  (row.submitted
                    ? "In review"
                    : row.published === false
                      ? "Draft"
                      : row.published_at &&
                          Date.parse(String(row.published_at)) > Date.now()
                        ? "Scheduled"
                        : ""),
              )}
            </small>
            {section === "radar" && (
              <p>
                {String(row.organizer)} · {String(row.eligibility)} ·{" "}
                <a
                  className="accent"
                  href={String(row.official_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Check source ↗
                </a>
              </p>
            )}
            <div className="actions mt-3">
              {row.status === "pending_review" &&
                ["active", "rejected"].map((status) => (
                  <button
                    disabled={busy}
                    className="btn small"
                    key={status}
                    onClick={() => mutate({ ...row, status }, "update")}
                  >
                    {status === "active" ? "Approve" : "Reject"}
                  </button>
                ))}
              {section !== "readings" && !(writer && row.submitted) && (
                <button
                  disabled={busy}
                  className="btn small"
                  onClick={() => {
                    set({ data: row, create: false });
                    show("");
                  }}
                >
                  {row.submitted ? "Review" : "Edit"}
                </button>
              )}
              {!writer && (
                <button
                  disabled={busy}
                  className="btn small"
                  onClick={() => mutate(row, "delete")}
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))
      ) : (
        <p>{queue || query ? "No matching entries." : "No entries yet."}</p>
      )}
    </div>
  );
}
