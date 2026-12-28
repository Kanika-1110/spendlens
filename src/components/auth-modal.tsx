"use client";

import { Cloud, Database, Loader2, LogIn, UserPlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useFinance } from "@/components/finance-provider";

export function AuthModal() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    supabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
  } = useFinance();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isAuthModalOpen && !dialog.open) {
      setError("");
      dialog.showModal();
    } else if (!isAuthModalOpen && dialog.open) {
      dialog.close();
    }
  }, [isAuthModalOpen]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim() || password.length < 6) {
      setError("Enter a valid email and a password of at least 6 characters.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const result =
        mode === "signin"
          ? await signInWithEmail(email.trim(), password)
          : await signUpWithEmail(email.trim(), password);

      if (result.error) {
        setError(result.error);
      } else {
        setEmail("");
        setPassword("");
        closeAuthModal();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={closeAuthModal}
      onClick={(e) => {
        if (e.target === dialogRef.current) closeAuthModal();
      }}
      className="surface-card m-auto w-[calc(100%-2rem)] max-w-md p-0 text-ink"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
            <Cloud className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              {supabaseConfigured ? "Supabase Cloud Sync" : "Connect Supabase PostgreSQL"}
            </h2>
            <p className="text-xs text-muted">
              {supabaseConfigured
                ? "Sign in to persist your transactions across reloads."
                : "Currently running in local Demo Mode."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close modal"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-panel-elevated hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!supabaseConfigured ? (
        <div className="space-y-4 p-5 text-xs leading-relaxed text-muted">
          <div className="flex items-start gap-2.5 rounded-xl border border-line bg-canvas/70 p-3.5">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <p>
              To persist transactions and budgets across page reloads with{" "}
              <strong className="text-ink">Supabase PostgreSQL</strong>, add your
              project keys and run the included schema migration.
            </p>
          </div>

          <ol className="list-decimal space-y-2.5 pl-4 text-ink/90">
            <li>
              Create a free project at{" "}
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent underline underline-offset-2"
              >
                supabase.com
              </a>
              .
            </li>
            <li>
              Open <strong className="text-ink">SQL Editor</strong> and run{" "}
              <code className="rounded bg-panel-elevated px-1.5 py-0.5 text-[11px] text-positive">
                supabase/schema.sql
              </code>{" "}
              to create <code className="rounded bg-panel-elevated px-1 py-0.5 text-[11px]">transactions</code>{" "}
              and <code className="rounded bg-panel-elevated px-1 py-0.5 text-[11px]">budgets</code>{" "}
              tables with Row-Level Security.
            </li>
            <li>
              Copy your Project URL &amp; Anon Key into{" "}
              <code className="rounded bg-panel-elevated px-1.5 py-0.5 text-[11px]">
                .env.local
              </code>
              :
              <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-canvas p-2.5 text-[11px] text-ink">
                {`NEXT_PUBLIC_SUPABASE_URL=...\nNEXT_PUBLIC_SUPABASE_ANON_KEY=...`}
              </pre>
            </li>
            <li>Restart <code className="rounded bg-panel-elevated px-1 py-0.5 text-[11px]">npm run dev</code> and sign in here.</li>
          </ol>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={closeAuthModal}
              className="h-9 rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-[#7090ff]"
            >
              Got it
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-canvas/80 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === "signin"
                  ? "bg-panel-elevated text-ink ring-1 ring-line"
                  : "text-muted hover:text-ink"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError("");
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === "signup"
                  ? "bg-panel-elevated text-ink ring-1 ring-line"
                  : "text-muted hover:text-ink"
              }`}
            >
              Create Account
            </button>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-muted">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              required
              autoComplete="email"
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5 text-xs font-medium text-muted">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              className="h-10 w-full rounded-xl border border-line bg-canvas/70 px-3 text-sm text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none"
            />
          </label>

          {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeAuthModal}
              className="h-10 rounded-xl border border-line px-4 text-xs font-semibold text-muted hover:bg-panel-elevated hover:text-ink"
            >
              Stay in Demo
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-5 text-xs font-semibold text-white transition-colors hover:bg-[#7090ff] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : mode === "signin" ? (
                <LogIn className="h-3.5 w-3.5" />
              ) : (
                <UserPlus className="h-3.5 w-3.5" />
              )}
              {mode === "signin" ? "Sign In" : "Sign Up"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

