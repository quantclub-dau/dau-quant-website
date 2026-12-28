"use client";
import type { Rows } from "@/lib/schema";
import Image from "next/image";
import { useState, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
export function Gallery({ photos }: { photos: Rows["session_photos"] }) {
  const box = useRef<HTMLDialogElement>(null),
    [i, set] = useState(0);
  if (!photos.length) return null;
  function move(d: number) {
    set((v) => (v + d + photos.length) % photos.length);
  }
  return (
    <>
      <div className="gallery">
        {photos.map((p, j) => (
          <button
            key={p.public_id}
            onClick={() => {
              set(j);
              box.current?.showModal();
            }}
          >
            <Image
              width={420}
              height={315}
              src={p.image_url}
              alt={p.caption || "Session photo " + (j + 1)}
            />
          </button>
        ))}
      </div>
      <dialog
        className="lightbox"
        aria-label="Session gallery"
        ref={box}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
      >
        <div className="line">
          <span aria-live="polite">
            {i + 1} / {photos.length}
          </span>
          <button
            aria-label="Close"
            className="icon"
            onClick={() => box.current?.close()}
          >
            <X />
          </button>
        </div>
        <Image
          width={1200}
          height={900}
          src={photos[i].image_url}
          alt={photos[i].caption || "Session photo " + (i + 1)}
        />
        <div className="line">
          <button
            className="icon"
            aria-label="Previous photo"
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          {photos[i].caption}
          <button
            className="icon"
            aria-label="Next photo"
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </dialog>
    </>
  );
}
