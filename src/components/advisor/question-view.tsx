import { ChevronLeft, ChevronRight, Info } from "lucide-react";
import { useState } from "react";
import { DesktopPreview } from "@/components/advisor/desktop-preview";
import { STEPS } from "@/features/advisor/questions";
import type { Answers, Desktop, StepId } from "@/features/advisor/types";

type Props = {
  stepId: StepId;
  index: number;
  total: number;
  answers: Answers;
  canNext: boolean;
  onPick: (value: string) => void;
  onToggle: (value: string) => void;
  onBack: () => void;
  onNext: () => void;
};

export function QuestionView({ stepId, index, total, answers, canNext, onPick, onToggle, onBack, onNext }: Props) {
  const step = STEPS[stepId];
  const [open, setOpen] = useState<string | null>(null);
  const pct = Math.round(((index + 1) / total) * 100);

  return (
    <section className="animate-rise rounded-2xl border border-border bg-surface p-6 shadow-xl shadow-black/40 sm:p-8">
      <div className="mb-6">
        <div className="mb-2 h-1 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between font-mono text-xs text-faint">
          <span>
            step <span className="text-accent">{index + 1}</span> / {total}
          </span>
          <span>{step.label}</span>
        </div>
      </div>

      <h2 className="text-xl font-semibold tracking-tight">{step.title}</h2>
      <p className="mt-1.5 mb-6 text-sm leading-relaxed text-muted">{step.desc}</p>

      <div className="flex flex-col gap-2.5">
        {step.options.map((opt) => {
          const selected = step.multi
            ? answers.devAreas.includes(opt.value as Answers["devAreas"][number])
            : answers[step.id] === opt.value;
          return (
            <div key={opt.value}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => (step.multi ? onToggle(opt.value) : onPick(opt.value))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    step.multi ? onToggle(opt.value) : onPick(opt.value);
                  }
                }}
                className={
                  "flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition " +
                  (selected
                    ? "border-accent bg-accent-soft shadow-[0_0_20px_var(--color-accent-glow)]"
                    : "border-border bg-surface-2 hover:border-border-hover hover:bg-surface-3")
                }
              >
                <span
                  className={
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2 text-xs font-bold " +
                    (step.multi ? "rounded-sm" : "rounded-full") +
                    (selected ? " border-accent bg-accent text-accent-ink" : " border-border-hover")
                  }
                  aria-hidden
                >
                  {selected && step.multi ? "✓" : null}
                  {selected && !step.multi ? <span className="size-2 rounded-full bg-accent-ink" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{opt.title}</span>
                    <button
                      type="button"
                      className="inline-flex size-6 items-center justify-center rounded-full border border-border-hover text-faint hover:border-cyan hover:text-cyan"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpen((cur) => (cur === opt.value ? null : opt.value));
                      }}
                      aria-label="Подробнее"
                    >
                      <Info className="size-3.5" />
                    </button>
                  </span>
                  <span className="mt-0.5 block text-sm text-faint">{opt.desc}</span>
                  {open === opt.value ? (
                    <span className="mt-3 block border-l-2 border-accent bg-bg px-3 py-2 text-sm leading-relaxed text-muted">
                      {opt.detail}
                    </span>
                  ) : null}
                  {step.id === "de" && (selected || open === opt.value) ? (
                    <DesktopPreview kind={opt.value as Desktop} />
                  ) : null}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-7 flex gap-3">
        {index > 0 ? (
          <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border px-4 font-mono text-sm text-muted hover:bg-surface-2 hover:text-fg">
            <ChevronLeft className="size-4" /> назад
          </button>
        ) : null}
        <button
          type="button"
          disabled={!canNext}
          onClick={onNext}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg bg-accent px-4 font-semibold text-accent-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"
        >
          {index === total - 1 ? "Показать рекомендации" : "Далее"}
          <ChevronRight className="size-4" />
        </button>
      </div>
    </section>
  );
}
