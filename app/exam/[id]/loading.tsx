import { PageLoading } from "@/components/States";

export default function Loading() {
  return (
    <main className="paper-grid min-h-dvh">
      <PageLoading label="Loading exam…" />
    </main>
  );
}
