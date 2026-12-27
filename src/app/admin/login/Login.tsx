"use client";
import { createBrowserClient } from "@supabase/ssr";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
export default function Login() {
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
            options: { redirectTo },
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
    <form
      className="grid gap-5 max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        login(String(new FormData(e.currentTarget).get("email")));
      }}
    >
      <label>
        Coordinator email
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <button className="btn primary" disabled={busy}>
        Email a sign-in link
      </button>
      <button
        type="button"
        onClick={() => login()}
        className="btn"
        disabled={busy}
      >
        Continue with Google
      </button>
      <p role="status">
        {message ||
          (params.has("denied")
            ? "Sign-in failed or your account isn’t on the coordinator list."
            : "Access is limited to approved coordinators.")}
      </p>
    </form>
  );
}
