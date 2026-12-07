#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""prepare_repo_assets.py — آماده‌سازی همه‌ی فایل‌های تولیدشده برای بیلد در CI.

۱) نسخه‌ی تک‌فایلی اپ را می‌سازد (build_board_app.py)
۲) خروجی را در پوشه‌ی site/ برای GitHub Pages کپی می‌کند
۳) همان فایل‌ها را داخل assets پروژه اندروید می‌گذارد
۴) آیکون‌های لانچر (mipmap) را از icon-512 می‌سازد
۵) keystore را از فرمت base64 باز می‌کند تا امضای APK همیشه یکسان بماند
"""
import base64, os, shutil, subprocess, sys

WS = os.environ.get("GITHUB_WORKSPACE", os.getcwd())

# ---------- ۱) بیلد نسخه‌ی تک‌فایلی ----------
env = dict(os.environ, LOHHE_BASE=WS)
subprocess.run([sys.executable, "scripts/build_board_app.py"], check=True, env=env, cwd=WS)

pages = f"{WS}/cf-pages"

# ---------- ۲) پوشه site برای Pages ----------
site = f"{WS}/site"
os.makedirs(site, exist_ok=True)
for f in os.listdir(pages):
    shutil.copy2(f"{pages}/{f}", f"{site}/{f}")
print("SITE_OK:", sorted(os.listdir(site)))

# ---------- ۳) assets اندروید ----------
assets = f"{WS}/android/app/src/main/assets"
os.makedirs(assets, exist_ok=True)
for f in os.listdir(pages):
    shutil.copy2(f"{pages}/{f}", f"{assets}/{f}")
print("ASSETS_OK:", sorted(os.listdir(assets)))

# ---------- ۴) آیکون‌های لانچر ----------
from PIL import Image
src = Image.open(f"{pages}/icon-512.png").convert("RGBA")
res = f"{WS}/android/app/src/main/res"
for d, size in {"mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96,
                "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192}.items():
    os.makedirs(f"{res}/{d}", exist_ok=True)
    src.resize((size, size), Image.LANCZOS).save(f"{res}/{d}/ic_launcher.png")
print("MIPMAPS_OK")

# ---------- ۵) بازکردن keystore ----------
raw = base64.b64decode(open(f"{WS}/android/keystores/debug.keystore.b64").read())
with open(f"{WS}/android/keystores/debug.keystore", "wb") as fh:
    fh.write(raw)
print("KEYSTORE_OK", len(raw), "bytes")
print("PREPARE_DONE")
