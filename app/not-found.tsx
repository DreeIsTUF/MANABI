import Link from "next/link";
import { Compass, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-6">
      <div className="ledger w-full max-w-md bg-washi px-8 py-10 text-center">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-indigo-wash text-indigo">
          <Compass size={22} />
        </div>
        <h1 className="text-lg font-bold text-sumi">Page not found</h1>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          The page you&rsquo;re looking for doesn&rsquo;t exist or may have moved.
        </p>
        <Link href="/" className="btn btn-primary mx-auto mt-6">
          <Home size={16} /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
