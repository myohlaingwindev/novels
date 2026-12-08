import Link from "next/link";
import { StateCard } from "@/components/state-card";

export default function NotFoundPage() {
  return (
    <main className="state-page">
      <StateCard error heading="h1" icon="missing" title="Page not found" text="The page you’re looking for has moved or doesn’t exist.">
        <Link className="btn" href="/">
          Go home
        </Link>
        <Link className="btn2" href="/library">
          My library
        </Link>
      </StateCard>
    </main>
  );
}
