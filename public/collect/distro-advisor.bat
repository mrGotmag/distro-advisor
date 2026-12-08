@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$p='%~f0'; $lines=Get-Content -LiteralPath $p -Encoding UTF8; $idx=-1; for($i=0;$i -lt $lines.Length;$i++){ if($lines[$i].Trim() -eq '###PS'){ $idx=$i; break } }; if($idx -lt 0){ Write-Host 'marker missing'; exit 1 }; $body=$lines[($idx+1)..($lines.Length-1)]; $dest=Join-Path $env:TEMP 'distro-advisor-collect.ps1'; Set-Content -LiteralPath $dest -Value $body -Encoding UTF8; & $dest"
if errorlevel 1 exit /b 1
echo.
echo Если браузер не открылся, загрузите файл distro-advisor-hardware.json на сайте подбора.
exit /b 0
###PS
$ErrorActionPreference = 'Stop'
$site = 'https://distro-advisor.netlify.app/'
if ($env:DISTRO_ADVISOR_URL) { $site = $env:DISTRO_ADVISOR_URL }

function Get-RamBucket([uint64]$bytes) {
  $gb = $bytes / 1GB
  if ($gb -le 2.7) { return '2' }
  if ($gb -le 6) { return '4' }
  if ($gb -le 12) { return '8' }
  if ($gb -le 24) { return '16' }
  return '32'
}

$cs = Get-CimInstance Win32_ComputerSystem
$cpuObj = Get-CimInstance Win32_Processor | Select-Object -First 1
$ram = Get-RamBucket ([uint64]$cs.TotalPhysicalMemory)
$name = [string]$cpuObj.Name
$cpu = 'modern'
if ([int]$cpuObj.AddressWidth -lt 64) {
  $cpu = 'i32'
} elseif ($name -match 'Ryzen|EPYC|Threadripper|Core Ultra|Xeon') {
  $cpu = 'modern'
} elseif ($name -match 'i[3579]-(\d{4,5})') {
  $model = $Matches[1]
  $gen = if ($model.Length -ge 5) { [int]$model.Substring(0, 2) } else { [int]$model.Substring(0, 1) }
  if ($gen -ge 6) { $cpu = 'modern' } else { $cpu = 'old64' }
} elseif ($name -match 'Core\(TM\)2|Pentium|Celeron|Atom|Athlon|Phenom|Turion|Sempron|Opteron') {
  $cpu = 'old64'
}

$disk = 'hdd'
try {
  $part = Get-CimInstance -Query "ASSOCIATORS OF {Win32_LogicalDisk.DeviceID='C:'} WHERE AssocClass=Win32_LogicalDiskToPartition"
  if ($part) {
    $drive = Get-CimInstance -Query ("ASSOCIATORS OF {{Win32_DiskPartition.DeviceID='{0}'}} WHERE AssocClass=Win32_DiskDriveToDiskPartition" -f $part.DeviceID)
    $blob = (([string]$drive.Model) + ' ' + ([string]$drive.InterfaceType) + ' ' + ([string]$drive.MediaType))
    if ($blob -match 'SSD|NVMe') { $disk = 'ssd' }
  }
} catch {}
try {
  if (Get-Command Get-PhysicalDisk -ErrorAction SilentlyContinue) {
    $letter = Get-Partition -DriveLetter C -ErrorAction Stop
    $phys = @(Get-PhysicalDisk -ErrorAction Stop | Where-Object { $_.DeviceId -eq [string]$letter.DiskNumber })
    if ($phys.Count -gt 0) {
      $one = $phys[0]
      if ($one.MediaType -eq 'SSD' -or [string]$one.BusType -eq 'NVMe' -or ($one.SpindleSpeed -eq 0 -and $one.MediaType -ne 'HDD')) { $disk = 'ssd' }
      elseif ($one.MediaType -eq 'HDD') { $disk = 'hdd' }
    }
  }
} catch {}

$fw = 'bios'
try {
  $pe = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control').PEFirmwareType
  if ([int]$pe -eq 2) { $fw = 'uefi' }
} catch {}

$gpus = @(Get-CimInstance Win32_VideoController | Where-Object { $_.Name -and $_.Name -notmatch 'Microsoft Basic|Remote Display|Virtual|Hyper-V|Idd' })
$vendors = @()
$labels = @()
foreach ($g in $gpus) {
  $labels += [string]$g.Name
  if ($g.Name -match 'NVIDIA') { $vendors += 'nvidia' }
  elseif ($g.Name -match 'AMD|Radeon|ATI') { $vendors += 'amd' }
  elseif ($g.Name -match 'Intel|Arc') { $vendors += 'intel' }
}
$gpu = 'unknown'
if ($vendors -contains 'nvidia') { $gpu = 'nvidia' }
elseif ($vendors -contains 'amd') { $gpu = 'amd' }
elseif ($vendors -contains 'intel') { $gpu = 'intel' }

$pc = 'desktop'
if ([int]$cs.PCSystemType -eq 2) { $pc = 'laptop' }
$enc = Get-CimInstance Win32_SystemEnclosure | Select-Object -First 1
foreach ($t in @($enc.ChassisTypes)) {
  if (8,9,10,11,12,14,30,31,32 -contains [int]$t) { $pc = 'laptop' }
}
$hybrid = 'no'
if ($pc -eq 'laptop' -and ($vendors -contains 'intel') -and (($vendors -contains 'nvidia') -or ($vendors -contains 'amd'))) { $hybrid = 'yes' }

$gpuName = (($labels -join ', ') -replace '"', '')
$obj = [ordered]@{ v = 1; gpu = $gpu; ram = $ram; cpu = $cpu; disk = $disk; firmware = $fw; pcType = $pc; hybrid = $hybrid; gpuName = $gpuName }
$json = $obj | ConvertTo-Json -Compress
$out = Join-Path $env:USERPROFILE 'distro-advisor-hardware.json'
Set-Content -LiteralPath $out -Value $json -Encoding ASCII
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json)).TrimEnd('=').Replace('+','-').Replace('/','_')
Write-Output "REPORT=$out"
Write-Output $json
Start-Process ($site + '#hw=' + $b64)
