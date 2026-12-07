import { guideFor, RUFUS_PAGE } from "@/features/advisor/guide";
import type { Answers, Distro } from "@/features/advisor/types";
import { useState } from "react";

const FIELDS = ["device", "boot", "scheme", "mode", "start"] as const;

export function RufusStage({ distro, answers }: { distro: Distro; answers: Answers }) {
  const guide = guideFor(distro, answers);
  const [step, setStep] = useState(0);
  const focus = FIELDS[step] ?? "start";

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-accent">rufus · ваши настройки</p>
          <h2 className="text-lg font-semibold tracking-tight">Куда нажимать в Rufus</h2>
        </div>
        <a href={RUFUS_PAGE} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-cyan underline-offset-2 hover:underline">
          rufus.ie/downloads
        </a>
      </div>
      <p className="mb-4 text-sm text-muted">
        Скачайте Rufus с официальной страницы: стандартная сборка Windows x64. Ниже не скриншот программы, а схема тех же полей с уже подставленными значениями.
      </p>

      <div className="rounded-lg border border-border bg-surface-2 p-3 font-sans text-sm text-fg">
        <div className="mb-3 flex items-center justify-between border-b border-border pb-2 font-semibold">
          <span>Rufus</span>
          <span className="font-mono text-xs text-faint">схема</span>
        </div>
        <Field label="Устройство" active={focus === "device"} value="Флешка ≥ 16 ГБ" />
        <Field label="Выбор загрузки" active={focus === "boot"} value={guide.isoName} />
        <Field label="Схема раздела" active={focus === "scheme"} value={`${guide.partition} · ${guide.target}`} />
        <Field label="Режим образа" active={focus === "mode"} value={guide.rufusMode === "DD" ? "DD Image" : "ISO Image"} />
        <div className={"mt-3 flex justify-end " + (focus === "start" ? "rounded-md ring-2 ring-accent" : "")}>
          <span className="inline-flex min-h-10 items-center bg-accent px-5 font-semibold text-accent-ink">СТАРТ</span>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted">{caption(focus, guide.rufusMode)}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="min-h-11 rounded-lg border border-border px-3 font-mono text-xs text-muted" onClick={() => setStep((n) => Math.max(0, n - 1))} disabled={step === 0}>
          поле назад
        </button>
        <button type="button" className="min-h-11 flex-1 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-ink disabled:opacity-40" onClick={() => setStep((n) => Math.min(FIELDS.length - 1, n + 1))} disabled={step === FIELDS.length - 1}>
          следующее поле
        </button>
      </div>
    </section>
  );
}

function Field({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className={"mb-2 grid gap-1 rounded-md px-2 py-1.5 sm:grid-cols-[8.5rem_1fr] " + (active ? "bg-accent-soft ring-2 ring-accent" : "")}>
      <span className="text-xs text-faint">{label}</span>
      <span className="truncate font-medium">{value}</span>
    </div>
  );
}

function caption(focus: (typeof FIELDS)[number], mode: "DD" | "ISO") {
  if (focus === "device") return "Выберите именно флешку. Жёсткий диск компьютера в этом списке не трогайте.";
  if (focus === "boot") return "Нажмите ВЫБРАТЬ и укажите скачанный ISO. Имя файла может отличаться номером версии.";
  if (focus === "scheme") return "Для компьютера последних лет оставьте GPT и целевую систему UEFI.";
  if (focus === "mode") {
    return mode === "DD"
      ? "Когда Rufus спросит режим, выберите DD Image. Так образ пишется как задумали авторы дистрибутива."
      : "Для Ubuntu обычно подходит ISO Image. Если Rufus предложит DD и загрузка не пойдёт, запишите ещё раз в DD.";
  }
  return "Нажмите СТАРТ и подтвердите, что флешка будет стёрта. Копирование файла ISO на флешку мышкой загрузку не создаёт.";
}
