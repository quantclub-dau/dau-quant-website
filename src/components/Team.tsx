"use client";
import Portrait from "./Portrait";
import { useRef, useState } from "react";
import { ArrowUpRight, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { Rows } from "@/lib/schema";
export default function Team({ members }: { members: Rows["team_members"] }) {
  const [index, choose] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const team = [...members].sort((a, b) => a.display_order - b.display_order);
  const current = team[index] ?? team[0];
  const original = team.some((t) => t.avatar_url?.startsWith("/team/"));
  function advance(by: number) {
    let i = index;
    do {
      i = (i + by + team.length) % team.length;
    } while (i !== index && !team[i].avatar_url);
    choose(i);
  }
  const portrait = current.avatar_url ? (
    <Portrait
      key={current.avatar_url}
      src={current.avatar_url}
      alt={current.name + " · " + current.role_title + " · Quant Club DAU"}
    />
  ) : null;
  return (
    <section className="about roster" id="team">
      <div className="line roster-title">
        <h2>Meet the team</h2>
        {original && (
          <a className="accent" href="https://www.instagram.com/p/DesST2TjU3X/">
            2026–27 announcement ↗
          </a>
        )}
      </div>
      <div className="roster-body">
        {current.avatar_url && (
          <button
            className="portrait-preview"
            aria-label={"View portrait of " + current.name}
            onClick={() => dialog.current?.showModal()}
          >
            {portrait}
          </button>
        )}
        <div className="roster-list">
          {team.map((t, i) => {
            const src = t.avatar_url;
            const contents = (
              <>
                {src && <Portrait src={src} small alt="" />}
                <span className="member-name">{t.name}</span>
                <span className="member-role">
                  {t.role_title} {t.batch_year}
                </span>
                {src && <ArrowUpRight size={19} />}
              </>
            );
            return (
              <div
                className="roster-row"
                key={t.name + i}
                data-current={index === i}
              >
                {src ? (
                  <button
                    onMouseEnter={() => choose(i)}
                    onFocus={() => choose(i)}
                    onClick={() => {
                      choose(i);
                      dialog.current?.showModal();
                    }}
                  >
                    {contents}
                  </button>
                ) : (
                  <div>{contents}</div>
                )}
                {(t.github_url || t.linkedin_url) && (
                  <div className="actions accent">
                    {t.github_url && <a href={t.github_url}>GitHub ↗</a>}
                    {t.linkedin_url && <a href={t.linkedin_url}>LinkedIn ↗</a>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <dialog
        className="portrait-modal"
        aria-label="Team portraits"
        ref={dialog}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") advance(-1);
          if (e.key === "ArrowRight") advance(1);
        }}
      >
        {portrait}
        <div className="line">
          <button
            className="icon"
            aria-label="Previous member"
            onClick={() => advance(-1)}
          >
            <ChevronLeft />
          </button>
          <span aria-live="polite">{current.name}</span>
          <button
            className="icon"
            aria-label="Next member"
            onClick={() => advance(1)}
          >
            <ChevronRight />
          </button>
          <button
            className="icon"
            aria-label="Close portrait"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
      </dialog>
    </section>
  );
}
