"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AuthMode = "sign_in" | "sign_up";

type AuthFormProps = {
  redirectTo: string;
};

const emailPattern = /\S+@\S+\.\S+/;

export function AuthForm({ redirectTo }: AuthFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [mode, setMode] = useState<AuthMode>("sign_in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    if (!emailPattern.test(email)) {
      setLoading(false);
      setError("Please enter a valid email.");
      return;
    }

    if (password.length < 8) {
      setLoading(false);
      setError("Password must be at least 8 characters.");
      return;
    }

    if (mode === "sign_in") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
      } else {
        router.push(redirectTo);
        router.refresh();
      }
      setLoading(false);
      return;
    }

    const { error: signUpError, data } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName.trim() || null,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (data.user && !data.session) {
      setMessage(
        "Account created. Check your email to confirm, then sign in.",
      );
    } else {
      setMessage("Account created and signed in.");
      router.push(redirectTo);
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <div className="panel stack-md">
      <div className="chips">
        <button
          type="button"
          className={mode === "sign_in" ? "chip chip-active" : "chip"}
          onClick={() => setMode("sign_in")}
        >
          Sign In
        </button>
        <button
          type="button"
          className={mode === "sign_up" ? "chip chip-active" : "chip"}
          onClick={() => setMode("sign_up")}
        >
          Create Account
        </button>
      </div>

      <form className="form-grid" onSubmit={onSubmit}>
        {mode === "sign_up" ? (
          <label>
            Full name
            <input
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Jane Doe"
            />
          </label>
        ) : null}

        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>

        <label>
          Password
          <input
            type="password"
            autoComplete={
              mode === "sign_up" ? "new-password" : "current-password"
            }
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading
            ? "Working..."
            : mode === "sign_in"
              ? "Sign In"
              : "Create Account"}
        </button>
      </form>

      {error ? <p className="error-text">{error}</p> : null}
      {message ? <p className="muted">{message}</p> : null}
    </div>
  );
}
