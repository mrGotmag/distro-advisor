import type { Answers, Distro } from "./types";
import { downloadFor } from "./downloads";

export type SetupPlan = {
  image: string;
  usb: string[];
  firstBoot: string[];
  script: string;
};

export function setupPlan(distro: Distro, answers: Answers): SetupPlan {
  const dl = downloadFor(distro.id, answers);
  const nvidia = answers.gpu === "nvidia";
  const dev = answers.doesDev === "yes";
  const gaming = answers.priority === "gaming" || answers.priority === "balance";
  const de =
    answers.de === "kde" ? "KDE Plasma" : answers.de === "gnome" ? "GNOME" : answers.de === "light" ? "лёгкий рабочий стол" : "рабочий стол по умолчанию";

  const usb = [
    "Флешка от 16 ГБ. Всё, что на ней есть, будет стёрто.",
    "Скачайте образ по кнопке ниже — вариант уже подобран под вашу видеокарту.",
    "Запишите его как образ, а не как обычный файл: Rufus (Windows, режим DD), balenaEtcher или Ventoy.",
    "Браузер не видит флешку как загрузочный диск, поэтому прошить её со страницы нельзя.",
  ];

  const firstBoot: string[] = [`В установщике выберите ${de}.`];
  if (nvidia && distro.id === "nobara") firstBoot.push("Один ISO уже включает NVIDIA Turing и новее. Отдельный NVIDIA-образ не нужен.");
  if (nvidia && distro.id === "bazzite") firstBoot.push("На сайте Bazzite перед загрузкой выберите Desktop и NVIDIA.");
  if (nvidia && distro.id === "popos") firstBoot.push("Берите ISO с пометкой NVIDIA — драйвер уже внутри.");
  if (nvidia && (distro.id === "ubuntu" || distro.id === "fedora")) firstBoot.push("После первого входа поставьте проприетарный драйвер NVIDIA.");
  if (nvidia && distro.id === "cachyos") firstBoot.push("В установщике отметьте проприетарный драйвер NVIDIA.");
  if (gaming && distro.id !== "nobara" && distro.id !== "bazzite") firstBoot.push("Поставьте Steam и включите Proton для Windows-игр.");
  if (dev && answers.devStyle === "isolate") firstBoot.push("Окружения разработки держите в контейнере (Distrobox или Podman), чтобы не смешивать зависимости.");
  if (dev && answers.devStyle === "compat") firstBoot.push("Ставьте версии языков ближе к CI: лучше через asdf, mise или официальные репозитории проекта.");
  if (dev && answers.devAreas.includes("ai") && nvidia) firstBoot.push("CUDA ставьте только после рабочего драйвера NVIDIA, из репозитория дистрибутива или с сайта NVIDIA.");
  if (answers.pcType === "laptop" && answers.hybrid === "yes") firstBoot.push("На ноутбуке проверьте, что дискретная карта используется в играх, а встроенная — в простое.");

  const script = scriptFor(distro.id, { nvidia, dev, gaming, areas: answers.devAreas });

  return { image: `${dl.label}. ${dl.note}`, usb, firstBoot, script };
}

function scriptFor(
  id: Distro["id"],
  opts: { nvidia: boolean; dev: boolean; gaming: boolean; areas: Answers["devAreas"] },
): string {
  const lines: string[] = ["# Первый вход. Команды под ваши ответы. Проверьте их перед запуском."];
  if (id === "ubuntu" || id === "popos" || id === "mint" || id === "antix") {
    lines.push("sudo apt update");
    if (opts.nvidia && id === "ubuntu") lines.push("sudo ubuntu-drivers install");
    if (opts.nvidia && id === "popos") lines.push("# NVIDIA уже в ISO. Обновление: sudo apt update && sudo apt upgrade");
    if (opts.nvidia && (id === "mint" || id === "antix")) lines.push("sudo apt install -y nvidia-driver");
    if (opts.gaming && id !== "antix") lines.push("sudo apt install -y steam");
    if (opts.dev) lines.push("sudo apt install -y build-essential git curl");
    if (opts.dev && opts.areas.includes("web")) lines.push("# Node: https://github.com/nvm-sh/nvm");
  } else if (id === "fedora" || id === "nobara") {
    lines.push("sudo dnf upgrade -y");
    if (id === "fedora" && opts.nvidia) {
      lines.push("sudo dnf install -y https://mirrors.rpmfusion.org/free/fedora/rpmfusion-free-release-$(rpm -E %fedora).noarch.rpm");
      lines.push("sudo dnf install -y akmod-nvidia");
    }
    if (opts.gaming && id === "fedora") lines.push("sudo dnf install -y steam");
    if (opts.dev) lines.push("sudo dnf install -y git gcc podman distrobox");
  } else if (id === "bazzite") {
    lines.push("# Базу Bazzite не засыпайте пакетами. Софт — Flatpak, разработка — Distrobox.");
    if (opts.dev) lines.push("distrobox create -n dev -i ubuntu:24.04 && distrobox enter dev");
    if (opts.gaming) lines.push("# Steam уже в образе.");
  } else {
    lines.push("sudo pacman -Syu");
    if (opts.dev) lines.push("sudo pacman -S --needed git base-devel");
    if (opts.gaming) lines.push("sudo pacman -S --needed steam");
  }
  if (opts.areas.includes("ai") && opts.nvidia) lines.push("# CUDA — только после того, как nvidia-smi показывает карту.");
  return lines.join("\n");
}
