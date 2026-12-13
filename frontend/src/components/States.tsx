import { TicketIcon } from './Icons';

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="grid size-14 rotate-6 place-items-center rounded-2xl bg-paper-deep text-ink-soft">
        <TicketIcon className="size-7" />
      </span>
      <h3 className="mt-4 text-xl font-bold">{title}</h3>
      {children && <div className="mt-2 max-w-sm text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-4 rounded-2xl bg-rose/10 px-4 py-3 text-sm font-medium text-rose">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-ghost py-1.5" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="h-[21rem] animate-pulse overflow-hidden rounded-[1.4rem] bg-white">
      <div className="h-[7.25rem] bg-paper-deep" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-16 rounded bg-paper-deep" />
        <div className="h-5 w-3/4 rounded bg-paper-deep" />
        <div className="h-3 w-1/2 rounded bg-paper-deep" />
      </div>
    </div>
  );
}
