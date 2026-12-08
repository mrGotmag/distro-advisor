import type { Answers, Cpu, Disk, Firmware, Gpu, PcType, Ram, YesNo } from "./types";

export type HardwareReport = {
  v?: number;
  gpu?: string;
  ram?: string;
  cpu?: string;
  disk?: string;
  firmware?: string;
  pcType?: string;
  hybrid?: string;
  gpuName?: string;
};

const GPU = new Set<Gpu>(["nvidia", "amd", "intel", "unknown"]);
const RAM = new Set<Ram>(["2", "4", "8", "16", "32"]);
const CPU = new Set<Cpu>(["modern", "old64", "i32"]);
const DISK = new Set<Disk>(["ssd", "hdd"]);
const FW = new Set<Firmware>(["uefi", "bios"]);
const PC = new Set<PcType>(["desktop", "laptop"]);
const YN = new Set<YesNo>(["yes", "no"]);

function one<T extends string>(value: unknown, allowed: Set<T>): T | null {
  return typeof value === "string" && allowed.has(value as T) ? (value as T) : null;
}

export function parseHardwareReport(raw: unknown): Partial<Answers> | null {
  if (!raw || typeof raw !== "object") return null;
  const report = raw as HardwareReport;
  const patch: Partial<Answers> = {};
  const gpu = one(report.gpu, GPU);
  const ram = one(report.ram, RAM);
  const cpu = one(report.cpu, CPU);
  const disk = one(report.disk, DISK);
  const firmware = one(report.firmware, FW);
  const pcType = one(report.pcType, PC);
  const hybrid = one(report.hybrid, YN);
  if (gpu) patch.gpu = gpu;
  if (ram) patch.ram = ram;
  if (cpu) patch.cpu = cpu;
  if (disk) patch.disk = disk;
  if (firmware) patch.firmware = firmware;
  if (pcType) patch.pcType = pcType;
  if (hybrid) patch.hybrid = hybrid;
  if (Object.keys(patch).length === 0) return null;
  return patch;
}

export function decodeHardwarePayload(payload: string): { patch: Partial<Answers>; gpuName: string } | null {
  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const json = JSON.parse(new TextDecoder().decode(bytes)) as HardwareReport;
    const patch = parseHardwareReport(json);
    if (!patch) return null;
    return { patch, gpuName: typeof json.gpuName === "string" ? json.gpuName : "" };
  } catch {
    return null;
  }
}

export function hardwareFromLocation(): { patch: Partial<Answers>; gpuName: string } | null {
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  const payload = params.get("hw");
  if (!payload) return null;
  return decodeHardwarePayload(payload);
}

export function hardwareSummary(answers: Partial<Answers>, gpuName?: string): string[] {
  const lines: string[] = [];
  if (gpuName) lines.push(gpuName);
  else if (answers.gpu) lines.push({ nvidia: "NVIDIA", amd: "AMD", intel: "Intel", unknown: "видеокарта не опознана" }[answers.gpu]);
  if (answers.ram) lines.push(answers.ram === "2" ? "≤2 ГБ" : answers.ram === "32" ? "32+ ГБ" : `${answers.ram} ГБ`);
  if (answers.cpu) lines.push({ modern: "64-bit, 2015+", old64: "старый 64-bit", i32: "32-bit" }[answers.cpu]);
  if (answers.disk) lines.push(answers.disk === "ssd" ? "SSD" : "HDD");
  if (answers.firmware) lines.push(answers.firmware === "uefi" ? "UEFI" : "Legacy BIOS");
  if (answers.pcType) lines.push(answers.pcType === "laptop" ? "ноутбук" : "десктоп");
  if (answers.hybrid === "yes") lines.push("гибридная графика");
  return lines;
}
