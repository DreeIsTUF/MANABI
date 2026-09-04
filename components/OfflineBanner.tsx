"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** App-wide connectivity banner — shows a fixed strip whenever the browser
 *  reports it is offline. Purely informational; never blocks the UI. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 bg-hanko px-4 py-2 text-center text-sm font-medium text-white shadow-lg"
    >
      <WifiOff size={15} className="shrink-0" />
      You&rsquo;re offline — changes may not save until your connection returns.
    </div>
  );
}
