"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { joinLeague, startRound, type Reply } from "./actions";

// Shares the busy and error states of the name and start forms.
function useSend(
  send: (form: FormData) => Promise<Reply>,
  done: (form: FormData) => void,
) {
  const [busy, wait] = useState(false);
  const [error, fail] = useState<string>();
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    wait(true);
    fail(undefined);
    const r: Reply = await send(form).catch(() => ({
      error: "Couldn’t reach the League. Retry.",
    }));
    wait(false);
    if (r.error) fail(r.error);
    else done(form);
  }
  return { busy, error, onSubmit };
}

export function SignIn({ next = "" }: { next?: string }) {
  const [state, set] = useState("");
  async function go() {
    set("busy");
    try {
      document.cookie =
        "league-next=" +
        next +
        "; path=/league; max-age=600; samesite=lax" +
        (location.protocol === "https:" ? "; secure" : "");
      const { createBrowserClient } = await import("@supabase/ssr");
      const { error } = await createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      ).auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: location.origin + "/league/callback",
          queryParams: { prompt: "select_account", hd: "dau.ac.in" },
        },
      });
      if (error) throw error;
    } catch {
      set("Couldn’t start sign-in. Check your connection and retry.");
    }
  }
  return (
    <div className="lg-form">
      <button
        type="button"
        className="btn primary"
        onClick={go}
        disabled={state === "busy"}
      >
        Sign in with DAU Google <ArrowRight aria-hidden />
      </button>
      <small role="status">
        {state && state !== "busy" ? (
          state
        ) : (
          <>
            Use your @dau.ac.in account. Only coordinators can see your email.{" "}
            <Link href="/privacy">Privacy</Link>
          </>
        )}
      </small>
    </div>
  );
}
export function NameForm({
  suggestion,
  onDone,
}: {
  suggestion: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const { busy, error, onSubmit } = useSend(joinLeague, () => {
    router.refresh();
    onDone?.();
  });
  return (
    <form onSubmit={onSubmit} className="lg-form">
      <label htmlFor="league-name">Name on the leaderboard</label>
      <div className="lg-inline">
        <input
          id="league-name"
          name="name"
          required
          minLength={2}
          maxLength={40}
          autoComplete="name"
          defaultValue={suggestion}
        />
        <button className="btn primary" disabled={busy}>
          {busy ? "Saving…" : "Save name"}
        </button>
      </div>
      <small role={error ? "alert" : undefined}>
        {error ??
          "This name and your League scores are public. Leave out your student ID."}
      </small>
    </form>
  );
}
export function Start({ slug, final }: { slug: string; final: boolean }) {
  const { busy, error, onSubmit } = useSend(startRound, () =>
    location.assign("/league/" + slug),
  );
  return (
    <form onSubmit={onSubmit} className="lg-form">
      <input type="hidden" name="slug" value={slug} />
      {final && (
        <label>
          Room code
          <input
            name="code"
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </label>
      )}
      <button className="btn primary" disabled={busy}>
        {busy ? "Opening…" : final ? "Enter the final" : "Open the questions"}{" "}
        <ArrowRight aria-hidden />
      </button>
      {error ? (
        <small role="alert">{error}</small>
      ) : (
        <small>
          {final
            ? "Your coordinator reads the code out in the room."
            : "There is no timer. Come back as often as you like before it closes."}
        </small>
      )}
    </form>
  );
}
export function Rename({ name }: { name: string }) {
  const [open, set] = useState(false);
  return open ? (
    <NameForm suggestion={name} onDone={() => set(false)} />
  ) : (
    <button className="lg-link" onClick={() => set(true)}>
      Change name
    </button>
  );
}
