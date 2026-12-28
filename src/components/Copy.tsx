"use client";
import { Copy } from "lucide-react";
import { useState } from "react";
export default function CopyText({ text }: { text: string }) {
  const [status, set] = useState("Copy LaTeX");
  return (
    <button
      className="btn small"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set("Copy unavailable");
        }
        setTimeout(() => set("Copy LaTeX"), 2400);
      }}
    >
      <Copy />
      {status}
    </button>
  );
}
