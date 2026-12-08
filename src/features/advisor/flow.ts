import type { Answers, StepId } from "./types";

export const EMPTY_ANSWERS: Answers = {
  experience: null,
  priority: null,
  anticheat: null,
  gpu: null,
  nvidiaEase: null,
  ram: null,
  cpu: null,
  disk: null,
  firmware: null,
  pcType: null,
  hybrid: null,
  doesDev: null,
  devStyle: null,
  devAreas: [],
  systemType: null,
  de: null,
};

export function visibleSteps(answers: Answers, fromScan = false): StepId[] {
  const steps: StepId[] = ["experience", "priority"];
  if (answers.priority === "gaming" || answers.priority === "balance") steps.push("anticheat");
  const skip = (id: StepId) => fromScan && answers[id] !== null;
  if (!skip("gpu")) steps.push("gpu");
  if (answers.gpu === "nvidia") steps.push("nvidiaEase");
  if (!skip("ram")) steps.push("ram");
  if (!skip("cpu")) steps.push("cpu");
  if (!skip("disk")) steps.push("disk");
  if (!skip("firmware")) steps.push("firmware");
  if (!skip("pcType")) steps.push("pcType");
  if (answers.pcType === "laptop" && !skip("hybrid")) steps.push("hybrid");
  steps.push("doesDev");
  if (answers.doesDev === "yes") steps.push("devStyle", "devAreas");
  steps.push("systemType", "de");
  return steps;
}

export function isAnswered(answers: Answers, id: StepId): boolean {
  if (id === "devAreas") return answers.devAreas.length > 0;
  return answers[id] !== null;
}
