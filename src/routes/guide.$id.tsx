import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { InstallHelperCard } from "@/components/advisor/install-helper-card";
import { RufusStage } from "@/components/advisor/rufus-stage";
import { SiteClicks } from "@/components/advisor/site-clicks";
import { DISTROS } from "@/features/advisor/catalog";
import { loadAnswers } from "@/features/advisor/session";
import { setupPlan } from "@/features/advisor/setup-plan";
import type { Answers, DistroId } from "@/features/advisor/types";
import { EMPTY_ANSWERS } from "@/features/advisor/flow";

export const Route = createFileRoute("/guide/$id")({
  component: GuidePage,
});

function GuidePage() {
  const { id } = Route.useParams();
  const distro = DISTROS.find((item) => item.id === (id as DistroId));
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAnswers(loadAnswers());
    setReady(true);
  }, []);

  if (!distro) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-muted">Такого дистрибутива нет.</p>
        <Link to="/" className="mt-4 inline-flex text-cyan">
          К подбору
        </Link>
      </main>
    );
  }

  const plan = setupPlan(distro, answers);
  const hasAnswers = ready && answers.gpu !== null;

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-4 px-4 py-8">
      <Link to="/" className="font-mono text-xs text-faint hover:text-fg">
        ← к рейтингу
      </Link>
      <header>
        <p className="font-mono text-xs text-accent">guide · {distro.name}</p>
        <h1 className="text-2xl font-semibold tracking-tight">Как скачать и записать</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Страница официального сайта внутрь этой не встраивается: сайт это запрещает. Ниже только те кнопки, которые подходят под ваши ответы, и схема Rufus с теми же полями.
        </p>
        {!hasAnswers && ready ? <p className="mt-2 text-sm text-amber">Сначала пройдите подбор, иначе гид не знает вашу видеокарту.</p> : null}
      </header>
      <SiteClicks distro={distro} answers={answers} />
      <RufusStage distro={distro} answers={answers} />
      <InstallHelperCard distro={distro} answers={answers} />
      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-2 text-lg font-semibold">После установки</h2>
        <ul className="mb-3 space-y-1.5">
          {plan.firstBoot.map((line) => (
            <li key={line} className="pl-4 text-sm text-muted before:mr-2 before:text-accent before:content-['▸']">
              {line}
            </li>
          ))}
        </ul>
        <pre className="overflow-x-auto rounded-lg border border-border bg-bg p-3 font-mono text-xs leading-relaxed">{plan.script}</pre>
      </section>
    </main>
  );
}
