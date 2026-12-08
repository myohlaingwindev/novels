"use client";

import { useEffect, useSyncExternalStore } from "react";
import { StateCard } from "@/components/state-card";

function watchConnection(changed: () => void) {
  window.addEventListener("online", changed);
  window.addEventListener("offline", changed);
  return () => {
    window.removeEventListener("online", changed);
    window.removeEventListener("offline", changed);
  };
}

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  const online = useSyncExternalStore(
    watchConnection,
    () => navigator.onLine,
    () => true,
  );
  // Only errors thrown on the server carry a digest, which matches the server log.
  const code = (error as { digest?: string } | null)?.digest;

  useEffect(() => {
    console.error(error);
  }, [error]);

  const copy = !online
    ? { icon: "offline" as const, title: "You’re offline", text: "Reconnect to the internet, then try again." }
    : code
      ? { icon: "warning" as const, title: "Something went wrong on our side", text: "Please try again in a few minutes." }
      : { icon: "warning" as const, title: "We couldn’t load this page", text: "Check your connection and try again." };

  return (
    <main className="state-page">
      <StateCard
        error
        heading="h1"
        icon={copy.icon}
        title={copy.title}
        text={
          <>
            {copy.text}
            {online && code ? <span className="state-code">Error code: {code}</span> : null}
          </>
        }
      >
        <button className="btn" type="button" onClick={() => retry()}>
          Try again
        </button>
        {/* A full load, so it also leaves a broken page when the router cannot. */}
        <a className="btn2" href="/">
          Go home
        </a>
      </StateCard>
    </main>
  );
}
