"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { restoreEntry, updateAccess } from "./actions";
import { roles, type Role } from "./sections";
import { readable } from "@/lib/schema";
export type Activity = {
  id: string;
  actor: string;
  changed_at: string;
  label: string;
  entity: string;
  event: string;
  recoverable: boolean;
};
type Person = { email: string; full_name: string; role: Role };
const can: Record<Role, string> = {
  super_admin: "Everything, including this page.",
  convener: "Write, review and publish everything on the site.",
  editor: "Write, review and publish everything on the site.",
  core_member:
    "Draft problems, resources, sessions and articles. An editor publishes them.",
  contributor: "Draft articles. An editor publishes them.",
};
export function Access({ people, email }: { people: Person[]; email: string }) {
  const [busy, start] = useTransition(),
    [message, show] = useState(""),
    [chosen, choose] = useState<Role>("contributor"),
    router = useRouter();
  function change(name: string, address: string, role: string) {
    if (
      !confirm(
        role === "revoke"
          ? "Remove " + name + "? They can no longer open the admin area."
          : "Make " + address + " a " + readable(role).toLowerCase() + "?",
      )
    )
      return;
    start(async () => {
      try {
        const error = await updateAccess({ email: address, name, role });
        show(error || "Access updated.");
        if (!error) router.refresh();
      } catch {
        show("Unable to update access. Please retry.");
      }
    });
  }
  return (
    <section>
      <h2>Add a person</h2>
      <p>
        Enter the Google account they sign in with. No email is sent, so tell
        them to open this site’s address followed by /admin.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          change(
            String(values.get("name")).trim(),
            String(values.get("email")).trim(),
            String(values.get("role")),
          );
        }}
      >
        <fieldset disabled={busy} className="person-form">
          <label>
            Name
            <input name="name" required maxLength={120} />
          </label>
          <label>
            Google account email
            <input required type="email" name="email" />
          </label>
          <label>
            Role
            <select
              name="role"
              value={chosen}
              onChange={(e) => choose(e.target.value as Role)}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {readable(r)}
                </option>
              ))}
            </select>
          </label>
          <button className="btn primary">
            {busy ? "Saving…" : "Give access"}
          </button>
        </fieldset>
        <p>
          {readable(chosen)}: {can[chosen]}
        </p>
      </form>
      <p role="status">{message}</p>
      <h2 className="mt-8">People with access</h2>
      {people.map((p) => (
        <div className="ledger-row" key={p.email}>
          <div>
            <strong>{p.full_name}</strong>
            <small>{p.email}</small>
            <small>{can[p.role]}</small>
          </div>
          {p.email.toLowerCase() === email.toLowerCase() ? (
            <span className="badge">{readable(p.role)}, you</span>
          ) : (
            <div className="actions">
              <select
                aria-label={"Role for " + p.full_name}
                value={p.role}
                disabled={busy}
                onChange={(e) => change(p.full_name, p.email, e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {readable(r)}
                  </option>
                ))}
              </select>
              <button
                className="btn small danger"
                disabled={busy}
                onClick={() => change(p.full_name, p.email, "revoke")}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
export function Recover({ entry }: { entry: Activity }) {
  const [pending, start] = useTransition(),
    [error, show] = useState(""),
    router = useRouter();
  return (
    <div>
      <button
        disabled={pending}
        className="btn small"
        onClick={() => {
          if (
            !confirm(
              "Restore " +
                entry.label +
                "? Articles, sessions, problems and resources return as drafts. Team and roadmap changes appear immediately.",
            )
          )
            return;
          start(async () => {
            try {
              const message = await restoreEntry(entry.id);
              show(message);
              if (!message) router.refresh();
            } catch {
              show("Couldn’t restore this entry.");
            }
          });
        }}
      >
        {pending ? "Restoring…" : "Restore"}
      </button>
      <p role="status">{error}</p>
    </div>
  );
}
