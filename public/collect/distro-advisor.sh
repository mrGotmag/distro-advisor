#!/bin/sh
# Собирает железо и открывает подбор дистрибутива.
# Запуск: bash distro-advisor.sh
set -eu

SITE="${DISTRO_ADVISOR_URL:-https://distro-advisor.netlify.app/}"

ram_bucket() {
  kb="$1"
  if [ "$kb" -le 2700000 ]; then echo 2
  elif [ "$kb" -le 6000000 ]; then echo 4
  elif [ "$kb" -le 12000000 ]; then echo 8
  elif [ "$kb" -le 24000000 ]; then echo 16
  else echo 32
  fi
}

cpu_class() {
  machine=$(uname -m)
  name=$(awk -F: '/model name|Hardware/ { gsub(/^[ \t]+/, "", $2); print $2; exit }' /proc/cpuinfo 2>/dev/null || true)
  case "$machine" in
    i386|i486|i586|i686) echo i32; return ;;
  esac
  case "$name" in
    *Ryzen*|*EPYC*|*Threadripper*|*Core\ Ultra*|*Xeon*) echo modern; return ;;
  esac
  gen=$(printf '%s' "$name" | sed -n 's/.*[Ii][3579]-\([0-9][0-9]*\).*/\1/p' | head -n 1)
  if [ -n "$gen" ]; then
    if [ "${#gen}" -ge 5 ]; then g=$(printf '%s' "$gen" | cut -c1-2); else g=$(printf '%s' "$gen" | cut -c1); fi
    if [ "$g" -ge 6 ]; then echo modern; else echo old64; fi
    return
  fi
  case "$name" in
    *Core\ 2*|*Pentium*|*Celeron*|*Atom*|*Athlon*|*Phenom*|*Turion*|*Sempron*|*Opteron*) echo old64; return ;;
  esac
  echo modern
}

disk_kind() {
  if ! command -v lsblk >/dev/null 2>&1; then echo hdd; return; fi
  src=$(findmnt -no SOURCE / 2>/dev/null || true)
  [ -n "$src" ] || src=$(df / | awk 'NR==2 { print $1 }')
  rota=$(lsblk -no ROTA "$src" 2>/dev/null | awk 'NF { print; exit }' || true)
  tran=$(lsblk -no TRAN "$src" 2>/dev/null | awk 'NF { print; exit }' || true)
  pk=$(lsblk -no PKNAME "$src" 2>/dev/null | awk 'NF { print; exit }' || true)
  if [ -z "$rota" ] && [ -n "$pk" ]; then
    rota=$(lsblk -no ROTA "/dev/$pk" 2>/dev/null | awk 'NF { print; exit }' || true)
    tran=$(lsblk -no TRAN "/dev/$pk" 2>/dev/null | awk 'NF { print; exit }' || true)
  fi
  case "$tran" in
    nvme) echo ssd; return ;;
  esac
  if [ "$rota" = "0" ]; then echo ssd; else echo hdd; fi
}

firmware_kind() {
  if [ -d /sys/firmware/efi ]; then echo uefi; else echo bios; fi
}

pc_kind() {
  chassis=$(cat /sys/class/dmi/id/chassis_type 2>/dev/null || true)
  case "$chassis" in
    8|9|10|11|12|14|30|31|32) echo laptop; return ;;
    3|4|5|6|7|15|16) echo desktop; return ;;
  esac
  for b in /sys/class/power_supply/BAT*; do
    if [ -e "$b" ]; then echo laptop; return; fi
  done
  echo desktop
}

gpu_vendor() {
  vendors=""
  names=""
  if command -v lspci >/dev/null 2>&1; then
    names=$(lspci -nn 2>/dev/null | awk 'BEGIN{IGNORECASE=1} /VGA|3D|Display/ { print }')
  fi
  if [ -z "$names" ]; then
    for card in /sys/class/drm/card[0-9]; do
      [ -f "$card/device/vendor" ] || continue
      id=$(cat "$card/device/vendor")
      case "$id" in
        0x10de) names="$names NVIDIA" ;;
        0x1002) names="$names AMD" ;;
        0x8086) names="$names Intel" ;;
      esac
    done
  fi
  printf '%s' "$names" | grep -qi nvidia && vendors="$vendors nvidia"
  printf '%s' "$names" | grep -Eqi 'amd|radeon|ati' && vendors="$vendors amd"
  printf '%s' "$names" | grep -qi intel && vendors="$vendors intel"
  gpu=unknown
  printf '%s' "$vendors" | grep -q nvidia && gpu=nvidia
  if [ "$gpu" = unknown ]; then printf '%s' "$vendors" | grep -q amd && gpu=amd; fi
  if [ "$gpu" = unknown ]; then printf '%s' "$vendors" | grep -q intel && gpu=intel; fi
  hybrid=no
  if printf '%s' "$vendors" | grep -q intel && printf '%s' "$vendors" | grep -Eq 'nvidia|amd'; then hybrid=yes; fi
  gpu_name=$(printf '%s' "$names" | tr '\n' ' ' | sed 's/  */ /g; s/^ //; s/ $//')
  echo "$gpu|$hybrid|$gpu_name"
}

kb=$(awk '/MemTotal/ { print $2; exit }' /proc/meminfo)
ram=$(ram_bucket "$kb")
cpu=$(cpu_class)
disk=$(disk_kind)
fw=$(firmware_kind)
pc=$(pc_kind)
parsed=$(gpu_vendor)
gpu=$(printf '%s' "$parsed" | cut -d'|' -f1)
hybrid=$(printf '%s' "$parsed" | cut -d'|' -f2)
gpu_name=$(printf '%s' "$parsed" | cut -d'|' -f3-)
if [ "$pc" != laptop ]; then hybrid=no; fi

json=$(printf '{"v":1,"gpu":"%s","ram":"%s","cpu":"%s","disk":"%s","firmware":"%s","pcType":"%s","hybrid":"%s","gpuName":"%s"}\n' \
  "$gpu" "$ram" "$cpu" "$disk" "$fw" "$pc" "$hybrid" "$(printf '%s' "$gpu_name" | sed 's/["\\]/ /g')")

out="${HOME}/distro-advisor-hardware.json"
printf '%s\n' "$json" > "$out"

payload=$(printf '%s' "$json" | base64 | tr -d '\n' | tr '+/' '-_' | tr -d '=')
url="${SITE}#hw=${payload}"

echo "Отчёт: $out"
echo "$json"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$url" >/dev/null 2>&1 || true
elif command -v open >/dev/null 2>&1; then
  open "$url" >/dev/null 2>&1 || true
else
  echo "Браузер не открылся. Загрузите файл отчёта на сайте или откройте ссылку:"
  echo "$url"
fi
