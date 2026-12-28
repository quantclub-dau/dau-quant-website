"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Menu,
  Moon,
  Search,
  Sun,
  X,
  ArrowRight,
} from "lucide-react";
import type { SearchHit } from "@/lib/schema";
import Brand from "./Brand";
import { AdminMenu, useAdminMenu } from "./AdminMenu";
import { flipTheme } from "./theme";

export default function Nav({
  items,
  labels,
  join,
}: {
  items: SearchHit[];
  labels: Record<string, string>;
  join?: string;
}) {
  const links = Object.entries(labels);
  const path = usePathname();
  const admin = useAdminMenu();
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState("");
  const box = useRef<HTMLDialogElement>(null),
    menu = useRef<HTMLButtonElement>(null),
    input = useRef<HTMLInputElement>(null);
  const results = [
    ...links.map(([slug, title]) => ({
      title,
      href: "/" + slug,
      subtitle:
        slug === "league"
          ? "Quant League, weekly questions and leaderboard"
          : "",
      type: "Page",
    })),
    ...items,
  ].filter((item) =>
    [item.title, item.type, item.subtitle]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  );
  function search() {
    setQuery("");
    setOpen(false);
    box.current?.showModal();
    input.current?.focus();
  }
  function close() {
    setOpen(false);
    box.current?.close();
  }
  useEffect(() => {
    close();
  }, [path]);
  useEffect(() => {
    if (open) document.querySelector<HTMLAnchorElement>("#nav a")?.focus();
  }, [open]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (box.current?.open) close();
        else search();
      }
      if (e.key === "Escape" && open) {
        close();
        menu.current?.focus();
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  return (
    <header
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="wrap head">
        <Brand />
        <nav id="nav" className={open ? "expanded" : ""} aria-label="Primary">
          {links.map(([slug, name]) => {
            const url = "/" + slug;
            return (
              <Link
                key={slug}
                href={url}
                onClick={close}
                aria-current={path.split("/")[1] === slug ? "page" : undefined}
              >
                {name}
              </Link>
            );
          })}
          {admin.length > 0 ? (
            <Link className="mobile" href="/admin" onClick={close}>
              Admin
            </Link>
          ) : (
            <a className="mobile" href={join || "/about#join"} onClick={close}>
              {join ? "Join club" : "Get involved"} ↗
            </a>
          )}
        </nav>
        <div className="tools">
          <button
            className="icon"
            aria-label="Search"
            title="Search (Ctrl/⌘ K)"
            onClick={search}
          >
            <Search />
          </button>
          <button
            className="icon"
            aria-label="Switch color theme"
            onClick={flipTheme}
          >
            <Sun className="sun" />
            <Moon className="moon" />
          </button>
          {admin.length > 0 ? (
            <AdminMenu groups={admin} />
          ) : (
            <a
              className="btn small primary"
              href={join || "/about#join"}
              onClick={close}
            >
              {join ? "Join club" : "Get involved"}
              <ArrowUpRight />
            </a>
          )}
          <button
            ref={menu}
            className="icon mobile"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <dialog
        ref={box}
        aria-label="Search Quant Club DAU"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onKeyDown={(e) => {
          if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
          e.preventDefault();
          const rows = Array.from(
            box.current!.querySelectorAll("input,a"),
          ) as HTMLElement[];
          rows[
            (rows.indexOf(document.activeElement as HTMLElement) +
              (e.key === "ArrowDown" ? 1 : -1) +
              rows.length) %
              rows.length
          ]?.focus();
        }}
      >
        <div className="search-box">
          <div className="line">
            <Search />
            <input
              name="query"
              autoComplete="off"
              aria-label="Search site"
              ref={input}
              placeholder="Search problems, resources, pages…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") box.current?.querySelector("a")?.click();
              }}
            />
            <button aria-label="Close search" className="icon" onClick={close}>
              <X />
            </button>
          </div>
          <div className="results">
            {results.length ? (
              results.map((r) => (
                <Link key={r.href + r.title} href={r.href} onClick={close}>
                  <span>
                    {r.title}
                    <small>{r.subtitle}</small>
                  </span>
                  <span className="label">
                    {r.type} <ArrowRight size={14} />
                  </span>
                </Link>
              ))
            ) : (
              <p role="status">No matches. Try a topic like probability.</p>
            )}
          </div>
        </div>
      </dialog>
    </header>
  );
}
