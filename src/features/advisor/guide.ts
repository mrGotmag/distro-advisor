import type { Answers, Distro } from "./types";
import { downloadFor } from "./downloads";

export type ClickStep = { label: string; chosen: boolean; hint: string };

export type GuideModel = {
  isoName: string;
  downloadUrl: string;
  downloadLabel: string;
  note: string;
  siteClicks: ClickStep[];
  rufusMode: "DD" | "ISO";
  partition: "GPT" | "MBR";
  target: string;
  filesystem: string;
  volumeLabel: string;
};

const RUFUS_PAGE = "https://rufus.ie/downloads/";

export { RUFUS_PAGE };

export function guideFor(distro: Distro, answers: Answers): GuideModel {
  const dl = downloadFor(distro.id, answers);
  const nvidia = answers.gpu === "nvidia";
  const gnome = answers.de === "gnome";
  const kde = answers.de === "kde";
  const deName = gnome ? "GNOME" : kde ? "KDE" : "KDE";

  const siteClicks = clicks(distro.id, nvidia, deName);
  const rufusMode: "DD" | "ISO" = distro.id === "ubuntu" ? "ISO" : "DD";

  return {
    isoName: isoLabel(distro.id, nvidia, deName, answers.cpu === "i32"),
    downloadUrl: dl.url,
    downloadLabel: dl.label,
    note: dl.note,
    siteClicks,
    rufusMode,
    partition: answers.firmware === "bios" ? "MBR" : "GPT",
    target: answers.firmware === "bios" ? "BIOS (CSM)" : "UEFI (без CSM)",
    filesystem: rufusMode === "DD" ? "задаёт сам образ" : "FAT32",
    volumeLabel: distro.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 11).toUpperCase() || "LINUX",
  };
}

function isoLabel(id: Distro["id"], nvidia: boolean, de: string, bits32: boolean): string {
  switch (id) {
    case "nobara":
      return "Nobara Desktop ISO";
    case "bazzite":
      return `Bazzite Desktop · ${nvidia ? "NVIDIA" : "AMD/Intel"} · ${de}`;
    case "popos":
      return nvidia ? "Pop!_OS NVIDIA ISO" : "Pop!_OS Intel/AMD ISO";
    case "fedora":
      return "Fedora Workstation Live ISO";
    case "ubuntu":
      return "Ubuntu Desktop LTS ISO";
    case "cachyos":
      return `CachyOS Desktop · ${de}`;
    case "mint":
      return "Linux Mint Xfce ISO";
    case "antix":
      return bits32 ? "antiX 32-bit (i386) ISO" : "antiX 64-bit ISO";
  }
}

function clicks(id: Distro["id"], nvidia: boolean, de: string): ClickStep[] {
  if (id === "bazzite") {
    return [
      { label: "Desktop", chosen: true, hint: "Не Handheld и не HTPC." },
      { label: nvidia ? "NVIDIA" : "AMD / Intel", chosen: true, hint: nvidia ? "Для RTX и GTX 16-й серии и новее." : "Открытые драйверы Mesa." },
      { label: de, chosen: true, hint: "Именно этот рабочий стол." },
      { label: "Download", chosen: true, hint: "Большая кнопка загрузки, не Legacy." },
    ];
  }
  if (id === "nobara") {
    return [
      { label: "Desktop", chosen: true, hint: "Не Steam-HTPC и не Handheld." },
      { label: "Единый ISO", chosen: true, hint: "Отдельный NVIDIA-файл больше не нужен." },
    ];
  }
  if (id === "popos") {
    return [
      { label: nvidia ? "NVIDIA" : "Intel / AMD", chosen: true, hint: nvidia ? "Драйвер уже внутри файла." : "Обычный образ без проприетарного драйвера." },
      { label: "DOWNLOAD", chosen: true, hint: "Кнопка под выбранной карточкой." },
    ];
  }
  if (id === "cachyos") {
    return [
      { label: "Desktop ISO", chosen: true, hint: "Не Handheld." },
      { label: de, chosen: true, hint: "Выберите в установщике, если спросит на сайте." },
    ];
  }
  return [{ label: "Desktop ISO", chosen: true, hint: "Стандартный образ рабочего стола, не сервер." }];
}
