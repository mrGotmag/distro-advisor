import type { Desktop } from "@/features/advisor/types";

export function DesktopPreview({ kind }: { kind: Desktop }) {
  if (kind === "kde") {
    return (
      <div className="mt-3 h-28 overflow-hidden rounded-lg border border-border bg-surface-3">
        <div className="flex h-5 items-center gap-1 bg-surface-2 px-2">
          <span className="size-1.5 rounded-full bg-faint" />
          <span className="size-1.5 rounded-full bg-faint" />
          <span className="size-1.5 rounded-full bg-faint" />
        </div>
        <div className="flex h-16 gap-2 bg-bg p-2">
          <div className="h-full w-2/5 rounded-sm border border-border bg-surface-2" />
          <div className="mt-3 h-10 w-1/4 rounded-sm border border-border bg-surface-2" />
        </div>
        <div className="flex h-7 items-center gap-2 border-t border-border bg-surface px-2">
          <span className="size-3.5 rounded-sm bg-cyan/70" />
          <span className="size-3.5 rounded-sm bg-accent/70" />
          <span className="size-3.5 rounded-sm bg-muted/50" />
        </div>
      </div>
    );
  }
  if (kind === "gnome") {
    return (
      <div className="mt-3 h-28 overflow-hidden rounded-lg border border-border bg-surface-3">
        <div className="flex h-6 items-center justify-between bg-surface px-3 font-mono text-xs text-muted">
          <span>Activities</span>
          <span>12:00</span>
        </div>
        <div className="flex h-[5.5rem] items-center justify-center bg-bg">
          <div className="h-16 w-1/2 overflow-hidden rounded-lg border border-border bg-surface-2 shadow-lg">
            <div className="flex h-4 items-center gap-1 bg-surface-3 px-2">
              <span className="size-1.5 rounded-full bg-muted" />
              <span className="size-1.5 rounded-full bg-muted" />
              <span className="size-1.5 rounded-full bg-muted" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (kind === "light") {
    return (
      <div className="mt-3 h-28 overflow-hidden rounded-lg border border-border bg-surface-3">
        <div className="flex h-5 items-center gap-1.5 border-b border-border bg-surface px-2">
          <span className="size-2.5 rounded-sm bg-faint" />
          <span className="size-2.5 rounded-sm bg-faint" />
          <span className="size-2.5 rounded-sm bg-faint" />
        </div>
        <div className="flex h-[6.25rem] gap-2 bg-bg p-2">
          <div className="h-14 w-2/5 border border-border bg-surface-2" />
          <div className="h-14 w-2/5 border border-border bg-surface-2" />
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 flex h-16 items-center justify-center rounded-lg border border-border bg-surface-3 font-mono text-xs text-faint">
      any desktop
    </div>
  );
}
