"use client";

import { ErrorState } from "@/components/error-state";

export default function ReaderError(props: { error: unknown; retry: () => void }) {
  return <ErrorState {...props} />;
}
