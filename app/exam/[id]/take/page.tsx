import { ExamRoom } from "./ExamRoom";

// Server shell: `params` is resolved here and the id handed to the client as a
// plain string. Reading it client-side with `use(params)` left the route stuck
// in its loading fallback on Next 15.5.25 — the promise never settled — and
// awaiting it on the server is the documented pattern regardless.
export default async function TakeExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ExamRoom id={id} />;
}
