"use client";
import { createBrowserClient } from "@supabase/ssr";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
export default function Login({ emailEnabled }: { emailEnabled: boolean }) {
  const [busy, set] = useState(false),
    [message, show] = useState("");
  const params = useSearchParams();
  async function login(email?: string) {
    set(true);
    show("");
    try {
      const db = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      );
      const redirectTo = location.origin + "/admin/callback";
      const { error } = email
        ? await db.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: redirectTo, shouldCreateUser: false },
          })
        : await db.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo, queryParams: { prompt: "select_account" } },
          });
      if (error) throw error;
      if (email)
        show("Check your inbox for a sign-in link. Open it in this browser.");
    } catch {
      show("Couldn’t start sign-in. Check your details and try again.");
    } finally {
      set(false);
    }
  }
  return (
    <div className="grid gap-5 max-w-md">
      <p>Choose the Google account approved for your club role.</p>
      <button
        type="button"
        onClick={() => login()}
        className="btn primary"
        disabled={busy}
      >
        Continue with Google
      </button>
      {emailEnabled && (
        <form
          className="grid gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            login(String(new FormData(e.currentTarget).get("email")));
          }}
        >
          <label>
            Coordinator email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <button className="btn" disabled={busy}>
            Email a sign-in link
          </button>
        </form>
      )}
      <p role="status">
        {message ||
          (params.has("denied")
            ? "Sign-in failed. Try again with your approved account or ask a super admin to check your access."
            : "")}
      </p>
    </div>
  );
}
