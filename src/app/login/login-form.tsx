"use client";

import { useActionState, useState } from "react";
import { logInAction, type FormState } from "@/controllers/auth";

export function LoginForm() {
  const [state, action] = useActionState(logInAction, null as FormState);
  // Kept in state so a rejected sign-in does not clear it.
  const [email, setEmail] = useState("");
  return (
    <form className="auth-form" action={action}>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
        />
      </div>
      {state?.error ? <p className="error" role="alert">
          {state.error}
        </p> : null}
      <button className="btn" type="submit">
        Sign in
      </button>
    </form>
  );
}
