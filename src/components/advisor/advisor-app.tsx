import { Terminal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { QuestionView } from "@/components/advisor/question-view";
import { ResultsView } from "@/components/advisor/results-view";
import { HardwareScan } from "@/components/advisor/hardware-scan";
import { EMPTY_ANSWERS, isAnswered, visibleSteps } from "@/features/advisor/flow";
import { hardwareFromLocation } from "@/features/advisor/hardware";
import { rankDistros } from "@/features/advisor/score";
import { saveAnswers } from "@/features/advisor/session";

import type { Answers, DevArea, StepId } from "@/features/advisor/types";

export function AdvisorApp() {
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);
  const [fromScan, setFromScan] = useState(false);
  const [gpuName, setGpuName] = useState("");

  const steps = useMemo(() => visibleSteps(answers, fromScan), [answers, fromScan]);
  const safeIndex = Math.min(index, Math.max(steps.length - 1, 0));
  const stepId: StepId = steps[safeIndex] ?? "experience";
  const rows = useMemo(() => (done ? rankDistros(answers) : []), [done, answers]);

  useEffect(() => {
    const found = hardwareFromLocation();
    if (!found) return;
    setAnswers((prev) => ({ ...prev, ...found.patch }));
    setGpuName(found.gpuName);
    setFromScan(true);
  }, []);

  useEffect(() => {
    if (done) saveAnswers(answers);
  }, [done, answers]);

  function pick(value: string) {
    setAnswers((prev) => ({ ...prev, [stepId]: value }));
  }

  function toggle(value: string) {
    setAnswers((prev) => {
      const area = value as DevArea;
      const has = prev.devAreas.includes(area);
      return { ...prev, devAreas: has ? prev.devAreas.filter((a) => a !== area) : [...prev.devAreas, area] };
    });
  }

  function next() {
    if (!isAnswered(answers, stepId)) return;
    const nextSteps = visibleSteps(answers, fromScan);
    if (safeIndex >= nextSteps.length - 1) {
      setDone(true);
      return;
    }
    setIndex(safeIndex + 1);
  }

  function restart() {
    setAnswers(EMPTY_ANSWERS);
    setIndex(0);
    setDone(false);
    setFromScan(false);
    setGpuName("");
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  function applyReport(patch: Partial<Answers>, name: string) {
    setAnswers((prev) => ({ ...prev, ...patch }));
    setGpuName(name);
    setFromScan(true);
    setIndex(0);
    setDone(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 py-8 sm:px-5">
      <header className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 font-mono text-sm text-accent">
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-ink shadow-[0_0_16px_var(--color-accent-glow)]">
            <Terminal className="size-4" />
          </span>
          DISTRO_ADVISOR
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Подбор Linux-дистрибутива</h1>
        <p className="mt-1 font-mono text-sm text-muted">// games + development · hardware-aware</p>
      </header>

      {done ? (
        <ResultsView rows={rows} answers={answers} onRestart={restart} />
      ) : (
        <>
          <HardwareScan scan={fromScan ? answers : null} gpuName={gpuName} onReport={applyReport} />
          <QuestionView
            key={stepId}
            stepId={stepId}
            index={safeIndex}
            total={steps.length}
            answers={answers}
            canNext={isAnswered(answers, stepId)}
            onPick={pick}
            onToggle={toggle}
            onBack={() => setIndex(Math.max(0, safeIndex - 1))}
            onNext={next}
          />
        </>
      )}

      <footer className="mt-auto pt-10 text-center font-mono text-xs text-faint">
        nobara · bazzite · pop_os · fedora · ubuntu · mint · antix · cachyos
      </footer>
    </main>
  );
}
