import { PracticeRoom } from "./PracticeRoom";

// Server shell — see the note in ../take/page.tsx: `params` is awaited here
// rather than unwrapped with `use()` in the client component.
export default async function PracticeExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PracticeRoom id={id} />;
}
