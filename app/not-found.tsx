import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div className="font-mono">
        <div className="text-sm text-muted">
          <span className="text-accent">$</span> scout open --id ?
        </div>
        <div className="mt-3 text-5xl font-semibold text-fg glow-text">404</div>
        <p className="mt-2 text-sm text-muted">
          That record doesn&apos;t exist — it may have been archived.
        </p>
        <Link href="/" className="btn-primary mt-5 inline-flex">
          ← back to dashboard
        </Link>
      </div>
    </div>
  );
}
