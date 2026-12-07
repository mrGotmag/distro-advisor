import { EMPTY_ANSWERS } from "./flow";
import type { Answers } from "./types";

const KEY = "distro-advisor-answers";

export function saveAnswers(answers: Answers) {
  sessionStorage.setItem(KEY, JSON.stringify(answers));
}

export function loadAnswers(): Answers {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return EMPTY_ANSWERS;
    const parsed = JSON.parse(raw) as Partial<Answers>;
    return { ...EMPTY_ANSWERS, ...parsed, devAreas: parsed.devAreas ?? [] };
  } catch {
    return EMPTY_ANSWERS;
  }
}
