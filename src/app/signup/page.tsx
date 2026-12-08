import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/services/auth/current";
import { AuthShell } from "../auth-shell";
import { SignUpForm } from "./signup-form";

export default async function SignUpPage() {
  if (await currentUser()) redirect("/");
  return (
    <AuthShell page="signup">
      <div>
        <h1>Create your account</h1>
        <p className="lede">Join free and start reading.</p>
      </div>
      <SignUpForm />
      <p className="auth-switch">
        Already have an account? <Link href="/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
