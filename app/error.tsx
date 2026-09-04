"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ServerCrash, WifiOff } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    console.error(error);
    setOffline(typeof navigator !== "undefined" && !navigator.onLine);
  }, [error]);

  // Connectivity-flavoured errors: offline browser, failed fetch, or Prisma
  // being unable to reach the database.
  const isConn =
    offline ||
    /reach database server|PrismaClientInitializationError|database server|Failed to fetch|NetworkError|fetch failed/i.test(
      error.message
    );

  const Icon = offline ? WifiOff : isConn ? ServerCrash : ServerCrash;
  const title = offline
    ? "You’re offline"
    : isConn
      ? "Couldn’t connect"
      : "Something went wrong";
  const message = offline
    ? "Your device lost its internet connection. Reconnect and try again."
    : isConn
      ? "We couldn’t reach the server — this usually clears in a few seconds. Please try again."
      : "An unexpected error occurred. Try again, and if it keeps happening, let your administrator know.";

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-6">
      <div className="ledger w-full max-w-md bg-washi px-8 py-10 text-center">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[color-mix(in_srgb,var(--color-hanko)_12%,#fff)] text-hanko">
          <Icon size={22} />
        </div>
        <h1 className="text-lg font-bold text-sumi">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">{message}</p>
        <button onClick={reset} className="btn btn-primary mx-auto mt-6">
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    </div>
  );
}
