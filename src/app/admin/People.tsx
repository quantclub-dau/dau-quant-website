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
export function Access({ people, email }: { people: Person[]; email: string }) {
  const [busy, start] = useTransition(),
    [message, show] = useState(""),
    router = useRouter();
  function change(name: string, address: string, role: string) {
    if (
      !confirm(
        role === "revoke"
          ? "Revoke access for " + address + "?"
          : "Set " + address + " to " + readable(role) + "?",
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
      <p>
        Use the email on the person’s verified Supabase account. Adding it here
        does not send an invitation.
      </p>
      <details className="my-5">
        <summary>What can each role do?</summary>
        <div className="prose">
          <p>
            Contributors can submit their own articles. Core members can also
            draft sessions, resources and problems. Neither can publish.
          </p>
          <p>
            Editors and conveners manage content and review drafts. Super admins
            can also manage access for other people.
          </p>
        </div>
      </details>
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
            Account email
            <input required type="email" name="email" />
          </label>
          <label>
            Role
            <select name="role" defaultValue="contributor">
              {roles.map((r) => (
                <option key={r} value={r}>
                  {readable(r)}
                </option>
              ))}
            </select>
          </label>
          <button className="btn primary">
            {busy ? "Saving…" : "Add or update access"}
          </button>
        </fieldset>
      </form>
      <p role="status">{message}</p>
      {people.map((p) => (
        <div className="ledger-row" key={p.email}>
          <div>
            <strong>{p.full_name}</strong>
            <small>{p.email}</small>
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
                Revoke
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
