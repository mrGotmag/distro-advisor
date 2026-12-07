import type { Answers, DistroId, DownloadInfo } from "./types";

export function downloadFor(id: DistroId, answers: Answers): DownloadInfo {
  const nvidia = answers.gpu === "nvidia";
  const gnome = answers.de === "gnome";
  switch (id) {
    case "nobara":
      return {
        label: "Скачать Nobara Desktop",
        url: "https://nobaraproject.org/download.html",
        note: nvidia
          ? "Единый ISO: NVIDIA Turing и новее уже поддерживаются. На странице выберите Desktop."
          : "Единый ISO для AMD, Intel и NVIDIA. На странице выберите Desktop.",
      };
    case "bazzite":
      return {
        label: "Открыть подбор образа Bazzite",
        url: "https://bazzite.gg",
        note: nvidia
          ? gnome
            ? "На сайте: Desktop → NVIDIA → GNOME → Download. Для RTX и GTX 16xx+."
            : "На сайте: Desktop → NVIDIA → KDE → Download. Для RTX и GTX 16xx+."
          : gnome
            ? "На сайте: Desktop → AMD/Intel → GNOME → Download."
            : "На сайте: Desktop → AMD/Intel → KDE → Download.",
      };
    case "popos":
      return {
        label: nvidia ? "Скачать Pop!_OS NVIDIA" : "Скачать Pop!_OS Intel/AMD",
        url: "https://system76.com/download-pop/",
        note: nvidia
          ? "На странице выберите вариант NVIDIA. Драйвер уже внутри ISO."
          : "На странице выберите Intel/AMD. NVIDIA позже ставится одной командой.",
      };
    case "fedora":
      return {
        label: "Скачать Fedora Workstation",
        url: "https://fedoraproject.org/workstation/download",
        note: nvidia
          ? "После установки: RPM Fusion и драйвер NVIDIA. Для игр — ещё Steam."
          : "Стандартный Workstation ISO. Mesa для AMD и Intel работает сразу.",
      };
    case "ubuntu":
      return {
        label: "Скачать Ubuntu Desktop LTS",
        url: "https://ubuntu.com/download/desktop",
        note: nvidia
          ? "Драйвер NVIDIA ставится после установки из «Дополнительные драйверы»."
          : "Стандартный Desktop ISO. Хорошо совпадает с документацией и CI.",
      };
    case "cachyos":
      return {
        label: "Скачать CachyOS",
        url: "https://cachyos.org/download",
        note: nvidia
          ? "В установщике можно выбрать ядро и проприетарный драйвер NVIDIA."
          : "В установщике выберите рабочий стол и ядро.",
      };
  }
}
