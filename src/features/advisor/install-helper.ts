import type { ImageSource } from "./image-source";

export type HelperSpec = ImageSource & { distroName: string };

function fill(body: string, spec: HelperSpec) {
  return body
    .replaceAll("__DISTRO__", spec.distroName.replace(/'/g, ""))
    .replaceAll("__ISO_URL__", spec.isoUrl)
    .replaceAll("__PAGE_URL__", spec.pageUrl)
    .replaceAll("__FILE__", spec.fileName);
}

export function windowsHelper(spec: HelperSpec) {
  const ps1 = fill(WINDOWS_PS1, spec);
  return `@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p='%~f0'; $lines=Get-Content -LiteralPath $p -Encoding UTF8; $idx=-1; for($i=0;$i -lt $lines.Length;$i++){ if($lines[$i].Trim() -eq '###PS'){ $idx=$i; break } }; if($idx -lt 0){ Write-Host 'marker missing'; exit 1 }; $body=$lines[($idx+1)..($lines.Length-1)]; $dest=Join-Path $env:TEMP 'distro-advisor-install.ps1'; Set-Content -LiteralPath $dest -Value $body -Encoding UTF8; & $dest"
exit /b %ERRORLEVEL%
###PS
${ps1}`;
}

export function linuxHelper(spec: HelperSpec) {
  return fill(LINUX_SH, spec);
}

const WINDOWS_PS1 = String.raw`$ErrorActionPreference = 'Stop'
$DistroName = '__DISTRO__'
$IsoUrl = '__ISO_URL__'
$PageUrl = '__PAGE_URL__'
$FileName = '__FILE__'
$Work = Join-Path $env:USERPROFILE 'distro-advisor-install'
New-Item -ItemType Directory -Force -Path $Work | Out-Null

$me = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $me.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
  Write-Host 'Нужны права администратора, чтобы записать флешку. Подтвердите запрос Windows.'
  $arg = '-NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"'
  Start-Process powershell -Verb RunAs -ArgumentList $arg
  exit
}

function Get-Iso {
  $dest = Join-Path $Work $FileName
  if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 200MB)) {
    Write-Host "Уже скачан: $dest"
    return $dest
  }
  if ($IsoUrl) {
    Write-Host "Скачиваю образ $DistroName"
    Write-Host $IsoUrl
    & curl.exe -L --fail --retry 3 -o $dest $IsoUrl
    if ($LASTEXITCODE -eq 0 -and (Test-Path $dest) -and ((Get-Item $dest).Length -gt 200MB)) { return $dest }
    if (Test-Path $dest) { Remove-Item $dest -Force }
    Write-Host 'Прямая загрузка не удалась.'
  }
  Write-Host "Сохраните ISO в папку $Work и нажмите Enter."
  Start-Process $PageUrl
  Read-Host
  $found = Get-ChildItem $Work -Filter *.iso | Sort-Object Length -Descending | Select-Object -First 1
  if (-not $found) { throw 'ISO в папке не найден.' }
  return $found.FullName
}

function Get-UsbDisks {
  $system = $env:SystemDrive.TrimEnd(':')
  $systemDisk = (Get-Partition -ErrorAction SilentlyContinue | Where-Object { $_.DriveLetter -eq $system }).DiskNumber
  @(Get-Disk | Where-Object {
    $_.BusType -eq 'USB' -and -not $_.IsBoot -and -not $_.IsSystem -and $_.Number -ne $systemDisk -and $_.Size -gt 4GB
  })
}

function Write-Iso([string]$iso, $disk) {
  Write-Host ''
  Write-Host 'БУДЕТ СТЁРТО:'
  Write-Host ("Диск {0}: {1}, {2:N1} ГБ" -f $disk.Number, $disk.FriendlyName, ($disk.Size / 1GB))
  Write-Host 'Внутренний диск компьютера в этот список не попадает. Чтобы продолжить, введите ERASE'
  $answer = Read-Host
  if ($answer -ne 'ERASE') { throw 'Запись отменена.' }
  Get-Partition -DiskNumber $disk.Number -ErrorAction SilentlyContinue | ForEach-Object {
    if ($_.DriveLetter) { & mountvol ($_.DriveLetter.ToString() + ':\') /p | Out-Null }
  }
  if (-not ('RawDiskWriter' -as [type])) {
  Add-Type -TypeDefinition @"
using System;
using System.IO;
using System.Runtime.InteropServices;
public class RawDiskWriter {
  [DllImport("kernel32", SetLastError=true, CharSet=CharSet.Unicode)]
  static extern IntPtr CreateFile(string name, uint access, uint share, IntPtr sec, uint disp, uint flags, IntPtr template);
  const uint RW = 0xC0000000;
  const uint SHARE = 3;
  const uint OPEN = 3;
  public static FileStream Open(string path) {
    IntPtr handle = CreateFile(path, RW, SHARE, IntPtr.Zero, OPEN, 0, IntPtr.Zero);
    if (handle == new IntPtr(-1)) throw new IOException("open failed " + Marshal.GetLastWin32Error());
    return new FileStream(handle, FileAccess.ReadWrite, 4 * 1024 * 1024, true);
  }
}
"@
  }
  $inputStream = [System.IO.File]::OpenRead($iso)
  $output = [RawDiskWriter]::Open(('\\.\PhysicalDrive' + $disk.Number))
  try {
    $buffer = New-Object byte[] (4MB)
    $done = 0L
    $total = $inputStream.Length
    while (($read = $inputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
      $write = $read
      if ($write % 512 -ne 0) {
        $write = [int]([Math]::Ceiling($write / 512.0) * 512)
        for ($i = $read; $i -lt $write; $i++) { $buffer[$i] = 0 }
      }
      $output.Write($buffer, 0, $write)
      $done += $read
      if (($done % 64MB) -lt 4MB) { Write-Host ("{0:N0} / {1:N0} МБ" -f ($done / 1MB), ($total / 1MB)) }
    }
    $output.Flush()
  } finally {
    $output.Dispose()
    $inputStream.Dispose()
  }
  Write-Host 'Флешка записана. Можно загружаться с неё.'
}

function Copy-Personal {
  $volumes = @(Get-Volume | Where-Object { $_.DriveLetter -and $_.DriveType -eq 'Fixed' -and ($_.DriveLetter.ToString() + ':') -ne $env:SystemDrive })
  if ($volumes.Count -eq 0) {
    Write-Host 'Нет другого раздела. Копировать некуда. Установщик сам диск не сотрёт, пока вы не подтвердите это в нём.'
    return
  }
  Write-Host 'Куда скопировать файлы:'
  foreach ($v in $volumes) {
    Write-Host ("  {0}: {1} свободно {2:N1} ГБ" -f $v.DriveLetter, $v.FileSystemLabel, ($v.SizeRemaining / 1GB))
  }
  $letter = (Read-Host 'Буква диска').Trim().TrimEnd(':').ToUpper()
  $pick = $volumes | Where-Object { $_.DriveLetter.ToString().ToUpper() -eq $letter } | Select-Object -First 1
  if (-not $pick) { throw 'Такого диска нет в списке.' }
  if (($letter + ':') -eq $env:SystemDrive) { throw 'На системный диск копировать нельзя.' }
  Write-Host 'Что копировать: 1 документы  2 изображения  3 видео  4 музыка  5 рабочий стол  6 свои расширения  7 своя папка'
  Write-Host 'Номера через запятую, например 1,2,5'
  $choice = Read-Host
  $map = @{
    '1' = [Environment]::GetFolderPath('MyDocuments')
    '2' = [Environment]::GetFolderPath('MyPictures')
    '3' = [Environment]::GetFolderPath('MyVideos')
    '4' = [Environment]::GetFolderPath('MyMusic')
    '5' = [Environment]::GetFolderPath('Desktop')
  }
  $jobs = @()
  foreach ($part in ($choice -split ',')) {
    $key = $part.Trim()
    if ($map.ContainsKey($key) -and (Test-Path $map[$key])) { $jobs += $map[$key] }
  }
  $filter = @()
  if ($choice -match '6') {
    $ext = Read-Host 'Расширения через пробел, например jpg png pdf'
    $filter = @($ext -split '\s+' | Where-Object { $_ } | ForEach-Object { '*.' + $_.TrimStart('.') })
  }
  if ($choice -match '7') {
    $extra = Read-Host 'Полный путь папки'
    if (Test-Path $extra) { $jobs += $extra }
  }
  if ($jobs.Count -eq 0 -and $filter.Count -gt 0) {
    foreach ($key in @('1', '2', '5')) { if (Test-Path $map[$key]) { $jobs += $map[$key] } }
  }
  if ($jobs.Count -eq 0) { throw 'Ничего не выбрано.' }
  $root = Join-Path ($letter + ':\') ('linux-move\' + (Get-Date -Format 'yyyyMMdd-HHmm'))
  New-Item -ItemType Directory -Force -Path $root | Out-Null
  foreach ($src in $jobs) {
    $name = Split-Path $src -Leaf
    $target = Join-Path $root $name
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    $args = @($src, $target, '/E', '/COPY:DAT', '/XJ', '/R:1', '/W:1', '/NFL', '/NDL', '/NP')
    if ($filter.Count -gt 0) { $args += '/IF:'; $args += $filter }
    & robocopy @args | Out-Host
    if ($LASTEXITCODE -ge 8) { throw "Копирование $src не удалось." }
    & robocopy $src $target /E /XJ /L /NFL /NDL /NP /NJH | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Проверка $src не сошлась. Оригиналы не трогаю." }
    Write-Host "Скопировано: $src -> $target"
  }
  $wipe = Read-Host 'Удалить оригиналы? Копия уже проверена. Введите DELETE или просто Enter'
  if ($wipe -ne 'DELETE') { Write-Host 'Оригиналы оставлены.'; return }
  foreach ($src in $jobs) {
    $name = Split-Path $src -Leaf
    $target = Join-Path $root $name
    Get-ChildItem $src -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
      $rel = $_.FullName.Substring($src.Length).TrimStart('\')
      $copy = Join-Path $target $rel
      if ((Test-Path $copy) -and ((Get-Item $copy).Length -eq $_.Length)) { Remove-Item -LiteralPath $_.FullName -Force }
    }
  }
  Write-Host 'Удалены только файлы, у которых копия совпала по размеру.'
}

Write-Host "Помощник для $DistroName"
Write-Host 'Гид на сайте по-прежнему можно пройти вручную. Эта программа не трогает внутренний диск, пока вы сами не подтвердите копирование.'
while ($true) {
  Write-Host ''
  Write-Host '1 скачать образ'
  Write-Host '2 записать образ на флешку'
  Write-Host '3 скопировать документы и файлы на другой диск'
  Write-Host '4 выход'
  try {
    switch (Read-Host 'Номер') {
      '1' { Get-Iso | Out-Null }
      '2' {
        $iso = Get-Iso
        $usb = Get-UsbDisks
        if ($usb.Count -eq 0) { Write-Host 'Съёмная флешка не найдена. Внутренние диски не показываю.' }
        else {
          for ($i = 0; $i -lt $usb.Count; $i++) {
            Write-Host ("  {0}) диск {1}: {2}, {3:N1} ГБ" -f ($i + 1), $usb[$i].Number, $usb[$i].FriendlyName, ($usb[$i].Size / 1GB))
          }
          $pick = [int](Read-Host 'Номер флешки') - 1
          if ($pick -lt 0 -or $pick -ge $usb.Count) { Write-Host 'Нет такого номера.' }
          else { Write-Iso $iso $usb[$pick] }
        }
      }
      '3' { Copy-Personal }
      '4' { exit 0 }
      default { Write-Host 'Введите 1, 2, 3 или 4.' }
    }
  } catch {
    Write-Host $_.Exception.Message
  }
}
`;

const LINUX_SH = String.raw`#!/bin/bash
set -u
DISTRO_NAME='__DISTRO__'
ISO_URL='__ISO_URL__'
PAGE_URL='__PAGE_URL__'
FILE_NAME='__FILE__'
WORK="$HOME/distro-advisor-install"
mkdir -p "$WORK"

get_iso() {
  dest="$WORK/$FILE_NAME"
  if [ -f "$dest" ] && [ "$(stat -c%s "$dest" 2>/dev/null || stat -f%z "$dest")" -gt 200000000 ]; then
    echo "Уже скачан: $dest" >&2
    printf '%s\n' "$dest"
    return
  fi
  if [ -n "$ISO_URL" ]; then
    echo "Скачиваю образ $DISTRO_NAME" >&2
    echo "$ISO_URL" >&2
    if curl -L --fail --retry 3 -o "$dest" "$ISO_URL"; then
      printf '%s\n' "$dest"
      return
    fi
    rm -f "$dest"
    echo "Прямая загрузка не удалась." >&2
  fi
  echo "Сохраните ISO в $WORK и нажмите Enter." >&2
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$PAGE_URL" >/dev/null 2>&1 || true; fi
  read -r _
  found=$(find "$WORK" -maxdepth 1 -type f -name '*.iso' -printf '%s\t%p\n' | sort -nr | head -n 1 | cut -f2-)
  if [ -z "$found" ]; then echo "ISO не найден." >&2; return 1; fi
  printf '%s\n' "$found"
}

root_disk() {
  src=$(findmnt -no SOURCE / 2>/dev/null || true)
  pk=$(lsblk -no PKNAME "$src" 2>/dev/null | awk 'NF{print; exit}')
  if [ -n "$pk" ]; then echo "$pk"; else basename "$src"; fi
}

write_iso() {
  iso="$1"
  echo "Съёмные диски:"
  root=$(root_disk)
  lsblk -dno NAME,SIZE,TRAN,RM,MODEL,TYPE | while read -r name size tran rm model type; do
    [ "$type" = "disk" ] || continue
    [ "$name" = "$root" ] && continue
    if [ "$rm" = "1" ] || [ "$tran" = "usb" ]; then
      echo "  $name  $size  $model"
    fi
  done
  echo "Имя флешки без /dev, например sdb. Внутренний диск $root не принимается."
  read -r dev
  dev=$(printf '%s' "$dev" | sed 's#/dev/##')
  if [ -z "$dev" ] || [ "$dev" = "$root" ]; then echo "Отменено."; return 1; fi
  tran=$(lsblk -dno TRAN "/dev/$dev" 2>/dev/null | awk 'NF{print; exit}')
  rmflag=$(lsblk -dno RM "/dev/$dev" 2>/dev/null | awk 'NF{print; exit}')
  if [ "$rmflag" != "1" ] && [ "$tran" != "usb" ]; then echo "Это не съёмная флешка."; return 1; fi
  echo "Будет стёрт /dev/$dev. Введите ERASE"
  read -r answer
  [ "$answer" = "ERASE" ] || { echo "Отменено."; return 1; }
  sudo dd if="$iso" of="/dev/$dev" bs=4M status=progress conv=fsync
  sync
  echo "Флешка записана."
}

copy_personal() {
  echo "Куда копировать (точка монтирования, не системный диск):"
  findmnt -no TARGET,SIZE,AVAIL | while read -r target size avail; do
    [ "$target" = "/" ] && continue
    echo "  $target  $size  свободно $avail"
  done
  read -r dest
  [ -d "$dest" ] || { echo "Папки нет."; return 1; }
  case "$dest" in
    /|/boot|/boot/*|/home) echo "Этот путь нельзя использовать как назначение."; return 1 ;;
  esac
  echo "Что копировать: 1 документы  2 изображения  3 видео  4 музыка  5 рабочий стол  6 расширения  7 своя папка"
  echo "Номера через запятую"
  read -r choice
  home="$HOME"
  jobs=""
  echo "$choice" | grep -q 1 && jobs="$jobs $home/Documents $home/Документы"
  echo "$choice" | grep -q 2 && jobs="$jobs $home/Pictures $home/Изображения"
  echo "$choice" | grep -q 3 && jobs="$jobs $home/Videos $home/Видео"
  echo "$choice" | grep -q 4 && jobs="$jobs $home/Music $home/Музыка"
  echo "$choice" | grep -q 5 && jobs="$jobs $home/Desktop $home/Рабочий стол"
  extra=""
  echo "$choice" | grep -q 7 && { echo "Путь папки"; read -r extra; }
  includes=""
  if echo "$choice" | grep -q 6; then
    echo "Расширения через пробел"
    read -r exts
    for ext in $exts; do includes="$includes --include=*.$ext"; done
    includes="--include=*/ $includes --exclude=*"
  fi
  if [ -z "$jobs$extra" ] && [ -n "$includes" ]; then
    jobs="$home/Documents $home/Pictures $home/Desktop $home/Downloads"
  fi
  stamp=$(date +%Y%m%d-%H%M)
  out="$dest/linux-move/$stamp"
  mkdir -p "$out"
  copied=""
  for src in $jobs $extra; do
    [ -d "$src" ] || continue
    name=$(basename "$src")
    mkdir -p "$out/$name"
    rsync -aH $includes "$src/" "$out/$name/"
    if rsync -aH --dry-run --itemize-changes "$src/" "$out/$name/" | grep -q '^[<>ch*]'; then
      echo "Проверка $src не сошлась. Оригиналы не трогаю."
      return 1
    fi
    echo "Скопировано: $src"
    copied="$copied $src"
  done
  [ -n "$copied" ] || { echo "Ничего не скопировано."; return 1; }
  echo "Удалить оригиналы? Введите DELETE или Enter"
  read -r wipe
  [ "$wipe" = "DELETE" ] || { echo "Оригиналы оставлены."; return 0; }
  for src in $copied; do
    name=$(basename "$src")
    find "$src" -type f | while read -r file; do
      rel=\${file#"$src"/}
      copy="$out/$name/$rel"
      if [ -f "$copy" ] && [ "$(stat -c%s "$file")" = "$(stat -c%s "$copy")" ]; then rm -f "$file"; fi
    done
  done
  echo "Удалены только файлы с копией того же размера."
}

echo "Помощник для $DISTRO_NAME"
echo "Гид на сайте можно пройти вручную. Внутренний диск не стирается этой программой."
while true; do
  echo
  echo "1 скачать образ"
  echo "2 записать образ на флешку"
  echo "3 скопировать документы и файлы на другой диск"
  echo "4 выход"
  read -r cmd
  case "$cmd" in
    1) get_iso >/dev/null || true ;;
    2) iso=$(get_iso) && write_iso "$iso" || true ;;
    3) copy_personal || true ;;
    4) exit 0 ;;
    *) echo "Введите 1, 2, 3 или 4." ;;
  esac
done
`;
