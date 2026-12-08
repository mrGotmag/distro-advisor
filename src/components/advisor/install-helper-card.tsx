import { Download } from "lucide-react";
import { imageSource } from "@/features/advisor/image-source";
import { linuxHelper, windowsHelper } from "@/features/advisor/install-helper";
import type { Answers, Distro } from "@/features/advisor/types";

function save(name: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function InstallHelperCard({ distro, answers }: { distro: Distro; answers: Answers }) {
  const image = imageSource(distro.id, answers);
  const spec = { ...image, distroName: distro.name };

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <p className="font-mono text-xs text-accent">helper · необязательно</p>
      <h2 className="mt-1 text-lg font-semibold tracking-tight">Приложение для записи</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Гид выше остаётся, его можно пройти вручную. Если удобнее окно с кнопками, скачайте приложение: чёрной консоли не будет.
      </p>
      <ul className="mt-3 space-y-1.5 text-sm text-muted">
        <li>Скачивает образ {distro.name}{image.isoUrl ? " с полоской прогресса" : " или просит выбрать файл с официальной страницы"}.</li>
        <li>Список только из флешек. Запись начинается после отдельного подтверждения, системный диск выбрать нельзя.</li>
        <li>Документы, изображения и свои папки копируются на другой раздел. Удаление оригиналов — отдельная кнопка после проверки копии.</li>
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => save(`distro-advisor-${distro.id}.bat`, windowsHelper(spec))}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-ink"
        >
          <Download className="size-4" />
          Приложение Windows
        </button>
        <button
          type="button"
          onClick={() => save(`distro-advisor-${distro.id}.py`, linuxHelper(spec))}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-fg"
        >
          <Download className="size-4" />
          Приложение Linux
        </button>
      </div>
    </section>
  );
}
