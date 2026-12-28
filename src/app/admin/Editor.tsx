"use client";
import { useState, useEffect, useRef, useTransition } from "react";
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
// Short values sit beside the writing area.
const aside = new Set([
  "published",
  "is_weekly_pick",
  "is_upcoming",
  "is_free",
  "is_active",
  "status",
  "published_at",
  "slug",
  "code",
  "topic",
  "difficulty",
  "role_tags",
  "tags",
  "category",
  "semester",
  "session_type",
  "resource_type",
  "cohort",
  "batch_year",
  "display_order",
  "track",
  "phase_number",
  "step_order",
  "team_size",
  "location_mode",
]);
const names: Record<string, string> = {
  statement_md: "Problem",
  hint_md: "Hint",
  solution_md: "Solution",
  summary_md: "Summary",
  content_md: "Article",
  objectives_md: "What to do",
  quick_answer: "Answer",
  slug: "Page address",
  is_weekly_pick: "Problem of the week",
  is_upcoming: "Show under upcoming",
  is_free: "Free to read",
  is_active: "Show on the site",
  held_at: "Starts",
  published_at: "Publish date",
};
const hints: Record<string, string> = {
  slug: "Lowercase letters, numbers and hyphens. This becomes the link.",
  code: "For example PROB-037.",
  quick_answer: "A number or fraction. Visitors can check against it.",
  statement_md: "Write maths between dollar signs, such as $x^2$.",
};
function state(row: Row) {
  if (row.status) return readable(String(row.status));
  if (row.submitted) return "In review";
  if (row.published === false) return "Draft";
  if (row.published_at && Date.parse(String(row.published_at)) > Date.now())
    return "Scheduled";
  if (row.published) return "Published";
  if ("is_active" in row) return row.is_active ? "Active" : "Hidden";
  return "";
}
function details(row: Row) {
  return [row.code, row.topic, row.difficulty, row.semester, row.role_title]
    .filter((v) => typeof v === "string" && v)
    .map((v) => (/^PROB-/.test(String(v)) ? String(v) : readable(String(v))))
    .join(", ");
}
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
function title(row: Row) {
  return String(
    row.title ??
      row.name ??
      row.caption ??
      row.message ??
      row.key ??
      row.public_id ??
      row.step_id,
  );
}
function ordered(fields: Field[], side: boolean) {
  const first = ["published", "title", "name"];
  return fields
    .filter((f) => aside.has(f.key) === side)
    .sort((a, b) => +first.includes(b.key) - +first.includes(a.key));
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
  const pendingReview = (r: Row) =>
    r.status === "pending_review" || r.submitted === true;
  const [shown, filter] = useState(review ? "review" : ""),
    [query, search] = useState(""),
    [dirty, touch] = useState(false);
  const states = [...new Set(rows.map(state))].filter(Boolean).sort();
  const matching = rows.filter(
    (r) =>
      (!shown ||
        (shown === "review" ? pendingReview(r) : state(r) === shown)) &&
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
    if (!edit || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    // Links inside the admin area change page without unloading it.
    const leave = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (
        link &&
        link.getAttribute("target") !== "_blank" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !confirm("Discard your unsaved changes?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", leave, true);
    };
  }, [edit, dirty]);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);
  async function draw(key: string, form: HTMLFormElement) {
    try {
      const node = await preview(String(new FormData(form).get(key)));
      render({ key, node });
    } catch {
      show("Preview unavailable.");
    }
  }
  // Suggest an address from the title until someone edits it, and keep an open preview current.
  function follow(e: React.FormEvent<HTMLFormElement>) {
    const input = e.target as HTMLInputElement,
      form = e.currentTarget;
    if (input.name === "slug") input.dataset.edited = "true";
    const slug = form.elements.namedItem("slug") as HTMLInputElement | null;
    if (input.name === "title" && slug && edit?.create && !slug.dataset.edited)
      slug.value = input.value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    if (rendered && input.name === rendered.key) {
      clearTimeout(typing.current);
      typing.current = setTimeout(() => void draw(rendered.key, form), 700);
    }
  }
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
        touch(false);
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
      touch(true);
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
      {!edit && (
        <div className="toolbar">
          <input
            type="search"
            placeholder="Find an entry…"
            aria-label="Find an entry"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          {states.length > 1 || shown ? (
            <select
              aria-label="Status"
              value={shown}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All ({rows.length})</option>
              <option value="review">
                Needs review ({rows.filter(pendingReview).length})
              </option>
              {states
                .filter((v) => v !== "In review" && v !== "Pending review")
                .map((v) => (
                  <option key={v} value={v}>
                    {v} ({rows.filter((r) => state(r) === v).length})
                  </option>
                ))}
            </select>
          ) : null}
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => {
              show("");
              touch(false);
              set(empty());
            }}
          >
            New entry
          </button>
        </div>
      )}
      {section === "photos" && !edit && (
        <details className="gallery-upload">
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
          onInput={(e) => {
            touch(true);
            follow(e);
          }}
          onSubmit={(e) => {
            e.preventDefault();
            submit(new FormData(e.currentTarget));
          }}
        >
          <h2 className="entry-name">
            {edit.create ? "New entry" : title(edit.data)}
          </h2>
          <fieldset className="editor-form" disabled={busy}>
            {[false, true].map((side) => (
              <div key={String(side)} className={side ? "side" : "main"}>
                {ordered(fields, side).map(
                  ({ key, type, options, required, choices }) => {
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
                      <div
                        key={key}
                        className={
                          type === "boolean" ? "field-row toggle" : "field-row"
                        }
                      >
                        <label>
                          {names[key] ?? readable(key)}{" "}
                          {type === "array" && "(comma-separated)"}{" "}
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
                              name={key}
                              type="checkbox"
                              defaultChecked={!!value}
                            />
                          ) : key.endsWith("_md") || key === "description" ? (
                            <textarea
                              {...props}
                              className={
                                key.endsWith("_md") ? "writing" : undefined
                              }
                              rows={key === "content_md" ? 18 : 6}
                            />
                          ) : (
                            <input
                              {...props}
                              onChange={(e) => {
                                if (media[key]) {
                                  const hidden =
                                    e.target.form?.elements.namedItem(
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
                        {hints[key] && <small>{hints[key]}</small>}
                        {key.endsWith("_md") && (
                          <>
                            <button
                              type="button"
                              className="btn small mt-2"
                              onClick={(e) => {
                                if (rendered?.key === key)
                                  return render(undefined);
                                void draw(key, e.currentTarget.form!);
                              }}
                            >
                              {rendered?.key === key
                                ? "Close preview"
                                : "Preview"}
                            </button>
                            {rendered?.key === key && (
                              <div
                                className="live-preview"
                                aria-label="Preview"
                              >
                                {rendered.node}
                              </div>
                            )}
                          </>
                        )}
                        {media[key] && !writer && (
                          <input
                            type="file"
                            accept={
                              key.includes("pdf")
                                ? "application/pdf"
                                : "image/*"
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
                  },
                )}
                {side && writer && (
                  <div className="field-row toggle">
                    <label>
                      Submit for review when saved
                      <input type="checkbox" name="submit_review" />
                    </label>
                  </div>
                )}
                {side && section === "research" && !writer && (
                  <p>
                    Check Published and set a future date in IST to schedule.
                    Leave the date blank for immediate publication. Save
                    unchecked to return a draft for edits.
                  </p>
                )}
              </div>
            ))}
            <div className="save-bar">
              <p role="status">{message || (dirty ? "Unsaved changes" : "")}</p>
              <button className="btn primary">
                {busy ? "Working…" : writer ? "Save draft" : "Save entry"}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  if (dirty && !confirm("Discard your unsaved changes?"))
                    return;
                  render(undefined);
                  set(undefined);
                  touch(false);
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
          <div className="record" key={String(row.id ?? row.key ?? i)}>
            <div className="record-name">
              <strong>{title(row)}</strong>
              {details(row) && <small>{details(row)}</small>}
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
            </div>
            {state(row) ? (
              <span className="badge" data-state={state(row)}>
                {state(row)}
              </span>
            ) : (
              <span />
            )}
            <div className="actions">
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
                    touch(false);
                    show("");
                  }}
                >
                  {row.submitted ? "Review" : "Edit"}
                </button>
              )}
              {!writer && (
                <button
                  disabled={busy}
                  className="btn small danger"
                  onClick={() => mutate(row, "delete")}
                >
                  Delete
                </button>
              )}
            </div>
          </div>
        ))
      ) : (
        <p className="blank">
          {shown || query
            ? "No matching entries."
            : "Nothing here yet. Add the first entry."}
        </p>
      )}
    </div>
  );
}
