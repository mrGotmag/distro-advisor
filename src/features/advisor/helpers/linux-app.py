#!/usr/bin/env python3
"""Окно записи дистрибутива. Гид на сайте можно пройти и без этой программы."""
import os
import shutil
import subprocess
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk
from urllib.request import urlopen

DISTRO = "__DISTRO__"
ISO_URL = "__ISO_URL__"
PAGE_URL = "__PAGE_URL__"
FILE_NAME = "__FILE__"
WORK = os.path.join(os.path.expanduser("~"), "distro-advisor-install")
BG = "#05070a"
CARD = "#12171e"
FG = "#e6edf5"
MUTED = "#8b98a8"
ACCENT = "#00e5a0"
INK = "#04140e"

os.makedirs(WORK, exist_ok=True)


def root_disk():
    try:
        src = subprocess.check_output(["findmnt", "-no", "SOURCE", "/"], text=True).strip()
        pk = subprocess.check_output(["lsblk", "-no", "PKNAME", src], text=True).strip().splitlines()
        return pk[0] if pk and pk[0] else os.path.basename(src)
    except Exception:
        return ""


class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Запись дистрибутива")
        self.configure(bg=BG)
        self.geometry("560x740")
        self.minsize(480, 640)
        self.iso_path = None
        self.copy_root = None
        self.copy_jobs = []
        style = ttk.Style(self)
        style.theme_use("clam")
        style.configure("TFrame", background=BG)
        style.configure("Card.TFrame", background=CARD)
        style.configure("TLabel", background=BG, foreground=FG, font=("Segoe UI", 11))
        style.configure("Card.TLabel", background=CARD, foreground=FG, font=("Segoe UI", 11))
        style.configure("Muted.TLabel", background=CARD, foreground=MUTED, font=("Segoe UI", 10))
        style.configure("Title.TLabel", background=BG, foreground=FG, font=("Segoe UI", 22, "bold"))
        style.configure("Kicker.TLabel", background=BG, foreground=ACCENT, font=("Consolas", 10))
        style.configure("Accent.TButton", background=ACCENT, foreground=INK, font=("Segoe UI", 11, "bold"), borderwidth=0)
        style.map("Accent.TButton", background=[("disabled", "#1c2430"), ("active", "#3ef0b4")])
        style.configure("Ghost.TButton", background="#1c2430", foreground=FG, borderwidth=0)
        style.configure("Danger.TButton", background="#3a1c24", foreground="#ff8b9a", borderwidth=0)
        style.configure("Horizontal.TProgressbar", background=ACCENT, troughcolor="#1c2430", borderwidth=0)

        wrap = ttk.Frame(self, padding=18)
        wrap.pack(fill="both", expand=True)
        ttk.Label(wrap, text="DISTRO ADVISOR", style="Kicker.TLabel").pack(anchor="w")
        ttk.Label(wrap, text=DISTRO, style="Title.TLabel").pack(anchor="w", pady=(4, 2))
        ttk.Label(
            wrap,
            text="Окно скачает образ, запишет его на флешку и может унести файлы на другой диск. Ручной гид на сайте остаётся.",
            wraplength=500,
            foreground=MUTED,
            background=BG,
        ).pack(anchor="w", pady=(0, 12))

        card1 = ttk.Frame(wrap, style="Card.TFrame", padding=14)
        card1.pack(fill="x", pady=6)
        ttk.Label(card1, text="1   Образ", style="Card.TLabel", font=("Segoe UI", 12, "bold")).pack(anchor="w")
        self.dl_status = ttk.Label(card1, text="Образ ещё не скачан.", style="Muted.TLabel", wraplength=480)
        self.dl_status.pack(anchor="w", pady=6)
        self.dl_bar = ttk.Progressbar(card1, maximum=100)
        self.dl_bar.pack(fill="x")
        ttk.Button(card1, text="Скачать образ", style="Accent.TButton", command=self.download).pack(anchor="w", pady=(10, 0))

        card2 = ttk.Frame(wrap, style="Card.TFrame", padding=14)
        card2.pack(fill="x", pady=6)
        ttk.Label(card2, text="2   Флешка", style="Card.TLabel", font=("Segoe UI", 12, "bold")).pack(anchor="w")
        ttk.Label(card2, text="Только съёмные USB. Системный диск в список не попадает.", style="Muted.TLabel").pack(anchor="w", pady=4)
        self.usb = tk.Listbox(card2, height=5, bg="#0c1117", fg=FG, selectbackground=ACCENT, selectforeground=INK, highlightthickness=0, relief="flat")
        self.usb.pack(fill="x", pady=6)
        row = ttk.Frame(card2, style="Card.TFrame")
        row.pack(fill="x")
        ttk.Button(row, text="Обновить", style="Ghost.TButton", command=self.refresh_usb).pack(side="left")
        ttk.Button(row, text="Записать на флешку", style="Accent.TButton", command=self.write_usb).pack(side="left", padx=8)
        self.write_status = ttk.Label(card2, text="", style="Muted.TLabel", wraplength=480)
        self.write_status.pack(anchor="w", pady=(8, 0))
        self.write_bar = ttk.Progressbar(card2, maximum=100)
        self.write_bar.pack(fill="x", pady=6)

        card3 = ttk.Frame(wrap, style="Card.TFrame", padding=14)
        card3.pack(fill="x", pady=6)
        ttk.Label(card3, text="3   Личные файлы", style="Card.TLabel", font=("Segoe UI", 12, "bold")).pack(anchor="w")
        ttk.Label(card3, text="Копия на другой раздел. Оригиналы удаляются только отдельной кнопкой.", style="Muted.TLabel", wraplength=480).pack(anchor="w", pady=4)
        self.dest = ttk.Combobox(card3, state="readonly")
        self.dest.pack(fill="x", pady=4)
        self.checks = {}
        for key, label in (
            ("docs", "Документы"),
            ("pics", "Изображения"),
            ("video", "Видео"),
            ("music", "Музыка"),
            ("desk", "Рабочий стол"),
        ):
            var = tk.BooleanVar()
            self.checks[key] = var
            tk.Checkbutton(card3, text=label, variable=var, bg=CARD, fg=FG, selectcolor="#0c1117", activebackground=CARD, activeforeground=FG).pack(anchor="w")
        path_row = ttk.Frame(card3, style="Card.TFrame")
        path_row.pack(fill="x", pady=6)
        self.extra = tk.Entry(path_row, bg="#0c1117", fg=FG, insertbackground=FG, relief="flat")
        self.extra.pack(side="left", fill="x", expand=True, ipady=4)
        ttk.Button(path_row, text="Папка", style="Ghost.TButton", command=self.browse).pack(side="left", padx=8)
        self.ext = tk.Entry(card3, bg="#0c1117", fg=FG, insertbackground=FG, relief="flat")
        self.ext.pack(fill="x", ipady=4)
        ttk.Label(card3, text="Необязательно: расширения через пробел, например jpg png pdf", style="Muted.TLabel").pack(anchor="w", pady=4)
        ttk.Button(card3, text="Скопировать выбранное", style="Accent.TButton", command=self.copy_files).pack(anchor="w", pady=(8, 4))
        self.delete_btn = ttk.Button(card3, text="Удалить оригиналы", style="Danger.TButton", command=self.delete_originals, state="disabled")
        self.delete_btn.pack(anchor="w")
        self.copy_status = ttk.Label(card3, text="", style="Muted.TLabel", wraplength=480)
        self.copy_status.pack(anchor="w", pady=6)
        self.refresh_usb()
        self.refresh_dest()

    def set_status(self, label, text):
        self.after(0, lambda: label.configure(text=text))

    def download(self):
        dest = os.path.join(WORK, FILE_NAME)
        if os.path.isfile(dest) and os.path.getsize(dest) > 200_000_000:
            self.iso_path = dest
            self.dl_status.configure(text=dest)
            self.dl_bar["value"] = 100
            return

        def run():
            try:
                if not ISO_URL:
                    raise RuntimeError("no url")
                self.set_status(self.dl_status, "Скачиваю образ…")
                with urlopen(ISO_URL, timeout=60) as response, open(dest, "wb") as handle:
                    total = int(response.headers.get("Content-Length") or 0)
                    done = 0
                    while True:
                        chunk = response.read(1024 * 1024)
                        if not chunk:
                            break
                        handle.write(chunk)
                        done += len(chunk)
                        if total:
                            self.after(0, lambda value=done / total * 100: self.dl_bar.configure(value=value))
                if os.path.getsize(dest) < 200_000_000:
                    raise RuntimeError("short")
                self.iso_path = dest
                self.set_status(self.dl_status, dest)
            except Exception:
                self.set_status(self.dl_status, "Автозагрузка не вышла. Выберите уже скачанный ISO.")
                self.after(0, self.pick_iso)

        threading.Thread(target=run, daemon=True).start()

    def pick_iso(self):
        subprocess.Popen(["xdg-open", PAGE_URL]) if shutil.which("xdg-open") else None
        path = filedialog.askopenfilename(initialdir=WORK, filetypes=[("Образ", "*.iso")])
        if path:
            self.iso_path = path
            self.dl_status.configure(text=path)
            self.dl_bar["value"] = 100

    def usb_rows(self):
        root = root_disk()
        rows = []
        out = subprocess.check_output(["lsblk", "-dno", "NAME,SIZE,TRAN,RM,MODEL,TYPE"], text=True)
        for line in out.splitlines():
            parts = line.split()
            if len(parts) < 6 or parts[-1] != "disk":
                continue
            name, size, tran, rm = parts[0], parts[1], parts[2], parts[3]
            model = " ".join(parts[4:-1])
            if name == root:
                continue
            if rm == "1" or tran == "usb":
                rows.append((name, f"{model or name}   {size}"))
        return rows

    def refresh_usb(self):
        self.usb.delete(0, "end")
        self._usb = self.usb_rows()
        if not self._usb:
            self.usb.insert("end", "Флешка не найдена. Вставьте её и нажмите «Обновить».")
            return
        for _, label in self._usb:
            self.usb.insert("end", label)

    def refresh_dest(self):
        mounts = []
        try:
            out = subprocess.check_output(["findmnt", "-no", "TARGET,AVAIL"], text=True)
            for line in out.splitlines():
                target = line.split()[0]
                if target in ("/", "/boot", "/boot/efi"):
                    continue
                mounts.append(target)
        except Exception:
            mounts = []
        self.dest["values"] = mounts or ["Нет другого раздела"]
        if mounts:
            self.dest.current(0)

    def write_usb(self):
        if not self.iso_path:
            self.write_status.configure(text="Сначала скачайте образ.")
            return
        index = self.usb.curselection()
        if not index or not getattr(self, "_usb", None) or index[0] >= len(self._usb):
            self.write_status.configure(text="Выберите флешку.")
            return
        dev = self._usb[index[0]][0]
        if not messagebox.askyesno("Флешка будет стёрта", f"/dev/{dev} будет полностью очищена. Системный диск не выбран. Продолжить?"):
            return
        tool = "pkexec" if shutil.which("pkexec") else "sudo"

        def run():
            self.set_status(self.write_status, "Записываю образ. Флешку не вынимайте.")
            proc = subprocess.Popen(
                [tool, "dd", f"if={self.iso_path}", f"of=/dev/{dev}", "bs=4M", "conv=fsync", "status=progress"],
                stderr=subprocess.PIPE,
                text=True,
            )
            total = os.path.getsize(self.iso_path)
            for line in proc.stderr:
                digits = "".join(ch for ch in line.split("bytes")[0] if ch.isdigit())
                if digits and total:
                    self.after(0, lambda value=int(digits) / total * 100: self.write_bar.configure(value=min(value, 100)))
            code = proc.wait()
            self.set_status(self.write_status, "Готово. Можно загружаться с этой флешки." if code == 0 else "Запись не удалась.")

        threading.Thread(target=run, daemon=True).start()

    def browse(self):
        path = filedialog.askdirectory()
        if path:
            self.extra.delete(0, "end")
            self.extra.insert(0, path)

    def selected_sources(self):
        home = os.path.expanduser("~")
        names = {
            "docs": ["Documents", "Документы"],
            "pics": ["Pictures", "Изображения"],
            "video": ["Videos", "Видео"],
            "music": ["Music", "Музыка"],
            "desk": ["Desktop", "Рабочий стол"],
        }
        jobs = []
        for key, var in self.checks.items():
            if not var.get():
                continue
            for name in names[key]:
                path = os.path.join(home, name)
                if os.path.isdir(path):
                    jobs.append(path)
                    break
        extra = self.extra.get().strip()
        if extra and os.path.isdir(extra):
            jobs.append(extra)
        return jobs

    def copy_files(self):
        dest = self.dest.get()
        if not dest or not os.path.isdir(dest) or dest in ("/", "/boot", "/home"):
            self.copy_status.configure(text="Выберите другой раздел.")
            return
        jobs = self.selected_sources()
        if not jobs:
            self.copy_status.configure(text="Отметьте, что копировать.")
            return
        stamp = subprocess.check_output(["date", "+%Y%m%d-%H%M"], text=True).strip()
        root = os.path.join(dest, "linux-move", stamp)
        exts = [part.strip().lstrip(".") for part in self.ext.get().split() if part.strip()]

        def run():
            os.makedirs(root, exist_ok=True)
            copied = []
            for src in jobs:
                name = os.path.basename(src.rstrip("/"))
                target = os.path.join(root, name)
                os.makedirs(target, exist_ok=True)
                cmd = ["rsync", "-aH"]
                if exts:
                    cmd += ["--include=*/"] + [f"--include=*.{ext}" for ext in exts] + ["--exclude=*"]
                cmd += [src.rstrip("/") + "/", target + "/"]
                if subprocess.call(cmd) != 0:
                    self.set_status(self.copy_status, f"Не удалось скопировать {name}")
                    return
                copied.append(src)
            self.copy_root = root
            self.copy_jobs = copied
            self.set_status(self.copy_status, "Скопировано в " + root)
            self.after(0, lambda: self.delete_btn.configure(state="normal"))

        threading.Thread(target=run, daemon=True).start()

    def delete_originals(self):
        if not self.copy_root or not messagebox.askyesno("Удаление", "Удалить оригиналы, у которых копия совпала по размеру?"):
            return

        def run():
            for src in self.copy_jobs:
                name = os.path.basename(src.rstrip("/"))
                base = os.path.join(self.copy_root, name)
                for folder, _, files in os.walk(src):
                    for file_name in files:
                        origin = os.path.join(folder, file_name)
                        rel = os.path.relpath(origin, src)
                        copy = os.path.join(base, rel)
                        try:
                            if os.path.isfile(copy) and os.path.getsize(copy) == os.path.getsize(origin):
                                os.remove(origin)
                        except OSError:
                            pass
            self.set_status(self.copy_status, "Оригиналы с проверенной копией удалены.")

        threading.Thread(target=run, daemon=True).start()


if __name__ == "__main__":
    App().mainloop()
