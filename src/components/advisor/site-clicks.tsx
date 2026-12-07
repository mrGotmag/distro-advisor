import { guideFor } from "@/features/advisor/guide";
import type { Answers, Distro } from "@/features/advisor/types";
import { useState } from "react";

export function SiteClicks({ distro, answers }: { distro: Distro; answers: Answers }) {
  const guide = guideFor(distro, answers);
  const [cursor, setCursor] = useState(0);
  const current = guide.siteClicks[cursor];

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <p className="font-mono text-xs text-accent">download · только ваш вариант</p>
      <h2 className="mb-1 text-lg font-semibold tracking-tight">Что нажать на сайте {distro.name}</h2>
      <p className="mb-4 text-sm text-muted">{guide.note}</p>
      <div className="flex flex-col gap-2">
        {guide.siteClicks.map((step, index) => {
          const on = index === cursor;
          return (
            <button
              key={step.label}
              type="button"
              onClick={() => setCursor(index)}
              className={
                "rounded-xl border px-4 py-3 text-left " +
                (on ? "border-accent bg-accent-soft" : "border-border bg-surface-2")
              }
            >
              <span className="font-mono text-xs text-faint">{index + 1}</span>
              <span className="mt-1 block font-semibold">{step.label}</span>
              {on ? <span className="mt-1 block text-sm text-muted">{step.hint}</span> : null}
            </button>
          );
        })}
      </div>
      {current ? <p className="mt-3 text-sm text-muted">Сейчас: {current.hint}</p> : null}
      <a
        href={guide.downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink"
      >
        {guide.downloadLabel}
      </a>
    </section>
  );
}
