"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { dateLabel, readable } from "@/lib/schema";
import { save } from "./actions";
import {
  fieldName,
  hints,
  layouts,
  publicPath,
  reach,
  reachName,
  title,
  type Reach,
  type Row,
} from "./entries";
import { preview } from "./preview";
import type { Section } from "./sections";
import { media, uploadFile } from "./uploads";
import { useUnsaved } from "./useUnsaved";

export type Field = {
  key: string;
  type: string;
  required?: boolean;
  options?: string[];
  choices?: { id: string; title: string }[];
};
export type Done = { text: string; href?: string };
type Goal = "keep" | "publish" | "off" | "submit";

const explain: Record<Reach, string> = {
  live: "Students can see this. Your changes appear when you save.",
  scheduled: "It appears by itself on the date you set.",
  review: "Students can’t see this yet. Check it, then publish it.",
  draft: "Students can’t see this until you publish it.",
  hidden: "Students can’t see this until you publish it again.",
  rejected: "Students can’t see this. Publish it if you change your mind.",
  always: "This section has no drafts. Students see it when you save.",
};
// Short lists people type again and again are suggested from earlier entries.
const suggested = new Set([
  "topic",
  "semester",
  "location_mode",
  "eligibility",
  "author_org",
  "organizer",
  "venue",
  "batch_year",
]);
const local = (iso: unknown) =>
  iso
    ? new Date(Date.parse(String(iso)) + 19800000).toISOString().slice(0, 16)
    : "";

export default function EntryForm({
  section,
  writer,
  create,
  initial: given,
  rows,
  fields,
  onClose,
}: {
  section: Exclude<Section, "settings">;
  writer: boolean;
  create: boolean;
  initial: Row;
  rows: Row[];
  fields: Field[];
  onClose: (done?: Done) => void;
}) {
  // Keeps one ID while a new entry is open, so a second try can’t add it twice.
  const [initial] = useState(given);
  const layout = layouts[section];
  const keys = new Set(fields.map((f) => f.key));
  // The column that decides whether students see this entry, if the section has one.
  const flag = ["published", "is_active", "status"].find((k) => keys.has(k));
  const drafts = writer || !!flag;
  const state: Reach = !drafts ? "always" : create ? "draft" : reach(initial);
  const shown = state === "live" || state === "scheduled";
  const [dirty, touch] = useState(false),
    [error, fail] = useState(""),
    [note, tell] = useState(""),
    [pending, start] = useTransition(),
    [uploading, upload] = useState(false),
    [rendered, render] = useState<{ key: string; node: React.ReactNode }>(),
    [pictures, picture] = useState<Record<string, string>>({});
  // Stays locked after a save until the list replaces this form.
  const [finished, finish] = useState(false);
  const busy = pending || uploading || finished;
  const heading = useRef<HTMLHeadingElement>(null);
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useUnsaved(dirty);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
    return () => clearTimeout(typing.current);
  }, []);

  async function draw(key: string, form: HTMLFormElement) {
    try {
      const node = await preview(String(new FormData(form).get(key)));
      render({ key, node });
    } catch {
      tell("Preview unavailable.");
    }
  }
  // Suggest an address from the title until someone edits it, and keep an open preview current.
  function follow(e: React.FormEvent<HTMLFormElement>) {
    const input = e.target as HTMLInputElement,
      form = e.currentTarget;
    if (input.name === "slug") input.dataset.edited = "true";
    const slug = form.elements.namedItem("slug") as HTMLInputElement | null;
    if (input.name === "title" && slug && create && !slug.dataset.edited)
      slug.value = input.value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    if (rendered && input.name === rendered.key) {
      clearTimeout(typing.current);
      typing.current = setTimeout(() => void draw(rendered.key, form), 700);
    }
  }
  // Problem topics are stored like expected_value and shown as words.
  const worded = (key: string) => section === "problems" && key === "topic";
  function read(form: FormData, goal: Goal) {
    const row: Row = { id: initial.id };
    if (writer) row.submitted = goal === "submit";
    for (const { key, type } of fields) {
      const v = String(form.get(key) ?? "").trim();
      if (key === flag) continue;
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
            : worded(key)
              ? v.toLowerCase().replace(/\s+/g, "_")
              : v;
    }
    const on = goal === "publish" || (goal === "keep" && shown);
    if (flag === "status")
      row.status = on
        ? "active"
        : goal === "off"
          ? "archived"
          : (initial.status ?? "pending_review");
    else if (flag) row[flag] = on;
    else if (writer) row.published = false;
    return row;
  }
  function outcome(row: Row, goal: Goal): Done {
    const name = "“" + title(row, choices) + "”";
    if (goal === "submit") return { text: name + " is waiting for an editor." };
    if (!drafts)
      return { text: name + " is saved.", href: publicPath(section, row) };
    if (goal === "off")
      return {
        text:
          name +
          " is off the site. It stays here, so you can publish it again.",
      };
    const now = reach(row);
    return now === "live"
      ? {
          text:
            name + (shown ? " is updated on the site." : " is on the site."),
          href: publicPath(section, row),
        }
      : now === "scheduled"
        ? {
            text:
              name +
              " will appear on " +
              dateLabel(String(row.published_at)) +
              ".",
          }
        : {
            text:
              name +
              " is saved as a draft. Students can’t see it until " +
              (writer ? "an editor publishes it." : "you publish it."),
          };
  }
  function send(row: Row, mode: "create" | "update" | "delete", done: Done) {
    const replaced = Object.values(media)
      .map((k) =>
        initial[k] && (mode === "delete" || row[k] !== initial[k])
          ? initial[k]
          : null,
      )
      .filter(Boolean);
    const clean =
      mode === "update" &&
      !writer &&
      replaced.length > 0 &&
      confirm(
        "Also delete the old file from Cloudinary, if nothing else uses it?",
      );
    fail("");
    start(async () => {
      try {
        const problem = await save(section, row, mode);
        if (problem) return fail(problem);
        if (clean)
          for (const public_id of replaced) {
            const result = await fetch("/api/admin/cloudinary-delete", {
              method: "POST",
              body: JSON.stringify({ public_id, resource_type: "image" }),
            }).catch(() => null);
            if (!result?.ok)
              done.text += " The old file is still in Cloudinary.";
          }
        touch(false);
        finish(true);
        onClose(done);
      } catch {
        fail("Couldn’t save. Check your connection and try again.");
      }
    });
  }
  async function attach(file: File, key: string, form: HTMLFormElement) {
    upload(true);
    fail("");
    tell("Uploading…");
    try {
      const data = await uploadFile(file, key, section);
      (form.elements.namedItem(key) as HTMLInputElement).value =
        data.secure_url;
      const id = form.elements.namedItem(media[key]) as HTMLInputElement;
      if (id) id.value = data.public_id;
      picture((p) => ({ ...p, [key]: data.secure_url }));
      touch(true);
      tell("File uploaded. Save to keep it.");
    } catch {
      tell("");
      fail(
        "Couldn’t upload that file. Try a JPG, PNG or PDF, or paste a link.",
      );
    } finally {
      upload(false);
    }
  }
  const choices = Object.fromEntries(fields.map((f) => [f.key, f.choices]));
  const placed = [
    ...layout.main,
    ...(layout.side ?? []),
    ...(layout.more ?? []),
  ];
  const at = (list: string[]) =>
    list.flatMap((k) => fields.find((f) => f.key === k) ?? []);
  const rest = fields.filter(
    (f) =>
      !placed.includes(f.key) && f.key !== flag && !f.key.endsWith("public_id"),
  );
  function draft(field: Field) {
    const { key, type, options, required } = field;
    const value = initial[key];
    const name = fieldName(key);
    const isDate = key.endsWith("_at");
    const list =
      suggested.has(key) &&
      [...new Set(rows.map((r) => r[key]).filter(Boolean))].map((v) =>
        worded(key) ? readable(String(v)) : String(v),
      );
    const props = {
      name: key,
      defaultValue: isDate
        ? local(value)
        : worded(key)
          ? readable(String(value ?? ""))
          : String(value ?? ""),
      required,
    };
    const image = !key.includes("pdf") && media[key];
    const picked = pictures[key] ?? String(value ?? "");
    if (type === "boolean")
      return (
        <div key={key} className="field-row toggle">
          <label>
            {name}
            <input name={key} type="checkbox" defaultChecked={!!value} />
          </label>
          {hints[key] && <small>{hints[key]}</small>}
        </div>
      );
    return (
      <div key={key} className="field-row">
        <label>
          {name}
          {isDate && " (IST)"}
          {type === "array" && ", separated by commas"}
          {!required && <span className="optional"> optional</span>}
          {field.choices ? (
            <select {...props}>
              <option value="">Choose one</option>
              {field.choices.map((c) => (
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
          ) : key.endsWith("_md") ||
            ["description", "summary", "message", "excerpt"].includes(key) ? (
            <textarea
              {...props}
              className={key.endsWith("_md") ? "writing" : undefined}
              rows={
                key === "content_md"
                  ? 18
                  : key === "hint_md" || !key.endsWith("_md")
                    ? 3
                    : 6
              }
            />
          ) : (
            <input
              {...props}
              list={list ? "known-" + key : undefined}
              onChange={(e) => {
                if (!media[key]) return;
                const hidden = e.target.form?.elements.namedItem(
                  media[key],
                ) as HTMLInputElement;
                if (hidden) hidden.value = "";
                const next = e.target.value;
                picture((p) => ({ ...p, [key]: next }));
              }}
              placeholder={
                media[key] && !writer
                  ? "Upload below, or paste a link"
                  : undefined
              }
              type={
                isDate
                  ? "datetime-local"
                  : (key === "url" || key.endsWith("_url")) &&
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
        {list && (
          <datalist id={"known-" + key}>
            {list.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        )}
        {hints[key] && <small>{hints[key]}</small>}
        {key.endsWith("_md") && (
          <>
            <button
              type="button"
              className="btn small mt-2"
              aria-label={
                (rendered?.key === key ? "Close preview of " : "Preview ") +
                name.toLowerCase()
              }
              onClick={(e) => {
                if (rendered?.key === key) return render(undefined);
                void draw(key, e.currentTarget.form!);
              }}
            >
              {rendered?.key === key ? "Close preview" : "Preview"}
            </button>
            {rendered?.key === key && (
              <div className="live-preview" aria-label="Preview">
                {rendered.node}
              </div>
            )}
          </>
        )}
        {media[key] && (
          <div className="field-file">
            {image &&
              /^(https:\/\/res\.cloudinary\.com|\/team)\/./.test(picked) && (
                <Image src={picked} alt="" width={96} height={72} unoptimized />
              )}
            {!writer && (
              <input
                type="file"
                accept={image ? "image/*" : "application/pdf"}
                aria-label={"Upload " + name.toLowerCase()}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) attach(f, key, e.target.form!);
                }}
              />
            )}
          </div>
        )}
      </div>
    );
  }
  const name = title(initial);
  const side = at(layout.side ?? []),
    more = at(layout.more ?? []);
  return (
    <form
      onInput={(e) => {
        touch(true);
        follow(e);
      }}
      // A required field may sit in the closed block, where the browser can’t point at it.
      onInvalidCapture={(e) => {
        const box = (e.target as Element).closest("details");
        if (box) box.open = true;
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const by = (e.nativeEvent as SubmitEvent)
          .submitter as HTMLButtonElement | null;
        const goal = (by?.value || "keep") as Goal;
        const row = read(new FormData(e.currentTarget), goal);
        send(row, create ? "create" : "update", outcome(row, goal));
      }}
    >
      <button type="button" className="back" onClick={() => leave()}>
        Back to the list
      </button>
      <h2 className="entry-name" tabIndex={-1} ref={heading}>
        {create ? "New " + layout.one : name}
      </h2>
      <p className="entry-state">
        {reachName[state] && (
          <span className="badge" data-state={state}>
            {create ? "New" : reachName[state]}
          </span>
        )}
        {writer
          ? "Only you and the editors can see this. Submit it when it’s ready."
          : explain[state]}
      </p>
      <fieldset className="editor-form" disabled={busy}>
        <div className="main">
          {at(layout.main).map(draft)}
          {rest.map(draft)}
          {fields
            .filter((f) => f.key.endsWith("public_id"))
            .map((f) => (
              <input
                key={f.key}
                name={f.key}
                type="hidden"
                defaultValue={String(initial[f.key] ?? "")}
              />
            ))}
        </div>
        {side.length > 0 && <div className="side">{side.map(draft)}</div>}
        {more.length > 0 && (
          <details className="more">
            <summary>{layout.moreLabel}</summary>
            <div>{more.map(draft)}</div>
          </details>
        )}
        <div className="save-bar">
          <p role={error ? "alert" : "status"}>
            {error || note || (dirty ? "Unsaved changes" : "")}
          </p>
          {!create && !writer && (
            <button
              type="button"
              className="btn danger"
              onClick={() =>
                confirm(
                  "Delete “" + name + "”? You can restore it from History.",
                ) &&
                send(initial, "delete", { text: "“" + name + "” is deleted." })
              }
            >
              Delete
            </button>
          )}
          {/* The first submit button also answers the Enter key, so it never publishes. */}
          <button
            className={drafts && !shown ? "btn" : "btn primary"}
            value="keep"
          >
            {busy
              ? "Working…"
              : !drafts
                ? create
                  ? "Add " + layout.one
                  : "Save changes"
                : shown
                  ? "Save changes"
                  : !writer && initial.submitted
                    ? "Return to the writer"
                    : "Save draft"}
          </button>
          {shown && (
            <button className="btn" value="off">
              Take off the site
            </button>
          )}
          {drafts && !shown && (
            <button
              className="btn primary"
              value={writer ? "submit" : "publish"}
            >
              {writer ? "Submit for review" : "Publish"}
            </button>
          )}
        </div>
      </fieldset>
    </form>
  );
  function leave() {
    if (!dirty || confirm("Discard your unsaved changes?")) onClose();
  }
}
