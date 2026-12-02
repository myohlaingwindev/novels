"use client";

import { useActionState } from "react";
import { signUpAction, type FormState } from "@/controllers/auth";

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, null as FormState);
  return (
    <form className="auth-form" action={action}>
      <div className="field">
        <label htmlFor="name">Display name</label>
        <input id="name" name="name" autoComplete="nickname" placeholder="How should we call you?" maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          aria-describedby="password-hint"
          minLength={8}
          required
        />
        <span className="hint" id="password-hint">
          Use at least 8 characters.
        </span>
      </div>
      {state?.error ? <p className="error">{state.error}</p> : null}
      <button className="btn" type="submit">
        Create account
      </button>
    </form>
  );
}
