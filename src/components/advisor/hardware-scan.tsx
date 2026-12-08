import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { hardwareSummary, parseHardwareReport } from "@/features/advisor/hardware";
import type { Answers } from "@/features/advisor/types";

export function HardwareScan({
  scan,
  gpuName,
  onReport,
}: {
  scan: Partial<Answers> | null;
  gpuName: string;
  onReport: (patch: Partial<Answers>, gpuName: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  async function onFile(file: File) {
    try {
      const raw = JSON.parse(await file.text()) as { gpuName?: string };
      const parsed = parseHardwareReport(raw);
      if (!parsed) {
        setError("В файле нет известных полей железа.");
        return;
      }
      setError("");
      onReport(parsed, typeof raw.gpuName === "string" ? raw.gpuName : "");
    } catch {
      setError("Это не отчёт скрипта. Нужен файл distro-advisor-hardware.json.");
    }
  }

  if (scan) {
    const lines = hardwareSummary(scan, gpuName);
    return (
      <div className="mb-4 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm">
        <p className="font-mono text-xs text-accent">hardware · считано со скрипта</p>
        <p className="mt-1 leading-relaxed text-fg">{lines.join(" · ")}</p>
        <p className="mt-1 text-muted">Дальше только то, как вы будете пользоваться компьютером.</p>
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-2xl border border-border bg-surface px-4 py-4">
      <p className="font-mono text-xs text-accent">auto · железо</p>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        Скачайте скрипт, запустите его на своём компьютере. Он откроет эту страницу сам и подставит память, процессор, диск, BIOS и видеокарту.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href="/collect/distro-advisor.bat" download className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-ink">
          <Download className="size-4" />
          Windows .bat
        </a>
        <a href="/collect/distro-advisor.sh" download className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-fg">
          <Download className="size-4" />
          Linux .sh
        </a>
        <button type="button" onClick={() => input.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-fg">
          <Upload className="size-4" />
          Загрузить отчёт
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFile(file);
            event.target.value = "";
          }}
        />
      </div>
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </div>
  );
}
