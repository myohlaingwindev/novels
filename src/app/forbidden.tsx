import Link from "next/link";
import { StateCard } from "@/components/state-card";

export default function ForbiddenPage() {
  return (
    <main className="state-page">
      <StateCard error heading="h1" icon="missing" title="You don’t have access" text="Your account can’t open this page.">
        <Link className="btn" href="/">
          Go home
        </Link>
      </StateCard>
    </main>
  );
}
