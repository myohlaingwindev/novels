"use client";

import { useActionState, useState } from "react";
import { signUpAction, type FormState } from "@/controllers/auth";
import { passwordStrength } from "@/services/auth/password-strength";

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, null as FormState);
  // Kept in state so a rejected sign-up does not clear the form.
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const strength = passwordStrength(password);
  return (
    <form className="auth-form" action={action}>
      <div className="field">
        <label htmlFor="name">Display name</label>
        <input
          id="name"
          name="name"
          autoComplete="nickname"
          placeholder="How should we call you?"
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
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
      <div className="field password-field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a password"
          aria-describedby="password-hint"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <span className="hint" id="password-hint">
          Use at least 8 characters.
        </span>
        <div className="strength-bars" aria-hidden="true">
          {[1, 2, 3, 4].map((bar) => (
            <span key={bar} className={bar <= strength.bars ? "on" : undefined} />
          ))}
        </div>
        <span className="hint strength-label" aria-live="polite">
          {strength.label ? `Password strength: ${strength.label}` : ""}
        </span>
      </div>
      {state?.error ? <p className="error" role="alert">
          {state.error}
        </p> : null}
      <button className="btn" type="submit">
        Create account
      </button>
    </form>
  );
}
