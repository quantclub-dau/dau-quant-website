"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { save } from "./actions";
import { readable, type Catalog } from "@/lib/schema";
const names = {
  hero: ["Homepage", "The heading, introduction and buttons at the top"],
  about: ["About and joining", "The text on the About page"],
  social_links: [
    "Contact and social links",
    "Shown on the About page and in the footer",
  ],
  league: ["Quant League", "Show or hide the Codeforces coding board"],
  marquee_items: ["Subjects", "The list of topics on the homepage"],
  navigation: ["Navigation", "The names in the top menu"],
  workbench: [
    "Workbench",
    "What the interactive panel on the homepage starts with",
  ],
  telemetry: ["Market data", "Delayed prices, if a provider is connected"],
};
const social = {
  email: "Public email",
  join_url: "Registration link",
  linkedin_url: "LinkedIn",
  instagram_url: "Instagram",
  github_url: "GitHub",
  discord_url: "Discord",
  whatsapp_url: "WhatsApp",
};
const labels: Record<string, string> = {
  ...social,
  vision_md: "What we study",
  how_to_join_md: "How to join",
  primary_cta: "Roadmaps button",
  secondary_cta: "Workbench button",
  sigma_default: "Starting volatility",
  kicker: "University label",
  headline_prefix: "First line",
  headline_highlight: "Highlighted line",
  show_coding_board: "Show the Codeforces coding board to visitors",
  show_market_quotes: "Show delayed market data when a provider is connected",
};
export default function Settings({
  initial,
  existing,
}: {
  initial: Catalog["settings"];
  existing: string[];
}) {
  const [message, show] = useState(""),
    [pending, start] = useTransition();
  const router = useRouter();
  return (
    <section>
      {(Object.keys(names) as (keyof typeof names)[]).map((key) => {
        const data = initial[key];
        const fields =
          key === "social_links" ? Object.keys(social) : Object.keys(data);
        return (
          <details key={key} onToggle={() => show("")}>
            <summary>
              <span>
                <span>{names[key][0]}</span>
                <small>{names[key][1]}</small>
              </span>
            </summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const value = Array.isArray(data)
                  ? String(form.get("items"))
                      .split("\n")
                      .map((s) => s.trim())
                      .filter(Boolean)
                  : Object.fromEntries(
                      fields
                        .map((f) => [
                          f,
                          f.startsWith("show_")
                            ? form.has(f)
                            : f === "sigma_default"
                              ? Number(form.get(f))
                              : String(form.get(f) ?? "").trim(),
                        ])
                        .filter(([, v]) => v !== ""),
                    );
                start(async () => {
                  try {
                    const error = await save(
                      "settings",
                      { key, value_json: value },
                      existing.includes(key) ? "update" : "create",
                    );
                    show(error || "Saved. It’s on the site now.");
                    if (!error) router.refresh();
                  } catch {
                    show("Couldn’t save. Please retry.");
                  }
                });
              }}
            >
              <fieldset disabled={pending} className="grid gap-5 py-5">
                {Array.isArray(data) ? (
                  <label>
                    One subject per line, up to ten
                    <textarea
                      rows={8}
                      name="items"
                      required
                      defaultValue={data.join("\n")}
                    />
                  </label>
                ) : (
                  fields.map((f) => {
                    const v = (data as Record<string, unknown>)[f];
                    const props = {
                      name: f,
                      defaultValue: String(v ?? ""),
                      required: key !== "social_links",
                    };
                    return (
                      <label key={f}>
                        {labels[f] ?? readable(f)}
                        {typeof v === "boolean" ? (
                          <input
                            className="ml-3"
                            name={f}
                            type="checkbox"
                            defaultChecked={v}
                          />
                        ) : f === "default_tab" ? (
                          <select {...props}>
                            <option value="stoch">Stochastic lab</option>
                            <option value="book">Order book</option>
                            <option value="puzzle">Puzzle</option>
                          </select>
                        ) : f.endsWith("_md") || f === "description" ? (
                          <textarea {...props} rows={4} />
                        ) : (
                          <input
                            {...props}
                            type={
                              f === "email"
                                ? "email"
                                : f.endsWith("_url")
                                  ? "url"
                                  : typeof v === "number"
                                    ? "number"
                                    : "text"
                            }
                            step={f === "sigma_default" ? "any" : undefined}
                          />
                        )}
                      </label>
                    );
                  })
                )}
                <div className="actions">
                  <button className="btn primary">
                    {pending ? "Saving…" : "Save changes"}
                  </button>
                  <span role="status">{message}</span>
                </div>
              </fieldset>
            </form>
          </details>
        );
      })}
    </section>
  );
}
