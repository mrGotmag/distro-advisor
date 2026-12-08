export type Experience = "beginner" | "intermediate" | "advanced";
export type Priority = "gaming" | "dev" | "balance";
export type Anticheat = "high" | "medium" | "low";
export type Gpu = "nvidia" | "amd" | "intel" | "unknown";
export type NvidiaEase = "easy" | "ok";
export type Ram = "2" | "4" | "8" | "16" | "32";
export type Cpu = "modern" | "old64" | "i32";
export type Disk = "ssd" | "hdd";
export type Firmware = "uefi" | "bios";
export type PcType = "desktop" | "laptop";
export type YesNo = "yes" | "no";
export type DevStyle = "fresh" | "compat" | "isolate";
export type DevArea = "web" | "gamedev" | "apps" | "ai";
export type SystemType = "traditional" | "immutable" | "any";
export type Desktop = "kde" | "gnome" | "light" | "any";

export type Answers = {
  experience: Experience | null;
  priority: Priority | null;
  anticheat: Anticheat | null;
  gpu: Gpu | null;
  nvidiaEase: NvidiaEase | null;
  ram: Ram | null;
  cpu: Cpu | null;
  disk: Disk | null;
  firmware: Firmware | null;
  pcType: PcType | null;
  hybrid: YesNo | null;
  doesDev: YesNo | null;
  devStyle: DevStyle | null;
  devAreas: DevArea[];
  systemType: SystemType | null;
  de: Desktop | null;
};

export type StepId =
  | "experience"
  | "priority"
  | "anticheat"
  | "gpu"
  | "nvidiaEase"
  | "ram"
  | "cpu"
  | "disk"
  | "firmware"
  | "pcType"
  | "hybrid"
  | "doesDev"
  | "devStyle"
  | "devAreas"
  | "systemType"
  | "de";

export type Option = {
  value: string;
  title: string;
  desc: string;
  detail: string;
};

export type StepDef = {
  id: StepId;
  label: string;
  title: string;
  desc: string;
  multi: boolean;
  options: Option[];
};

export type DistroId = "nobara" | "bazzite" | "popos" | "fedora" | "ubuntu" | "cachyos" | "mint" | "antix";

export type ScoreMap = Record<string, number>;

export type Distro = {
  id: DistroId;
  name: string;
  base: string;
  tags: string[];
  desc: string;
  scores: ScoreMap;
  why: string;
  pros: string;
  cons: string;
  site: string;
};

export type Category = { id: string; label: string; value: number };

export type RankedDistro = {
  distro: Distro;
  score: number;
  pct: number;
  reasons: string[];
  categories: Category[];
};

export type DownloadInfo = { label: string; url: string; note: string };
