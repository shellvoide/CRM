export function PageHeader({
  command,
  title,
  subtitle,
  action,
}: {
  command: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="mb-1 font-mono text-xs text-muted">
          <span className="text-accent">$</span> {command}
        </div>
        <h1 className="font-mono text-2xl font-semibold tracking-tight text-fg glow-text">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 max-w-2xl text-sm text-muted">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}
