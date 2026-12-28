"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

type Group = { label: string; links: { name: string; href: string }[] };
const signedIn = () =>
  /(^|; )sb-[^=]+-auth-token(\.\d+)?=/.test(document.cookie);

// Public pages are shared between visitors, so the browser asks who is signed in.
// Visitors without a session send no request.
export function useAdminMenu() {
  const path = usePathname();
  const [groups, set] = useState<Group[]>([]);
  useEffect(() => {
    if (!signedIn()) return set([]);
    const stop = new AbortController();
    fetch("/api/admin/menu", { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : { groups: [] }))
      .then((r: { groups: Group[] }) => set(r.groups))
      .catch(() => {
        // The admin address still works if the menu cannot load.
      });
    return () => stop.abort();
  }, [path]);
  return groups;
}
export function AdminMenu({ groups }: { groups: Group[] }) {
  const path = usePathname();
  const [open, toggle] = useState(false);
  const box = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null);
  useEffect(() => toggle(false), [path]);
  useEffect(() => {
    if (!open) return;
    function away(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <div
      ref={box}
      className="admin-menu"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          toggle(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        toggle(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        className="btn small primary"
        aria-expanded={open}
        aria-controls="admin-menu"
        onClick={() => toggle(!open)}
      >
        Admin <ChevronDown aria-hidden />
      </button>
      <nav id="admin-menu" aria-label="Admin" hidden={!open}>
        {groups.map((g) => (
          <div key={g.label} role="group" aria-label={g.label}>
            <small aria-hidden>{g.label}</small>
            {g.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                prefetch={false}
                onClick={() => toggle(false)}
              >
                {l.name}
              </Link>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );
}
