import { DISTROS } from "./catalog";
import type { Answers, Category, Distro, RankedDistro } from "./types";

function pushUnique(list: string[], text: string) {
  if (!list.includes(text)) list.push(text);
}

function categories(answers: Answers, distro: Distro): Category[] {
  const s = distro.scores;
  const cats: Category[] = [];
  if (answers.priority === "gaming" || answers.priority === "balance" || answers.doesDev !== "yes") {
    cats.push({ id: "gaming", label: "Игры / Proton", value: s.gaming ?? 5 });
  }
  if (answers.gpu === "nvidia") {
    const ease = answers.nvidiaEase === "easy" ? (s.nvidia_easy ?? 5) : (s.nvidia_ok ?? 5);
    cats.push({ id: "gpu", label: "NVIDIA / драйверы", value: ((s.nvidia ?? 5) + ease) / 2 });
  } else if (answers.gpu === "amd") {
    cats.push({ id: "gpu", label: "AMD / Mesa", value: s.amd ?? 5 });
  } else if (answers.gpu === "intel") {
    cats.push({ id: "gpu", label: "Intel GPU", value: s.intel ?? 5 });
  }
  if (answers.doesDev === "yes") {
    cats.push({ id: "dev", label: "Разработка", value: s.dev ?? 5 });
    if (answers.devStyle === "fresh") cats.push({ id: "fresh", label: "Свежесть пакетов", value: s.fresh ?? 5 });
    if (answers.devStyle === "compat") cats.push({ id: "compat", label: "Совместимость CI", value: s.compat ?? 5 });
    if (answers.devStyle === "isolate") cats.push({ id: "isolate", label: "Изоляция", value: s.isolate ?? 5 });
    if (answers.devAreas.includes("ai")) cats.push({ id: "ai", label: "AI / CUDA", value: s.ai ?? 5 });
    if (answers.devAreas.includes("gamedev")) cats.push({ id: "gamedev", label: "GameDev", value: s.gamedev ?? 5 });
  }
  if (answers.systemType === "immutable") cats.push({ id: "immutable", label: "Immutable / откат", value: s.immutable ?? 5 });
  if (answers.systemType === "traditional") cats.push({ id: "traditional", label: "Классические пакеты", value: s.traditional ?? 5 });
  if (answers.experience === "beginner") cats.push({ id: "beginner", label: "Простота", value: s.beginner ?? 5 });
  if (answers.experience === "advanced") cats.push({ id: "advanced", label: "Гибкость", value: s.advanced ?? 5 });
  if (answers.de && answers.de !== "any") {
    const labels = { kde: "KDE Plasma", gnome: "GNOME", light: "Лёгкий DE", any: "DE" };
    cats.push({ id: "de", label: labels[answers.de], value: s[answers.de] ?? 5 });
  }
  if (answers.ram === "2" || answers.ram === "4") {
    cats.push({ id: "ram", label: "Мало памяти", value: s["ram" + answers.ram] ?? 5 });
  }
  if (answers.cpu === "old64" || answers.cpu === "i32") {
    cats.push({ id: "cpu", label: answers.cpu === "i32" ? "32-bit" : "Старый CPU", value: s["cpu_" + answers.cpu] ?? 5 });
  }
  if (answers.disk === "hdd") cats.push({ id: "disk", label: "Загрузка с HDD", value: s.disk_hdd ?? 5 });
  if (answers.firmware === "bios") cats.push({ id: "bios", label: "Legacy BIOS", value: s.fw_bios ?? 5 });
  if (answers.pcType === "laptop") {
    cats.push({ id: "laptop", label: "Ноутбуки", value: s.laptop ?? 5 });
    if (answers.hybrid === "yes") cats.push({ id: "hybrid", label: "Гибридная графика", value: s.hybrid_yes ?? 5 });
  }
  if (cats.length < 3) {
    if (!cats.some((c) => c.id === "gaming")) cats.push({ id: "gaming", label: "Игры", value: s.gaming ?? 5 });
    if (!cats.some((c) => c.id === "dev")) cats.push({ id: "dev", label: "Разработка", value: s.dev ?? 5 });
  }
  return cats;
}

function rawScore(answers: Answers, distro: Distro): { score: number; reasons: string[] } {
  const s = distro.scores;
  let score = 0;
  const reasons: string[] = [];
  score += (s[answers.experience ?? ""] ?? 5) * 1.1;
  if (answers.experience === "beginner" && (s.beginner ?? 0) >= 8) pushUnique(reasons, "Хорошо подходит новичкам");
  const prio = answers.priority ?? "balance";
  score += (s[prio] ?? 5) * 2;
  if (prio === "gaming" && (s.gaming ?? 0) >= 9) pushUnique(reasons, "Отличная игровая готовность");
  if (prio === "dev" && (s.dev ?? 0) >= 9) pushUnique(reasons, "Сильный выбор для разработки");
  if (prio === "balance" && (s.balance ?? 0) >= 9) pushUnique(reasons, "Хороший баланс игр и разработки");
  score += (s[answers.gpu ?? ""] ?? 5) * 1.7;
  if (answers.gpu === "nvidia") {
    const easeKey = answers.nvidiaEase === "easy" ? "nvidia_easy" : "nvidia_ok";
    score += (s[easeKey] ?? 5) * 1.2;
    if (answers.nvidiaEase === "easy" && (s.nvidia_easy ?? 0) >= 9) pushUnique(reasons, "NVIDIA-драйверы ставятся максимально просто");
    else if ((s.nvidia ?? 0) >= 8) pushUnique(reasons, "Хорошая поддержка NVIDIA");
  }
  if (answers.gpu === "amd" && (s.amd ?? 0) >= 8) pushUnique(reasons, "Отличная поддержка AMD");
  const ramWeight = answers.ram === "2" || answers.ram === "4" ? 1.6 : 0.7;
  score += (s["ram" + (answers.ram ?? "")] ?? 5) * ramWeight;
  if ((answers.ram === "2" || answers.ram === "4") && (s["ram" + answers.ram] ?? 0) >= 8) {
    pushUnique(reasons, "Нормально живёт при малом объёме памяти");
  }
  score += (s["cpu_" + (answers.cpu ?? "")] ?? 5) * 1.7;
  if (answers.cpu === "i32" && (s.cpu_i32 ?? 0) >= 8) pushUnique(reasons, "Есть 32-bit образ, система вообще загрузится");
  if (answers.cpu === "old64" && (s.cpu_old64 ?? 0) >= 8) pushUnique(reasons, "Подходит для старого 64-bit процессора");
  score += (s["disk_" + (answers.disk ?? "")] ?? 5) * 1.2;
  if (answers.disk === "hdd" && (s.disk_hdd ?? 0) >= 8) pushUnique(reasons, "Легче грузится с обычного жёсткого диска");
  score += (s["fw_" + (answers.firmware ?? "")] ?? 5) * 1.4;
  if (answers.firmware === "bios" && (s.fw_bios ?? 0) >= 8) pushUnique(reasons, "Ставится и грузится в Legacy BIOS");
  score += (s[answers.pcType ?? ""] ?? 5) * 0.9;
  if (answers.pcType === "laptop" && answers.hybrid) {
    const hKey = answers.hybrid === "yes" ? "hybrid_yes" : "hybrid_no";
    score += (s[hKey] ?? 5) * 1.3;
    if (answers.hybrid === "yes" && (s.hybrid_yes ?? 0) >= 9) pushUnique(reasons, "Отлично работает с гибридной графикой");
  }
  if (answers.doesDev === "yes") {
    score += (s[answers.devStyle ?? ""] ?? 5) * 1.5;
    if (answers.devStyle === "fresh" && (s.fresh ?? 0) >= 9) pushUnique(reasons, "Свежие версии инструментов");
    if (answers.devStyle === "compat" && (s.compat ?? 0) >= 9) pushUnique(reasons, "Максимальная совместимость с CI и документацией");
    if (answers.devStyle === "isolate" && (s.isolate ?? 0) >= 9) pushUnique(reasons, "Отличная изоляция окружений");
    for (const area of answers.devAreas) {
      score += (s[area] ?? 5) * 0.55;
      if (area === "ai" && (s.ai ?? 0) >= 8 && answers.gpu === "nvidia") pushUnique(reasons, "Хорошая поддержка CUDA / AI-стека");
      if (area === "gamedev" && (s.gamedev ?? 0) >= 8) pushUnique(reasons, "Удобен для игровой разработки");
    }
  } else {
    score += (s.gaming ?? 5) * 0.4;
  }
  if (answers.systemType && answers.systemType !== "any") {
    score += (s[answers.systemType] ?? 5) * 1.6;
    if (answers.systemType === "immutable" && (s.immutable ?? 0) >= 9) pushUnique(reasons, "Immutable-система — сложно сломать обновлениями");
    if (answers.systemType === "traditional" && (s.traditional ?? 0) >= 9) pushUnique(reasons, "Обычная система — удобно ставить пакеты напрямую");
  }
  if (answers.de && answers.de !== "any") score += (s[answers.de] ?? 5) * 0.6;
  else score += (s.de_any ?? 7) * 0.3;
  return { score: Math.round(score * 10) / 10, reasons: reasons.slice(0, 4) };
}

export function rankDistros(answers: Answers): RankedDistro[] {
  const ranked = DISTROS.map((distro) => {
    const { score, reasons } = rawScore(answers, distro);
    return { distro, score, pct: 0, reasons, categories: categories(answers, distro) };
  }).sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score ?? 1;
  const maxRef = Math.max(top * 1.08, top + 5);
  for (const row of ranked) row.pct = Math.min(100, Math.round((row.score / maxRef) * 100));
  const scale = 92 / Math.max(ranked[0]?.pct ?? 1, 1);
  if (scale > 1) {
    for (const row of ranked) row.pct = Math.min(100, Math.round(row.pct * scale));
  }
  return ranked.slice(0, 4);
}
