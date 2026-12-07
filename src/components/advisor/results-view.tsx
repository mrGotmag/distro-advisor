import { ChevronDown, Download, ExternalLink, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { Answers, RankedDistro } from "@/features/advisor/types";

const TAG: Record<string, string> = {
  gaming: "bg-danger-soft text-danger",
  nvidia: "bg-lime-soft text-lime",
  dev: "bg-cyan-soft text-cyan",
  stable: "bg-accent-soft text-accent",
  beginner: "bg-amber-soft text-amber",
  fresh: "bg-violet-soft text-violet",
};

export function ResultsView({ rows, answers, onRestart }: { rows: RankedDistro[]; answers: Answers; onRestart: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const prio = { gaming: "игры", dev: "разработка", balance: "баланс" }[answers.priority ?? "balance"];
  const gpu = { nvidia: "NVIDIA", amd: "AMD", intel: "Intel", unknown: "?" }[answers.gpu ?? "unknown"];

  return (
    <div className="animate-rise">
      <header className="mb-6 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">Рекомендации</h2>
        <p className="mx-auto mt-2 max-w-md font-mono text-sm leading-relaxed text-muted">
          priority: <strong className="text-fg">{prio}</strong> · gpu: <strong className="text-fg">{gpu}</strong> · {answers.ram}GB
          {answers.doesDev === "yes" ? " · with_dev" : answers.doesDev === "no" ? " · no_dev" : ""}
        </p>
      </header>

      <ul className="flex flex-col gap-2">
        {rows.map((row, i) => {
          const expanded = open === row.distro.id;
          return (
            <li
              key={row.distro.id}
              className={
                "overflow-hidden rounded-2xl border bg-surface transition duration-300 " +
                (i === 0 ? "border-accent/40 shadow-[0_0_24px_var(--color-accent-glow)] " : "border-border ") +
                (expanded ? "border-accent/60 shadow-xl" : "")
              }
            >
              <button
                type="button"
                className="grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-4 py-3.5 text-left hover:bg-surface-2"
                onClick={() => setOpen(expanded ? null : row.distro.id)}
                aria-expanded={expanded}
              >
                <span className={"text-center font-mono text-sm font-semibold " + (i === 0 ? "text-accent" : "text-faint")}>#{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-semibold tracking-tight">{row.distro.name}</span>
                  <span className="block font-mono text-xs text-faint">base: {row.distro.base} · score {row.score}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-accent">{row.pct}%</span>
                  <ChevronDown className={"size-4 text-faint transition " + (expanded ? "rotate-180" : "")} />
                </span>
              </button>

              {expanded ? (
                <div className="animate-rise border-t border-border px-4 pb-4 pt-1">
                  <p className="py-3 text-sm leading-relaxed text-muted">{row.distro.desc}</p>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {row.distro.tags.map((tag) => (
                      <span key={tag} className={"rounded px-2 py-0.5 font-mono text-xs uppercase tracking-wide " + (TAG[tag] ?? "bg-surface-2 text-muted")}>
                        {tag}
                      </span>
                    ))}
                  </div>
                  {row.reasons.length > 0 ? (
                    <ul className="mb-4 space-y-1">
                      {row.reasons.map((reason) => (
                        <li key={reason} className="pl-4 text-sm text-muted before:mr-2 before:text-accent before:content-['▸']">
                          {reason}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <p className="mb-2 font-mono text-xs text-faint">// breakdown · по вашим критериям</p>
                  <div className="flex flex-col gap-2.5">
                    {row.categories.map((cat) => {
                      const pct = Math.round((cat.value / 10) * 100);
                      return (
                        <div key={cat.id} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2">
                          <span className="text-xs text-muted">{cat.label}</span>
                          <span className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                            <span className="block h-full rounded-full bg-accent transition-all duration-700 ease-out" style={{ width: `${pct}%` }} />
                          </span>
                          <span className="text-right font-mono text-xs text-cyan">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 border-l-2 border-accent bg-surface-2 px-3 py-3 text-sm leading-relaxed text-muted">
                    <strong className="text-fg">Почему подходит. </strong>
                    {row.distro.why}
                    <br />
                    <br />
                    <strong className="text-fg">Плюсы: </strong>
                    {row.distro.pros}
                    <br />
                    <strong className="text-fg">Минусы: </strong>
                    {row.distro.cons}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      to="/guide/$id"
                      params={{ id: row.distro.id }}
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink hover:brightness-110"
                    >
                      <Download className="size-4" />
                      Гид по скачиванию
                    </Link>
                    <a
                      href={row.distro.site}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 font-mono text-xs text-muted hover:bg-surface-2 hover:text-fg"
                    >
                      <ExternalLink className="size-3.5" />
                      сайт проекта
                    </a>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={onRestart}
        className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-border font-mono text-sm text-muted hover:bg-surface-2 hover:text-fg"
      >
        <RotateCcw className="size-4" />
        пройти заново
      </button>
    </div>
  );
}
