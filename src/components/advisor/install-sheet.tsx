import { Copy, Download, Usb, X } from "lucide-react";
import { useState } from "react";
import { downloadFor } from "@/features/advisor/downloads";
import { setupPlan } from "@/features/advisor/setup-plan";
import type { Answers, Distro } from "@/features/advisor/types";

export function InstallSheet({ distro, answers, onClose }: { distro: Distro; answers: Answers; onClose: () => void }) {
  const plan = setupPlan(distro, answers);
  const dl = downloadFor(distro.id, answers);
  const [copied, setCopied] = useState(false);

  async function copyScript() {
    try {
      await navigator.clipboard.writeText(plan.script);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 p-3 sm:items-center" role="presentation" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        className="animate-rise max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-accent">install · {distro.name}</p>
            <h3 id="install-title" className="text-lg font-semibold tracking-tight">Образ и первая настройка</h3>
          </div>
          <button type="button" onClick={onClose} className="inline-flex size-11 items-center justify-center rounded-lg border border-border text-muted hover:text-fg" aria-label="Закрыть">
            <X className="size-4" />
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-muted">{plan.image}</p>

        <p className="mb-2 flex items-center gap-2 font-mono text-xs text-faint">
          <Usb className="size-3.5" />
          флешка
        </p>
        <ol className="mb-4 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
          {plan.usb.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <p className="mb-2 font-mono text-xs text-faint">// после установки, по вашим ответам</p>
        <ul className="mb-4 space-y-1.5">
          {plan.firstBoot.map((step) => (
            <li key={step} className="pl-4 text-sm text-muted before:mr-2 before:text-accent before:content-['▸']">
              {step}
            </li>
          ))}
        </ul>

        <pre className="overflow-x-auto rounded-lg border border-border bg-bg p-3 font-mono text-xs leading-relaxed text-fg">{plan.script}</pre>
        <button type="button" onClick={copyScript} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 font-mono text-xs text-muted hover:text-fg">
          <Copy className="size-3.5" />
          {copied ? "скопировано" : "скопировать команды"}
        </button>

        <a
          href={dl.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink hover:brightness-110"
        >
          <Download className="size-4" />
          {dl.label}
        </a>
      </div>
    </div>
  );
}
