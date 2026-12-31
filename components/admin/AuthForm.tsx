"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AuthForm() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    setBusy(true);
    setMsg(null);
    const sb = supabase().auth;
    const { data, error } =
      mode === "signin"
        ? await sb.signInWithPassword({ email, password })
        : await sb.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    setBusy(false);
    if (error) return setMsg({ kind: "error", text: error.message });
    if (mode === "signup" && !data.session) {
      setMsg({ kind: "info", text: "Account created. Check your email for a confirmation link, then sign in here." });
      setMode("signin");
    }
  }

  return (
    <section className="admin-card narrow auth">
      <p className="eyebrow">Calder &amp; Pine</p>
      <h1>{mode === "signin" ? "Admin sign in" : "Create admin account"}</h1>
      {mode === "signup" && <p className="muted small">The first account created on this shop becomes its admin.</p>}
      <form onSubmit={onSubmit}>
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required />
        </label>
        {msg && <p className={msg.kind === "error" ? "form-error" : "form-info"} role="alert">{msg.text}</p>}
        <button className="btn btn-gold btn-block" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
      </form>
      <button className="link-btn" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }}>
        {mode === "signin" ? "First time? Create the admin account" : "Already have an account? Sign in"}
      </button>
    </section>
  );
}
