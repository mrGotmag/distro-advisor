import type { Answers, DistroId } from "./types";
import { downloadFor } from "./downloads";

export type ImageSource = {
  isoUrl: string;
  pageUrl: string;
  fileName: string;
};

export function imageSource(id: DistroId, answers: Answers): ImageSource {
  const pageUrl = downloadFor(id, answers).url;
  const nvidia = answers.gpu === "nvidia";
  const bits32 = answers.cpu === "i32";
  switch (id) {
    case "ubuntu":
      return {
        isoUrl: "https://releases.ubuntu.com/24.04/ubuntu-24.04.5.1-desktop-amd64.iso",
        pageUrl,
        fileName: "ubuntu-24.04-desktop-amd64.iso",
      };
    case "mint":
      return {
        isoUrl: "https://mirrors.edge.kernel.org/linuxmint/stable/22.2/linuxmint-22.2-xfce-64bit.iso",
        pageUrl,
        fileName: "linuxmint-22.2-xfce-64bit.iso",
      };
    case "fedora":
      return {
        isoUrl: "https://download.fedoraproject.org/pub/fedora/linux/releases/43/Workstation/x86_64/iso/Fedora-Workstation-Live-43-1.6.x86_64.iso",
        pageUrl,
        fileName: "Fedora-Workstation-Live.iso",
      };
    case "popos":
      return nvidia
        ? {
            isoUrl: "https://iso.pop-os.org/22.04/amd64/nvidia/22/pop-os_22.04_amd64_nvidia_22.iso",
            pageUrl,
            fileName: "pop-os_22.04_nvidia.iso",
          }
        : {
            isoUrl: "https://iso.pop-os.org/22.04/amd64/intel/22/pop-os_22.04_amd64_intel_22.iso",
            pageUrl,
            fileName: "pop-os_22.04_intel.iso",
          };
    case "antix":
      return { isoUrl: "", pageUrl, fileName: bits32 ? "antix-i386.iso" : "antix-x64.iso" };
    default:
      return { isoUrl: "", pageUrl, fileName: `${id}.iso` };
  }
}
