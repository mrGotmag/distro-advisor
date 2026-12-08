import windowsBody from "./helpers/windows-app.ps1?raw";
import linuxBody from "./helpers/linux-app.py?raw";
import type { ImageSource } from "./image-source";

export type HelperSpec = ImageSource & { distroName: string };

function fill(body: string, spec: HelperSpec) {
  return body
    .replaceAll("__DISTRO__", spec.distroName.replace(/[&'<>]/g, ""))
    .replaceAll("__ISO_URL__", spec.isoUrl)
    .replaceAll("__PAGE_URL__", spec.pageUrl)
    .replaceAll("__FILE__", spec.fileName);
}

export function windowsHelper(spec: HelperSpec) {
  const ps1 = fill(windowsBody, spec);
  return `@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p='%~f0'; $lines=Get-Content -LiteralPath $p -Encoding UTF8; $idx=-1; for($i=0;$i -lt $lines.Length;$i++){ if($lines[$i].Trim() -eq '###PS'){ $idx=$i; break } }; if($idx -lt 0){ Write-Host 'marker missing'; exit 1 }; $body=$lines[($idx+1)..($lines.Length-1)]; $dest=Join-Path $env:TEMP 'distro-advisor-window.ps1'; Set-Content -LiteralPath $dest -Value $body -Encoding UTF8; Start-Process powershell.exe -Verb RunAs -WindowStyle Hidden -ArgumentList '-STA -NoProfile -ExecutionPolicy Bypass -File \"'+$dest+'\"'"
exit /b 0
###PS
${ps1}`;
}

export function linuxHelper(spec: HelperSpec) {
  return fill(linuxBody, spec);
}
